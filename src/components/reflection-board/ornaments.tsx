/**
 * 20 Kazakh ornaments (ою-өрнек) drawn as flat SVG, each in a −50…50 viewBox.
 * Used on the reflection board: a visitor picks one, and it becomes their "sticker".
 */
import type { ReactNode } from "react";

export const PALETTE = { turq: "#2A9D8F", beige: "#EAD9B8", terra: "#C8643B", navy: "#1F3A5F", sand: "#F7F0E1" };
const { turq, terra, navy, beige } = PALETTE;

/** Right horn: leaves the origin heading up, then curls clockwise into a shrinking spiral. */
function hornPts(r0: number, turns = 1.15, shrink = 0.2, steps = 48): [number, number][] {
  const k = Math.log(1 / shrink) / (turns * 2 * Math.PI);
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * turns * 2 * Math.PI;
    const r = r0 * Math.exp(-k * t);
    pts.push([r0 + r * Math.cos(Math.PI + t), r * Math.sin(Math.PI + t)]);
  }
  return pts;
}
const path = (pts: [number, number][], mirror = false) =>
  "M" + pts.map(([x, y]) => `${(mirror ? -x : x).toFixed(2)},${y.toFixed(2)}`).join(" L");

function Horn({ r, w, color, mirror, turns, shrink, dot = terra }: { r: number; w: number; color: string; mirror?: boolean; turns?: number; shrink?: number; dot?: string | null }) {
  const pts = hornPts(r, turns, shrink);
  const [ex, ey] = pts[pts.length - 1];
  return (
    <>
      <path d={path(pts, mirror)} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      {dot && <circle cx={mirror ? -ex : ex} cy={ey} r={w * 0.85} fill={dot} />}
    </>
  );
}
const Horns = (p: { r: number; w: number; color: string; turns?: number; dot?: string | null }) => (
  <>
    <Horn {...p} />
    <Horn {...p} mirror />
  </>
);
const Bud = ({ h, w, color = terra, y = 0 }: { h: number; w: number; color?: string; y?: number }) => (
  <path d={`M0,${y} C${w},${y - h * 0.35} ${w * 0.7},${y - h * 0.8} 0,${y - h} C${-w * 0.7},${y - h * 0.8} ${-w},${y - h * 0.35} 0,${y} Z`} fill={color} />
);
const at = (x: number, y: number, rot = 0, children: ReactNode, s = 1) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>{children}</g>
);
const rot4 = (fn: (i: number) => ReactNode) => [0, 90, 180, 270].map((a, i) => <g key={a} transform={`rotate(${a})`}>{fn(i)}</g>);

export interface Ornament { id: number; name: string; color: string; art: ReactNode }

