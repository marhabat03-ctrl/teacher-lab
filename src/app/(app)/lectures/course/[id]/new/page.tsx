import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/misc";
import { TopicForm } from "@/components/subjects/topic-form";
import { requireRole, canManageCourse } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { isAIConfigured } from "@/lib/env";

export const metadata = { title: "Тақырып қосу" };

export default async function NewTopicPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("teacher", "admin");
  const { id } = await params;
  const course = await db.findOne("courses", { id });
  if (!course || !(await canManageCourse(user, id))) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/lectures/course/${id}`} className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-card/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-brand"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> {course.title}</Link>
      <PageHeader eyebrow={course.title} variant="academic" title="Тақырып қосу" description="Тақырып атауын жазып, материалдарды (PDF, Word, PowerPoint, сурет, бейне) жүктеңіз. Тақырып бірден пәннің студенттеріне көрінеді." />
      <TopicForm courseId={id} aiReady={isAIConfigured()} />
    </div>
  );
}
