import React, { useState } from 'react';
import { formatCompact } from '../lib/format';

export type ForecastPeriod = 'Q3 FY25' | 'Trailing 30D' | 'Full Year';

interface ForecastChartProps {
  period: ForecastPeriod;
  /** Probability-weighted forecast for the end of the period, in dollars. */
  forecast: number;
  /** Booked/closed value as of today, in dollars. */
  today: number;
  target: number;
}

interface Point {
  label: string;
  value: number;
  projected: boolean;
  isToday?: boolean;
}

// Historical shape for each period, expressed as fractions of today's value.
const HISTORY: Record<ForecastPeriod, { labels: string[]; ratios: number[]; future: string[] }> = {
  'Q3 FY25': { labels: ['Week 1', 'Week 4', 'Week 7'], ratios: [0.76, 0.83, 0.92], future: ['Week 11', 'Week 13'] },
  'Trailing 30D': { labels: ['Day 1', 'Day 10', 'Day 20'], ratios: [0.9, 0.94, 0.97], future: ['+5d', '+10d'] },
  'Full Year': { labels: ['Q1', 'Q2', 'Q3 start'], ratios: [0.35, 0.62, 0.8], future: ['Q3 end', 'Q4 mid'] },
};

const VIEW_W = 1100;
const VIEW_H = 260;
const PLOT = { left: 70, right: 1060, top: 20, bottom: 210 };

export const ForecastChart: React.FC<ForecastChartProps> = ({ period, forecast, today, target }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const shape = HISTORY[period];

  const points: Point[] = [
    ...shape.labels.map((label, i) => ({ label, value: today * shape.ratios[i], projected: false })),
    { label: 'Today', value: today, projected: false, isToday: true },
    ...shape.future.map((label, i) => ({
      label,
      value: today + ((forecast - today) * (i + 1)) / (shape.future.length + 1),
      projected: true,
    })),
    { label: `Close (${formatCompact(forecast)})`, value: forecast, projected: true },
  ];

  const values = [...points.map((p) => p.value), target];
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const pad = (rawMax - rawMin || rawMax || 1) * 0.12;
  const min = Math.max(0, rawMin - pad);
  const max = rawMax + pad;

  const x = (i: number) => PLOT.left + (i / (points.length - 1)) * (PLOT.right - PLOT.left);
  const y = (v: number) => PLOT.bottom - ((v - min) / (max - min)) * (PLOT.bottom - PLOT.top);

  const todayIndex = points.findIndex((p) => p.isToday);
  const actual = points.slice(0, todayIndex + 1);
  const projected = points.slice(todayIndex);
  const toPath = (pts: Point[], offset: number) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i + offset).toFixed(1)} ${y(p.value).toFixed(1)}`).join(' ');

  // Confidence band widens the further we project.
  const bandUpper = projected.map((p, i) => `${x(i + todayIndex)},${y(p.value * (1 + 0.025 * i))}`);
  const bandLower = projected.map((p, i) => `${x(i + todayIndex)},${y(p.value * (1 - 0.03 * i))}`).reverse();

  const ticks = Array.from({ length: 4 }, (_, i) => min + ((max - min) * (i + 0.5)) / 4);
  const delta = forecast - target;
  const tipIndex = hovered ?? points.length - 1;
  const tip = points[tipIndex];

  return (
    <div className="relative w-full h-72">
      <svg className="w-full h-full" preserveAspectRatio="none" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-label={`Revenue forecast for ${period}`}>
        <defs>
          <linearGradient id="confidenceGrad" x1="0%" x2="0%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id="velocityGrad" x1="0%" x2="0%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#4cd7f6" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#4cd7f6" stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((t) => (
          <g key={t}>
            <line stroke="rgba(255,255,255,0.05)" x1={PLOT.left} x2={PLOT.right} y1={y(t)} y2={y(t)} />
            <text fill="#958da1" fontSize="11" x="10" y={y(t) + 4} fontFamily="Inter">
              {formatCompact(t)}
            </text>
          </g>
        ))}

        <line opacity="0.6" stroke="#958da1" strokeDasharray="6 4" strokeWidth="1.5" x1={PLOT.left} x2={PLOT.right} y1={y(target)} y2={y(target)} />

        <polygon fill="url(#confidenceGrad)" points={[...bandUpper, ...bandLower].join(' ')} />
        <polygon
          fill="url(#velocityGrad)"
          points={[...actual.map((p, i) => `${x(i)},${y(p.value)}`), `${x(todayIndex)},${PLOT.bottom + 30}`, `${x(0)},${PLOT.bottom + 30}`].join(' ')}
        />

        <path d={toPath(actual, 0)} fill="none" stroke="#4cd7f6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />
        <path d={toPath(projected, todayIndex)} fill="none" stroke="#d2bbff" strokeDasharray="5 3" strokeLinecap="round" strokeWidth="3" />

        {points.map((p, i) => (
          <g key={p.label} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)} className="cursor-pointer">
            <circle cx={x(i)} cy={y(p.value)} r="16" fill="transparent" />
            {p.isToday && (
              <circle
                cx={x(i)}
                cy={y(p.value)}
                fill="#7c3aed"
                opacity="0.25"
                r="14"
                className="animate-ping"
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              />
            )}
            <circle
              cx={x(i)}
              cy={y(p.value)}
              r={p.isToday ? 6 : hovered === i ? 6 : 4.5}
              fill={p.isToday ? '#7c3aed' : '#0f131c'}
              stroke={p.isToday ? '#ffffff' : i === points.length - 1 ? '#4edea3' : p.projected ? '#d2bbff' : '#4cd7f6'}
              strokeWidth="2.5"
            />
            <text
              fill={p.isToday ? '#d2bbff' : i === points.length - 1 ? '#4edea3' : '#958da1'}
              fontSize="11"
              fontWeight={p.isToday ? 700 : 400}
              textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}
              x={x(i)}
              y={VIEW_H - 8}
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>

      <div
        className="absolute top-3 px-3 py-2 rounded-xl bg-surface-container-high/90 backdrop-blur-md border border-primary/40 shadow-xl pointer-events-none flex flex-col items-center -translate-x-1/2 transition-all"
        style={{ left: `${Math.min(88, Math.max(12, (x(tipIndex) / VIEW_W) * 100))}%` }}
      >
        <div className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${tip.projected ? 'bg-primary' : 'bg-secondary'}`}></span>
          <span className="text-xs font-bold text-on-surface">
            {tipIndex === points.length - 1 ? 'Projected close' : tip.label}: {formatCompact(tip.value)}
          </span>
        </div>
        <span className="text-[10px] text-outline font-mono">
          {hovered === null
            ? `${delta >= 0 ? '+' : '−'}${formatCompact(Math.abs(delta))} ${delta >= 0 ? 'ahead of' : 'behind'} target`
            : tip.projected
              ? 'Projected (probability-weighted)'
              : 'Actual'}
        </span>
      </div>
    </div>
  );
};
