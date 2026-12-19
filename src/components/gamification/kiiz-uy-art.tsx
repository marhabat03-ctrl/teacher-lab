/*
 * «Киіз үй тігу және дастарқан жаю» ойынының суреттері (таза SVG, серверде де, клиентте де жұмыс істейді).
 * `built` — қанша бөлік орнатылғаны (0–10). Әр бөлік пайда болғанда өз анимациясымен шығады.
 */

const WOOD = "#B07A43";
const WOOD_DARK = "#7A4A26";
const FELT = "#F1E8D4";
const FELT_EDGE = "#CDBE9C";
const RED = "#B5452B";
const GOLD = "#C9A24B";
const NAVY = "#1F3A5F";

const STYLE = `
.kz-rise{animation:kz-rise .8s cubic-bezier(.2,.8,.2,1) both;transform-box:fill-box;transform-origin:50% 100%}
.kz-drop{animation:kz-drop .9s cubic-bezier(.2,.8,.2,1) both;transform-box:fill-box;transform-origin:50% 0%}
.kz-pop{animation:kz-pop .7s cubic-bezier(.2,1.4,.4,1) both;transform-box:fill-box;transform-origin:50% 50%}
.kz-smoke{animation:kz-smoke 3.2s ease-in infinite;transform-box:fill-box;transform-origin:50% 100%}
@keyframes kz-rise{from{opacity:0;transform:translateY(18px) scaleY(.6)}to{opacity:1;transform:none}}
@keyframes kz-drop{from{opacity:0;transform:translateY(-40px)}to{opacity:1;transform:none}}
@keyframes kz-pop{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
@keyframes kz-smoke{0%{opacity:0;transform:translateY(8px) scale(.8)}25%{opacity:.75}100%{opacity:0;transform:translateY(-34px) scale(1.25)}}
@media (prefers-reduced-motion:reduce){.kz-rise,.kz-drop,.kz-pop,.kz-smoke{animation:none}}
`;

