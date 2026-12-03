import { Sidebar } from "@/components/navigation/sidebar";
import { NotificationBell } from "@/components/navigation/notifications";
import { ModeBadge } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { appMode } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [group, notifications] = await Promise.all([
    user.groupId ? db.findOne("groups", { id: user.groupId }) : null,
    db.select("notifications", { where: { user_id: user.id }, order: { column: "created_at", ascending: false }, limit: 15 }),
  ]);
  const mode = appMode();

  return (
    <div className="edu-bg min-h-screen">
      <Sidebar user={{ fullName: user.fullName, role: user.role, avatarColor: user.avatarColor, groupName: group?.name ?? null }} />
      <div className="lg:pl-[264px]">
        <div className="mx-auto flex max-w-[1200px] items-center justify-end gap-3 px-4 pt-4 sm:px-8 lg:pt-6">
          <div className="mr-auto flex flex-wrap items-center gap-2">
            {mode.data === "demo" && <span className="rounded-full border border-[#e6e0d2] bg-white px-2.5 py-0.5 text-[11.5px] font-semibold text-ink-muted" title="Supabase қосылмаған: деректер жергілікті демо-қоймада сақталады.">Деректер: демо-қойма</span>}
            <ModeBadge mode={mode.ai === "claude" ? "ai" : "demo"} />
          </div>
          <NotificationBell items={notifications.map((n) => ({ id: n.id, title: n.title, body: n.body, link: n.link, read: !!n.read_at, created_at: n.created_at }))} />
        </div>
        <main id="main" className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
