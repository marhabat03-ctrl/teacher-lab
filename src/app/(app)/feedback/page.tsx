import type { Metadata } from "next";
import { Lock, MessageSquareHeart } from "lucide-react";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { FeedbackForm } from "@/components/feedback/feedback-forms";
import { requireUser } from "@/lib/auth/guards";
import { navLabel } from "@/lib/nav-config";
import { ADMIN_SIGNATURE } from "@/lib/feedback";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await navLabel("/feedback") };
}

export default async function FeedbackPage() {
  await requireUser();
  return (
    <div>
      <PageHeader eyebrow="Байланыс" title={await navLabel("/feedback")} description="Сайтты жақсарту жөніндегі ұсыныс, пікір немесе байқаған қатеңізді сайт әкімшілігіне жазыңыз." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card><CardBody className="p-6 sm:p-7"><FeedbackForm /></CardBody></Card>
        <div className="space-y-4">
          <Card><CardBody className="p-5">
            <MessageSquareHeart className="mb-2 h-5 w-5 text-gold-600" />
            <p className="text-[13.5px] font-semibold">Хабарлама кімге барады?</p>
            <p className="text-quiet mt-1">Хабарламаңызды тек сайт әкімшілігі оқиды. Жауап «{ADMIN_SIGNATURE}» атынан хабарламалар қоңырауына келеді.</p>
          </CardBody></Card>
          <Card><CardBody className="p-5">
            <Lock className="mb-2 h-5 w-5 text-gold-600" />
            <p className="text-[13.5px] font-semibold">Құпиялылық</p>
            <p className="text-quiet mt-1">Хабарламаңызда атыңыз көрсетіледі, оны тек әкімшілік көреді. Жеке деректерді (құпиясөз, телефон) жазбаңыз.</p>
          </CardBody></Card>
        </div>
      </div>
    </div>
  );
}
