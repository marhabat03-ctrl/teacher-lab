import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { isSupabaseConfigured } from "@/lib/env";
import { getAuthClient } from "@/lib/supabase/server";
import type { Role } from "@/types/db";
import { DEMO_SESSION_COOKIE, readSessionToken } from "./token";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  groupId: string | null;
  avatarColor: string | null;
}

const ROLE_RANK: Record<Role, number> = { student: 0, teacher: 1, admin: 2 };

export async function resolveRole(userId: string): Promise<Role> {
  const roles = await db.select("user_roles", { where: { user_id: userId } });
  if (!roles.length) return "student";
  return roles.map((r) => r.role).sort((a, b) => ROLE_RANK[b] - ROLE_RANK[a])[0];
}

async function currentUserId(): Promise<string | null> {
  if (isSupabaseConfigured()) {
    const supabase = await getAuthClient();
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
  }
  const store = await cookies();
  return readSessionToken(store.get(DEMO_SESSION_COOKIE)?.value);
}

/** Returns the signed-in user, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const id = await currentUserId();
  if (!id) return null;
  const profile = await db.findOne("profiles", { id });
  if (!profile) return null;
  return {
    id,
    email: profile.email,
    fullName: profile.full_name,
    role: await resolveRole(id),
    groupId: profile.group_id,
    avatarColor: profile.avatar_color,
  };
});
