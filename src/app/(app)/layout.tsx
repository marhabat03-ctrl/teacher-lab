import { CurrentSection, Sidebar } from "@/components/navigation/sidebar";
import { NotificationBell } from "@/components/navigation/notifications";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { resolvedNav } from "@/lib/nav-config";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [group, notifications] = await Promise.all([
    user.groupId ? db.findOne("groups", { id: user.groupId }) : null,
    db.select("notifications", { where: { user_id: user.id }, order: { column: "created_at", ascending: false }, limit: 15 }),
  ]);
  const nav = await resolvedNav();

  return (
    <div className="page-bg min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-forest focus:px-4 focus:py-2 focus:text-onpri">Мазмұнға өту</a>
      <Sidebar nav={nav} user={{ fullName: user.fullName, role: user.role, avatarColor: user.avatarColor, groupName: group?.name ?? null }} />
      <div className="lg:pl-[272px]">
        <div className="mx-auto flex max-w-[1240px] items-center justify-end gap-3 px-4 pt-4 sm:px-8 lg:pt-6">
          <div className="mr-auto flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
            <CurrentSection nav={nav} />
          </div>
          <ThemeToggle />
          <NotificationBell items={notifications.map((n) => ({ id: n.id, title: n.title, body: n.body, link: n.link, read: !!n.read_at, created_at: n.created_at }))} />
        </div>
        <main id="main" className="mx-auto max-w-[1240px] px-4 pb-28 pt-6 sm:px-8 lg:pb-20">{children}</main>
      </div>
    </div>
  );
}
