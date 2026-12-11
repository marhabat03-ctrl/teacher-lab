"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { cn } from "@/lib/utils";

const LANDSCAPE = "/ornaments/qoshqarmuiiz-landscape.svg";
const PORTRAIT = "/ornaments/qoshqarmuiiz-portrait.svg";
const NAVY = "#1F3A5F";

/**
 * Reflection "paper": a Kazakh қошқармүйіз ornament frame with the writing area inside.
 * Landscape frame from the `sm` breakpoint up, a portrait one on phones.
 */
export function ReflectionSheet({ value, onChange, disabled, maxLength = 6000 }: { value: string; onChange: (v: string) => void; disabled?: boolean; maxLength?: number }) {
  const [saving, setSaving] = useState(false);

  async function savePng() {
    setSaving(true);
    try {
      const W = 3200, H = 2240;
      const img = new Image();
      img.src = LANDSCAPE;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const g = c.getContext("2d");
      if (!g) return;
      g.fillStyle = "#FFFFFF";
      g.fillRect(0, 0, W, H);
      g.drawImage(img, 0, 0, W, H);
      const x0 = 0.15 * W + 8, maxW = 0.7 * W - 16, top = 0.205 * H, bottom = 0.795 * H;
      // shrink the type until the whole text fits inside the frame
      let fs = 56;
      let lines: string[] = [];
      for (; fs >= 26; fs -= 4) {
        g.font = `${fs}px "Noto Sans", "Segoe UI", Arial, sans-serif`;
        lines = wrap(g, value, maxW);
        if (lines.length * fs * 1.9 <= bottom - top) break;
      }
      g.fillStyle = NAVY;
      const lh = fs * 1.9;
      lines.forEach((l, i) => {
        const y = top + lh * (i + 0.75);
        if (y < bottom) g.fillText(l, x0, y);
      });
      const a = document.createElement("a");
      a.download = "reflexia.png";
      a.href = c.toDataURL("image/png");
      a.click();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="relative mx-auto aspect-[1120/1600] w-full max-w-[460px] overflow-hidden rounded-2xl border border-line bg-white sm:aspect-[1600/1120] sm:max-w-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PORTRAIT} alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full select-none sm:hidden" draggable={false} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LANDSCAPE} alt="" aria-hidden className="pointer-events-none absolute inset-0 hidden h-full w-full select-none sm:block" draggable={false} />
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          maxLength={maxLength}
          spellCheck={false}
          aria-label="Рефлексия мәтіні"
          placeholder="Ойыңызды осында еркін жазыңыз…"
          className={cn(
            "absolute inset-x-[15%] inset-y-[15%] resize-none border-0 bg-transparent px-1 text-[14px] leading-[2em] outline-none sm:inset-x-[15%] sm:inset-y-[20.5%] sm:text-[16px]",
            "placeholder:text-[#B9AE97] disabled:cursor-default",
          )}
          style={{
            color: NAVY,
            caretColor: "#C8643B",
            backgroundImage: "repeating-linear-gradient(to bottom, transparent 0, transparent calc(2em - 1px), #EFE4CF calc(2em - 1px), #EFE4CF 2em)",
            backgroundAttachment: "local",
          }}
        />
      </div>
      {value.trim() && (
        <div className="flex justify-end">
          <button type="button" onClick={savePng} disabled={saving} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[12.5px] font-semibold text-ink-muted transition hover:border-gold-200 hover:text-ink disabled:opacity-60">
            <Download className="h-3.5 w-3.5" /> PNG сақтау
          </button>
        </div>
      )}
    </div>
  );
}

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const t = line ? `${line} ${word}` : word;
      if (g.measureText(t).width > maxW && line) {
        out.push(line);
        line = word;
      } else line = t;
    }
    out.push(line);
  }
  return out;
}
