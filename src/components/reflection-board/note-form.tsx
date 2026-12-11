"use client";

import { useActionState, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { submitNote, type NoteFormState } from "@/lib/actions/reflection-boards";
import { ORNAMENTS, OrnamentBadge, ornamentById } from "./ornaments";

const NOTE_MAX = 600;

export function NoteForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState<NoteFormState, FormData>(submitNote, {});
  const [ornament, setOrnament] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [again, setAgain] = useState<number | null>(null);

  // after a successful send, show the "your ornament is on the board" screen until the visitor asks to write again
  if (state.sent && again !== state.sent.at) {
    const o = ornamentById(state.sent.ornament);
    return (
      <div className="mt-6 flex flex-col items-center text-center" role="status">
        <OrnamentBadge id={o.id} size={140} className="animate-pop" />
        <p className="mt-4 text-[20px] font-bold">Рақмет! «{o.name}» оюыңыз тақтаға түсті.</p>
        <p className="mt-1 text-[14.5px] text-[#1F3A5F]/75">Мұғалім оюды басқанда пікіріңіз ашылады.</p>
        <button
          type="button"
          onClick={() => { setAgain(state.sent!.at); setText(""); setOrnament(null); }}
          className="mt-6 rounded-full border border-[#1F3A5F]/25 px-5 py-2.5 text-[14px] font-semibold hover:border-[#1F3A5F]"
        >
          Тағы пікір қалдыру
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="mt-6 space-y-5">
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="ornament" value={ornament ?? -1} />
      {/* honeypot for bots */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-px w-px opacity-0" />

      <fieldset>
        <legend className="mb-2 text-[15px] font-bold">1. Өз оюыңызды таңдаңыз</legend>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5" role="radiogroup" aria-label="Ою-өрнектер">
          {ORNAMENTS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={ornament === o.id}
              onClick={() => setOrnament(o.id)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-2xl border-2 p-1.5 pb-2 transition",
                ornament === o.id ? "border-[#2A9D8F] bg-[#2A9D8F]/10" : "border-transparent hover:bg-[#F7F0E1]",
              )}
            >
              <OrnamentBadge id={o.id} size={58} />
              <span className="text-[11px] font-semibold leading-tight">{o.name}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="rn-text" className="mb-2 block text-[15px] font-bold">2. Пікіріңізді жазыңыз</label>
        <textarea
          id="rn-text"
          name="text"
          required
          minLength={2}
          maxLength={NOTE_MAX}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          placeholder="Сабақта не ұнады? Не жаңалық білдіңіз? Не қиын болды?"
          className="w-full resize-y rounded-2xl border border-[#EAD9B8] bg-white px-4 py-3 text-[16px] leading-relaxed outline-none focus:border-[#2A9D8F]"
        />
        <p className="mt-1 text-right text-[12px] text-[#1F3A5F]/60">{text.length} / {NOTE_MAX}</p>
      </div>

      <div>
        <label htmlFor="rn-name" className="mb-2 block text-[14px] font-semibold">Атыңыз <span className="font-normal text-[#1F3A5F]/60">(міндетті емес)</span></label>
        <input id="rn-name" name="name" maxLength={40} autoComplete="given-name" className="w-full rounded-xl border border-[#EAD9B8] bg-white px-4 py-3 text-[16px] outline-none focus:border-[#2A9D8F]" />
      </div>

      {state.error && <p className="rounded-xl bg-[#C8643B]/10 px-4 py-3 text-[14px] font-semibold text-[#9c4a29]" role="alert">{state.error}</p>}
      {ornament === null && text.trim().length > 1 && <p className="text-[13px] text-[#9c4a29]">Жіберу үшін алдымен оюды таңдаңыз.</p>}

      <button
        type="submit"
        disabled={pending || ornament === null || text.trim().length < 2}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1F3A5F] px-5 py-3.5 text-[16px] font-semibold text-white transition hover:bg-[#2A9D8F] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : ornament !== null ? <OrnamentBadge id={ornament} size={26} /> : <Send className="h-5 w-5" />}
        Тақтаға жіберу
      </button>
    </form>
  );
}
