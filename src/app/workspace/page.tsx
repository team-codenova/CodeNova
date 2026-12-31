"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  HelpCircle,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { BriefAnalysis, ClientQuestion, VagueTerm } from "@/lib/schema";
import { SAMPLE_REQUESTS } from "@/lib/samples";
import { BrandMark } from "@/components/BrandMark";
import { AnalyzeGlassButton } from "@/components/AnalyzeGlassButton";

const STORAGE_KEY = "briefready_workspace_v1";

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sortQuestions(list: ClientQuestion[]): ClientQuestion[] {
  const order = { high: 1, medium: 2, low: 3 };
  return [...list].sort((a, b) => order[a.priority] - order[b.priority]);
}

function buildDefaultBrief(analysis: BriefAnalysis): string {
  const confirmed = analysis.items.filter(
    (i) => i.status === "confirmed" && i.quoteVerified
  );
  const unresolved = analysis.items.filter(
    (i) => i.status !== "confirmed" || !i.quoteVerified
  );

  const lines: string[] = ["PROJECT BRIEF (EVIDENCE-LOCKED)", ""];
  lines.push("Confirmed Scope:");
  if (confirmed.length === 0) {
    lines.push("- No fully confirmed requirements yet (TO BE CONFIRMED)");
  } else {
    confirmed.forEach((item) => {
      lines.push(`- ${item.summary} (Quote: "${item.quote}")`);
    });
  }

  lines.push("", "Unresolved / Missing Fields:");
  if (unresolved.length === 0) {
    lines.push("- None");
  } else {
    unresolved.forEach((item) => {
      lines.push(`- ${item.summary}: TO BE CONFIRMED`);
    });
  }

  return lines.join("\n");
}

function buildDefaultChecklist(analysis: BriefAnalysis): string {
  const confirmed = analysis.items.filter(
    (i) => i.status === "confirmed" && i.quoteVerified
  );
  const unclear = analysis.items.filter(
    (i) => i.status === "unclear" || (i.status === "confirmed" && !i.quoteVerified)
  );

  const lines: string[] = [];
  confirmed.forEach((item) => {
    lines.push(`[ ] ${item.summary}`);
  });
  unclear.forEach((item) => {
    lines.push(`[ ] ${item.summary} (TO BE CONFIRMED before quoting)`);
  });

  return lines.length > 0 ? lines.join("\n") : "[ ] Scope TO BE CONFIRMED";
}

function formatQuestionsForCopy(questions: ClientQuestion[]): string {
  const valid = sortQuestions(questions).filter(
    (q) => q.question.trim().length > 0
  );

  return [
    "Hi! Thanks for sharing the details. Before I send a quote and timeline, could you clarify a few quick points?",
    "",
    ...valid.map(
      (q, idx) => `${idx + 1}. [${q.priority.toUpperCase()}] ${q.question.trim()}`
    ),
  ].join("\n");
}

function HighlightedMessage({
  text,
  vagueTerms,
}: {
  text: string;
  vagueTerms: VagueTerm[];
}) {
  const phrases = vagueTerms
    .map((v) => v.phrase.trim())
    .filter((p) => p.length > 0)
    .sort((a, b) => b.length - a.length);

  if (phrases.length === 0) {
    return (
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/85">
        {text}
      </p>
    );
  }

  const regex = new RegExp(`(${phrases.map(escapeRegExp).join("|")})`, "gi");
  const parts = text.split(regex);

  return (
    <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/85">
      {parts.map((part, i) => {
        const match = vagueTerms.find(
          (v) => v.phrase.toLowerCase() === part.toLowerCase()
        );
        if (!match) return <React.Fragment key={i}>{part}</React.Fragment>;
        return (
          <mark
            key={i}
            title={match.reason}
            className="cursor-help rounded-sm border-b border-dotted border-amber-400 bg-amber-400/25 px-1 py-0.5 font-medium text-amber-200"
          >
            {part}
          </mark>
        );
      })}
    </p>
  );
}

