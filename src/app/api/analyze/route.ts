import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { BriefAnalysisSchema } from "@/lib/schema";
import { runQuoteLockAndRadar } from "@/lib/quoteLock";

// Basic in-memory sliding-window rate limiter (10 requests per 60 seconds per IP)
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const rateLimitStore = new Map<string, number[]>();

function getClientIp(req: Request): string {
    const forwarded = req.headers.get("x-forwarded-for");
    if (forwarded) {
        return forwarded.split(",")[0].trim();
    }
    return req.headers.get("x-real-ip")?.trim() || "local";
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
    const now = Date.now();
    const windowStart = now - RATE_LIMIT_WINDOW_MS;

    // Periodic cleanup to prevent unbounded memory growth
    if (rateLimitStore.size > 500) {
        for (const [key, timestamps] of rateLimitStore.entries()) {
            const active = timestamps.filter((t) => t > windowStart);
            if (active.length === 0) {
                rateLimitStore.delete(key);
            } else {
                rateLimitStore.set(key, active);
            }
        }
    }

    const recent = (rateLimitStore.get(ip) || []).filter((t) => t > windowStart);

    if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
        const oldestInWindow = recent[0];
        const retryAfterSec = Math.max(
            1,
            Math.ceil((oldestInWindow + RATE_LIMIT_WINDOW_MS - now) / 1000)
        );
        rateLimitStore.set(ip, recent);
        return { allowed: false, retryAfterSec };
    }

    recent.push(now);
    rateLimitStore.set(ip, recent);
    return { allowed: true, retryAfterSec: 0 };
}

const SYSTEM_INSTRUCTIONS = `You are BriefReady, a strict anti-hallucination project brief auditor.
GOLDEN RULE: NEVER GUESS missing scope, budgets, timelines, or features.

Rules:
1. Classify every project point into:
   - "confirmed": explicitly and clearly stated by the client.
   - "unclear": mentioned by the client, but vague, conditional ("maybe", "if it's simple"), or contradictory.
   - "missing": critical project decisions NOT mentioned at all (e.g., budget, domain/hosting, content/copy ownership, revision limits, acceptance criteria).
2. For EVERY "confirmed" and "unclear" item, "quote" MUST be an EXACT, character-for-character substring copied directly from the client's message. Never paraphrase quotes.
3. For EVERY "missing" item, set "quote" to null.
4. If the client contradicts themselves (e.g., "urgently by Friday" and "no rush"), mark them as "unclear" with their exact quotes and create ONE "high" priority question to resolve the conflict.
5. Output ONLY a raw, valid JSON object with NO markdown fences, NO extra text, matching this exact structure:
{
  "items": [
    {
      "id": "1",
      "category": "deliverable" | "feature" | "constraint" | "date" | "responsibility",
      "status": "confirmed" | "unclear" | "missing",
      "summary": "short clear label",
      "quote": "exact substring from message or null",
      "note": "brief explanation of what is confirmed, unclear, or missing"
    }
  ],
  "vagueTerms": [
    { "phrase": "exact vague word or phrase from message", "reason": "why it is ambiguous" }
  ],
  "clientQuestions": [
    { "priority": "high" | "medium" | "low", "question": "clear jargon-free question for the client" }
  ]
}
IMPORTANT: "category" MUST strictly be one of "deliverable", "feature", "constraint", "date", or "responsibility" (for example, use "constraint" for budget/cost/hosting/revisions and "responsibility" for content/copy/asset ownership).`;

function extractTextFromAdaptionResponse(payload: Record<string, unknown>): string {
    if (typeof payload.output_text === "string" && payload.output_text.trim()) {
        return payload.output_text;
    }

    if (Array.isArray(payload.output)) {
        for (const block of payload.output) {
            if (
                block &&
                typeof block === "object" &&
                (block as { type?: string }).type === "message" &&
                Array.isArray((block as { content?: unknown[] }).content)
            ) {
                const contentList = (block as { content: Array<{ type?: string; text?: string }> }).content;
                for (const part of contentList) {
                    if (part.type === "output_text" && typeof part.text === "string") {
                        return part.text;
                    }
                }
            }
        }
    }

    return "";
}

