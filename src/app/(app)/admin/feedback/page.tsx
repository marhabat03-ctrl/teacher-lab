import type { Metadata } from "next";
import { Inbox } from "lucide-react";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { ReplyForm } from "@/components/feedback/feedback-forms";
import { requireRole } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { markFeedbackRead } from "@/lib/actions/feedback";
import { parseFeedbackLink } from "@/lib/feedback";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Кері байланыс хабарламалары" };

export default async function AdminFeedbackPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const admin = await requireRole("admin");
  const { filter } = await searchParams;
  const all = (await db.select("notifications", { where: { user_id: admin.id }, order: { column: "created_at", ascending: false } }))
    .map((n) => ({ n, meta: parseFeedbackLink(n.link) }))
    .filter((x) => x.meta.isFeedback);
  const list = filter === "new" ? all.filter((x) => !x.n.read_at) : all;
  const unread = all.filter((x) => !x.n.read_at).length;

  return (
    <div className="space-y-6">
      <PageHeader title="Кері байланыс" description="Пайдаланушылардың ұсыныстары, пікірлері мен қате туралы хабарлары. Жауабыңыз «Сайт әкімшілігі» атынан жіберіледі — сіздің атыңыз пайдаланушыларға көрсетілмейді." />
      <div className="flex gap-2">
        <a href="/admin/feedback" className={`chip ${filter !== "new" ? "chip-active" : "chip-idle"}`}>Барлығы ({all.length})</a>
        <a href="/admin/feedback?filter=new" className={`chip ${filter === "new" ? "chip-active" : "chip-idle"}`}>Жаңа ({unread})</a>
      </div>
      {list.length === 0 ? (
        <EmptyState icon={Inbox} title="Хабарлама жоқ" description="Пайдаланушылар мәзірдегі «Кері байланыс» бөлімі арқылы жазған хабарламалар осында көрінеді." />
      ) : (
        <div className="space-y-3">
          {list.map(({ n, meta }) => {
            const [category, ...who] = n.title.split(" · ");
            return (
              <Card key={n.id} className={n.read_at ? "" : "border-gold-200"}>
                <CardBody className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="gold">{category}</Badge>
                    <span className="text-[13px] font-semibold">{who.join(" · ")}</span>
                    {!n.read_at && <Badge tone="green">Жаңа</Badge>}
                    {meta.replied && <Badge tone="sage">Жауап берілді</Badge>}
                    <span className="ml-auto text-[12px] text-ink-muted">{formatDateTime(n.created_at)}</span>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed">{n.body}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <form action={markFeedbackRead}><input type="hidden" name="id" value={n.id} /><button className="text-[12.5px] font-semibold text-ink-muted hover:text-brand">{n.read_at ? "Оқылмаған деп белгілеу" : "Оқылды деп белгілеу"}</button></form>
                    {!meta.from && <span className="text-[12px] text-ink-soft">Аноним хабарламаға жауап беруге болмайды.</span>}
                  </div>
                  {meta.from && !meta.replied && <ReplyForm id={n.id} />}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
