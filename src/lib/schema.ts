import { z } from "zod";

export const ExtractedItemSchema = z.object({
    id: z.string(),
    category: z.enum([
        "deliverable",
        "feature",
        "constraint",
        "date",
        "responsibility",
    ]),
    status: z.enum(["confirmed", "unclear", "missing"]),
    summary: z.string(),
    quote: z.string().nullable(),
    quoteVerified: z.boolean().optional().default(false),
    note: z.string(),
});

export const VagueTermSchema = z.object({
    phrase: z.string(),
    reason: z.string(),
});

export const ClientQuestionSchema = z.object({
    priority: z.enum(["high", "medium", "low"]),
    question: z.string(),
});

export const BriefAnalysisSchema = z.object({
    items: z.array(ExtractedItemSchema),
    vagueTerms: z.array(VagueTermSchema),
    clientQuestions: z.array(ClientQuestionSchema),
});

export type ExtractedItem = z.infer<typeof ExtractedItemSchema>;
export type VagueTerm = z.infer<typeof VagueTermSchema>;
export type ClientQuestion = z.infer<typeof ClientQuestionSchema>;
export type BriefAnalysis = z.infer<typeof BriefAnalysisSchema>;