function sanitizeErrorText(text: string): string {
    return text
        .replace(/pt_live_[A-Za-z0-9_-]+/g, "[REDACTED_KEY]")
        .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 240);
}

function extractUpstreamErrorMessage(errText: string): string {
    try {
        const parsed = JSON.parse(errText) as {
            error?: { message?: string } | string;
            message?: string;
            detail?: string;
        };
        if (typeof parsed.error === "string" && parsed.error.trim()) {
            return sanitizeErrorText(parsed.error);
        }
        if (
            parsed.error &&
            typeof parsed.error === "object" &&
            typeof parsed.error.message === "string" &&
            parsed.error.message.trim()
        ) {
            return sanitizeErrorText(parsed.error.message);
        }
        if (typeof parsed.message === "string" && parsed.message.trim()) {
            return sanitizeErrorText(parsed.message);
        }
        if (typeof parsed.detail === "string" && parsed.detail.trim()) {
            return sanitizeErrorText(parsed.detail);
        }
    } catch {
        // Fall back to sanitized raw body text
    }
    return sanitizeErrorText(errText);
}

const VALID_CATEGORIES = new Set([
    "deliverable",
    "feature",
    "constraint",
    "date",
    "responsibility",
]);

const VALID_STATUSES = new Set(["confirmed", "unclear", "missing"]);
const VALID_PRIORITIES = new Set(["high", "medium", "low"]);

function normalizeCategory(raw: unknown): string {
    const val = typeof raw === "string" ? raw.trim().toLowerCase() : "";
    if (VALID_CATEGORIES.has(val)) return val;
    if (/date|time|deadline|schedule|launch|timeline/.test(val)) return "date";
    if (/responsib|owner|content|copy|asset|client|role/.test(val)) return "responsibility";
    if (/feature|func|integrat|capabil/.test(val)) return "feature";
    if (/deliver|page|app|site|screen|output|scope/.test(val)) return "deliverable";
    return "constraint";
}

function normalizeAnalysisPayload(raw: unknown): unknown {
    if (!raw || typeof raw !== "object") return raw;
    const obj = raw as Record<string, unknown>;

    const items = Array.isArray(obj.items)
        ? obj.items.map((item, idx) => {
              if (!item || typeof item !== "object") return item;
              const rec = item as Record<string, unknown>;
              const rawStatus =
                  typeof rec.status === "string" ? rec.status.trim().toLowerCase() : "";
              const status = VALID_STATUSES.has(rawStatus) ? rawStatus : "unclear";
              const quote =
                  status === "missing"
                      ? null
                      : typeof rec.quote === "string"
                        ? rec.quote
                        : null;
              return {
                  ...rec,
                  id:
                      typeof rec.id === "string" && rec.id.trim()
                          ? rec.id
                          : String(rec.id ?? idx + 1),
                  category: normalizeCategory(rec.category),
                  status,
                  quote,
              };
          })
        : [];

    const vagueTerms = Array.isArray(obj.vagueTerms) ? obj.vagueTerms : [];

    const clientQuestions = Array.isArray(obj.clientQuestions)
        ? obj.clientQuestions.map((q) => {
              if (!q || typeof q !== "object") return q;
              const rec = q as Record<string, unknown>;
              const rawPriority =
                  typeof rec.priority === "string" ? rec.priority.trim().toLowerCase() : "";
              return {
                  ...rec,
                  priority: VALID_PRIORITIES.has(rawPriority) ? rawPriority : "medium",
              };
          })
        : [];

    return { items, vagueTerms, clientQuestions };
}

