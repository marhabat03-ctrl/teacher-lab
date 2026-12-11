import type { Metadata } from "next";
import { CampusView } from "@/components/campus/campus-view";
import { requireUser } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Цифрлық кампус" };

export default async function DigitalCampusPage() {
  await requireUser();
  return (
    <CampusView src="/digital-simulator/index.html" title="Қорқыт Ата университетінің цифрлық кампусы"
      description="Университеттің бүгінгі келбеті мен 2060 жылғы цифрлық болашағы: фасадтан бастап оқу аудиториясына дейін жүріп, әр бөлмедегі технологияларды зерттеңіз." />
  );
}
