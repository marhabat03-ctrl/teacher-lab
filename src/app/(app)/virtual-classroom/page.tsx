import { navLabel } from "@/lib/nav-config";
import type { Metadata } from "next";
import Link from "next/link";
import { History, School, Settings2 } from "lucide-react";
import { PageHeader, EmptyState, ModeBadge } from "@/components/ui/misc";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { ClassroomSetup } from "@/components/classroom/setup-form";
import { requireUser, isStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { TEACHING_METHODS } from "@/lib/constants";
import { appMode } from "@/lib/env";
import { formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await navLabel("/virtual-classroom") };
}

export default async function ClassroomPage() {
  const user = await requireUser();
  const [scenarios, sessions] = await Promise.all([
    db.select("classroom_scenarios", { where: { status: "published" }, order: { column: "created_at" } }),
    db.select("classroom_sessions", { where: { user_id: user.id }, order: { column: "started_at", ascending: false }, limit: 10 }),
  ]);
  return (
    <div>
      <PageHeader art="classroom" eyebrow="Педагогикалық практика" title={await navLabel("/virtual-classroom")} description="Сіз — бастауыш сынып мұғалімісіз. Тақырып пен мақсатты белгілеп, әдіс таңдаңыз, содан кейін әр түрлі оқушылардан тұратын виртуалды сыныпқа нұсқаулық беріп, олардың реакциясына қарай сабақты бейімдеңіз."
        actions={isStaff(user) ? <LinkButton href="/admin/content/classroom" variant="outline"><Settings2 className="h-4 w-4" /> Сценарийлерді басқару</LinkButton> : undefined} />
      {scenarios.length === 0 ? <EmptyState icon={School} title="Сынып сценарийлері әлі жоқ" /> : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Card className="overflow-hidden">
            <div className="lab-grid-light h-2 bg-sage-50" aria-hidden />
            <CardHeader><div><CardTitle className="text-[17px]">Сабақты дайындау</CardTitle><CardDescription>Үш қадам: тақырып → мақсаттар → әдістер</CardDescription></div><ModeBadge mode={appMode().ai} /></CardHeader>
            <CardBody><ClassroomSetup scenarios={scenarios.map((s) => ({ id: s.id, title: s.title, topic: s.topic, description: s.description, suggested_objectives: s.suggested_objectives, pupils: s.pupils }))} methods={TEACHING_METHODS} /></CardBody>
          </Card>
          <Card className="h-fit lg:sticky lg:top-6">
            <CardHeader><CardTitle className="flex items-center gap-2"><History className="h-4 w-4 text-gold" /> Менің сабақтарым</CardTitle></CardHeader>
            <CardBody>
              {sessions.length === 0 ? <p className="text-[13px] text-ink-muted">Әлі сабақ өткізген жоқсыз.</p> : (
                <ul className="space-y-2">
                  {sessions.map((s) => (
                    <li key={s.id}><Link href={`/virtual-classroom/${s.id}`} className="row-link">
                      <p className="line-clamp-1 text-[13px] font-semibold">{s.topic}</p>
                      <div className="mt-1 flex justify-between text-[11.5px] text-ink-muted"><span>{formatDate(s.started_at)}</span>{s.feedback ? <b className="text-brand">{s.feedback.score}/100</b> : <Badge tone="gold">Жалғасуда</Badge>}</div>
                    </Link></li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
