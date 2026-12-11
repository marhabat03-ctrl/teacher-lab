import { useEffect, useRef, type ReactNode } from "react";
import { IconClose } from "./icons";

/** Accessible dialog with a blurred backdrop; Esc and the backdrop close it. */
export function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    box.current?.focus();
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-night/55 p-0 backdrop-blur-sm animate-fade-in sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-snow text-ink shadow-2xl outline-none animate-rise sm:rounded-3xl ${wide ? "sm:max-w-4xl" : "sm:max-w-2xl"}`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-ink/10 bg-snow/95 px-5 py-4 backdrop-blur sm:px-7">
          <h2 className="font-serif text-xl font-semibold sm:text-2xl">{title}</h2>
          <button onClick={onClose} className="grid size-10 place-items-center rounded-full text-ink/70 transition hover:bg-ink/5 hover:text-ink" aria-label="Жабу">
            <IconClose />
          </button>
        </div>
        <div className="px-5 py-5 sm:px-7 sm:py-6">{children}</div>
      </div>
    </div>
  );
}
