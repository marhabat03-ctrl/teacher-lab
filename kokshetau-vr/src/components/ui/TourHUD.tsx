import { useEffect, useState } from "react";
import { HOME, LOCATIONS, locationById } from "../../data/locations";
import { gyro } from "../../lib/gyro";
import { enterVR, useVRSupported } from "../../lib/xr";
import { flash, goHome, goTo, openPanel, setTour, toggleSound, useTour } from "../../state/tourStore";
import { LocationCard } from "./LocationCard";
import { IconArrowLeft, IconBook, IconChat, IconChevron, IconCompass, IconExpand, IconHeadset, IconHome, IconInfo, IconSound } from "./icons";

/** On-screen controls during the 360° tour (outside the headset). */
export function TourHUD() {
  const locationId = useTour((s) => s.locationId);
  const loading = useTour((s) => s.loading);
  const isPhoto = useTour((s) => s.isPhoto);
  const soundOn = useTour((s) => s.soundOn);
  const visited = useTour((s) => s.visited);
  const vr = useVRSupported();
  const loc = locationById(locationId);
  const [menuOpen, setMenuOpen] = useState(() => window.innerWidth >= 768);
  const isPhone = () => window.innerWidth < 768;
  const [infoOpen, setInfoOpen] = useState(() => !isPhone());
  const [hint, setHint] = useState(true);
  const [gyroOn, setGyroOn] = useState(gyro.enabled);
  const seen = LOCATIONS.filter((l) => visited.includes(l.id)).length;

  useEffect(() => {
    const t = setTimeout(() => setHint(false), 6000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => setInfoOpen(!isPhone()), [locationId]);

  /** On phones the open menu covers the buttons, so it folds away after a choice. */
  const choose = (id: (typeof LOCATIONS)[number]["id"]) => {
    goTo(id);
    if (isPhone()) setMenuOpen(false);
  };

  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => flash("Толық экран режимі бұл браузерде қолжетімсіз."));
  };
  const toggleGyro = async () => {
    if (gyro.enabled) {
      gyro.disable();
      setGyroOn(false);
    } else if (await gyro.enable()) setGyroOn(true);
    else flash("Гироскопқа рұқсат берілмеді. Көріністі саусақпен айналдырыңыз.");
  };

  const iconBtn = "grid size-11 place-items-center rounded-full bg-night/45 text-white ring-1 ring-white/15 backdrop-blur-md transition hover:bg-night/65";

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none text-white">
      {/* top bar */}
      <div className="pointer-events-auto absolute inset-x-0 top-0 flex items-start justify-between gap-3 bg-gradient-to-b from-night/55 to-transparent p-3 sm:p-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button onClick={() => setTour({ started: false, panel: null })} className={iconBtn} aria-label="Бастау бетіне қайту" title="Бастау беті">
            <IconArrowLeft />
          </button>
          <div className="min-w-0 animate-fade-in" key={loc.id}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-white/65">Көкшетау · 360°</p>
            <h1 className="truncate font-serif text-2xl font-semibold leading-tight drop-shadow sm:text-3xl">{loading ? "Жүктелуде…" : loc.name}</h1>
            {!isPhoto && !loading && (
              <span className="mt-1 inline-block rounded-full bg-amber-300/90 px-2 py-0.5 text-[10px] font-semibold text-amber-950" title="Нақты 360° фотосурет әлі қосылмаған">
                Демо иллюстрация<span className="hidden sm:inline"> · нақты фото емес</span>
              </span>
            )}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <button onClick={toggleSound} className={iconBtn} aria-label={soundOn ? "Дыбысты өшіру" : "Дыбысты қосу"} title={soundOn ? "Дыбысты өшіру" : "Дыбысты қосу"}>
            <IconSound on={soundOn} />
          </button>
          {gyro.available && (
            <button onClick={() => void toggleGyro()} className={`${iconBtn} ${gyroOn ? "!bg-lake" : ""}`} aria-label="Гироскоп" title="Гироскоп">
              <IconCompass />
            </button>
          )}
          <button onClick={fullscreen} className={`${iconBtn} hidden sm:grid`} aria-label="Толық экран" title="Толық экран">
            <IconExpand />
          </button>
          <button onClick={() => openPanel("about")} className={iconBtn} aria-label="Сабақ туралы" title="Сабақ туралы">
            <IconBook />
          </button>
          {vr && (
            <button onClick={() => void enterVR()} className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-ink shadow-lg transition hover:bg-sky-50">
              <IconHeadset /> <span className="hidden sm:inline">VR режимі</span>
            </button>
          )}
        </div>
      </div>

      {/* info + actions — bottom left */}
      <div className="pointer-events-auto absolute bottom-[4.5rem] left-3 right-3 flex max-w-md flex-col gap-2 sm:left-5 md:bottom-5 md:right-auto">
        {infoOpen ? (
          <div key={loc.id} className="max-h-[32dvh] animate-rise overflow-y-auto rounded-3xl bg-night/60 p-4 ring-1 ring-white/10 backdrop-blur-xl md:max-h-[50dvh] sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-200/80">{loc.id === HOME.id ? "Басты көрініс" : "Локация"}</p>
              <button onClick={() => setInfoOpen(false)} className="-mr-1 -mt-1 rounded-full px-2 text-xs text-white/60 hover:text-white">Жасыру</button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-white/90">{loc.description}</p>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-200/80">Поэмамен байланысы</p>
            <p className="mt-1 font-serif text-sm italic leading-relaxed text-white/85">{loc.poem}</p>
            {loc.excerpt && <blockquote className="mt-3 border-l-2 border-sky-300/60 pl-3 font-serif text-sm italic text-white/90">{loc.excerpt}</blockquote>}
          </div>
        ) : (
          <button onClick={() => setInfoOpen(true)} className="inline-flex w-fit items-center gap-2 rounded-full bg-night/55 px-4 py-2.5 text-sm font-medium ring-1 ring-white/15 backdrop-blur-md hover:bg-night/70">
            <IconInfo width={18} height={18} /> Ақпарат
          </button>
        )}
        <div className="flex flex-wrap gap-2">
          {locationId !== HOME.id && (
            <button onClick={goHome} className="inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2.5 text-sm font-semibold text-ink shadow-lg transition hover:bg-white">
              <IconHome width={18} height={18} /> Басты көрініске оралу
            </button>
          )}
          <button onClick={() => openPanel("questions")} className="inline-flex items-center gap-2 rounded-full bg-pine px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-pine-light">
            <IconChat width={18} height={18} /> Сұрақтарға жауап беру
          </button>
        </div>
      </div>

      {/* location menu — right edge */}
      <aside
        className={`pointer-events-auto absolute bottom-0 right-0 flex max-h-[46dvh] w-full flex-col transition-transform duration-500 md:bottom-auto md:top-24 md:max-h-[calc(100dvh-7.5rem)] md:w-[25rem] md:pr-5 ${
          menuOpen ? "translate-y-0 md:translate-x-0" : "translate-y-[calc(100%-3.25rem)] md:translate-x-[calc(100%-3.5rem)] md:translate-y-0"
        }`}
        aria-label="Локациялар мәзірі"
      >
        <div className="flex flex-col overflow-hidden rounded-t-3xl bg-night/55 ring-1 ring-white/10 backdrop-blur-xl md:rounded-3xl">
          <button onClick={() => setMenuOpen((v) => !v)} className="flex items-center justify-between gap-2 px-4 py-3.5 text-left" aria-expanded={menuOpen}>
            <span className="text-sm font-semibold">
              Локациялар <span className="ml-1 font-normal text-white/60">{seen}/{LOCATIONS.length} көрілді</span>
            </span>
            <IconChevron className={`transition-transform ${menuOpen ? "rotate-90 md:rotate-0" : "-rotate-90 md:rotate-180"}`} />
          </button>
          <div className="flex gap-2 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-y-auto md:overflow-x-visible">
            {LOCATIONS.map((l, i) => (
              <LocationCard key={l.id} loc={l} index={i} compact active={l.id === locationId} visited={visited.includes(l.id)} onSelect={() => choose(l.id)} />
            ))}
          </div>
        </div>
      </aside>

      {hint && (
        <p className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 animate-fade-in rounded-full bg-night/50 px-5 py-2.5 text-center text-sm backdrop-blur">
          Көріністі айналдыру үшін экранды сүйреңіз
        </p>
      )}
    </div>
  );
}
