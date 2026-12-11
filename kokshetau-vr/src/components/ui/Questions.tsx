import { useEffect, useState } from "react";
import { LESSON, type QuestionId } from "../../data/lesson";
import { LOCATIONS, locationById } from "../../data/locations";
import { goTo, openPanel, useTour } from "../../state/tourStore";
import { IconCheck, IconCopy, IconDownload } from "./icons";
import { Modal } from "./Modal";

const KEY = "kokshetau-vr:answers";

type Answers = { name: string } & Record<QuestionId, string>;
const empty: Answers = { name: "", nature: "", recognize: "", impression: "" };

function load(): Answers {
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return empty;
  }
}

/**
 * Мұғалімнің сұрақтары. Жауаптар осы құрылғыда автоматты сақталады;
 * оқушы оларды мәтін файлы ретінде жүктеп алып немесе көшіріп, мұғалімге жібере алады.
 */
export function Questions() {
  const visited = useTour((s) => s.visited);
  const [a, setA] = useState<Answers>(load);
  const [done, setDone] = useState<null | "saved" | "copied" | "downloaded">(null);
  const seen = LOCATIONS.filter((l) => visited.includes(l.id));
  const missing = LOCATIONS.filter((l) => !visited.includes(l.id));
  const answered = LESSON.questions.filter((q) => a[q.id].trim().length > 0).length;

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(a));
    } catch {
      /* private mode — answers stay in memory */
    }
  }, [a]);

  const text = () =>
    [
      `«Көкшетау» — 360° VR әдеби саяхат`,
      `Оқушы: ${a.name || "—"}`,
      `Күні: ${new Date().toLocaleString("kk-KZ")}`,
      `Көрген локациялары: ${seen.map((l) => l.name).join(", ") || "—"}`,
      "",
      ...LESSON.questions.flatMap((q, i) => [`${i + 1}. ${q.text}`, a[q.id].trim() || "(жауап жоқ)", ""]),
    ].join("\n");

  const flashDone = (v: typeof done) => {
    setDone(v);
    setTimeout(() => setDone(null), 2500);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([text()], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `kokshetau-zhauaptar${a.name ? "-" + a.name.trim().replace(/\s+/g, "_") : ""}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    flashDone("downloaded");
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text());
      flashDone("copied");
    } catch {
      download();
    }
  };

  return (
    <Modal title="Мұғалімнің сұрақтары" onClose={() => openPanel(null)}>
      <div className="rounded-2xl bg-mist p-4">
        <p className="text-sm font-semibold">Сіз көрген орындар: {seen.length} / {LOCATIONS.length}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {LOCATIONS.map((l) => (
            <span key={l.id} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${visited.includes(l.id) ? "bg-pine text-white" : "bg-white text-ink/50"}`}>
              {visited.includes(l.id) && <IconCheck width={12} height={12} />} {l.name}
            </span>
          ))}
        </div>
        {missing.length > 0 && (
          <p className="mt-3 text-xs text-ink/65">
            Әлі көрмеген орын бар.{" "}
            <button className="font-semibold text-lake underline-offset-2 hover:underline" onClick={() => goTo(missing[0].id)}>
              {locationById(missing[0].id).name} локациясына өту →
            </button>
          </p>
        )}
      </div>

      <label className="mt-5 block">
        <span className="text-sm font-semibold">Аты-жөніңіз</span>
        <input
          value={a.name}
          onChange={(e) => setA({ ...a, name: e.target.value })}
          maxLength={80}
          placeholder="Мысалы: Айгерім Серікова, 8 «Ә»"
          className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none transition focus:border-lake focus:ring-4 focus:ring-lake/15"
        />
      </label>

      <div className="mt-5 space-y-5">
        {LESSON.questions.map((q, i) => (
          <label key={q.id} className="block">
            <span className="flex gap-2 text-base font-semibold">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-lake text-xs text-white">{i + 1}</span>
              {q.text}
            </span>
            <span className="mt-1 block pl-8 text-xs text-ink/55">{q.hint}</span>
            <textarea
              value={a[q.id]}
              onChange={(e) => setA({ ...a, [q.id]: e.target.value })}
              rows={3}
              maxLength={1500}
              className="mt-2 w-full resize-y rounded-xl border border-ink/15 bg-white px-4 py-3 leading-relaxed outline-none transition focus:border-lake focus:ring-4 focus:ring-lake/15"
              placeholder="Жауабыңызды жазыңыз…"
            />
          </label>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-2 border-t border-ink/10 pt-5 sm:flex-row sm:items-center">
        <p className="flex-1 text-xs text-ink/55">
          {done === "copied" ? "Мәтін көшірілді — мұғалімге жіберіңіз." : done === "downloaded" ? "Файл жүктелді." : `Жауап берілді: ${answered}/${LESSON.questions.length}. Жауаптар осы құрылғыда автоматты сақталады.`}
        </p>
        <button onClick={() => void copy()} className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-lake ring-1 ring-lake/30 transition hover:bg-lake/5">
          <IconCopy width={17} height={17} /> Көшіру
        </button>
        <button onClick={download} className="inline-flex items-center justify-center gap-2 rounded-full bg-lake px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-lake/25 transition hover:bg-lake-dark">
          <IconDownload width={17} height={17} /> Жүктеп алу (.txt)
        </button>
      </div>
    </Modal>
  );
}
