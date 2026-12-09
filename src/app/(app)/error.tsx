"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-danger-200 bg-card p-8 text-center shadow-card">
      <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-50 text-danger"><AlertTriangle className="h-6 w-6" /></span>
      <h2 className="text-lg font-semibold">Бірдеңе дұрыс болмады</h2>
      <p className="mt-2 text-sm text-ink-muted">Бетті жүктеу кезінде қате орын алды. Қайталап көріңіз немесе кейінірек кіріңіз.</p>
      {error.message && <p className="mt-3 break-words rounded-xl bg-ivory px-3 py-2 text-left font-mono text-[11px] text-ink-muted">{error.message.slice(0, 400)}</p>}
      {error.digest && <p className="mt-2 font-mono text-[11px] text-ink-muted">Код: {error.digest}</p>}
      <Button className="mt-6" onClick={reset}>Қайталау</Button>
    </div>
  );
}
