import "server-only";
import { isSupabaseConfigured } from "@/lib/env";
import type { DataAdapter } from "./types";
import { memoryAdapter } from "./memory";
import { supabaseAdapter } from "./supabase";

export const db: DataAdapter = new Proxy({} as DataAdapter, {
  get(_t, prop: keyof DataAdapter) {
    const impl = isSupabaseConfigured() ? supabaseAdapter : memoryAdapter;
    return impl[prop];
  },
});

export type { Where, SelectOptions } from "./types";
