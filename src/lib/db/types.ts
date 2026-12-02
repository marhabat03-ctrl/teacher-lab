import type { TableMap, TableName } from "@/types/db";

export type Primitive = string | number | boolean | null;
/** Equality filter. An array value means `IN (...)`. */
export type Where = Record<string, Primitive | Primitive[] | undefined>;

export interface SelectOptions {
  where?: Where;
  order?: { column: string; ascending?: boolean };
  limit?: number;
}

export type Row<T extends TableName> = TableMap[T];
export type NewRow<T extends TableName> = Partial<TableMap[T]>;

export interface DataAdapter {
  select<T extends TableName>(table: T, opts?: SelectOptions): Promise<Row<T>[]>;
  findOne<T extends TableName>(table: T, where: Where): Promise<Row<T> | null>;
  insert<T extends TableName>(table: T, rows: NewRow<T> | NewRow<T>[]): Promise<Row<T>[]>;
  update<T extends TableName>(table: T, where: Where, patch: NewRow<T>): Promise<Row<T>[]>;
  remove<T extends TableName>(table: T, where: Where): Promise<void>;
  count<T extends TableName>(table: T, where?: Where): Promise<number>;
}

/** Tables that use `key` instead of `id` as the primary key and have no created_at. */
export const KEYED_TABLES: TableName[] = ["app_settings"];
/** Tables that carry an updated_at column. */
export const UPDATED_AT_TABLES: TableName[] = [
  "profiles", "courses", "lectures", "assignments", "simulation_bots", "simulation_scenarios",
  "case_studies", "methodology_resources", "heritage_materials", "diagnostics", "classroom_scenarios", "app_settings",
];