function cleanJsonString(raw: string): string {
    const trimmed = raw.trim();
    const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fencedMatch
        ? fencedMatch[1].trim()
        : trimmed
              .replace(/^```json\s*/i, "")
              .replace(/^```\s*/i, "")
              .replace(/\s*```$/i, "")
              .trim();

    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
        return candidate.slice(start, end + 1);
    }
    return candidate;
}

export async function POST(req: Request) {
    try {
        const clientIp = getClientIp(req);
        const { allowed, retryAfterSec } = checkRateLimit(clientIp);
        if (!allowed) {
            return NextResponse.json(
                {
                    error: `Too many requests. Please wait ${retryAfterSec} seconds before analyzing again.`,
                },
                {
                    status: 429,
                    headers: { "Retry-After": String(retryAfterSec) },
                }
            );
        }

        const body = await req.json();
        const message = typeof body?.message === "string" ? body.message.trim() : "";

        if (message.length < 20) {
            return NextResponse.json(
                { error: "Please paste a real client request (at least 20 characters)." },
                { status: 400 }
            );
        }

        if (message.length > 10000) {
            return NextResponse.json(
                { error: "Message is too long. Please keep it under 10,000 characters." },
                { status: 400 }
            );
        }

        const apiKey = process.env.ADAPTION_API_KEY?.trim();
        const rawBaseUrl =
            process.env.ADAPTION_BASE_URL?.trim() || "https://api.prod.adaptionlabs.ai";
        const baseUrl = rawBaseUrl.replace(/\/+$/, "");
        const model = process.env.ADAPTION_MODEL?.trim() || "gemma-4-26b-a4b-it";

        if (
            !apiKey ||
            apiKey === "pt_live_your_actual_key_here" ||
            apiKey === "your_actual_adaption_api_key"
        ) {
            return NextResponse.json(
                { error: "Server configuration error: ADAPTION_API_KEY is missing or still set to a placeholder." },
                { status: 500 }
            );
        }

        const apiRes = await fetch(`${baseUrl}/api/v1/responses`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model,
                instructions: SYSTEM_INSTRUCTIONS,
                input: message,
                temperature: 0,
            }),
        });

        if (!apiRes.ok) {
            const errText = await apiRes.text();
            const safeDetail = extractUpstreamErrorMessage(errText);
            console.error(
                `Adaption API Error: status=${apiRes.status} model=${model} message=${safeDetail || "empty body"}`
            );

            const hint =
                apiRes.status === 401 || apiRes.status === 403
                    ? "Check ADAPTION_API_KEY in briefready/.env.local."
                    : apiRes.status === 404
                      ? `Check ADAPTION_BASE_URL and ADAPTION_MODEL ("${model}").`
                      : apiRes.status === 429
                        ? "Rate limit or quota reached on Adaption API."
                        : apiRes.status === 503
                          ? "Upstream AI service is temporarily unavailable."
                          : "Upstream AI request failed.";

            return NextResponse.json(
                {
                    error: safeDetail
                        ? `AI service error (${apiRes.status}): ${hint} (${safeDetail})`
                        : `AI service error (${apiRes.status}): ${hint}`,
                },
                { status: 502 }
            );
        }

        const payload = (await apiRes.json()) as Record<string, unknown>;
        const rawText = extractTextFromAdaptionResponse(payload);

        if (!rawText) {
            console.error("Adaption API Error: empty output text in completed response");
            return NextResponse.json(
                { error: "AI returned an empty response. Please try again." },
                { status: 502 }
            );
        }

        const cleaned = cleanJsonString(rawText);
        let parsedJson: unknown;
        try {
            parsedJson = JSON.parse(cleaned);
        } catch (parseErr) {
            const msg = parseErr instanceof Error ? parseErr.message : String(parseErr);
            console.error("Analyze Route JSON Parse Error:", msg, "snippet:", cleaned.slice(0, 200));
            return NextResponse.json(
                { error: `AI returned invalid JSON (${sanitizeErrorText(msg)}). Please retry.` },
                { status: 502 }
            );
        }

        let validated;
        try {
            validated = BriefAnalysisSchema.parse(normalizeAnalysisPayload(parsedJson));
        } catch (zodErr) {
            if (zodErr instanceof ZodError) {
                const issues = zodErr.issues
                    .slice(0, 3)
                    .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
                    .join("; ");
                console.error("Analyze Route Schema Validation Error:", issues);
                return NextResponse.json(
                    { error: `AI response schema mismatch (${issues}). Please retry.` },
                    { status: 502 }
                );
            }
            throw zodErr;
        }

        const verified = runQuoteLockAndRadar(message, validated);

        return NextResponse.json(verified);
    } catch (err) {
        const message = err instanceof Error ? sanitizeErrorText(err.message) : "Unknown error";
        console.error("Analyze Route Error:", message);
        return NextResponse.json(
            { error: `Failed to analyze the request: ${message}` },
            { status: 500 }
        );
    }
}