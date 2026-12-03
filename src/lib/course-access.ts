import "server-only";
import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/auth/session";
import type { Course } from "@/types/db";

/**
 * Who sees which subject (course):
 * - shared courses (no owner — the built-in ones and those an administrator
 *   shares) are visible to everyone;
 * - a teacher's own course is visible to that teacher and to the students of
 *   the groups that teacher leads;
 * - administrators see everything.
 * Lectures and games inherit the visibility of their course.
 */
export async function courseVisibility(user: SessionUser): Promise<(c: Pick<Course, "id" | "owner_id">) => boolean> {
  if (user.role === "admin") return () => true;
  let teacherId: string | null = null;
  if (user.role === "teacher") teacherId = user.id;
  else if (user.groupId) teacherId = (await db.findOne("groups", { id: user.groupId }))?.teacher_id ?? null;
  return (c) => !c.owner_id || (teacherId !== null && c.owner_id === teacherId);
}

/** Ids of the courses this user may see (all statuses — callers filter by status). */
export async function visibleCourseIds(user: SessionUser): Promise<Set<string>> {
  const [visible, courses] = await Promise.all([courseVisibility(user), db.select("courses")]);
  return new Set(courses.filter(visible).map((c) => c.id));
}
