import "server-only";
import type { TableName } from "@/types/db";
import { getServiceClient } from "@/lib/supabase/server";
import { type DataAdapter, type NewRow, type Row, type SelectOptions, type Where } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
function applyWhere(q: any, where?: Where) {
  if (!where) return q;
  for (const [k, v] of Object.entries(where)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) q = v.length ? q.in(k, v) : q.in(k, ["00000000-0000-0000-0000-000000000000"]);
    else if (v === null) q = q.is(k, null);
    else q = q.eq(k, v);
  }
  return q;
}

function check<T>(res: { data: T; error: { message: string } | null }, op: string): T {
  if (res.error) throw new Error(`[supabase] ${op}: ${res.error.message}`);
  return res.data;
}

/**
 * Supabase adapter. Uses the service-role client on the server only; every call site
 * performs explicit authorization (see lib/auth/guards.ts). RLS policies in the migration
 * additionally protect any direct client access with the anon key.
 */
export const supabaseAdapter: DataAdapter = {
  async select<T extends TableName>(table: T, opts: SelectOptions = {}) {
    let q: any = getServiceClient().from(table).select("*");
    q = applyWhere(q, opts.where);
    if (opts.order) q = q.order(opts.order.column, { ascending: opts.order.ascending ?? true });
    if (opts.limit) q = q.limit(opts.limit);
    return (check(await q, `select ${table}`) ?? []) as Row<T>[];
  },
  async findOne<T extends TableName>(table: T, where: Where) {
    let q: any = getServiceClient().from(table).select("*");
    q = applyWhere(q, where).limit(1);
    const data = check(await q, `findOne ${table}`) as Row<T>[];
    return data?.[0] ?? null;
  },
  async insert<T extends TableName>(table: T, rows: NewRow<T> | NewRow<T>[]) {
    const q: any = getServiceClient().from(table).insert(rows as any).select("*");
    return check(await q, `insert ${table}`) as Row<T>[];
  },
  async update<T extends TableName>(table: T, where: Where, patch: NewRow<T>) {
    // updated_at is maintained by a trigger in Postgres.
    const body: Record<string, unknown> = { ...(patch as Record<string, unknown>) };
    let q: any = getServiceClient().from(table).update(body).select("*");
    q = applyWhere(q, where);
    return check(await q, `update ${table}`) as Row<T>[];
  },
  async remove<T extends TableName>(table: T, where: Where) {
    let q: any = getServiceClient().from(table).delete();
    q = applyWhere(q, where);
    check(await q, `delete ${table}`);
  },
  async count<T extends TableName>(table: T, where?: Where) {
    let q: any = getServiceClient().from(table).select("*", { count: "exact", head: true });
    q = applyWhere(q, where);
    const res = await q;
    if (res.error) throw new Error(`[supabase] count ${table}: ${res.error.message}`);
    return res.count ?? 0;
  },
};
