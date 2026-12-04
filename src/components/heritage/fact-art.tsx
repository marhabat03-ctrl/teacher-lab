import type { ReactNode } from "react";
import type { FactArt as ArtId } from "@/data/heritage-facts";

/**
 * Original flat illustrations for the heritage facts (drawn in SVG, not photos),
 * so they stay crisp, light and identical online and offline.
 */
const sky = (id: string, top: string, bottom: string) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient>
);

const ART: Record<ArtId, ReactNode> = {
  botai: (
    <>
      <defs>{sky("g-botai", "#f6d8a8", "#fbeed6")}</defs>
      <rect width="320" height="180" fill="url(#g-botai)" />
      <circle cx="250" cy="52" r="20" fill="#f2b15a" />
      <path d="M0 132 Q80 112 160 126 T320 120 V180 H0Z" fill="#c9a46a" />
      <path d="M0 150 Q100 138 200 150 T320 146 V180 H0Z" fill="#a9824a" />
      {/* horse */}
      <g fill="#6b3f22">
        <path d="M118 104 q14-14 46-10 q22 2 30 -6 l8 -22 q4 -6 10 -2 l14 14 q4 6 -2 9 l-10 -2 -6 14 q-4 16 -14 18 l-56 2 q-14 -2 -20 -15z" />
        <rect x="128" y="112" width="6" height="30" rx="2" /><rect x="142" y="114" width="6" height="28" rx="2" />
        <rect x="178" y="114" width="6" height="28" rx="2" /><rect x="190" y="112" width="6" height="30" rx="2" />
        <path d="M118 104 q-14 4 -16 22 q8 -8 18 -12z" />
      </g>
      <path d="M203 70 q8 -4 12 4" stroke="#3d2412" strokeWidth="3" fill="none" />
      {/* clay pot */}
      <path d="M58 128 q-6 -18 4 -30 h28 q10 12 4 30 q-18 8 -36 0z" fill="#b5653a" />
      <path d="M62 104 h28" stroke="#8a4524" strokeWidth="3" />
      <path d="M60 116 l6 -4 6 4 6 -4 6 4 6 -4" stroke="#f3d9b4" strokeWidth="2" fill="none" />
    </>
  ),
  apple: (
    <>
      <defs>{sky("g-apple", "#cfe6f3", "#eef6ea")}</defs>
      <rect width="320" height="180" fill="url(#g-apple)" />
      <path d="M0 110 L60 52 L100 84 L160 30 L220 88 L260 60 L320 104 V180 H0Z" fill="#8fa9b8" />
      <path d="M140 46 L160 30 L180 48 L170 46 L160 52 L150 46Z" fill="#fff" />
      <path d="M0 140 Q160 112 320 140 V180 H0Z" fill="#7fae5c" />
      <rect x="152" y="98" width="12" height="52" rx="4" fill="#6b4a2e" />
      <circle cx="158" cy="86" r="38" fill="#4f8f3a" /><circle cx="130" cy="96" r="24" fill="#5a9c43" /><circle cx="188" cy="96" r="24" fill="#5a9c43" />
      {[[140, 76], [170, 70], [186, 98], [126, 100], [158, 104], [150, 62]].map(([x, y], i) => (
        <g key={i}><circle cx={x} cy={y} r="7" fill="#d8402e" /><circle cx={x - 2} cy={y - 2} r="2" fill="#f4a08f" /></g>
      ))}
      <g transform="translate(240 132)"><circle r="14" fill="#d8402e" /><path d="M0 -14 q2 -8 8 -9" stroke="#5c3b1e" strokeWidth="2.5" fill="none" /><path d="M2 -16 q10 -8 16 -2 q-8 6 -16 2z" fill="#5a9c43" /></g>
    </>
  ),
  tulip: (
    <>
      <defs>{sky("g-tulip", "#bfe0f2", "#f2f5e3")}</defs>
      <rect width="320" height="180" fill="url(#g-tulip)" />
      <path d="M0 122 Q160 96 320 120 V180 H0Z" fill="#b9cf7a" />
      <path d="M0 146 Q160 128 320 150 V180 H0Z" fill="#9dbb5e" />
      {[[40, 140, "#e2412f"], [78, 128, "#f2c230"], [116, 146, "#e2412f"], [160, 122, "#e2412f"], [204, 142, "#f08a2c"], [244, 128, "#e2412f"], [284, 146, "#f2c230"]].map(([x, y, c], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M0 0 V34" stroke="#4d7f2e" strokeWidth="3" />
          <path d="M0 26 q-14 -6 -14 -22 q10 6 14 18z" fill="#5e9338" />
          <path d="M-10 -2 q-2 -16 4 -22 l6 8 6 -8 q6 6 4 22 q-10 8 -20 0z" fill={c as string} />
        </g>
      ))}
    </>
  ),
  golden: (
    <>
      <defs>
        <radialGradient id="g-golden" cx="0.5" cy="0.45" r="0.7"><stop offset="0" stopColor="#3a2b5c" /><stop offset="1" stopColor="#1b1430" /></radialGradient>
        <linearGradient id="g-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe08a" /><stop offset="1" stopColor="#c98c1c" /></linearGradient>
      </defs>
      <rect width="320" height="180" fill="url(#g-golden)" />
      <ellipse cx="160" cy="168" rx="110" ry="10" fill="#120d22" />
      <g fill="url(#g-gold)">
        <path d="M150 14 l10 -10 10 10 v18 h-20z" />
        <path d="M140 32 h40 l4 20 h-48z" />
        <circle cx="160" cy="62" r="11" fill="#e9b884" />
        <path d="M134 76 q26 -8 52 0 l10 66 h-72z" />
        <rect x="136" y="142" width="18" height="24" rx="3" /><rect x="166" y="142" width="18" height="24" rx="3" />
        <path d="M134 80 l-14 44 8 2 14 -36z" /><path d="M186 80 l14 44 -8 2 -14 -36z" />
      </g>
      <g fill="#8a5a0e">{Array.from({ length: 5 }, (_, r) => Array.from({ length: 4 }, (_, c) => <rect key={`${r}-${c}`} x={142 + c * 10} y={86 + r * 11} width="5" height="5" rx="1" />))}</g>
      <path d="M148 46 l4 -6 4 6 4 -6 4 6 4 -6 4 6" stroke="#8a5a0e" strokeWidth="1.6" fill="none" />
      {[[60, 40], [270, 60], [240, 26], [80, 120], [256, 130]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.8" fill="#ffe08a" opacity=".7" />)}
    </>
  ),
  yasawi: (
    <>
      <defs>{sky("g-yasawi", "#9fd0ee", "#f4e8cf")}</defs>
      <rect width="320" height="180" fill="url(#g-yasawi)" />
      <rect y="150" width="320" height="30" fill="#d9c08f" />
      <g fill="#c8a06a">
        <rect x="70" y="80" width="180" height="72" />
        <rect x="56" y="60" width="64" height="92" />
      </g>
      <rect x="74" y="88" width="28" height="64" rx="14" fill="#7a5530" />
      <path d="M64 60 h48 v8 h-48z" fill="#2f7ec2" />
      <path d="M150 80 q0 -44 40 -48 q40 4 40 48z" fill="#2f7ec2" />
      <path d="M160 80 q2 -36 30 -40" stroke="#68b2e6" strokeWidth="4" fill="none" />
      <rect x="188" y="24" width="4" height="12" fill="#c8a06a" />
      <g fill="#2f7ec2">{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={128 + i * 24} y="112" width="10" height="20" rx="5" />)}</g>
      <path d="M70 100 h180" stroke="#2f7ec2" strokeWidth="3" strokeDasharray="6 4" />
    </>
  ),
  tamgaly: (
    <>
      <rect width="320" height="180" fill="#e9c79a" />
      <path d="M0 0 H320 V180 H0Z M20 20 Q160 4 300 22 L310 160 Q160 176 12 158Z" fill="#d7ac76" fillRule="evenodd" />
      <path d="M14 18 Q160 2 304 20 L312 162 Q160 178 10 160Z" fill="#8c5a36" />
      <g stroke="#f0c99a" strokeWidth="3" fill="none" strokeLinecap="round">
        {/* sun-headed figure */}
        <circle cx="90" cy="58" r="12" />
        {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <path key={i} d={`M${90 + Math.cos(a) * 15} ${58 + Math.sin(a) * 15} L${90 + Math.cos(a) * 22} ${58 + Math.sin(a) * 22}`} />; })}
        <path d="M90 70 V108 M74 84 Q90 78 106 84 M90 108 L78 130 M90 108 L102 130" />
        {/* deer */}
        <path d="M170 110 q20 -10 50 -4 M174 108 l-4 24 M186 110 l-2 22 M206 108 l2 24 M216 108 l4 22 M220 104 l10 -14 q4 -2 6 2" />
        <path d="M232 90 l-6 -16 M232 90 l6 -18 M228 80 l-8 -4 M236 78 l8 -6" />
        {/* hunter with bow */}
        <path d="M262 64 v30 M262 94 l-8 18 M262 94 l8 18 M252 74 q-10 10 0 20 M252 74 L252 94" />
      </g>
    </>
  ),
  farabi: (
    <>
      <defs>{sky("g-farabi", "#1f3355", "#3f5b86")}</defs>
      <rect width="320" height="180" fill="url(#g-farabi)" />
      {[[30, 24], [80, 50], [120, 18], [280, 30], [240, 60], [300, 90], [200, 20]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill="#fff" />)}
      <circle cx="56" cy="40" r="14" fill="#fbeab8" /><circle cx="62" cy="36" r="12" fill="#1f3355" />
      {/* astrolabe */}
      <g transform="translate(232 98)" stroke="#e9c46a" fill="none" strokeWidth="2.5">
        <circle r="44" /><circle r="30" /><path d="M-44 0 H44 M0 -44 V44 M-31 -31 L31 31" /><circle cy="-52" r="6" />
      </g>
      {/* book & qobyz-like instrument */}
      <path d="M40 150 l60 -10 60 10 v-48 l-60 -10 -60 10z" fill="#f3e6c8" />
      <path d="M100 140 V92" stroke="#c8b48a" strokeWidth="2" />
      <g stroke="#b59a6a" strokeWidth="1.5">{[0, 1, 2, 3].map((i) => <path key={i} d={`M52 ${110 + i * 9} L90 ${104 + i * 9} M110 ${104 + i * 9} L148 ${110 + i * 9}`} />)}</g>
      <rect x="20" y="152" width="280" height="28" fill="#13213a" />
    </>
  ),
  baikonur: (
    <>
      <defs>{sky("g-baikonur", "#0e1b3d", "#f29a5c")}</defs>
      <rect width="320" height="180" fill="url(#g-baikonur)" />
      {[[30, 20], [70, 44], [260, 16], [290, 50], [200, 30]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.5" fill="#fff" />)}
      <path d="M0 158 Q160 146 320 158 V180 H0Z" fill="#5a3b2a" />
      <path d="M118 158 v-90 h8 v90 M118 80 h-16 M118 110 h-16" stroke="#2b2b3a" strokeWidth="4" fill="none" />
      <g>
        <path d="M160 22 q12 16 12 44 v62 h-24 v-62 q0 -28 12 -44z" fill="#eef1f6" />
        <path d="M148 98 l-12 32 h12z M172 98 l12 32 h-12z" fill="#c8392e" />
        <circle cx="160" cy="68" r="6" fill="#4f8fd6" />
        <rect x="148" y="118" width="24" height="6" fill="#c8392e" />
        <path d="M150 130 q10 30 0 34 q10 -4 10 0 q0 -4 10 0 q-10 -4 0 -34z" fill="#ffd166" />
        <path d="M154 130 q6 18 6 22 q0 -4 6 -22z" fill="#fff4cc" />
      </g>
      <path d="M110 164 q-30 -10 -60 2 q40 -4 60 6z M210 164 q30 -10 60 2 q-40 -4 -60 6z" fill="#f6e1c4" opacity=".75" />
    </>
  ),
  yurt: (
    <>
      <defs>{sky("g-yurt", "#a9d6f0", "#eaf4e4")}</defs>
      <rect width="320" height="180" fill="url(#g-yurt)" />
      <path d="M0 138 Q160 120 320 140 V180 H0Z" fill="#8cbf60" />
      <g>
        <path d="M86 140 V100 q74 -64 148 0 V140z" fill="#f7f1e4" />
        <path d="M86 100 q74 -64 148 0" fill="none" stroke="#b9442e" strokeWidth="6" />
        <path d="M86 112 H234" stroke="#b9442e" strokeWidth="5" />
        <path d="M92 112 l10 8 10 -8 10 8 10 -8 10 8 10 -8 10 8 10 -8 10 8 10 -8 10 8 10 -8 10 8 10 -8" stroke="#e9b84a" strokeWidth="2" fill="none" />
        <rect x="146" y="112" width="28" height="28" fill="#a3542c" />
        <path d="M160 112 V140" stroke="#e9b84a" strokeWidth="1.5" />
      </g>
      {/* shanyrak */}
      <g transform="translate(160 54)">
        <ellipse rx="16" ry="5" fill="none" stroke="#7a4a24" strokeWidth="3" />
        <path d="M-12 0 L12 0 M-8 -3 L8 3 M-8 3 L8 -3" stroke="#7a4a24" strokeWidth="2" />
      </g>
      <path d="M270 140 q-4 -20 4 -34 q8 14 4 34z" fill="#6aa040" />
    </>
  ),
  dombyra: (
    <>
      <rect width="320" height="180" fill="#f4e2c2" />
      <g opacity=".25" stroke="#b9442e" strokeWidth="3" fill="none">
        {[20, 260].map((x) => <path key={x} d={`M${x} 90 q20 -40 40 0 q-20 40 -40 0z M${x + 20} 50 v80`} />)}
      </g>
      <g transform="rotate(-28 160 96)">
        <path d="M74 96 q0 -36 40 -36 q30 0 40 24 h120 v24 h-120 q-10 24 -40 24 q-40 0 -40 -36z" fill="#9a5a2c" />
        <path d="M88 96 q0 -26 28 -26 q22 0 28 26 q-6 26 -28 26 q-28 0 -28 -26z" fill="#c4813f" />
        <rect x="150" y="88" width="128" height="16" fill="#6b3d1c" />
        {[166, 182, 198, 214, 230, 246].map((x) => <path key={x} d={`M${x} 88 v16`} stroke="#e9c46a" strokeWidth="1.5" />)}
        <path d="M100 92 H286 M100 100 H286" stroke="#f6efe0" strokeWidth="1.2" />
        <rect x="278" y="84" width="18" height="24" rx="3" fill="#5a3216" />
      </g>
      <g fill="#3b2a20">
        <circle cx="58" cy="150" r="5" /><path d="M63 150 V124 l14 -4 v6 l-14 4" />
        <circle cx="262" cy="40" r="5" /><path d="M267 40 V14" stroke="#3b2a20" strokeWidth="2" />
      </g>
    </>
  ),
  asyk: (
    <>
      <rect width="320" height="180" fill="#e8d6b0" />
      <path d="M0 120 H320 V180 H0Z" fill="#cdb284" />
      <ellipse cx="160" cy="146" rx="120" ry="16" fill="none" stroke="#9c7c4a" strokeWidth="2" strokeDasharray="6 6" />
      {[[100, 140, 0], [136, 150, 20], [172, 142, -15], [208, 150, 10], [236, 138, -25], [70, 150, 30]].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M-12 -6 q-6 6 0 12 q6 -2 12 -2 q6 0 12 2 q6 -6 0 -12 q-6 2 -12 2 q-6 0 -12 -2z" fill="#f4ead6" stroke="#b49a6a" strokeWidth="1.5" />
          <ellipse rx="4" ry="2.5" fill="#d9c49c" />
        </g>
      ))}
      <g transform="translate(220 64) rotate(-20)">
        <path d="M-22 -10 q-10 10 0 20 q10 -4 22 -4 q12 0 22 4 q10 -10 0 -20 q-10 4 -22 4 q-12 0 -22 -4z" fill="#c8392e" stroke="#7d2018" strokeWidth="2" />
        <ellipse rx="7" ry="4" fill="#e66a5c" />
      </g>
      <path d="M206 88 q-30 30 -62 46" stroke="#7d2018" strokeWidth="2" strokeDasharray="4 5" fill="none" />
      <g transform="translate(24 76)" fill="#7d5b30" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">
        <text x="0" y="0">алшы · тәйкі</text><text x="0" y="16">бүк · шік</text>
      </g>
    </>
  ),
  land: (
    <>
      <rect width="320" height="180" fill="#d9eef8" />
      <path d="M30 70 q20 -30 70 -36 q30 -18 70 -8 q40 -10 70 8 q30 0 50 30 q-6 20 -24 30 q-10 30 -40 34 q-30 -4 -60 14 q-40 -4 -60 -24 q-30 4 -50 -10 q-30 -10 -26 -38z" fill="#f2d68a" stroke="#c49a3a" strokeWidth="2" />
      <path d="M30 70 q-16 30 0 60 q12 -6 14 -22 q-10 -16 -14 -38z" fill="#5fa8d8" />
      <path d="M176 108 q20 -10 40 -4 q-18 4 -40 4z" fill="#5fa8d8" />
      <circle cx="112" cy="96" r="7" fill="#5fa8d8" />
      <g transform="translate(212 74)"><circle r="6" fill="#c8392e" /><circle r="2.5" fill="#fff" /></g>
      <path d="M212 80 v-24" stroke="#5a3216" strokeWidth="2" />
      <path d="M212 56 h22 l-6 6 6 6 h-22z" fill="#2fa6c8" />
      <circle cx="221" cy="62" r="3" fill="#f2c230" />
      <g fill="#c49a3a" fontSize="10" fontWeight="700" fontFamily="system-ui, sans-serif"><text x="20" y="162">Каспий</text><text x="168" y="128">Балқаш</text></g>
    </>
  ),
};

export function FactArt({ id, title }: { id: ArtId; title: string }) {
  return (
    <svg viewBox="0 0 320 180" role="img" aria-label={title} className="block h-auto w-full" preserveAspectRatio="xMidYMid slice">
      {ART[id]}
    </svg>
  );
}
