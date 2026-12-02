import { LinkButton } from "@/components/ui/button";
import { LogoMark } from "@/components/brand/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <LogoMark size={56} />
      <h1 className="mt-6 text-2xl font-bold">Бет табылмады</h1>
      <p className="mt-2 max-w-md text-ink-muted">Сіз іздеген бет жоқ немесе жойылған. Мекенжайды тексеріңіз.</p>
      <LinkButton href="/dashboard" className="mt-6">Басты бетке оралу</LinkButton>
    </div>
  );
}
