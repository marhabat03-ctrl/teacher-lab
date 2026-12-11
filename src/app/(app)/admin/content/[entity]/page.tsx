import Link from "next/link";
import { notFound } from "next/navigation";
import { Copy, Eye, FileText, Pencil, Plus } from "lucide-react";
import { SubmitButton } from "@/components/ui/client";
import { duplicateAssignment, duplicateLecture } from "@/lib/actions/admin";
import { PageHeader, EmptyState, Notice } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireRole, canManage } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { ENTITIES } from "@/lib/content/entities";
import { STATUS_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { ContentStatus } from "@/types/db";

export default async function ContentList({ params, searchParams }: { params: Promise<{ entity: string }>; searchParams: Promise<{ status?: string; deleted?: string; archived?: string }> }) {
  const user = await requireRole("teacher", "admin");
  const { entity } = await params;
  const { status, deleted, archived } = await searchParams;
  const def = ENTITIES[entity];
  if (!def) notFound();
  const [rows, profiles] = await Promise.all([db.select(def.table, { order: { column: "updated_at", ascending: false } }), db.select("profiles")]);
  const items = (rows as unknown as Record<string, unknown>[]).filter((r) => !status || r.status === status);
  const tone = (s: string) => (s === "published" ? "green" : s === "draft" ? "gold" : "neutral") as "green";

  return (
    <div>
      <PageHeader title={def.plural} description="Мазмұнды құру, өңдеу, жариялау және мұрағаттау. Оқытушылар өз мазмұнын, әкімші барлығын басқарады."
        actions={<LinkButton href={`${def.path}/new`}><Plus className="h-4 w-4" /> Жаңа {def.label.toLowerCase()}</LinkButton>} />
      {deleted && <Notice tone="success" className="mb-4">Жазба жойылды.</Notice>}
      {archived && <Notice tone="warning" className="mb-4">Жазбаға байланысты студент нәтижелері бар болғандықтан, ол жойылмай мұрағатталды.</Notice>}
      <div className="mb-4 flex flex-wrap gap-2">
        {[undefined, "published", "draft", "archived"].map((s) => (
          <Link key={s ?? "all"} href={s ? `${def.path}?status=${s}` : def.path} className={`chip ${status === s ? "chip-active" : "chip-idle"}`}>{s ? STATUS_LABELS[s as ContentStatus] : "Барлығы"} ({(rows as unknown as Record<string, unknown>[]).filter((r) => !s || r.status === s).length})</Link>
        ))}
      </div>
      {items.length === 0 ? <EmptyState icon={FileText} title="Жазбалар жоқ" description="Жаңа жазба құрып бастаңыз." /> : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[13.5px]">
              <thead className="border-b border-line bg-ivory-50 text-[10.5px] uppercase tracking-eyebrow text-ink-muted">
                <tr><th className="px-5 py-3 font-semibold">Атауы</th><th className="px-3 py-3 font-semibold">Күйі</th><th className="px-3 py-3 font-semibold">Автор</th><th className="px-3 py-3 font-semibold">Жаңартылды</th><th className="px-5 py-3" /></tr>
              </thead>
              <tbody className="divide-y divide-line-soft [&>tr]:transition-colors [&>tr:hover]:bg-ivory-50/70">
                {items.map((r) => {
                  const owner = r[def.ownerField] as string | null;
                  const editable = canManage(user, owner);
                  return (
                    <tr key={String(r.id)} className="hover:bg-canvas/40">
                      <td className="max-w-[380px] px-5 py-3 font-semibold"><span className="line-clamp-1">{String(r[def.titleField])}</span></td>
                      <td className="px-3 py-3"><Badge tone={tone(String(r.status))}>{STATUS_LABELS[r.status as ContentStatus]}</Badge></td>
                      <td className="px-3 py-3 text-ink-muted">{profiles.find((p) => p.id === owner)?.full_name ?? "—"}</td>
                      <td className="px-3 py-3 text-ink-muted">{formatDate(String(r.updated_at))}</td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1.5">
                          {def.publicPath && r.status === "published" && <Link href={def.publicPath(String(r.id))} className="rounded-lg p-2 text-ink-muted hover:bg-canvas" aria-label="Қарау"><Eye className="h-4 w-4" /></Link>}
                          {(entity === "assignments" || entity === "lectures") && (r.status === "published" || editable) && (
                            <form action={entity === "lectures" ? duplicateLecture : duplicateAssignment}>
                              <input type="hidden" name="id" value={String(r.id)} />
                              <SubmitButton size="sm" variant="ghost" className="text-[12.5px]" title={entity === "lectures" ? "Лекцияның өз көшірмесін өз пәніңізге жасап, оны өңдеу" : "Ойынның өз көшірмесін жасап, оны өңдеу"}><Copy className="h-3.5 w-3.5" /> Шаблон ретінде алу</SubmitButton>
                            </form>
                          )}
                          {editable ? <Link href={`${def.path}/${r.id}`} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold text-brand hover:bg-forest-50"><Pencil className="h-3.5 w-3.5" /> Өңдеу</Link> : <span className="px-2.5 py-1.5 text-[12px] text-ink-muted">Тек оқу</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
