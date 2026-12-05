"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const BLUE = "#2563eb";
const GRID = "#eef0f3";
const AXIS = { fontSize: 12, fill: "#5f6670" };

function TooltipBox({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="bg-background rounded-md border px-3 py-2 text-xs shadow-sm">
      <p className="mb-1 font-medium">{title}</p>
      {lines.map((l) => (
        <p key={l} className="text-muted-foreground">{l}</p>
      ))}
    </div>
  );
}

export function DailyScoreChart({ data }: { data: Array<{ label: string; average: number | null; count: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={AXIS} tickLine={false} axisLine={false} />
        <Tooltip
          cursor={{ stroke: "#c7cdd4" }}
          content={({ active, payload }) => {
            const p = payload?.[0]?.payload as (typeof data)[number] | undefined;
            if (!active || !p) return null;
            return <TooltipBox title={p.label} lines={p.average == null ? ["평가 없음"] : [`평균 ${p.average}점`, `평가 ${p.count}건`]} />;
          }}
        />
        <Line isAnimationActive={false} type="monotone" dataKey="average" stroke={BLUE} strokeWidth={2} dot={{ r: 4, fill: BLUE, strokeWidth: 2, stroke: "#fff" }} activeDot={{ r: 5 }} connectNulls />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function WeeklyVolumeChart({ data }: { data: Array<{ label: string; minutes: number; answers: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis allowDecimals tick={AXIS} tickLine={false} axisLine={false} width={64} tickFormatter={(v: number) => (v < 1 ? `${Math.round(v * 60)}초` : `${Math.round(v * 10) / 10}분`)} />
        <Tooltip
          cursor={{ fill: "#f3f4f6" }}
          content={({ active, payload }) => {
            const p = payload?.[0]?.payload as (typeof data)[number] | undefined;
            if (!active || !p) return null;
            return <TooltipBox title={p.label} lines={[`말하기 ${p.minutes}분`, `답변 ${p.answers}개`]} />;
          }}
        />
        <Bar isAnimationActive={false} dataKey="minutes" fill={BLUE} radius={[4, 4, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Horizontal bars for one measure across named items. */
export function HorizontalBarChart({
  data,
  max,
  unit,
}: {
  /** lines = tooltip text (plain data, so Server Components can pass it) */
  data: Array<{ label: string; value: number; lines: string[] }>;
  max?: number;
  unit?: string;
}) {
  const height = Math.max(120, data.length * 36 + 24);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }} barCategoryGap={8}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" dataKey="value" domain={[0, max ?? "auto"]} tick={AXIS} tickLine={false} axisLine={false} unit={unit} allowDecimals={false} />
        <YAxis type="category" dataKey="label" tick={AXIS} tickLine={false} axisLine={false} width={130} />
        <Tooltip
          cursor={{ fill: "#f3f4f6" }}
          content={({ active, payload }) => {
            const p = payload?.[0]?.payload as (typeof data)[number] | undefined;
            if (!active || !p) return null;
            return <TooltipBox title={p.label} lines={p.lines} />;
          }}
        />
        <Bar isAnimationActive={false} dataKey="value" fill={BLUE} radius={[0, 4, 4, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}