/** Киіз үй, бүйірінен. */
export function YurtScene({ built, className, idPrefix = "y" }: { built: number; className?: string; idPrefix?: string }) {
  const has = (i: number) => built > i;
  const p = idPrefix;
  const uyks = Array.from({ length: 12 }, (_, i) => ({ x0: 90 + i * 20, x1: 172 + (i * 56) / 11 }));
  return (
    <svg viewBox="0 0 400 280" className={className} role="img" aria-label={`Киіз үй: ${Math.min(built, 10)} / 10 бөлік`}>
      <style>{STYLE}</style>
      <defs>
        <linearGradient id={`${p}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#CFE3EC" />
          <stop offset="1" stopColor="#F6EEDC" />
        </linearGradient>
        <clipPath id={`${p}-walls`}><rect x="90" y="160" width="220" height="80" /></clipPath>
        <pattern id={`${p}-band`} width="16" height="10" patternUnits="userSpaceOnUse">
          <rect width="16" height="10" fill={RED} />
          <path d="M8 1 L13 5 L8 9 L3 5 Z" fill={GOLD} />
        </pattern>
      </defs>

      {/* табиғат */}
      <rect width="400" height="280" fill={`url(#${p}-sky)`} />
      <circle cx="340" cy="52" r="20" fill="#F2C766" opacity=".9" />
      <path d="M0 210 Q70 170 140 200 T280 190 T400 200 V280 H0 Z" fill="#A9BF8E" opacity=".55" />
      <rect y="238" width="400" height="42" fill="#B9C48F" />
      <path d="M0 238 H400" stroke="#8FA36A" strokeWidth="2" />

      {/* болашақ үйдің сұлбасы */}
      {built < 10 && (
        <path d="M90 240 V160 L170 92 H230 L310 160 V240" fill="none" stroke={WOOD_DARK} strokeOpacity=".28" strokeWidth="2" strokeDasharray="6 6" />
      )}

      {/* 0 Кереге */}
      {has(0) && (
        <g className="kz-rise">
          <g clipPath={`url(#${p}-walls)`} stroke={WOOD} strokeWidth="2.2">
            {Array.from({ length: 24 }, (_, i) => (
              <g key={i}>
                <line x1={60 + i * 14} y1="160" x2={140 + i * 14} y2="240" />
                <line x1={140 + i * 14} y1="160" x2={60 + i * 14} y2="240" />
              </g>
            ))}
          </g>
          <rect x="88" y="157" width="224" height="5" rx="2" fill={WOOD_DARK} />
          <rect x="88" y="237" width="224" height="4" rx="2" fill={WOOD_DARK} />
        </g>
      )}

      {/* 3 Уықтар */}
      {has(3) && (
        <g className="kz-drop" stroke={WOOD} strokeWidth="3" strokeLinecap="round">
          {uyks.map((u, i) => <line key={i} x1={u.x0} y1="160" x2={u.x1} y2="95" />)}
        </g>
      )}

      {/* 4 Туырлық */}
      {has(4) && (
        <g className="kz-rise">
          <rect x="87" y="158" width="226" height="82" fill={FELT} stroke={FELT_EDGE} strokeWidth="1.5" />
          {[176, 196, 216].map((y) => <path key={y} d={`M90 ${y} H310`} stroke={FELT_EDGE} strokeOpacity=".5" />)}
        </g>
      )}

      {/* 5 Үзік */}
      {has(5) && (
        <g className="kz-drop">
          <path d="M84 162 L170 95 H230 L316 162 Z" fill="#E9DDC2" stroke={FELT_EDGE} strokeWidth="1.5" />
          {[0.35, 0.7].map((t) => <path key={t} d={`M${84 + 86 * t} ${162 - 67 * t} H${316 - 86 * t}`} stroke={FELT_EDGE} strokeOpacity=".6" />)}
        </g>
      )}

      {/* 2 Шаңырақ */}
      {has(2) && (
        <g className="kz-pop">
          <ellipse cx="200" cy="93" rx="31" ry="7" fill="none" stroke={WOOD_DARK} strokeWidth="5" />
          <path d="M172 93 Q186 82 200 93 Q214 104 228 93" fill="none" stroke={WOOD_DARK} strokeWidth="2.5" />
          <path d="M172 93 Q186 104 200 93 Q214 82 228 93" fill="none" stroke={WOOD_DARK} strokeWidth="2.5" />
        </g>
      )}

      {/* 6 Түндік */}
      {has(6) && (
        <g className="kz-drop">
          <path d="M166 96 Q200 64 234 96 Z" fill="#DCCDAE" stroke={FELT_EDGE} strokeWidth="1.5" />
          <path d="M200 70 L176 128 M200 70 L224 128" stroke={WOOD_DARK} strokeOpacity=".55" strokeWidth="1.4" />
        </g>
      )}

      {/* 7 Басқұр */}
      {has(7) && (
        <g className="kz-pop">
          <rect x="87" y="166" width="226" height="11" fill={`url(#${p}-band)`} />
          <path d="M120 133 L106 162 M280 133 L294 162" stroke={RED} strokeWidth="3" strokeLinecap="round" />
          <rect x="87" y="220" width="226" height="6" fill={RED} opacity=".85" />
        </g>
      )}

      {/* 1 Есік */}
      {has(1) && (
        <g className="kz-rise">
          <rect x="180" y="181" width="40" height="59" rx="2" fill={WOOD_DARK} />
          <rect x="184" y="185" width="32" height="55" fill={RED} />
          <path d="M200 192 L209 202 L200 212 L191 202 Z" fill={GOLD} />
          <path d="M188 222 Q194 216 200 222 Q206 216 212 222" fill="none" stroke={GOLD} strokeWidth="2" />
          <path d="M188 232 H212" stroke={GOLD} strokeWidth="1.5" />
        </g>
      )}

      {/* 8 Сырмақ */}
      {has(8) && (
        <g className="kz-pop">
          <path d="M146 243 H254 L272 270 H128 Z" fill={NAVY} />
          <path d="M152 247 H248 L262 266 H138 Z" fill="none" stroke={GOLD} strokeWidth="1.5" />
          <path d="M200 249 L214 256.5 L200 264 L186 256.5 Z" fill={RED} stroke={GOLD} />
          <path d="M163 256.5 h12 M225 256.5 h12" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {/* 9 Ошақ түтіні */}
      {has(9) && (
        <g fill="none" stroke="#9AA2A6" strokeWidth="5" strokeLinecap="round">
          {[0, 1.05, 2.1].map((d, i) => (
            <path key={i} className="kz-smoke" style={{ animationDelay: `${d}s` }} d={`M${196 + i * 4} 66 q-8 -9 0 -18 q8 -9 0 -18`} />
          ))}
        </g>
      )}
    </svg>
  );
}

/** Дастарқан, жоғарыдан. */
export function DastarkhanScene({ built, className, idPrefix = "d" }: { built: number; className?: string; idPrefix?: string }) {
  const has = (i: number) => built > i;
  const p = idPrefix;
  return (
    <svg viewBox="0 0 400 280" className={className} role="img" aria-label={`Дастарқан: ${Math.min(built, 10)} / 10 тағам`}>
      <style>{STYLE}</style>
      <defs>
        <pattern id={`${p}-tekemet`} width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill="#8E3D25" />
          <path d="M20 6 L34 20 L20 34 L6 20 Z" fill="none" stroke="#B8643F" strokeWidth="2" />
          <circle cx="20" cy="20" r="3" fill="#C9A24B" opacity=".7" />
        </pattern>
      </defs>

      {/* текемет (үйдің төрі) */}
      <rect width="400" height="280" fill={`url(#${p}-tekemet)`} />
      <rect x="6" y="6" width="388" height="268" fill="none" stroke={GOLD} strokeOpacity=".6" strokeWidth="3" />

      {!has(0) && <rect x="40" y="28" width="320" height="224" rx="14" fill="none" stroke="#F1E8D4" strokeOpacity=".6" strokeWidth="2.5" strokeDasharray="8 7" />}

      {/* 0 Дастарқан */}
      {has(0) && (
        <g className="kz-pop">
          <rect x="40" y="28" width="320" height="224" rx="14" fill="#F7F0E0" />
          <rect x="50" y="38" width="300" height="204" rx="10" fill="none" stroke={RED} strokeWidth="4" strokeDasharray="14 6" />
          <rect x="58" y="46" width="284" height="188" rx="8" fill="none" stroke={GOLD} strokeWidth="1.5" />
          {[[50, 38], [350, 38], [50, 242], [350, 242]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y - 8} L${x + 8} ${y} L${x} ${y + 8} L${x - 8} ${y} Z`} fill={GOLD} />)}
        </g>
      )}

      {/* 9 Ет — ортадағы бас табақ */}
      {has(9) && (
        <g className="kz-pop">
          <circle cx="200" cy="142" r="48" fill="#fff" stroke={GOLD} strokeWidth="4" />
          <circle cx="200" cy="142" r="38" fill="#F1E2B8" />
          {[[-16, -10], [12, -14], [18, 10], [-12, 14], [0, 0]].map(([dx, dy], i) => (
            <path key={i} d={`M${200 + dx - 9} ${142 + dy - 5} q9 -8 18 0 q2 9 -9 11 q-11 -1 -9 -11 Z`} fill="#9C5A3C" stroke="#6E3B25" strokeWidth="1" />
          ))}
          {[[-24, 2], [26, -4], [6, 24]].map(([dx, dy], i) => <circle key={i} cx={200 + dx} cy={142 + dy} r="4.5" fill="none" stroke="#D9C9A0" strokeWidth="1.6" />)}
          <g fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="3" strokeLinecap="round">
            {[-14, 0, 14].map((dx, i) => <path key={i} className="kz-smoke" style={{ animationDelay: `${i * 0.9}s` }} d={`M${200 + dx} 104 q-5 -6 0 -12 q5 -6 0 -12`} />)}
          </g>
        </g>
      )}

      {/* 1 Таба нан */}
      {has(1) && (
        <g className="kz-pop">
          <circle cx="96" cy="84" r="27" fill="#D59A52" stroke="#A86A2C" strokeWidth="2" />
          <circle cx="96" cy="84" r="17" fill="none" stroke="#B57A3A" strokeWidth="1.5" strokeDasharray="2 4" />
          <circle cx="96" cy="84" r="5" fill="#B57A3A" />
        </g>
      )}

      {/* 2 Бауырсақ */}
      {has(2) && (
        <g className="kz-pop">
          <circle cx="200" cy="66" r="27" fill="#fff" stroke={NAVY} strokeWidth="3" />
          {[[-11, -8], [2, -11], [13, -3], [-13, 6], [0, 2], [11, 10], [-2, 14]].map(([dx, dy], i) => (
            <rect key={i} x={200 + dx - 5.5} y={66 + dy - 5.5} width="11" height="11" rx="4" fill="#C9853D" stroke="#9B5E22" strokeWidth=".8" />
          ))}
        </g>
      )}

      {/* 3 Құрт */}
      {has(3) && (
        <g className="kz-pop">
          <circle cx="304" cy="84" r="25" fill={NAVY} />
          <circle cx="304" cy="84" r="20" fill="#2C5079" />
          {[[-8, -7], [4, -9], [10, 2], [-10, 5], [0, 2], [3, 11], [-4, -2]].map(([dx, dy], i) => <circle key={i} cx={304 + dx} cy={84 + dy} r="4.6" fill="#F8F5EC" stroke="#DCD6C6" strokeWidth=".8" />)}
        </g>
      )}

      {/* 4 Ірімшік */}
      {has(4) && (
        <g className="kz-pop">
          <circle cx="314" cy="150" r="23" fill="#fff" stroke={RED} strokeWidth="2.5" />
          {[[-9, -6], [5, -8], [8, 6], [-6, 8]].map(([dx, dy], i) => <path key={i} d={`M${314 + dx - 6} ${150 + dy - 4} l11 -2 l2 8 l-11 3 Z`} fill="#DDAE6E" stroke="#B9843F" strokeWidth=".8" />)}
        </g>
      )}

      {/* 5 Мейіз бен кәмпит */}
      {has(5) && (
        <g className="kz-pop">
          <circle cx="300" cy="216" r="23" fill="#fff" stroke={GOLD} strokeWidth="2.5" />
          {[[-9, -6], [-3, 4], [-11, 7], [-4, -10], [1, -3]].map(([dx, dy], i) => <circle key={i} cx={300 + dx} cy={216 + dy} r="2.8" fill="#4B2A3A" />)}
          {[[8, -8, RED], [11, 3, GOLD], [4, 11, "#2F7A5B"], [-6, 13, NAVY]].map(([dx, dy, c], i) => (
            <rect key={i} x={300 + (dx as number) - 4} y={216 + (dy as number) - 3} width="8" height="6" rx="1.5" fill={c as string} />
          ))}
        </g>
      )}

      {/* 6 Жент */}
      {has(6) && (
        <g className="kz-pop">
          <ellipse cx="200" cy="224" rx="30" ry="20" fill="#fff" stroke={NAVY} strokeWidth="2.5" />
          {[[-14, -8], [0, -8], [-14, 3], [0, 3], [14, -3]].map(([dx, dy], i) => <rect key={i} x={200 + dx - 6} y={224 + dy - 4} width="12" height="10" rx="1.5" fill="#B98A57" stroke="#8C6234" strokeWidth=".8" />)}
        </g>
      )}

      {/* 7 Шай: шәйнек пен кеселер */}
      {has(7) && (
        <g className="kz-pop">
          <path d="M104 214 l22 -10" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          <circle cx="98" cy="218" r="17" fill="#fff" stroke={NAVY} strokeWidth="2.5" />
          <circle cx="98" cy="218" r="8" fill="none" stroke={NAVY} strokeWidth="1.5" />
          <circle cx="98" cy="218" r="3" fill={NAVY} />
          {[[64, 196], [70, 240], [132, 236]].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="9" fill="#fff" stroke={NAVY} strokeWidth="2" />
              <circle cx={x} cy={y} r="5.5" fill="#B36B2E" />
            </g>
          ))}
        </g>
      )}

      {/* 8 Қымыз: тостаған мен ожау */}
      {has(8) && (
        <g className="kz-pop">
          <circle cx="88" cy="150" r="24" fill={WOOD_DARK} />
          <circle cx="88" cy="150" r="18" fill="#F5F1E6" />
          <circle cx="88" cy="150" r="22" fill="none" stroke={GOLD} strokeWidth="1.2" strokeDasharray="3 3" />
          <path d="M96 146 L134 128" stroke={WOOD} strokeWidth="4" strokeLinecap="round" />
          <circle cx="94" cy="147" r="6" fill="none" stroke={WOOD} strokeWidth="2.5" />
        </g>
      )}
    </svg>
  );
}
