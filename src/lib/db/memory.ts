import "server-only";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { TableName } from "@/types/db";
import { buildSeed } from "@/data/seed";
import { KEYED_TABLES, UPDATED_AT_TABLES, type DataAdapter, type NewRow, type Row, type SelectOptions, type Where } from "./types";

/**
 * File-backed in-memory store used in DEMO mode (when Supabase is not configured).
 * Data lives in `.data/demo-db.json` and is seeded on first launch.
 */
type Store = Record<string, Record<string, unknown>[]>;

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "demo-db.json");

const g = globalThis as unknown as { __tlStore?: Store };

function load(): Store {
  if (g.__tlStore) return g.__tlStore;
  try {
    if (fs.existsSync(DB_FILE)) {
      g.__tlStore = JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as Store;
      return g.__tlStore;
    }
  } catch (err) {
    console.error("[demo-db] Failed to read store, reseeding", err);
  }
  g.__tlStore = buildSeed() as unknown as Store;
  persist();
  return g.__tlStore;
}

function persist() {
  if (!g.__tlStore) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(g.__tlStore));
  fs.renameSync(tmp, DB_FILE);
}

function table(name: string): Record<string, unknown>[] {
  const s = load();
  if (!s[name]) s[name] = [];
  return s[name];
}

export function matches(row: Record<string, unknown>, where?: Where): boolean {
  if (!where) return true;
  return Object.entries(where).every(([k, v]) => {
    if (v === undefined) return true;
    if (Array.isArray(v)) return v.includes(row[k] as never);
    if (v === null) return row[k] === null || row[k] === undefined;
    return row[k] === v;
  });
}

function clone<T>(v: T): T {
  return structuredClone(v);
}

export const memoryAdapter: DataAdapter = {
  async select<T extends TableName>(name: T, opts: SelectOptions = {}) {
    let rows = table(name).filter((r) => matches(r, opts.where));
    if (opts.order) {
      const { column, ascending = true } = opts.order;
      rows = [...rows].sort((a, b) => {
        const av = a[column] as string | number;
        const bv = b[column] as string | number;
        if (av === bv) return 0;
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
        return (av < bv ? -1 : 1) * (ascending ? 1 : -1);
      });
    }
    if (opts.limit) rows = rows.slice(0, opts.limit);
    return clone(rows) as unknown as Row<T>[];
  },
  async findOne<T extends TableName>(name: T, where: Where) {
    const row = table(name).find((r) => matches(r, where));
    return row ? (clone(row) as unknown as Row<T>) : null;
  },
  async insert<T extends TableName>(name: T, input: NewRow<T> | NewRow<T>[]) {
    const list = Array.isArray(input) ? input : [input];
    const now = new Date().toISOString();
    const t = table(name);
    const inserted = list.map((r) => {
      const row: Record<string, unknown> = { ...(r as Record<string, unknown>) };
      if (!KEYED_TABLES.includes(name)) {
        row.id ??= randomUUID();
        row.created_at ??= now;
        if (t.some((x) => x.id === row.id)) throw new Error(`duplicate key ${name}.id`);
      } else if (t.some((x) => x.key === row.key)) {
        throw new Error(`duplicate key ${name}.key`);
      }
      if (UPDATED_AT_TABLES.includes(name)) row.updated_at ??= now;
      t.push(row);
      return clone(row);
    });
    persist();
    return inserted as unknown as Row<T>[];
  },
  async update<T extends TableName>(name: T, where: Where, patch: NewRow<T>) {
    const now = new Date().toISOString();
    const out: Record<string, unknown>[] = [];
    for (const row of table(name)) {
      if (!matches(row, where)) continue;
      Object.assign(row, patch);
      if (UPDATED_AT_TABLES.includes(name)) row.updated_at = now;
      out.push(clone(row));
    }
    persist();
    return out as unknown as Row<T>[];
  },
  async remove<T extends TableName>(name: T, where: Where) {
    const s = load();
    s[name] = table(name).filter((r) => !matches(r, where));
    persist();
  },
  async count<T extends TableName>(name: T, where?: Where) {
    return table(name).filter((r) => matches(r, where)).length;
  },
};

/** Demo-only credential table (not part of the Supabase schema; Supabase Auth handles this there). */
export interface DemoCredential {
  id: string;
  email: string;
  password_hash: string;
}

export function demoCredentials(): DemoCredential[] {
  return table("demo_credentials") as unknown as DemoCredential[];
}

export function addDemoCredential(c: DemoCredential) {
  table("demo_credentials").push(c as unknown as Record<string, unknown>);
  persist();
}

export function updateDemoCredential(id: string, password_hash: string) {
  const row = table("demo_credentials").find((r) => r.id === id);
  if (row) row.password_hash = password_hash;
  persist();
}
