import { AdminNav } from "@/components/admin/admin-nav";
import { requireRole } from "@/lib/auth/guards";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("teacher", "admin");
  return (
    <div>
      <p className="eyebrow mb-3">Оқытушы кабинеті</p>
      <AdminNav isAdmin={user.role === "admin"} />
      {children}
    </div>
  );
}
