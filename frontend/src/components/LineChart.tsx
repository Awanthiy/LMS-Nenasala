interface LineChartProps {
  labels: string[];
  values: number[];
  formatTick?: (n: number) => string;
  ariaLabel: string;
}

const W = 600;
const H = 260;
const PL = 48;
const PR = 16;
const PT = 16;
const PB = 34;
const STEPS = [1, 2, 2.5, 3, 4, 5, 6, 8, 10];

function scale(max: number) {
  if (max <= 0) return { step: 1, top: 4 };
  const rough = max / 4;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const n = rough / pow;
  const mult = STEPS.find((s) => s >= n) ?? 10;
  const step = mult * pow;
  return { step, top: step * 4 };
}

export function LineChart({ labels, values, formatTick = (n) => String(n), ariaLabel }: LineChartProps) {
  const { step, top } = scale(Math.max(...values, 0));
  const innerW = W - PL - PR;
  const innerH = H - PT - PB;
  const n = values.length;

  const x = (i: number) => PL + (n === 1 ? innerW / 2 : (i * innerW) / (n - 1));
  const y = (v: number) => PT + (1 - v / top) * innerH;
  const baseY = y(0);

  const linePoints = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const areaPath =
    `M ${x(0)},${baseY} ` +
    values.map((v, i) => `L ${x(i)},${y(v)}`).join(" ") +
    ` L ${x(n - 1)},${baseY} Z`;

  const ticks = [0, 1, 2, 3, 4].map((i) => i * step);
  const labelEvery = n > 8 ? 2 : 1;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={PL}
            x2={W - PR}
            y1={y(t)}
            y2={y(t)}
            strokeDasharray="4 4"
            className="stroke-slate-200"
          />
          <text x={PL - 8} y={y(t) + 4} textAnchor="end" fontSize={12} className="fill-slate-400">
            {formatTick(t)}
          </text>
        </g>
      ))}

      <path d={areaPath} className="fill-brand-500/10" />
      <polyline
        points={linePoints}
        fill="none"
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
        className="stroke-brand-500"
      />

      {values.map((v, i) => (
        <circle
          key={i}
          cx={x(i)}
          cy={y(v)}
          r={4.5}
          strokeWidth={2.5}
          className="fill-white stroke-brand-500"
        />
      ))}

      {labels.map((label, i) =>
        i % labelEvery === 0 ? (
          <text key={label + i} x={x(i)} y={H - 10} textAnchor="middle" fontSize={12} className="fill-slate-400">
            {label}
          </text>
        ) : null
      )}
    </svg>
  );
}
