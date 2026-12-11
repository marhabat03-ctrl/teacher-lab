import type { Metadata } from "next";
import { CampusView } from "@/components/campus/campus-view";
import { requireUser } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Цифрлық кампус 2 — Дәрісхана" };

export default async function DigitalCampus2Page() {
  await requireUser();
  return (
    <CampusView src="/digital-simulator/index.html?only=meeting" title="Цифрлық кампус 2: дәрісхана"
      description="Тек оқу аудиториясы (дәрісхана): бөлменің бүгінгі күйі мен цифрлық болашағын салыстырып, ондағы технологияларды зерттеңіз." />
  );
}
