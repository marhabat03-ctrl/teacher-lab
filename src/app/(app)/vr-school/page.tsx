import type { Metadata } from "next";
import { CheckCircle2, Glasses, Hand, Monitor, Smartphone } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { VrSchool } from "@/components/vr/vr-school";
import { requireUser } from "@/lib/auth/guards";
import { navLabel } from "@/lib/nav-config";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await navLabel("/vr-school") };
}

const MODES = [
  { icon: Glasses, title: "Meta Quest 3", text: "Көзілдірікте Meta Quest Browser арқылы осы бетті ашып, «Мектепке кіру» → «VR режиміне кіру» батырмаларын басыңыз. Контроллермен немесе қолмен басқаруға болады." },
  { icon: Monitor, title: "Компьютер", text: "Тышқанмен қарау, W A S D пернелерімен жүру, нысанды басу арқылы әрекет ету." },
  { icon: Smartphone, title: "Телефон / планшет", text: "Экранды сүйреп қарау, джойстикпен жүру, нысанды түрту арқылы әрекет ету." },
];

const INSIDE = [
  "Мектеп ауласы: таңғы жарық, ағаштар, құстар, қозғалып жүрген оқушылар",
  "Есікті ашу, дәліз: шкафтар, ақпарат тақтасы, сынып есіктері, мектеп дыбыстары",
  "1 «А» сыныбы: парталар, мұғалім үстелі, кітап сөресі, терезелер",
  "Интерактивті тақта: қосу, слайдтарды ауыстыру",
  "6 оқушы: отыру, жазу, жан-жағына қарау, сөйлесу, қол көтеру анимациялары",
  "Педагогикалық жағдаят: қол көтерген оқушымен сөйлесу және бағалау",
];

export default async function VrSchoolPage() {
  await requireUser();
  return (
    <div>
      <PageHeader
        eyebrow="Практика · 3D / VR"
        title={await navLabel("/vr-school")}
        description="Виртуалды мектепте еркін қозғалып, сыныпқа кіріп, оқушылармен педагогикалық жағдаяттарды тәжірибеде өткізіңіз."
      />
      <VrSchool />
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {MODES.map((m) => (
          <Card key={m.title}>
            <CardBody className="p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-gold-200"><m.icon className="h-5 w-5" strokeWidth={1.75} /></span>
              <p className="mt-3 font-display text-[17px] font-semibold">{m.title}</p>
              <p className="text-quiet mt-1">{m.text}</p>
            </CardBody>
          </Card>
        ))}
      </div>
      <Card className="mt-6">
        <CardHeader><CardTitle className="flex items-center gap-2"><Hand className="h-4 w-4 text-gold-600" /> Бірінші кезеңде не бар</CardTitle></CardHeader>
        <CardBody>
          <ul className="grid gap-2 sm:grid-cols-2">
            {INSIDE.map((t) => (
              <li key={t} className="flex gap-2 text-[14px] leading-relaxed"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{t}</li>
            ))}
          </ul>
          <p className="mt-4 text-[13px] text-ink-muted">Ғимарат, жиһаз және кейіпкерлер PBR материалдармен, нақты өлшемдермен процедуралық түрде жасалған. Кәсіби GLB/GLTF модельдерге арналған орындар дайын (public/vr/models/manifest.json) — модель қосылса, автоматты түрде ауыстырылады.</p>
        </CardBody>
      </Card>
    </div>
  );
}
