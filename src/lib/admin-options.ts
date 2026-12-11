import "server-only";
import { db } from "@/lib/db";
import { ACTIVITY_LABELS, BOT_KIND_LABELS } from "@/lib/constants";
import type { OptionsMap } from "@/components/admin/entity-form";
import type { SessionUser } from "@/lib/auth/session";

/** Form options; a teacher may attach lectures and games only to their own subjects. */
export async function loadOptions(user: SessionUser): Promise<OptionsMap> {
  const [courses, lectures, cases, bots] = await Promise.all([
    db.select("courses", { order: { column: "position" } }),
    db.select("lectures", { order: { column: "title" } }),
    db.select("case_studies", { order: { column: "title" } }),
    db.select("simulation_bots", { order: { column: "name" } }),
  ]);
  return {
    courses: courses.filter((c) => user.role === "admin" || c.owner_id === user.id).map((c) => ({ value: c.id, label: c.title })),
    lectures: lectures.map((l) => ({ value: l.id, label: `${courses.find((c) => c.id === l.course_id)?.title ?? ""} — ${l.title}` })),
    cases: cases.map((c) => ({ value: c.id, label: c.title })),
    bots: bots.filter((b) => b.kind !== "assistant").map((b) => ({ value: b.id, label: `${b.name} (${BOT_KIND_LABELS[b.kind]})` })),
    activityTypes: Object.entries(ACTIVITY_LABELS).map(([value, label]) => ({ value, label })),
    botKinds: Object.entries(BOT_KIND_LABELS).filter(([k]) => k !== "assistant").map(([value, label]) => ({ value, label })),
  };
}
