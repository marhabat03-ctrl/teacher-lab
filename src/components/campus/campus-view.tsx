import { Glasses, Maximize2 } from "lucide-react";
import { PageHeader } from "@/components/ui/misc";
import { Card, CardBody } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";

const VR_CONTROLS: [string, string][] = [
  ["Сол стик", "жүру"],
  ["Оң стик", "30°-қа бұрылу"],
  ["Триггер", "нүктені ашу / келесі бөлмеге өту"],
  ["A / X", "Қазіргі кез ↔ Цифрлық университет"],
  ["B / Y", "бастапқы нүктеге оралу"],
];

/** Цифрлық кампус симуляторы (public/digital-simulator) — iframe ішінде және VR нұсқаулығымен. */
export function CampusView({ src, title, description }: { src: string; title: string; description: string }) {
  return (
    <div>
      <PageHeader art="classroom" eyebrow="Виртуалды тур" title={title} description={description}
        actions={<a href={src} target="_blank" rel="noopener" className={buttonClass("primary")}><Maximize2 className="h-4 w-4" /> Толық экранда ашу</a>} />
      <div className="overflow-hidden rounded-2xl border border-[#e6e0d2] bg-[#070d19] shadow-sm">
        <iframe src={src} title={`${title} — виртуалды тур`}
          allow="xr-spatial-tracking; fullscreen; autoplay" allowFullScreen
          className="block h-[72vh] min-h-[420px] w-full" />
      </div>
      <Card className="mt-6">
        <CardBody>
          <div className="flex items-start gap-3">
            <Glasses className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" />
            <div>
              <h2 className="text-[16px] font-bold">VR көзілдірікте (Meta Quest 3)</h2>
              <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">
                Осы бетті Quest-тегі <b>Meta Quest Browser</b>-де ашып, «Толық экранда ашу» батырмасын басыңыз, сосын «🥽 VR-да бастау» батырмасын таңдаңыз.
              </p>
              <ul className="mt-3 grid gap-1.5 text-[13.5px] sm:grid-cols-2">
                {VR_CONTROLS.map(([k, v]) => (
                  <li key={k}><b>{k}</b> — {v}</li>
                ))}
              </ul>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
