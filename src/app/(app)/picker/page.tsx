import type { Metadata } from "next";
import { Hand, Keyboard, Lightbulb, ShieldCheck } from "lucide-react";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { ClassPicker } from "@/components/picker/class-picker";
import { requireRole } from "@/lib/auth/guards";
import { navLabel } from "@/lib/nav-config";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await navLabel("/picker") };
}

const TIPS = [
  { icon: Lightbulb, title: "Жақсы нәтиже үшін", text: "Камераны барлық оқушы көрінетіндей биік қойыңыз, сыныпта жарық жеткілікті болсын. Артқы партадағылар тым кішкентай көрінсе, камераны жақындатыңыз." },
  { icon: Hand, title: "Әділ таңдау", text: "«Қайталамау» қосулы болса, бір рет таңдалған орындағы оқушы барлығы таңдалып біткенше қайта шықпайды." },
  { icon: Keyboard, title: "Пульт пен пернетақта", text: "Бос орын немесе Enter — оқушыны таңдау, Esc — камераға оралу. «Толық экран» батырмасы тақтада ыңғайлы." },
  { icon: ShieldCheck, title: "Құпиялылық", text: "Бейне тек осы құрылғыда өңделеді: ешқайда жіберілмейді, сақталмайды. Сайт адамның кім екенін танымайды, тек кадрда адам барын анықтайды." },
];

export default async function PickerPage() {
  await requireRole("teacher", "admin");
  return (
    <div>
      <PageHeader eyebrow="Сынып құралы" title={await navLabel("/picker")} description="Интерактивті тақтаның камерасы сыныпты көреді, сайт отырған оқушыларды тауып, біреуін кездейсоқ таңдайды. Сұраққа жауап беретін, тақтаға шығатын немесе кезекші оқушыны таңдау үшін." />
      <ClassPicker />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {TIPS.map(({ icon: Icon, title, text }) => (
          <Card key={title}>
            <CardBody>
              <p className="flex items-center gap-2 text-[14px] font-semibold"><Icon className="h-4 w-4 text-gold-600" /> {title}</p>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">{text}</p>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}
