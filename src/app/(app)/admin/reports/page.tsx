import type { Metadata } from "next";
import { Download, FileSpreadsheet } from "lucide-react";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { requireRole } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Есептер" };

const REPORTS = [
  { type: "students", title: "Студенттердің жалпы прогресі", text: "XP, лекциялар, тапсырмалар, симуляциялар, кейстер, диагностика." },
  { type: "attempts", title: "Тапсырмаларды орындау", text: "Әр әрекеттің нәтижесі, өту белгісі, XP және күні." },
  { type: "simulations", title: "AI симуляция нәтижелері", text: "Сценарий, 7 критерий бойынша балл, жалпы балл, режим." },
  { type: "diagnostics", title: "Диагностика нәтижелері", text: "Кезең, 7 құзырет бойынша балл және жалпы нәтиже." },
  { type: "cases", title: "Педагогикалық жағдаяттар", text: "Кейс, балл, оқытушы пікірі." },
];

export default async function ReportsPage() {
  await requireRole("teacher", "admin");
  return (
    <div>
      <PageHeader title="Есептерді экспорттау" description="Деректер CSV форматында (Excel-де ашылады) жүктеледі. Есепке тек сізге рұқсат етілген топтардың студенттері кіреді." />
      <div className="grid gap-4 md:grid-cols-2">
        {REPORTS.map((r) => (
          <Card key={r.type}><CardBody className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest"><FileSpreadsheet className="h-5 w-5" /></span>
            <div className="flex-1"><h2 className="text-[15px] font-semibold">{r.title}</h2><p className="mt-1 text-[13px] text-ink-muted">{r.text}</p></div>
            <a href={`/api/admin/export?type=${r.type}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-forest px-3 text-[13px] font-semibold text-white"><Download className="h-4 w-4" /> CSV</a>
          </CardBody></Card>
        ))}
      </div>
    </div>
  );
}
