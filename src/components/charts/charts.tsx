"use client";

import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const AXIS = { fontSize: 12, fill: "rgb(var(--c-ink-muted))" };
const tooltipStyle = { borderRadius: 12, border: "1px solid rgb(var(--c-line))", background: "rgb(var(--c-card))", color: "rgb(var(--c-ink))", fontSize: 12.5, boxShadow: "0 8px 24px rgb(var(--c-shadow) / 0.12)" };

export function WeeklyActivityChart({ data }: { data: { day: string; xp: number; actions: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="rgb(var(--c-line-soft))" />
        <XAxis dataKey="day" tick={AXIS} axisLine={false} tickLine={false} />
        <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip cursor={{ fill: "rgb(var(--c-onpri))" }} contentStyle={tooltipStyle} formatter={(v: number, n: string) => [v, n === "xp" ? "XP" : "Әрекет"]} />
        <Bar dataKey="xp" fill="rgb(var(--c-forest))" radius={[6, 6, 0, 0]} maxBarSize={34} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function XpTrendChart({ data }: { data: { date: string; xp: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="xpFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--c-gold))" stopOpacity={0.35} />
            <stop offset="100%" stopColor="rgb(var(--c-gold))" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="rgb(var(--c-line-soft))" />
        <XAxis dataKey="date" tick={AXIS} axisLine={false} tickLine={false} minTickGap={24} />
        <YAxis tick={AXIS} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} XP`, "Жинақталған"]} />
        <Area type="monotone" dataKey="xp" stroke="rgb(var(--c-gold-600))" strokeWidth={2} fill="url(#xpFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function CompetencyRadar({ data, series }: { data: Record<string, string | number>[]; series: { key: string; label: string; color: string }[] }) {
  return (
    <ResponsiveContainer width="100%" height={320}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="rgb(var(--c-line))" />
        <PolarAngleAxis dataKey="label" tick={{ fontSize: 11.5, fill: "rgb(var(--c-ink))" }} />
        <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "rgb(var(--c-ink-muted))" }} axisLine={false} />
        {series.map((s) => (
          <Radar key={s.key} name={s.label} dataKey={s.key} stroke={s.color} fill={s.color} fillOpacity={0.18} strokeWidth={2} />
        ))}
        <Tooltip contentStyle={tooltipStyle} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function GroupBarChart({ data, bars }: { data: Record<string, string | number>[]; bars: { key: string; label: string; color: string }[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="rgb(var(--c-line-soft))" />
        <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} interval={0} />
        <YAxis tick={AXIS} axisLine={false} tickLine={false} domain={[0, 100]} />
        <Tooltip cursor={{ fill: "rgb(var(--c-onpri))" }} contentStyle={tooltipStyle} />
        {bars.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {bars.map((b) => <Bar key={b.key} dataKey={b.key} name={b.label} fill={b.color} radius={[6, 6, 0, 0]} maxBarSize={28} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}
