"use client";

/** A slim progress line shown while files go to storage and while the form is saved. */
export function UploadStatus({ progress, saving }: { progress: number | null; saving?: boolean }) {
  if (progress === null && !saving) return null;
  const pct = progress === null ? 100 : Math.round(progress * 100);
  return (
    <div role="status" aria-live="polite" className="space-y-1.5">
      <div className="flex justify-between text-[12.5px] font-medium text-ink-muted">
        <span>{progress !== null ? "Файлдар жүктелуде..." : "Сақталуда..."}</span>
        {progress !== null && <span>{pct}%</span>}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-ivory">
        <div className={`h-full rounded-full bg-forest transition-all ${progress === null ? "animate-pulse" : ""}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
