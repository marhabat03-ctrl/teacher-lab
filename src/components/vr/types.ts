/** Types shared by the React shell and the lazily-loaded 3D engine (no three.js import here). */

export type ZoneId = "yard" | "corridor" | "classroom";

export const ZONE_LABELS: Record<ZoneId, string> = {
  yard: "Мектеп ауласы",
  corridor: "Мектеп дәлізі",
  classroom: "1 «А» сынып",
};

export interface DialogChoiceView { id: string; text: string }

export interface DialogView {
  speaker: string;
  stepIndex: number;
  stepCount: number;
  /** The pupil's line for this step. */
  line: string;
  /** Options while waiting for the teacher's answer. */
  choices: DialogChoiceView[] | null;
  /** After an answer: pupil reaction + pedagogical comment. */
  answer: { text: string; reaction: string; feedback: string; quality: "good" | "ok" | "bad" } | null;
  /** Final screen. */
  result: { saving: boolean; total?: number; xp?: number; sessionId?: string; error?: string } | null;
}

export type QualityTier = "high" | "medium" | "low";

export const QUALITY_LABELS: Record<QualityTier, string> = { high: "Жоғары", medium: "Орташа", low: "Төмен" };

export interface EngineStats { fps: number; calls: number; tris: number; tier: QualityTier }

export interface EngineCallbacks {
  onProgress(value: number, label: string): void;
  onZone(zone: ZoneId): void;
  onHint(text: string | null): void;
  onDialog(view: DialogView | null): void;
  onXrChange(inXr: boolean): void;
  onStats(stats: EngineStats): void;
  saveResult(choices: string[]): Promise<{ ok: boolean; error?: string; total?: number; xp?: number; sessionId?: string }>;
}

export interface EngineHandle {
  /** Must be called directly from a click handler (user activation). */
  enterVR(): Promise<void>;
  exitVR(): void;
  dispose(): void;
  choose(choiceId: string): void;
  next(): void;
  closeDialog(): void;
  restartScenario(): void;
  /** Mobile joystick: x = strafe, y = forward, each -1..1. */
  setMove(x: number, y: number): void;
  /** Act on the object in the centre of the view (keyboard E / mobile button). */
  interact(): void;
  setMuted(muted: boolean): void;
  /** Rendering quality: high = shadows 2048 + ambient occlusion, medium = shadows 1024, low = no shadows. */
  setQuality(tier: QualityTier): void;
  getQuality(): QualityTier;
}
