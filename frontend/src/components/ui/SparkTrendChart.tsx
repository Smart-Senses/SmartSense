'use client';

import { useState } from 'react';
import { formatShortTime } from '@/lib/clinicalFormat';
import { TelemetryPoint } from '@/types/monitoring';

interface SparkTrendChartProps {
  history: TelemetryPoint[];
}

export function SparkTrendChart({ history }: SparkTrendChartProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (!history || history.length === 0) {
    return (
      <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-6 text-sm text-[var(--ink-muted)]">
        No telemetry history points recorded yet for this bed.
      </div>
    );
  }

  const width = 560;
  const height = 190;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 26;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const activeIdx =
    selectedIndex !== null && selectedIndex < history.length
      ? selectedIndex
      : history.length - 1;
  const activePoint = history[activeIdx];

  const getX = (idx: number) =>
    history.length === 1
      ? padLeft + innerW / 2
      : padLeft + (idx / (history.length - 1)) * innerW;

  // Normalize scales cleanly so flow (0-6), SpO2 (80-100), and systolic BP (80-200) plot clearly
  const flowY = (val: number) =>
    padTop + innerH - (Math.min(6, Math.max(0, val)) / 6) * innerH;
  const spo2Y = (val: number | null) => {
    const v = val ?? 95;
    return padTop + innerH - ((Math.min(100, Math.max(80, v)) - 80) / 20) * innerH;
  };
  const bpY = (val: number) =>
    padTop + innerH - ((Math.min(200, Math.max(70, val)) - 70) / 130) * innerH;

  const buildPath = (fn: (pt: TelemetryPoint) => number) =>
    history
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${fn(pt).toFixed(1)}`)
      .join(' ');

  return (
    <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-[var(--accent)]" />
            IV Flow (ml/min)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-[#157F4D]" />
            SpO2 (%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-[#9A4D06]" />
            Systolic BP (mmHg)
          </span>
        </div>
        <span className="text-xs font-mono-tabular text-[var(--ink-muted)]">
          {formatShortTime(activePoint.timestamp)}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3 sm:gap-2 rounded bg-[var(--bg-page)] px-3 py-2 text-xs mb-3 border border-[var(--border-hairline)]">
        <div>
          <span className="text-[var(--ink-muted)]">IV Flow: </span>
          <span className="font-semibold font-mono-tabular text-[var(--ink-primary)]">
            {activePoint.flowRateMlMin.toFixed(1)} ml/min
          </span>
        </div>
        <div>
          <span className="text-[var(--ink-muted)]">SpO2: </span>
          <span className="font-semibold font-mono-tabular text-[var(--ink-primary)]">
            {activePoint.spo2Pct !== null ? `${activePoint.spo2Pct}%` : '—'}
          </span>
        </div>
        <div>
          <span className="text-[var(--ink-muted)]">BP: </span>
          <span className="font-semibold font-mono-tabular text-[var(--ink-primary)]">
            {activePoint.systolicMmHg}/{activePoint.diastolicMmHg}
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Bedside telemetry trend chart for IV flow, SpO2, and systolic blood pressure"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padTop + innerH * ratio;
          return (
            <line
              key={ratio}
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="#E2E9EE"
              strokeWidth="1"
            />
          );
        })}

        <path
          d={buildPath((p) => bpY(p.systolicMmHg))}
          fill="none"
          stroke="#9A4D06"
          strokeWidth="1.75"
          strokeDasharray="4 3"
        />
        <path
          d={buildPath((p) => spo2Y(p.spo2Pct))}
          fill="none"
          stroke="#157F4D"
          strokeWidth="2"
        />
        <path
          d={buildPath((p) => flowY(p.flowRateMlMin))}
          fill="none"
          stroke="#0D7377"
          strokeWidth="2.25"
        />

        <line
          x1={getX(activeIdx)}
          y1={padTop}
          x2={getX(activeIdx)}
          y2={padTop + innerH}
          stroke="#B8C7D2"
          strokeWidth="1"
        />

        {history.map((pt, idx) => {
          const x = getX(idx);
          const isSelected = idx === activeIdx;
          return (
            <g key={pt.timestamp + idx}>
              <circle
                cx={x}
                cy={flowY(pt.flowRateMlMin)}
                r={isSelected ? 4.5 : 2.5}
                fill="#0D7377"
              />
              <circle
                cx={x}
                cy={spo2Y(pt.spo2Pct)}
                r={isSelected ? 4 : 2}
                fill="#157F4D"
              />
              <rect
                x={x - Math.max(8, innerW / Math.max(1, history.length * 2))}
                y={padTop}
                width={Math.max(16, innerW / Math.max(1, history.length))}
                height={innerH}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setSelectedIndex(idx)}
                onFocus={() => setSelectedIndex(idx)}
              />
            </g>
          );
        })}

        <text
          x={padLeft}
          y={height - 6}
          fontSize="10"
          fill="#4E6473"
          fontFamily="var(--font-mono)"
        >
          {formatShortTime(history[0].timestamp)}
        </text>
        <text
          x={width - padRight}
          y={height - 6}
          fontSize="10"
          textAnchor="end"
          fill="#4E6473"
          fontFamily="var(--font-mono)"
        >
          {formatShortTime(history[history.length - 1].timestamp)}
        </text>
      </svg>
    </div>
  );
}
