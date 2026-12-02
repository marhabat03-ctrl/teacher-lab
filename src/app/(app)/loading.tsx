export default function Loading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Жүктелуде">
      <div className="mb-3 h-3 w-24 rounded bg-surface" />
      <div className="mb-8 h-8 w-80 max-w-full rounded-lg bg-surface" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-28 rounded-2xl bg-white" />)}
      </div>
      <div className="mt-6 h-64 rounded-2xl bg-white" />
    </div>
  );
}
