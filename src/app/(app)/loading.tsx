export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Жүктелуде">
      <div className="skeleton mb-3 h-3 w-24" />
      <div className="skeleton mb-8 h-9 w-80 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-28 rounded-2xl bg-white" />)}
      </div>
      <div className="skeleton mt-6 h-64 rounded-2xl bg-white" />
    </div>
  );
}
