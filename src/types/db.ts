// Database row types. These mirror supabase/migrations/0001_schema.sql.

export type Role = "student" | "teacher" | "admin";
export type ContentStatus = "draft" | "published" | "archived";
export type Difficulty = "easy" | "medium" | "hard";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  group_id: string | null;
  avatar_color: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: Role;
  created_at: string;
}

export interface Group {
  id: string;
  name: string;
  year: number | null;
  teacher_id: string | null;
  created_at: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  color: string;
  position: number;
  owner_id: string | null;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface Enrollment {
  id: string;
  user_id: string;
  course_id: string;
  created_at: string;
}

export interface SelfCheckQuestion {
  question: string;
  options: string[];
  correct: number;
}

export interface KeyTerm {
  term: string;
  definition: string;
}

export interface Lecture {
  id: string;
  course_id: string;
  title: string;
  summary: string;
  objectives: string[];
  content: string; // Markdown subset
  key_terms: KeyTerm[];
  additional_reading: string[];
  video_url: string | null;
  self_check: SelfCheckQuestion[];
  related_case_ids: string[];
  xp_reward: number;
  position: number;
  duration_minutes: number;
  status: ContentStatus;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface LectureAttachment {
  id: string;
  lecture_id: string;
  file_name: string;
  file_path: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

export interface LectureProgress {
  id: string;
  user_id: string;
  lecture_id: string;
  completed_at: string;
}

export type ActivityType =
  | "quiz"
  | "matching"
  | "ordering"
  | "find_mistake"
  | "puzzle"
  | "crossword"
  | "timed_quiz"
  | "lesson_builder"
  | "scenario"
  | "reflection";

export interface Assignment {
  id: string;
  course_id: string | null;
  lecture_id: string | null;
  title: string;
  description: string;
  instructions: string;
  activity_type: ActivityType;
  difficulty: Difficulty;
  xp_reward: number;
  time_limit_seconds: number | null;
  pass_threshold: number; // 0..1
  status: ContentStatus;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

export type QuestionType =
  | "single_choice"
  | "multi_choice"
  | "matching"
  | "ordering"
  | "find_mistake"
  | "fill_blank"
  | "crossword"
  | "lesson_builder"
  | "scenario_choice"
  | "reflection";

export interface AssignmentQuestion {
  id: string;
  assignment_id: string;
  position: number;
  type: QuestionType;
  prompt: string;
  payload: Record<string, unknown>;
  answer: Record<string, unknown>;
  explanation: string;
  points: number;
  created_at: string;
}

export interface AssignmentAttempt {
  id: string;
  assignment_id: string;
  user_id: string;
  status: "in_progress" | "submitted";
  responses: Record<string, unknown>;
  results: QuestionResult[];
  score: number; // 0..100
  passed: boolean;
  xp_awarded: number;
  started_at: string;
  submitted_at: string | null;
  teacher_feedback: string | null;
  created_at: string;
}

export interface QuestionResult {
  question_id: string;
  correct: boolean;
  score: number; // 0..1
  feedback: string;
  solution: string;
}

export interface AssignmentTarget {
  id: string;
  assignment_id: string;
  group_id: string;
  due_date: string | null;
  assigned_by: string | null;
  created_at: string;
}

export type BotKind = "parent" | "student" | "colleague" | "administration" | "assistant";

export interface SimulationBot {
  id: string;
  kind: BotKind;
  name: string;
  role_description: string;
  personality: string;
  system_prompt: string;
  avatar_color: string;
  status: ContentStatus;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface EvaluationCriterion {
  key: string;
  label: string;
  description: string;
}

export interface SimulationScenario {
  id: string;
  bot_id: string;
  title: string;
  description: string;
  category: string;
  persona: string; // personality variant label, e.g. "Талапшыл ата-ана"
  persona_traits: string;
  difficulty: Difficulty;
  initial_message: string;
  rules: string;
  max_turns: number;
  criteria: EvaluationCriterion[];
  learning_outcomes: string[];
  feedback_instructions: string;
  status: ContentStatus;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SimulationSession {
  id: string;
  scenario_id: string;
  user_id: string;
  status: "active" | "completed" | "abandoned";
  mode: "ai" | "demo";
  is_preview: boolean;
  turn_count: number;
  resolved: boolean;
  end_reason: "resolved" | "user_ended" | "max_turns" | null;
  started_at: string;
  ended_at: string | null;
}

export interface SimulationMessage {
  id: string;
  session_id: string;
  role: "bot" | "user";
  content: string;
  created_at: string;
}

export interface AlternativeResponse {
  original: string;
  improved: string;
}

export interface SimulationEvaluation {
  id: string;
  session_id: string;
  user_id: string;
  scores: Record<string, number>; // criterion key -> 1..5
  total: number; // 0..100
  summary: string;
  strengths: string[];
  mistakes: string[];
  alternatives: AlternativeResponse[];
  recommendations: string[];
  mode: "ai" | "demo";
  created_at: string;
}

export interface RubricItem {
  criterion: string;
  description: string;
  max_score: number;
}

export interface CaseStudy {
  id: string;
  title: string;
  category: string;
  difficulty: Difficulty;
  situation: string;
  problem: string;
  task: string;
  rubric: RubricItem[];
  suggested_solution: string;
  status: ContentStatus;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CaseAnalysis {
  scores: { criterion: string; score: number; max_score: number; comment: string }[];
  summary: string;
  strengths: string[];
  improvements: string[];
  mode: "ai" | "demo";
}

export interface CaseSubmission {
  id: string;
  case_id: string;
  user_id: string;
  answer: string;
  analysis: CaseAnalysis | null;
  score: number; // 0..100
  teacher_feedback: string | null;
  created_at: string;
}

export interface MethodologyResource {
  id: string;
  title: string;
  category: string;
  description: string;
  content: string;
  grade_level: string;
  tags: string[];
  file_path: string | null;
  file_name: string | null;
  file_size: number | null;
  status: ContentStatus;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResourceFavorite {
  id: string;
  user_id: string;
  resource_id: string;
  created_at: string;
}

export interface HeritageMaterial {
  id: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  pedagogical_use: string;
  age_group: string;
  lecture_ids: string[];
  status: ContentStatus;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface AchievementCriteria {
  type:
    | "xp_total"
    | "assignments_passed"
    | "lectures_completed"
    | "simulations_completed"
    | "simulation_score"
    | "cases_submitted"
    | "streak_days"
    | "diagnostics_completed"
    | "classroom_completed";
  value: number;
}

export interface Achievement {
  id: string;
  code: string;
  title: string;
  description: string;
  icon: string;
  criteria: AchievementCriteria;
  created_at: string;
}

export interface StudentAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  awarded_at: string;
}

export type XpSource =
  | "assignment"
  | "lecture"
  | "simulation"
  | "case"
  | "classroom"
  | "diagnostic"
  | "mission"
  | "manual";

export interface StudentXp {
  id: string;
  user_id: string;
  amount: number;
  source_type: XpSource;
  source_id: string;
  reason: string;
  created_at: string;
}

export type CompetencyKey =
  | "theory"
  | "methodology"
  | "communication"
  | "decision"
  | "ethics"
  | "practice"
  | "reflection";

export interface DiagnosticItem {
  id: string;
  competency: CompetencyKey;
  type: "choice" | "likert" | "open";
  prompt: string;
  options?: string[];
  correct?: number;
  rubric?: string;
}

export type DiagnosticStage = "initial" | "intermediate" | "final";

export interface Diagnostic {
  id: string;
  title: string;
  stage: DiagnosticStage;
  description: string;
  items: DiagnosticItem[];
  status: ContentStatus;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DiagnosticResult {
  id: string;
  diagnostic_id: string;
  user_id: string;
  stage: DiagnosticStage;
  answers: Record<string, unknown>;
  competency_scores: Record<CompetencyKey, number>; // 0..100
  total: number;
  mode: "ai" | "demo" | "auto";
  created_at: string;
}

export interface ClassroomPupil {
  id: string;
  name: string;
  profile: "active" | "shy" | "distracted" | "fast" | "needs_explanation" | "instruction_difficulty";
  note: string;
}

export interface ClassroomScenario {
  id: string;
  title: string;
  subject: string;
  grade: string;
  topic: string;
  description: string;
  suggested_objectives: string[];
  pupils: ClassroomPupil[];
  max_turns: number;
  status: ContentStatus;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClassroomTurn {
  role: "teacher" | "pupil" | "narrator";
  pupil_id?: string;
  content: string;
}

export interface ClassroomFeedback {
  score: number; // 0..100
  summary: string;
  strengths: string[];
  improvements: string[];
  objective_alignment: string;
  mode: "ai" | "demo";
}

export interface ClassroomSession {
  id: string;
  scenario_id: string;
  user_id: string;
  topic: string;
  objectives: string[];
  methods: string[];
  transcript: ClassroomTurn[];
  engagement: Record<string, number>; // pupil id -> 0..100
  status: "active" | "completed";
  mode: "ai" | "demo";
  feedback: ClassroomFeedback | null;
  started_at: string;
  ended_at: string | null;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface AppSetting {
  key: string;
  value: unknown;
  updated_at: string;
}

/** A reflection board: visitors scan its QR code and leave an anonymous comment with an ornament. */
export interface ReflectionBoard {
  id: string;
  code: string;
  title: string;
  prompt: string;
  owner_id: string;
  is_open: boolean;
  created_at: string;
}

export interface ReflectionNote {
  id: string;
  board_id: string;
  ornament: number;
  author_name: string;
  text: string;
  created_at: string;
}

export interface TableMap {
  profiles: Profile;
  user_roles: UserRole;
  groups: Group;
  courses: Course;
  enrollments: Enrollment;
  lectures: Lecture;
  lecture_attachments: LectureAttachment;
  lecture_progress: LectureProgress;
  assignments: Assignment;
  assignment_questions: AssignmentQuestion;
  assignment_attempts: AssignmentAttempt;
  assignment_targets: AssignmentTarget;
  simulation_bots: SimulationBot;
  simulation_scenarios: SimulationScenario;
  simulation_sessions: SimulationSession;
  simulation_messages: SimulationMessage;
  simulation_evaluations: SimulationEvaluation;
  case_studies: CaseStudy;
  case_submissions: CaseSubmission;
  methodology_resources: MethodologyResource;
  resource_favorites: ResourceFavorite;
  heritage_materials: HeritageMaterial;
  achievements: Achievement;
  student_achievements: StudentAchievement;
  student_xp: StudentXp;
  diagnostics: Diagnostic;
  diagnostic_results: DiagnosticResult;
  classroom_scenarios: ClassroomScenario;
  classroom_sessions: ClassroomSession;
  notifications: Notification;
  app_settings: AppSetting;
  reflection_boards: ReflectionBoard;
  reflection_notes: ReflectionNote;
}

export type TableName = keyof TableMap;
