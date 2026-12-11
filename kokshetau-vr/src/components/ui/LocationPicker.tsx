import { HOME, LOCATIONS } from "../../data/locations";
import { openPanel, startTour, useTour } from "../../state/tourStore";
import { LocationCard } from "./LocationCard";
import { Modal } from "./Modal";

/** "Локацияларды таңдау" dialog: jump straight into any place. */
export function LocationPicker() {
  const started = useTour((s) => s.started);
  const current = useTour((s) => s.locationId);
  const visited = useTour((s) => s.visited);
  const pick = (id: Parameters<typeof startTour>[0]) => startTour(id);

  return (
    <Modal title="Локацияларды таңдау" onClose={() => openPanel(null)} wide>
      <p className="mb-5 text-sm text-ink/65">Кез келген орынды таңдаңыз — саяхат сол жерден басталады. Мәзір саяхат кезінде де экранның оң жағында тұрады.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {LOCATIONS.map((loc, i) => (
          <LocationCard key={loc.id} loc={loc} index={i} active={started && current === loc.id} visited={visited.includes(loc.id)} onSelect={() => pick(loc.id)} />
        ))}
        <LocationCard loc={HOME} active={started && current === HOME.id} onSelect={() => pick(HOME.id)} />
      </div>
    </Modal>
  );
}
