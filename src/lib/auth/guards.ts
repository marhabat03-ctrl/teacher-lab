import "server-only";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { Role } from "@/types/db";
import { getCurrentUser, type SessionUser } from "./session";

export class AuthError extends Error {
  constructor(public status: 401 | 403, message: string) {
    super(message);
  }
}

/** For pages: redirects to /login when signed out. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** For pages: redirects to the dashboard when the role is insufficient. */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/dashboard?denied=1");
  return user;
}

/** For API routes / server actions: throws AuthError instead of redirecting. */
export async function assertUser(...roles: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError(401, "Жүйеге кіру қажет.");
  if (roles.length && !roles.includes(user.role)) throw new AuthError(403, "Бұл әрекетке рұқсатыңыз жоқ.");
  return user;
}

export const isStaff = (u: SessionUser) => u.role === "teacher" || u.role === "admin";

/**
 * Teachers manage their own content; administrators manage everything.
 * Shared content without an author (the built-in library) is admin-only, so a
 * self-registered teacher cannot change what every group uses — they can copy
 * it with «Шаблон ретінде алу» instead.
 */
export function canManage(user: SessionUser, authorId: string | null | undefined): boolean {
  if (user.role === "admin") return true;
  if (user.role !== "teacher") return false;
  return !!authorId && authorId === user.id;
}

/** Course-level authorization: owner teacher or admin. */
export async function canManageCourse(user: SessionUser, courseId: string | null): Promise<boolean> {
  if (user.role === "admin") return true;
  if (user.role !== "teacher") return false;
  if (!courseId) return true;
  const course = await db.findOne("courses", { id: courseId });
  return !!course && course.owner_id === user.id;
}

/** Groups visible to a staff member (teachers: groups they lead; admins: all). */
export async function managedGroupIds(user: SessionUser): Promise<string[]> {
  if (user.role === "admin") return (await db.select("groups")).map((g) => g.id);
  if (user.role === "teacher") return (await db.select("groups", { where: { teacher_id: user.id } })).map((g) => g.id);
  return [];
}

/** Student ids a staff member may view. */
export async function managedStudentIds(user: SessionUser): Promise<string[]> {
  const groups = await managedGroupIds(user);
  if (!groups.length) return [];
  const profiles = await db.select("profiles", { where: { group_id: groups } });
  const roles = await db.select("user_roles", { where: { user_id: profiles.map((p) => p.id) } });
  const staff = new Set(roles.filter((r) => r.role !== "student").map((r) => r.user_id));
  return profiles.filter((p) => !staff.has(p.id)).map((p) => p.id);
}
