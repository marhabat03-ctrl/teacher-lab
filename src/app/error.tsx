"use client";

export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="page-bg flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="text-xl font-bold">Сервер қатесі</h1>
      <p className="mt-2 max-w-md text-sm text-ink-muted">Бетті жүктеу мүмкін болмады. Әкімші баптауларды <a href="/api/health" className="font-semibold text-forest underline">/api/health</a> бетінен тексере алады.</p>
      {error.digest && <p className="mt-2 font-mono text-xs text-ink-muted">Код: {error.digest}</p>}
      <button onClick={reset} className="mt-6 rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-ivory transition hover:bg-forest-600">Қайталау</button>
    </div>
  );
}
