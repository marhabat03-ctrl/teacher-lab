import { enterVR, useVRSupported } from "../../lib/xr";
import { openPanel, startTour, useTour } from "../../state/tourStore";
import { IconBook, IconHeadset, IconMap, IconPlay } from "./icons";

/** Full-screen welcome page shown over the slowly turning panorama. */
export function StartScreen() {
  const vr = useVRSupported();
  const loading = useTour((s) => s.loading);
  const isPhoto = useTour((s) => s.isPhoto);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-end overflow-y-auto bg-gradient-to-t from-night via-night/55 to-night/10 sm:justify-center sm:bg-gradient-to-r sm:from-night/90 sm:via-night/45 sm:to-transparent">
      <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-24 sm:px-10 sm:pb-16">
        <div className="max-w-xl text-white">
          <p className="animate-rise text-xs font-semibold uppercase tracking-[0.3em] text-sky-200/90 [animation-delay:60ms]">
            Сәкен Сейфуллин · «Көкшетау» поэмасы
          </p>
          <h1 className="mt-3 animate-rise font-serif text-6xl font-semibold leading-none tracking-tight [animation-delay:140ms] sm:text-8xl">Көкшетау</h1>
          <p className="mt-4 animate-rise text-lg text-white/85 [animation-delay:220ms] sm:text-xl">360° виртуалды әдеби саяхат</p>
          <p className="mt-4 max-w-md animate-rise text-sm leading-relaxed text-white/70 [animation-delay:300ms] sm:text-base">
            Ақын жырлаған көлдер мен таулардың арасына барып, Бурабай, Оқжетпес, Жұмбақтас, Жеке батыр және Абылай алаңын өз көзіңізбен көріңіз.
          </p>

          <div className="mt-8 flex animate-rise flex-col gap-3 [animation-delay:380ms] sm:flex-row">
            <button
              onClick={() => startTour()}
              className="inline-flex items-center justify-center gap-2.5 rounded-full bg-white px-7 py-4 text-base font-semibold text-ink shadow-xl shadow-black/20 transition hover:-translate-y-0.5 hover:bg-sky-50"
            >
              <IconPlay /> Виртуалды саяхатты бастау
            </button>
            <button
              onClick={() => void enterVR()}
              className="inline-flex items-center justify-center gap-2.5 rounded-full border border-white/40 bg-white/10 px-7 py-4 text-base font-semibold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/20"
            >
              <IconHeadset /> VR режиміне өту
            </button>
          </div>
          <p className="mt-2 animate-rise pl-1 text-xs text-white/55 [animation-delay:420ms]">
            {vr === null ? "VR қолдауы тексерілуде…" : vr ? "VR көзілдірігі табылды — шлемнің браузерінде ашыңыз." : "Бұл құрылғыда VR жоқ — 360° режимде көруге болады."}
          </p>

          <div className="mt-6 flex animate-rise flex-wrap gap-2 [animation-delay:460ms]">
            <button onClick={() => openPanel("picker")} className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-white/90 ring-1 ring-white/25 transition hover:bg-white/10">
              <IconMap width={18} height={18} /> Локацияларды таңдау
            </button>
            <button onClick={() => openPanel("about")} className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-white/90 ring-1 ring-white/25 transition hover:bg-white/10">
              <IconBook width={18} height={18} /> Сабақ туралы
            </button>
          </div>
        </div>
      </div>
      <p className="pointer-events-none absolute bottom-3 right-4 hidden max-w-xs text-right text-[11px] leading-snug text-white/50 sm:block">
        {loading ? "Панорама дайындалуда…" : isPhoto ? "" : "Фондағы көрініс — демонстрациялық иллюстрация, нақты фотосурет емес."}
      </p>
    </div>
  );
}
