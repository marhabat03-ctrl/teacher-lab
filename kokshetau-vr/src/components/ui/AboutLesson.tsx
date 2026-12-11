import { LESSON } from "../../data/lesson";
import { LOCATIONS } from "../../data/locations";
import { openPanel } from "../../state/tourStore";
import { Modal } from "./Modal";

/** "Сабақ туралы": goals, steps, controls and a note on the demo panoramas. */
export function AboutLesson() {
  return (
    <Modal title="Сабақ туралы" onClose={() => openPanel(null)} wide>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-lake">{LESSON.subtitle}</p>
      <h3 className="mt-1 font-serif text-2xl font-semibold">{LESSON.title}</h3>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section>
          <h4 className="font-semibold">Сабақтың мақсаты</h4>
          <ul className="mt-2 space-y-2 text-sm leading-relaxed text-ink/75">
            {LESSON.goals.map((g) => (
              <li key={g} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-lake" />{g}</li>
            ))}
          </ul>
        </section>
        <section>
          <h4 className="font-semibold">Саяхат барысы</h4>
          <ol className="mt-2 space-y-2 text-sm leading-relaxed text-ink/75">
            {LESSON.steps.map((s, i) => (
              <li key={s} className="flex gap-2.5"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-lake/10 text-xs font-semibold text-lake">{i + 1}</span>{s}</li>
            ))}
          </ol>
        </section>
      </div>

      <section className="mt-6">
        <h4 className="font-semibold">Локациялар</h4>
        <div className="mt-2 flex flex-wrap gap-2">
          {LOCATIONS.map((l, i) => (
            <span key={l.id} className="rounded-full bg-mist px-3 py-1 text-sm">{i + 1}. {l.name}</span>
          ))}
        </div>
      </section>

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { t: "Компьютерде", d: "Тінтуірмен сүйреп айналдырыңыз, дөңгелекпен жақындатыңыз, ← → пернелерімен бұрылыңыз." },
          { t: "Телефонда", d: "Саусақпен сүйреңіз немесе «Гироскоп» батырмасын басып, телефонды бұрыңыз. Екі саусақпен жақындатыңыз." },
          { t: "VR көзілдірігінде", d: "Басыңызды бұрыңыз. Оң жақтағы мәзірді контроллер сәулесімен басыңыз немесе батырмаға 2 секунд қарап тұрыңыз." },
        ].map((c) => (
          <div key={c.t} className="rounded-2xl bg-mist p-4">
            <p className="text-sm font-semibold">{c.t}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/70">{c.d}</p>
          </div>
        ))}
      </section>

      <p className="mt-6 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
        <b>Ескерту:</b> қазіргі панорамалар — бағдарламалық түрде салынған демонстрациялық иллюстрациялар, нақты фотосуреттер емес.
        Нақты 360° фотосуреттерді <code className="rounded bg-white/70 px-1">public/panoramas/</code> папкасына қосқанда, олар автоматты түрде көрсетіледі.
        Локация сипаттамалары — қысқа анықтама; мұғалім оларды <code className="rounded bg-white/70 px-1">src/data/locations.ts</code> файлында толықтыра алады.
      </p>
    </Modal>
  );
}
