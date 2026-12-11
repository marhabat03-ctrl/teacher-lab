import { setTour, useTour } from "../../state/tourStore";

/** Short status messages (e.g. "VR is not supported on this device"). */
export function Toast() {
  const message = useTour((s) => s.message);
  if (!message) return null;
  return (
    <div role="status" className="fixed inset-x-3 top-20 z-50 mx-auto flex max-w-md animate-rise items-start gap-3 rounded-2xl bg-white/95 p-4 text-sm text-ink shadow-2xl">
      <p className="flex-1 leading-relaxed">{message}</p>
      <button onClick={() => setTour({ message: null })} className="text-ink/50 hover:text-ink" aria-label="Жабу">✕</button>
    </div>
  );
}
