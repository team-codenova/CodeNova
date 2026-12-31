import { BriefAnalysis } from "./schema";

function normalizeText(text: string): string {
    return text
        .toLowerCase()
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
        .replace(/\s+/g, " ")
        .trim();
}

const VAGUE_LEXICON: Record<string, string> = {
    modern: "Subjective visual style — ask for 1–2 reference websites.",
    simple: "Unclear technical scope — define exact features needed.",
    asap: "No concrete deadline — confirm an exact target launch date.",
    clean: "Subjective design preference — needs visual examples.",
    reasonable: "Undefined budget — ask for a numeric budget range.",
    soon: "Vague timeline — confirm exact milestone dates.",
    "user-friendly": "Broad UX expectation — clarify key user flows.",
    urgently: "Unclear deadline — ask for a specific date.",
};

export function runQuoteLockAndRadar(
    rawMessage: string,
    data: BriefAnalysis
): BriefAnalysis {
    const normalizedSource = normalizeText(rawMessage);

    // 1. Deterministic Quote-Lock Verification
    const verifiedItems = data.items.map((item) => {
        if (item.status === "missing") {
            return {
                ...item,
                quote: null,
                quoteVerified: true,
            };
        }

        const normalizedQuote = item.quote ? normalizeText(item.quote) : "";
        const isExactMatch =
            normalizedQuote.length > 0 && normalizedSource.includes(normalizedQuote);

        if (!isExactMatch) {
            return {
                ...item,
                status: "unclear" as const,
                quoteVerified: false,
                note: `Quote-Lock Flag: Verbatim quote not found in original message — verify manually. ${item.note}`,
            };
        }

        return {
            ...item,
            quoteVerified: true,
        };
    });

    // 2. Hybrid Ambiguity Radar (Regex Lexicon + LLM Merge)
    const existingPhrases = new Set(
        data.vagueTerms.map((v) => v.phrase.toLowerCase().trim())
    );
    const mergedVagueTerms = [...data.vagueTerms];

    for (const [word, reason] of Object.entries(VAGUE_LEXICON)) {
        const regex = new RegExp(`\\b${word}\\b`, "i");
        if (regex.test(rawMessage) && !existingPhrases.has(word)) {
            mergedVagueTerms.push({ phrase: word, reason });
            existingPhrases.add(word);
        }
    }

    return {
        items: verifiedItems,
        vagueTerms: mergedVagueTerms,
        clientQuestions: data.clientQuestions,
    };
}