import { OrnamentBadge } from "./ornaments";

/** Light, account-free page frame for visitors who scanned a board's QR code. */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative z-10 flex min-h-screen justify-center bg-[#FBF7EE] px-4 py-8 text-[#1F3A5F] sm:py-12">
      <div className="w-full max-w-xl">
        <div className="mb-4 flex items-center justify-center gap-2 text-[13px] font-bold tracking-[0.2em]">
          <OrnamentBadge id={0} size={30} /> TEACHER · LAB
        </div>
        <div className="rounded-3xl border border-[#EAD9B8] bg-white p-5 shadow-card sm:p-7">{children}</div>
      </div>
    </main>
  );
}
