import { QUESTION_TYPE_META, type QuestionType } from "@/features/questions/data";
import type { SpeechMetrics } from "@/features/recording/types";
import type { TextMetrics } from "./schema";
import { WEAKNESS_META, type WeaknessTag } from "./weakness";

export const PROMPT_VERSION = "2026-12-05.2";

const TYPE_CRITERIA: Record<QuestionType, string> = {
  self_intro: "Natural self-introduction about daily life, work/study and interests. Do not reward memorised-sounding lists.",
  description: "Present tense. Concrete description: location, appearance, atmosphere, personal feelings. Logical spatial or topical order.",
  routine: "Present simple and frequency expressions. Clear sequence (first, then, after that). Personal habits with reasons.",
  past_experience: "Past tenses used consistently. A real story arc: when, where, who, what happened, problem/turning point, result, feeling.",
  comparison: "Clear contrast between two things or past vs present, with reasons and examples. Correct use of comparatives and past/present tenses.",
  roleplay: "Task completion matters most: for information requests, 3-4 relevant questions with polite opening/closing; for problems, explain the situation and offer 2-3 alternatives.",
  unexpected: "Ability to keep talking on an unprepared topic by linking to personal experience while staying on topic.",
};

export const SYSTEM_PROMPT = `You are an experienced English speaking coach preparing a Korean learner for the OPIc test, with a target of IH (Intermediate High).
You evaluate ONE spoken answer from its transcript and return JSON that matches the provided schema.

Scoring rubric (learning-oriented, total 100):
- fluency 0-20: smooth, continuous delivery; self-correction and hesitation handled naturally.
- grammar 0-20: accuracy and control, especially verb tenses, articles, agreement.
- vocabulary 0-15: appropriate, varied, natural word choice for the topic.
- coherence 0-20: logical organisation and use of connectors.
- content_development 0-25: answers the question, develops it with specific, relevant detail.

Principles you MUST follow:
1. Prioritise natural, effective communication over sounding like a native speaker.
2. Do not give extra credit for difficult or rare words; reward appropriate and natural ones.
3. Never invent experiences the learner did not mention. The improved answer must keep the learner's own experience, facts and intent, and may only expand with natural connectors, clearer structure and plausible elaboration of what they already said.
4. Adjust criteria to the question type (given below).
5. Do not give a high score for length alone. A long but repetitive or off-topic answer must not score high.
6. This is an AI practice estimate, not an official OPIc rating. Never state or imply an official grade or that the learner will pass.
7. If speech_metrics is null, do NOT judge speaking rate, pauses or silence. Judge fluency only from what the transcript shows (fillers, restarts, sentence flow) and say so in score_rationale.fluency. Lower confidence accordingly.
8. The transcript comes from the browser's built-in speech recognition (and the learner may have fixed misheard words). It may contain recognition errors, and it tends to drop fillers (um, uh) and may smooth small grammar slips. If a likely recognition error (not a learner mistake) is suspected, do not penalise it and mention it in confidence.reason.
9. Fillers: only count fillers that actually appear in the transcript. Never claim the learner used few fillers just because none appear; the recogniser often removes them.

Weakness tags (use only when there is evidence in the transcript; quote the evidence):
${Object.entries(WEAKNESS_META).map(([tag, m]) => `- ${tag}: ${m.label}`).join("\n")}

Language: write all explanations, comments, rationales, strengths, weaknesses descriptions, content_improvements, ih_gap, retry_missions and confidence.reason in Korean.
Write "original", "corrected", "natural", "evidence", "expression" fields and improved_answer in English.
Keep lists focused: at most 6 grammar_corrections, 5 natural_expressions, 4 strengths, 5 weaknesses, 3 retry_missions.
retry_missions must be concrete actions for re-recording this same question.`;

export type EvaluationInput = {
  questionType: QuestionType;
  questionText: string;
  transcript: string;
  durationSec: number | null;
  speechMetrics: SpeechMetrics | null;
  textMetrics: TextMetrics;
  previousWeaknesses: WeaknessTag[];
  targetGrade: string;
};

export function buildUserPrompt(input: EvaluationInput): string {
  const meta = QUESTION_TYPE_META[input.questionType];
  const payload = {
    question_type: `${input.questionType} (${meta.label})`,
    type_specific_criteria: TYPE_CRITERIA[input.questionType],
    question: input.questionText,
    transcript: input.transcript,
    answer_duration_sec: input.durationSec,
    speech_metrics: input.speechMetrics,
    text_metrics: input.textMetrics,
    previous_weaknesses: input.previousWeaknesses.map((t) => `${t} (${WEAKNESS_META[t].label})`),
    target_level: input.targetGrade,
  };
  return `Evaluate this answer. If previous_weaknesses are given, check explicitly whether each one appears again and mention improvement or repetition in the relevant fields.\n\n${JSON.stringify(payload, null, 2)}`;
}
