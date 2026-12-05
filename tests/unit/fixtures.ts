import type { EvalRecord } from "@/features/analytics/types";
import type { ModelEvaluation } from "@/features/evaluation/schema";

export function rec(partial: Partial<EvalRecord> & { answerId: string; createdAt: string }): EvalRecord {
  return {
    questionId: "home-d",
    questionType: "description",
    mode: "practice",
    retryOf: null,
    durationSec: 60,
    total: 60,
    scores: { fluency: 12, grammar: 12, vocabulary: 9, coherence: 12, content_development: 15 },
    weaknesses: [],
    ...partial,
  };
}

export function modelEval(over: Partial<ModelEvaluation> = {}): ModelEvaluation {
  return {
    scores: { fluency: 14, grammar: 13, vocabulary: 10, coherence: 15, content_development: 18 },
    score_rationale: { fluency: "-", grammar: "-", vocabulary: "-", coherence: "-", content_development: "-" },
    relevance: { on_topic: true, comment: "-" },
    tense_analysis: { expected_tense: "past", past_tense_errors: 2, present_tense_errors: 0, comment: "-" },
    lexical_analysis: { repeated_expressions: [], diversity_comment: "-" },
    filler_analysis: { fillers: [], comment: "-" },
    flow_analysis: "-",
    detail_analysis: "-",
    strengths: ["a"],
    weaknesses: [{ tag: "past_tense", severity: "medium", evidence: "I go there", description: "-" }],
    grammar_corrections: [],
    natural_expressions: [],
    content_improvements: [],
    ih_gap: [],
    improved_answer: "x",
    retry_missions: [],
    confidence: { level: "high", reason: "-" },
    ...over,
  };
}