export const ORNAMENTS: Ornament[] = [
  {
    id: 0, name: "Қошқармүйіз", color: navy,
    art: (
      <>
        {at(0, -6, 0, <><Horns r={20} w={6} color={navy} /><Bud h={22} w={8} y={-4} /></>)}
        <path d="M0,-6 L0,26" stroke={navy} strokeWidth={6} strokeLinecap="round" />
        {at(0, 26, 180, <Horns r={8} w={4.5} color={turq} dot={null} />)}
      </>
    ),
  },
  {
    id: 1, name: "Қосмүйіз", color: terra,
    art: (
      <>
        {at(0, -4, 0, <Horns r={18} w={5.5} color={terra} dot={navy} />)}
        {at(0, 4, 180, <Horns r={18} w={5.5} color={navy} dot={turq} />)}
        <path d="M0,-4 L0,4" stroke={navy} strokeWidth={4.5} strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 2, name: "Төртқұлақ", color: turq,
    art: (
      <>
        {rot4((i) => at(0, -12, 0, <Horns r={12} w={4.2} color={i % 2 ? navy : turq} dot={terra} />))}
        <rect x={-7} y={-7} width={14} height={14} transform="rotate(45)" fill={terra} />
        <circle r={3} fill={beige} />
      </>
    ),
  },
  {
    id: 3, name: "Сынықмүйіз", color: navy,
    art: (
      <>
        {[false, true].map((m) => (
          <path key={String(m)} d={m ? "M0,0 L0,-20 L-20,-20 L-20,0 L-9,0 L-9,-10" : "M0,0 L0,-20 L20,-20 L20,0 L9,0 L9,-10"} fill="none" stroke={navy} strokeWidth={4.5} strokeLinejoin="round" strokeLinecap="round" transform="translate(0,4)" />
        ))}
        <path d="M0,4 L0,26 M-10,26 L10,26" stroke={terra} strokeWidth={4.5} strokeLinecap="round" />
        <rect x={-3.5} y={-10} width={7} height={7} transform="rotate(45 0 -6.5)" fill={turq} />
      </>
    ),
  },
  {
    id: 4, name: "Түйетабан", color: terra,
    art: (
      <>
        <path d="M0,-30 L30,0 L0,30 L-30,0 Z" fill="none" stroke={navy} strokeWidth={4} strokeLinejoin="round" />
        <path d="M0,-16 L16,0 L0,16 L-16,0 Z" fill={terra} />
        <circle r={5} fill={beige} />
        {rot4(() => at(0, -30, 0, <Horns r={5} w={3} color={turq} dot={null} />))}
      </>
    ),
  },
  {
    id: 5, name: "Құсмұрын", color: turq,
    art: (
      <>
        {rot4((i) => <Horn r={22} w={5.2} color={i % 2 ? turq : navy} turns={1.05} dot={terra} />)}
        <circle r={4.5} fill={terra} />
      </>
    ),
  },
  {
    id: 6, name: "Қызғалдақ", color: terra,
    art: (
      <>
        <path d="M0,-4 C-14,-8 -16,-26 -10,-32 C-6,-24 -3,-22 0,-28 C3,-22 6,-24 10,-32 C16,-26 14,-8 0,-4 Z" fill={terra} />
        <path d="M0,-4 L0,28" stroke={navy} strokeWidth={4} strokeLinecap="round" />
        {at(0, 18, 0, <Horns r={9} w={3.6} color={turq} dot={null} />)}
        <circle cx={0} cy={-15} r={3} fill={beige} />
      </>
    ),
  },
  {
    id: 7, name: "Күн", color: terra,
    art: (
      <>
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 45})`}>
            <path d="M0,-17 L0,-28" stroke={i % 2 ? turq : navy} strokeWidth={4} strokeLinecap="round" />
            <circle cy={-33} r={3} fill={i % 2 ? turq : navy} />
          </g>
        ))}
        <circle r={13} fill={terra} />
        <circle r={6} fill={beige} />
      </>
    ),
  },
  {
    id: 8, name: "Жұлдыз", color: navy,
    art: (
      <>
        <rect x={-21} y={-21} width={42} height={42} fill={turq} stroke={navy} strokeWidth={3.5} strokeLinejoin="round" />
        <rect x={-21} y={-21} width={42} height={42} transform="rotate(45)" fill={turq} stroke={navy} strokeWidth={3.5} strokeLinejoin="round" />
        <rect x={-19.3} y={-19.3} width={38.6} height={38.6} fill={turq} />
        <circle r={11} fill={beige} />
        <circle r={5} fill={terra} />
      </>
    ),
  },
  {
    id: 9, name: "Айшық", color: navy,
    art: (
      <>
        <circle cx={-4} cy={0} r={30} fill={navy} />
        <circle cx={8} cy={-3} r={25} fill={PALETTE.sand} />
        <path d="M14,-12 L18,-3 L27,0 L18,3 L14,12 L10,3 L1,0 L10,-3 Z" fill={terra} />
      </>
    ),
  },
  {
    id: 10, name: "Тұмарша", color: turq,
    art: (
      <>
        <path d="M0,-30 L26,14 L-26,14 Z" fill="none" stroke={navy} strokeWidth={4} strokeLinejoin="round" />
        <path d="M0,-14 L13,8 L-13,8 Z" fill={turq} />
        {[-16, 0, 16].map((x) => (
          <g key={x}>
            <path d={`M${x},14 L${x},24`} stroke={navy} strokeWidth={3} strokeLinecap="round" />
            <circle cx={x} cy={29} r={4} fill={terra} />
          </g>
        ))}
      </>
    ),
  },
  {
    id: 11, name: "Су", color: turq,
    art: (
      <>
        {[-30, -6, 18].map((x, i) => <g key={x}>{at(x, 6, 0, <Horn r={12} w={4.6} color={i === 1 ? navy : turq} dot={terra} />)}</g>)}
        <path d="M-34,10 L34,10" stroke={navy} strokeWidth={4} strokeLinecap="round" />
        <path d="M-26,22 Q-13,14 0,22 T26,22" fill="none" stroke={turq} strokeWidth={3.5} strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 12, name: "Өркеш", color: terra,
    art: (
      <>
        <path d="M-32,16 C-28,-22 -6,-22 0,4 C6,-22 28,-22 32,16 Z" fill={terra} />
        <path d="M-22,6 C-20,-10 -10,-10 -8,4 M8,4 C10,-10 20,-10 22,6" fill="none" stroke={beige} strokeWidth={3} strokeLinecap="round" />
        <path d="M-34,22 L34,22" stroke={navy} strokeWidth={4} strokeLinecap="round" />
        {[-20, 0, 20].map((x) => <circle key={x} cx={x} cy={30} r={3} fill={turq} />)}
      </>
    ),
  },
  {
    id: 13, name: "Ботакөз", color: navy,
    art: (
      <>
        <path d="M-32,0 C-18,-20 18,-20 32,0 C18,20 -18,20 -32,0 Z" fill={beige} stroke={navy} strokeWidth={4} strokeLinejoin="round" />
        <circle r={11} fill={turq} />
        <circle r={5} fill={navy} />
        {[-20, -7, 7, 20].map((x, i) => (
          <path key={x} d={`M${x},${i === 0 || i === 3 ? -11 : -15} L${x * 1.15},${i === 0 || i === 3 ? -19 : -24}`} stroke={terra} strokeWidth={3.2} strokeLinecap="round" />
        ))}
      </>
    ),
  },
  {
    id: 14, name: "Арқармүйіз", color: navy,
    art: <>{at(0, 8, 0, <><Horns r={24} w={6.5} color={navy} turns={1.5} dot={terra} /><path d="M0,0 L0,18" stroke={turq} strokeWidth={5.5} strokeLinecap="round" /></>)}</>,
  },
  {
    id: 15, name: "Шаңырақ", color: terra,
    art: (
      <>
        <circle r={30} fill="none" stroke={terra} strokeWidth={5} />
        <circle r={22} fill="none" stroke={beige} strokeWidth={3} />
        {[-12, 0, 12].map((o) => (
          <g key={o}>
            <path d={`M${o},-22 L${o},22`} stroke={navy} strokeWidth={3.5} strokeLinecap="round" />
            <path d={`M-22,${o} L22,${o}`} stroke={navy} strokeWidth={3.5} strokeLinecap="round" />
          </g>
        ))}
        {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={0} cy={-36} r={2.2} fill={turq} transform={`rotate(${i * 30})`} />)}
      </>
    ),
  },
  {
    id: 16, name: "Айналма", color: turq,
    art: (
      <>
        {[0, 120, 240].map((a, i) => <g key={a} transform={`rotate(${a})`}><Horn r={24} w={6} color={[turq, navy, terra][i]} turns={1.2} dot={beige} /></g>)}
        <circle r={5} fill={navy} />
      </>
    ),
  },
  {
    id: 17, name: "Гүл", color: terra,
    art: (
      <>
        {Array.from({ length: 6 }, (_, i) => (
          <ellipse key={i} cx={0} cy={-18} rx={8.5} ry={15} fill={i % 2 ? terra : turq} transform={`rotate(${i * 60})`} />
        ))}
        <circle r={9} fill={navy} />
        <circle r={4} fill={beige} />
      </>
    ),
  },
  {
    id: 18, name: "Жапырақ", color: turq,
    art: (
      <>
        <path d="M0,-32 C22,-18 20,14 0,28 C-20,14 -22,-18 0,-32 Z" fill={turq} />
        <path d="M0,-24 L0,34" stroke={navy} strokeWidth={3.5} strokeLinecap="round" />
        {[-12, 0, 12].map((y) => (
          <path key={y} d={`M0,${y} L9,${y - 8} M0,${y} L-9,${y - 8}`} stroke={beige} strokeWidth={2.8} strokeLinecap="round" />
        ))}
        {at(0, 30, 180, <Horns r={6} w={3.2} color={terra} dot={null} />)}
      </>
    ),
  },
  {
    id: 19, name: "Шиыршық", color: navy,
    art: (
      <>
        {at(-24, 12, 0, <Horn r={28} w={6} color={navy} turns={2} shrink={0.12} dot={terra} />)}
        <path d="M-24,12 L-24,30 L26,30" fill="none" stroke={turq} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
];

export function ornamentById(id: number): Ornament {
  return ORNAMENTS[((id % ORNAMENTS.length) + ORNAMENTS.length) % ORNAMENTS.length];
}

/** An ornament inside a soft round badge. */
export function OrnamentBadge({ id, size = 72, className, title }: { id: number; size?: number; className?: string; title?: string }) {
  const o = ornamentById(id);
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <circle r={48} fill={PALETTE.sand} stroke={o.color} strokeWidth={2.5} />
      <g transform="scale(0.86)">{o.art}</g>
    </svg>
  );
}
