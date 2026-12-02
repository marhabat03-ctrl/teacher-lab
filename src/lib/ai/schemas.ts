import { z } from "zod";

export const simReplySchema = z.object({
  reply: z.string().describe("The character's next chat message, in Kazakh."),
  resolved: z.boolean().describe("True only when a constructive, concrete resolution has been reached."),
  mood: z.enum(["calm", "neutral", "tense", "upset", "satisfied"]),
});
export type SimReply = z.infer<typeof simReplySchema>;

export const simEvaluationSchema = z.object({
  scores: z.array(z.object({ key: z.string(), score: z.number().int().min(1).max(5), justification: z.string() })),
  summary: z.string(),
  strengths: z.array(z.string()),
  mistakes: z.array(z.string()),
  alternatives: z.array(z.object({ original: z.string(), improved: z.string() })),
  recommendations: z.array(z.string()),
});
export type SimEvaluationOutput = z.infer<typeof simEvaluationSchema>;

export const caseAnalysisSchema = z.object({
  scores: z.array(z.object({ criterion: z.string(), score: z.number().int().min(0), comment: z.string() })),
  summary: z.string(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
});
export type CaseAnalysisOutput = z.infer<typeof caseAnalysisSchema>;

export const classroomReactionSchema = z.object({
  narrator: z.string().describe("One short sentence describing the class atmosphere, in Kazakh."),
  reactions: z.array(z.object({ pupil_id: z.string(), content: z.string(), engagement: z.number().int().min(0).max(100) })),
});
export type ClassroomReactionOutput = z.infer<typeof classroomReactionSchema>;

export const classroomFeedbackSchema = z.object({
  score: z.number().int().min(0).max(100),
  summary: z.string(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  objective_alignment: z.string(),
});
export type ClassroomFeedbackOutput = z.infer<typeof classroomFeedbackSchema>;

export const openScoresSchema = z.object({
  items: z.array(z.object({ id: z.string(), score: z.number().int().min(0).max(4), comment: z.string() })),
});
export type OpenScoresOutput = z.infer<typeof openScoresSchema>;
