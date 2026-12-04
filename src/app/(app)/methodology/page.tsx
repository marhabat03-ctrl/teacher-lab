import { navLabel } from "@/lib/nav-config";
import type { Metadata } from "next";
import Link from "next/link";
import { Download, Eye, Heart, Library, Plus, Search, Settings2, Trash2, UserRound, X } from "lucide-react";
import { PageHeader, EmptyState, Notice } from "@/components/ui/misc";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Markdown } from "@/components/ui/markdown";
import { requireUser, isStaff, canManage } from "@/lib/auth/guards";
import { removeSharedResource } from "@/lib/actions/shared-resources";
import { db } from "@/lib/db";
import { toggleFavorite } from "@/lib/actions/resources";
import { RESOURCE_CATEGORIES } from "@/lib/constants";
import { fileUrl, formatSize } from "@/lib/storage";
import { normalize } from "@/lib/scoring/grade";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await navLabel("/methodology") };
}

export default async function MethodologyPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; fav?: string; open?: string; shared?: string }> }) {
  const user = await requireUser();
  const { q = "", category, fav, open, shared } = await searchParams;
  const [resources, favorites] = await Promise.all([
    db.select("methodology_resources", { where: { status: "published" }, order: { column: "created_at", ascending: false } }),
    db.select("resource_favorites", { where: { user_id: user.id } }),
  ]);
  // Authors are credited only when they are teachers, so the admin's name never appears.
  const authorIds = [...new Set(resources.map((r) => r.author_id).filter((x): x is string => !!x))];
  const teacherRoles = authorIds.length ? await db.select("user_roles", { where: { user_id: authorIds, role: "teacher" } }) : [];
  const teacherIds = teacherRoles.map((r) => r.user_id);
  const authorProfiles = teacherIds.length ? await db.select("profiles", { where: { id: teacherIds } }) : [];
  const authorName = new Map(authorProfiles.map((p) => [p.id, p.full_name]));
  const by = (id: string | null) => (id ? authorName.get(id) : undefined);
  const favIds = new Set(favorites.map((f) => f.resource_id));
  const nq = normalize(q);
  const list = resources.filter((r) =>
    (!category || r.category === category) &&
    (!fav || favIds.has(r.id)) &&
    (!nq || normalize(`${r.title} ${r.description} ${r.tags.join(" ")} ${r.content}`).includes(nq)),
  );
  const preview = open ? resources.find((r) => r.id === open) : null;
  const params = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { q: q || undefined, category, fav, ...extra };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    return `/methodology?${p.toString()}`;
  };

  return (
    <div>
      <PageHeader art="library" variant="academic" eyebrow="Цифрлық әдістемелік кітапхана" title={await navLabel("/methodology")} description="Сабақ жоспарлары, дидактикалық ойындар, бағалау және рефлексия тәсілдері — бастауыш сынып мұғаліміне қажетті ресурстар."
        actions={<>
          {(user.role === "teacher" || user.role === "admin") && <LinkButton href="/methodology/new"><Plus className="h-4 w-4" /> Материал қосу</LinkButton>}
          <LinkButton href="/heritage" variant="outline">Ұлттық мұра және педагогика</LinkButton>
          {isStaff(user) && <LinkButton href="/admin/content/resources" variant="outline"><Settings2 className="h-4 w-4" /> Ресурстарды басқару</LinkButton>}
        </>} />

      {shared && <Notice tone="success" className="mb-5">Рахмет! Материалыңыз қоржынға қосылды және барлық пайдаланушыларға көрінеді.</Notice>}
      <form className="mb-4 flex gap-2" action="/methodology" role="search">
        {category && <input type="hidden" name="category" value={category} />}
        {fav && <input type="hidden" name="fav" value={fav} />}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input name="q" defaultValue={q} placeholder="Ресурс атауы, тақырыбы немесе тегі бойынша іздеу..." className="h-11 pl-10" aria-label="Іздеу" />
        </div>
        <button className="h-11 rounded-xl bg-forest px-5 text-[13.5px] font-semibold text-onpri transition hover:bg-forest-600">Іздеу</button>
      </form>
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href={params({ category: undefined })} className={cn("chip", !category ? "chip-active" : "chip-idle")}>Барлық санат</Link>
        {RESOURCE_CATEGORIES.map((c) => (
          <Link key={c} href={params({ category: c })} className={cn("chip", category === c ? "chip-active" : "chip-idle")}>{c}</Link>
        ))}
        <Link href={params({ fav: fav ? undefined : "1" })} className={cn("chip", fav ? "border-danger-200 bg-danger-50 text-danger" : "chip-idle")}><Heart className="h-3.5 w-3.5" /> Таңдаулылар ({favIds.size})</Link>
      </div>

      {preview && (
        <Card className="mb-8 overflow-hidden border-gold/30">
          <div className="h-[3px] bg-gold" aria-hidden />
          <CardBody className="p-6 sm:p-10">
            <div className="flex items-start justify-between gap-4">
              <div><Badge tone="gold">{preview.category}</Badge><h2 className="mt-3 text-[24px] font-bold leading-tight">{preview.title}</h2><p className="mt-1 text-[13.5px] text-ink-muted">{preview.description}</p>{by(preview.author_id) && <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-ink-muted"><UserRound className="h-3.5 w-3.5" /> Бөліскен: {by(preview.author_id)}</p>}</div>
              <Link href={params({ open: undefined })} className="rounded-lg p-2 hover:bg-canvas" aria-label="Жабу"><X className="h-5 w-5" /></Link>
            </div>
            <Markdown source={preview.content} className="mt-6 max-w-[68ch]" />
            {preview.file_path && <a href={fileUrl(preview.file_path, preview.file_name)} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-[13.5px] font-semibold text-onpri transition hover:bg-forest-600"><Download className="h-4 w-4" /> {preview.file_name} ({formatSize(preview.file_size)})</a>}
            {canManage(user, preview.author_id) && preview.author_id === user.id && (
              <form action={removeSharedResource} className="mt-6 border-t border-line-soft pt-4">
                <input type="hidden" name="id" value={preview.id} />
                <button className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-semibold text-danger hover:bg-danger-50"><Trash2 className="h-3.5 w-3.5" /> Материалды өшіру</button>
              </form>
            )}
          </CardBody>
        </Card>
      )}

      {list.length === 0 ? (
        <EmptyState icon={Library} title="Ресурстар табылмады" description={q ? `«${q}» сұранысы бойынша нәтиже жоқ. Басқа кілт сөзді көріңіз.` : "Бұл санатта әзірге ресурс жоқ."} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((r) => (
            <Card key={r.id} className="group flex flex-col transition duration-300 hover:-translate-y-0.5 hover:border-gold-200 hover:shadow-lift">
              <CardBody className="flex flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="sage">{r.category}</Badge>
                  <form action={toggleFavorite}>
                    <input type="hidden" name="resourceId" value={r.id} />
                    <button className="rounded-lg p-1.5 hover:bg-canvas" aria-label={favIds.has(r.id) ? "Таңдаулылардан алып тастау" : "Таңдаулыларға қосу"} aria-pressed={favIds.has(r.id)}>
                      <Heart className={cn("h-4.5 w-4.5 h-[18px] w-[18px]", favIds.has(r.id) ? "fill-danger-400 text-danger-400" : "text-ink-muted")} />
                    </button>
                  </form>
                </div>
                <h3 className="mt-4 text-[16px] font-semibold leading-snug transition group-hover:text-brand">{r.title}</h3>
                <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-ink-muted">{r.description}</p>
                {by(r.author_id) && <p className="mt-2 flex items-center gap-1.5 text-[11.5px] font-medium text-ink-muted"><UserRound className="h-3 w-3" /> {by(r.author_id)}</p>}
                <div className="mt-3 flex flex-wrap gap-1">{r.tags.slice(0, 4).map((t) => <span key={t} className="rounded-md bg-ivory px-2 py-0.5 text-[11px] font-medium text-ink-muted">#{t}</span>)}</div>
                <div className="mt-4 flex items-center justify-between border-t border-line-soft pt-3">
                  <span className="text-[12px] text-ink-muted">{r.grade_level}</span>
                  <div className="flex gap-1.5">
                    <LinkButton href={params({ open: r.id })} size="sm" variant="outline"><Eye className="h-3.5 w-3.5" /> Қарау</LinkButton>
                    {r.file_path && <a href={fileUrl(r.file_path, r.file_name)} className="inline-flex h-8 items-center gap-1 rounded-lg bg-forest px-3 text-[13px] font-semibold text-onpri transition hover:bg-forest-600" aria-label="Жүктеп алу"><Download className="h-3.5 w-3.5" /></a>}
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
