import type { TourLocation } from "../../data/locations";
import { useThumbnail } from "../../hooks/useThumbnail";
import { IconCheck } from "./icons";

/** A location tile: picture, name, short line and a select button. Used in the side menu and the picker. */
export function LocationCard({
  loc,
  index,
  active = false,
  visited = false,
  compact = false,
  onSelect,
}: {
  loc: TourLocation;
  index?: number;
  active?: boolean;
  visited?: boolean;
  compact?: boolean;
  onSelect: () => void;
}) {
  const thumb = useThumbnail(loc.id);
  return (
    <button
      onClick={onSelect}
      disabled={active}
      aria-current={active ? "true" : undefined}
      className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl p-2 text-left transition duration-300 ${
        active ? "bg-lake text-white shadow-lg shadow-lake/30" : "bg-white/90 text-ink hover:-translate-y-0.5 hover:bg-white hover:shadow-xl"
      } ${compact ? "min-w-[15rem] sm:min-w-0" : ""}`}
    >
      <span className={`relative shrink-0 overflow-hidden rounded-xl bg-mist ${compact ? "h-16 w-24" : "h-20 w-32"}`}>
        {thumb.url && <img src={thumb.url} alt="" className="size-full object-cover transition duration-500 group-hover:scale-110" />}
        {index !== undefined && (
          <span className="absolute left-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-night/70 text-xs font-semibold text-white">{index + 1}</span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-serif text-lg font-semibold leading-tight">{loc.name}</span>
        <span className={`mt-0.5 block text-xs ${compact ? "line-clamp-1" : "line-clamp-2"} leading-snug ${active ? "text-white/80" : "text-ink/60"}`}>{loc.short}</span>
        {visited && !active && (
          <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-pine">
            <IconCheck width={13} height={13} /> Көрілді
          </span>
        )}
      </span>
      <span
        className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
          active ? "bg-white/20 text-white" : "bg-lake text-white group-hover:bg-lake-dark"
        } ${compact ? "hidden sm:inline" : ""}`}
      >
        {active ? "Осындасыз" : "Таңдау"}
      </span>
    </button>
  );
}
