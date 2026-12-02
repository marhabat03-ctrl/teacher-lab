"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-[#ecc9c2] bg-white p-8 text-center shadow-card">
      <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fbf0ee] text-[#9b3b2f]"><AlertTriangle className="h-6 w-6" /></span>
      <h2 className="text-lg font-semibold">Бірдеңе дұрыс болмады</h2>
      <p className="mt-2 text-sm text-ink-muted">Бетті жүктеу кезінде қате орын алды. Қайталап көріңіз немесе кейінірек кіріңіз.</p>
      {error.digest && <p className="mt-2 font-mono text-[11px] text-ink-muted">Код: {error.digest}</p>}
      <Button className="mt-6" onClick={reset}>Қайталау</Button>
    </div>
  );
}