export default function WorkspacePage() {
  const [message, setMessage] = useState("");
  const [analysis, setAnalysis] = useState<BriefAnalysis | null>(null);
  const [briefText, setBriefText] = useState("");
  const [checklistText, setChecklistText] = useState("");
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const hasHydratedRef = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.message) setMessage(parsed.message);
          if (parsed.analysis) setAnalysis(parsed.analysis);
          if (parsed.briefText) setBriefText(parsed.briefText);
          if (parsed.checklistText) setChecklistText(parsed.checklistText);
          if (Array.isArray(parsed.questions)) {
            setQuestions(parsed.questions);
          } else if (parsed.analysis?.clientQuestions) {
            setQuestions(sortQuestions(parsed.analysis.clientQuestions));
          }
        }
      } catch {
        // Ignore malformed storage
      } finally {
        hasHydratedRef.current = true;
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ message, analysis, briefText, checklistText, questions })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [message, analysis, briefText, checklistText, questions]);

  async function handleAnalyze() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }

      setAnalysis(data);
      setBriefText(buildDefaultBrief(data));
      setChecklistText(buildDefaultChecklist(data));
      setQuestions(sortQuestions(data.clientQuestions || []));
    } catch {
      setError("Network error while contacting the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setMessage("");
    setAnalysis(null);
    setBriefText("");
    setChecklistText("");
    setQuestions([]);
    setError(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  function handleQuestionChange(
    idx: number,
    field: "priority" | "question",
    value: string
  ) {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === idx
          ? {
              ...q,
              [field]:
                field === "priority"
                  ? (value as ClientQuestion["priority"])
                  : value,
            }
          : q
      )
    );
  }

  function handleAddQuestion() {
    setQuestions((prev) => [...prev, { priority: "medium", question: "" }]);
  }

  function handleRemoveQuestion(idx: number) {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleCopy(key: string, content: string) {
    await navigator.clipboard.writeText(content);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  const groupedItems = useMemo(() => {
    if (!analysis) return { confirmed: [], unclear: [], missing: [] };
    return {
      confirmed: analysis.items.filter((i) => i.status === "confirmed"),
      unclear: analysis.items.filter((i) => i.status === "unclear"),
      missing: analysis.items.filter((i) => i.status === "missing"),
    };
  }, [analysis]);

  return (
    <div className="relative isolate min-h-screen overflow-x-hidden bg-[#050912] text-white">
      {/* Moving sky-blue smoke background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          className="smoke-drift-1 absolute -left-[12%] -top-[18%] h-[42rem] w-[42rem] rounded-full opacity-[0.18] blur-[110px]"
          style={{
            background:
              "radial-gradient(circle, #38BDF8 0%, rgba(56,189,248,0) 70%)",
          }}
        />
        <div
          className="smoke-drift-2 absolute -right-[10%] top-[8%] h-[46rem] w-[46rem] rounded-full opacity-[0.16] blur-[125px]"
          style={{
            background:
              "radial-gradient(circle, #64CEFB 0%, rgba(100,206,251,0) 70%)",
          }}
        />
        <div
          className="smoke-drift-3 absolute -bottom-[20%] left-[18%] h-[48rem] w-[52rem] rounded-full opacity-[0.20] blur-[130px]"
          style={{
            background:
              "radial-gradient(circle, #0EA5E9 0%, rgba(14,165,233,0) 72%)",
          }}
        />
        <div
          className="smoke-drift-4 absolute bottom-[12%] right-[16%] h-[34rem] w-[38rem] rounded-full opacity-[0.12] blur-[95px]"
          style={{
            background:
              "radial-gradient(circle, #38BDF8 0%, rgba(100,206,251,0.18) 38%, rgba(14,165,233,0) 72%)",
          }}
        />
      </div>

      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/45 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-4">
            <BrandMark href="/" />
            <span
              aria-hidden="true"
              className="hidden h-5 w-px bg-white/15 sm:inline-block"
            />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-[#64CEFB]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3.5 py-1.5 text-xs font-medium text-white/85 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/[0.09] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Workspace
          </button>
        </div>

        <div className="border-t border-white/10 bg-slate-950/45 px-4 py-2 text-center text-xs text-amber-200 backdrop-blur-xl">
          <strong className="font-semibold text-amber-100">
            Privacy-first:
          </strong>{" "}
          No login and no database. Drafts stay in your browser localStorage.
          Messages are sent to the AI API for analysis — do not paste passwords,
          payment details, or NDA-restricted secrets.
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:py-8">
        {/* Left Column: Input + Ambiguity Radar */}
        <section className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-white/15 bg-slate-900/40 p-5 shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h1 className="text-sm font-semibold tracking-tight text-white">
                1. Paste Client Message
              </h1>
              <span className="font-mono text-xs text-zinc-400">
                {message.length} / 10,000 chars
              </span>
            </div>

            <div className="mb-3.5 flex flex-wrap gap-2">
              {SAMPLE_REQUESTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    setMessage(sample.message);
                    setError(null);
                  }}
                  className="rounded-full border border-white/15 bg-black/35 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur-md transition-colors hover:border-[#64CEFB]/50 hover:bg-[#64CEFB]/10 hover:text-[#64CEFB]"
                >
                  Load: {sample.label}
                </button>
              ))}
            </div>

            <textarea
              rows={8}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder='Paste a raw WhatsApp, email, or DM message here (e.g., "Make me a modern website ASAP...")'
              className="w-full rounded-xl border border-white/15 bg-black/35 p-3.5 text-sm leading-relaxed text-white placeholder:text-zinc-500 backdrop-blur-md transition-colors focus:border-[#64CEFB]/70 focus:outline-none focus:ring-1 focus:ring-[#64CEFB]/40"
            />

            {error && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-400/25 bg-rose-500/[0.08] p-3 text-xs text-rose-200 backdrop-blur-md">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            <AnalyzeGlassButton
              onClick={handleAnalyze}
              disabled={loading}
              isLoading={loading}
              className="mt-4"
            />
          </div>

          {analysis && (
            <div className="rounded-2xl border border-white/15 bg-slate-900/40 p-5 shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold tracking-tight text-white">
                  Original Wording (Ambiguity Radar)
                </h2>
                <span className="rounded-full border border-amber-400/25 bg-amber-500/[0.08] px-2.5 py-0.5 text-xs font-semibold text-amber-300 backdrop-blur-md">
                  {analysis.vagueTerms.length} vague terms
                </span>
              </div>

              <div className="rounded-xl border border-white/15 bg-black/35 p-3.5 backdrop-blur-md">
                <HighlightedMessage
                  text={message}
                  vagueTerms={analysis.vagueTerms}
                />
              </div>

              {analysis.vagueTerms.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {analysis.vagueTerms.map((term, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg border border-amber-400/25 bg-amber-500/[0.08] px-3 py-2 text-xs leading-relaxed text-amber-200 backdrop-blur-md"
                    >
                      <span className="font-semibold text-amber-100">
                        &ldquo;{term.phrase}&rdquo;
                      </span>
                      {" — "}
                      {term.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        {/* Right Column: 3 Buckets + Editable Outputs */}
        <section className="space-y-6 lg:col-span-7">
          {!analysis ? (
            <div className="flex h-full min-h-[400px] flex-col items-center justify-center rounded-2xl border border-white/15 bg-slate-900/40 p-8 text-center shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-black/35 backdrop-blur-md">
                <FileText className="h-7 w-7 text-[#64CEFB]/80" />
              </div>
              <h2 className="text-base font-semibold tracking-tight text-white">
                No brief analyzed yet
              </h2>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-zinc-400">
                Load one of the built-in samples on the left or paste a real
                client message, then click{" "}
                <strong className="text-white">Analyze Brief</strong> to see
                Quote-Lock™ verification in action.
              </p>
            </div>
          ) : (
            <>
              {/* 3-Bucket Evidence Extraction */}
              <div className="space-y-4">
                {/* Confirmed */}
                <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.08] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md">
                  <div className="mb-3 flex items-center gap-2 text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    <h2 className="text-sm font-bold tracking-tight">
                      Confirmed ({groupedItems.confirmed.length})
                    </h2>
                  </div>
                  <div className="space-y-2.5">
                    {groupedItems.confirmed.length === 0 && (
                      <p className="text-xs text-zinc-400">
                        No explicitly confirmed items found.
                      </p>
                    )}
                    {groupedItems.confirmed.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.08] p-3.5 backdrop-blur-md"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-white">
                            {item.summary}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                            <ShieldCheck className="h-3 w-3" />
                            Quote-Lock Verified
                          </span>
                        </div>
                        {item.quote && (
                          <p className="mt-1.5 text-xs italic text-emerald-100/90">
                            Verbatim: &ldquo;{item.quote}&rdquo;
                          </p>
                        )}
                        <p className="mt-1 text-xs leading-relaxed text-white/75">
                          {item.note}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Unclear */}
                <div className="rounded-2xl border border-amber-400/25 bg-amber-500/[0.08] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md">
                  <div className="mb-3 flex items-center gap-2 text-amber-300">
                    <AlertTriangle className="h-4 w-4" />
                    <h2 className="text-sm font-bold tracking-tight">
                      Unclear / Needs Clarification (
                      {groupedItems.unclear.length})
                    </h2>
                  </div>
                  <div className="space-y-2.5">
                    {groupedItems.unclear.length === 0 && (
                      <p className="text-xs text-zinc-400">
                        No unclear items detected.
                      </p>
                    )}
                    {groupedItems.unclear.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-amber-400/25 bg-amber-500/[0.08] p-3.5 backdrop-blur-md"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-white">
                            {item.summary}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              item.quoteVerified
                                ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                                : "border-rose-500/30 bg-rose-500/15 text-rose-300"
                            }`}
                          >
                            {item.quoteVerified ? (
                              <>
                                <ShieldCheck className="h-3 w-3" />
                                Quote-Lock Verified
                              </>
                            ) : (
                              <>
                                <ShieldAlert className="h-3 w-3" />
                                Manual Review Needed
                              </>
                            )}
                          </span>
                        </div>
                        {item.quote && (
                          <p className="mt-1.5 text-xs italic text-amber-100/90">
                            Verbatim: &ldquo;{item.quote}&rdquo;
                          </p>
                        )}
                        <p className="mt-1 text-xs leading-relaxed text-white/75">
                          {item.note}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Missing */}
                <div className="rounded-2xl border border-rose-400/25 bg-rose-500/[0.08] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md">
                  <div className="mb-3 flex items-center gap-2 text-rose-300">
                    <HelpCircle className="h-4 w-4" />
                    <h2 className="text-sm font-bold tracking-tight">
                      Missing Decisions ({groupedItems.missing.length})
                    </h2>
                  </div>
                  <div className="space-y-2.5">
                    {groupedItems.missing.length === 0 && (
                      <p className="text-xs text-zinc-400">
                        No missing items flagged.
                      </p>
                    )}
                    {groupedItems.missing.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-rose-400/25 bg-rose-500/[0.08] p-3.5 backdrop-blur-md"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-white">
                            {item.summary}
                          </span>
                          <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
                            Not Stated
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-white/75">
                          {item.note}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Editable Draft Brief & Checklist */}
              <div className="rounded-2xl border border-white/15 bg-slate-900/40 p-5 shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold tracking-tight text-white">
                    Editable Draft Brief (Confirmed Facts Only)
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleCopy("brief", briefText)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3.5 py-1.5 text-xs font-medium text-white/85 backdrop-blur-md transition-colors hover:border-[#64CEFB]/50 hover:bg-[#64CEFB]/10 hover:text-[#64CEFB]"
                  >
                    {copiedKey === "brief" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Full Brief
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={7}
                  value={briefText}
                  onChange={(e) => setBriefText(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/35 p-3.5 font-mono text-xs leading-relaxed text-white/90 backdrop-blur-md transition-colors focus:border-[#64CEFB]/70 focus:outline-none focus:ring-1 focus:ring-[#64CEFB]/40"
                />

                <div className="mt-5 mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold tracking-tight text-white">
                    Editable Deliverables Checklist
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleCopy("checklist", checklistText)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3.5 py-1.5 text-xs font-medium text-white/85 backdrop-blur-md transition-colors hover:border-[#64CEFB]/50 hover:bg-[#64CEFB]/10 hover:text-[#64CEFB]"
                  >
                    {copiedKey === "checklist" ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Checklist
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={checklistText}
                  onChange={(e) => setChecklistText(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/35 p-3.5 font-mono text-xs leading-relaxed text-white/90 backdrop-blur-md transition-colors focus:border-[#64CEFB]/70 focus:outline-none focus:ring-1 focus:ring-[#64CEFB]/40"
                />
              </div>

              {/* Editable Prioritized Client Questions */}
              <div className="rounded-2xl border border-white/15 bg-slate-900/40 p-5 shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold tracking-tight text-white">
                    Prioritized Client Questions (Editable)
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAddQuestion}
                      className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/35 px-3 py-1.5 text-xs font-medium text-white/85 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/[0.09] hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Question
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy("questions", formatQuestionsForCopy(questions))
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#64CEFB] px-3.5 py-1.5 text-xs font-semibold text-black transition-colors hover:bg-white"
                    >
                      {copiedKey === "questions" ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-black" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy Client Questions
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {questions.length === 0 ? (
                  <p className="text-xs text-zinc-400">
                    No client questions yet. Click &ldquo;Add Question&rdquo; to
                    create one.
                  </p>
                ) : (
                  <ol className="space-y-2.5">
                    {questions.map((q, idx) => {
                      const badgeStyle =
                        q.priority === "high"
                          ? "border-rose-500/35 bg-rose-500/15 text-rose-300"
                          : q.priority === "medium"
                            ? "border-amber-500/35 bg-amber-500/15 text-amber-300"
                            : "border-white/20 bg-white/[0.06] text-zinc-300";

                      return (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 rounded-xl border border-white/15 bg-black/35 p-3 backdrop-blur-md"
                        >
                          <select
                            aria-label={`Priority for question ${idx + 1}`}
                            value={q.priority}
                            onChange={(e) =>
                              handleQuestionChange(
                                idx,
                                "priority",
                                e.target.value
                              )
                            }
                            className={`mt-0.5 shrink-0 rounded-lg border px-2 py-1 text-[11px] font-bold uppercase focus:border-[#64CEFB]/70 focus:outline-none ${badgeStyle}`}
                          >
                            <option
                              value="high"
                              className="bg-zinc-950 text-rose-300"
                            >
                              HIGH
                            </option>
                            <option
                              value="medium"
                              className="bg-zinc-950 text-amber-300"
                            >
                              MEDIUM
                            </option>
                            <option
                              value="low"
                              className="bg-zinc-950 text-zinc-300"
                            >
                              LOW
                            </option>
                          </select>

                          <textarea
                            rows={2}
                            value={q.question}
                            onChange={(e) =>
                              handleQuestionChange(
                                idx,
                                "question",
                                e.target.value
                              )
                            }
                            placeholder="Write a clear, jargon-free question for the client..."
                            className="w-full resize-y rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm text-white placeholder:text-zinc-500 transition-colors focus:border-[#64CEFB]/60 focus:bg-black/70 focus:outline-none"
                          />

                          <button
                            type="button"
                            onClick={() => handleRemoveQuestion(idx)}
                            aria-label={`Remove question ${idx + 1}`}
                            className="mt-0.5 shrink-0 rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
