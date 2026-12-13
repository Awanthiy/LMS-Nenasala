interface Segment {
  label: string;
  value: number;
  strokeClass: string;
}

interface DonutChartProps {
  segments: Segment[];
  centerValue: string | number;
  centerLabel: string;
}

const R = 78;
const STROKE = 22;
const C = 2 * Math.PI * R;

export function DonutChart({ segments, centerValue, centerLabel }: DonutChartProps) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const visible = segments.filter((s) => s.value > 0).length;
  const gap = visible > 1 ? 3 : 0;
  let offset = 0;

  return (
    <svg
      viewBox="0 0 200 200"
      className="mx-auto h-48 w-48 sm:h-52 sm:w-52"
      role="img"
      aria-label={`${centerLabel}: ${centerValue}`}
    >
      <circle cx="100" cy="100" r={R} fill="none" strokeWidth={STROKE} className="stroke-slate-100" />

      <g transform="rotate(-90 100 100)">
        {segments.map((seg) => {
          const len = total ? (seg.value / total) * C : 0;
          const dash = Math.max(len - gap, 0);
          const el =
            seg.value > 0 ? (
              <circle
                key={seg.label}
                cx="100"
                cy="100"
                r={R}
                fill="none"
                strokeWidth={STROKE}
                strokeDasharray={`${dash} ${C - dash}`}
                strokeDashoffset={-offset}
                className={seg.strokeClass}
              />
            ) : null;
          offset += len;
          return el;
        })}
      </g>

      <text x="100" y="102" textAnchor="middle" fontSize={32} fontWeight={700} className="fill-slate-900">
        {centerValue}
      </text>
      <text x="100" y="124" textAnchor="middle" fontSize={13} className="fill-slate-500">
        {centerLabel}
      </text>
    </svg>
  );
}
