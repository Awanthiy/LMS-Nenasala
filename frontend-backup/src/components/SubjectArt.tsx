export interface SubjectTheme {
  card: string;
  bar: string;
  badge: string;
  soft: string;
  mid: string;
  stroke: string;
}

const themes: Record<string, SubjectTheme> = {
  emerald: {
    card: "border-emerald-100 bg-emerald-50",
    bar: "bg-emerald-500",
    badge: "bg-emerald-200 text-emerald-900",
    soft: "fill-emerald-100",
    mid: "fill-emerald-300",
    stroke: "stroke-emerald-600",
  },
  sky: {
    card: "border-sky-100 bg-sky-50",
    bar: "bg-sky-500",
    badge: "bg-sky-200 text-sky-900",
    soft: "fill-sky-100",
    mid: "fill-sky-300",
    stroke: "stroke-sky-600",
  },
  amber: {
    card: "border-amber-100 bg-amber-50",
    bar: "bg-amber-500",
    badge: "bg-amber-200 text-amber-900",
    soft: "fill-amber-100",
    mid: "fill-amber-300",
    stroke: "stroke-amber-600",
  },
  rose: {
    card: "border-rose-100 bg-rose-50",
    bar: "bg-rose-500",
    badge: "bg-rose-200 text-rose-900",
    soft: "fill-rose-100",
    mid: "fill-rose-300",
    stroke: "stroke-rose-600",
  },
  violet: {
    card: "border-violet-100 bg-violet-50",
    bar: "bg-violet-500",
    badge: "bg-violet-200 text-violet-900",
    soft: "fill-violet-100",
    mid: "fill-violet-300",
    stroke: "stroke-violet-600",
  },
  teal: {
    card: "border-teal-100 bg-teal-50",
    bar: "bg-teal-500",
    badge: "bg-teal-200 text-teal-900",
    soft: "fill-teal-100",
    mid: "fill-teal-300",
    stroke: "stroke-teal-600",
  },
};

const named: Record<string, string> = {
  Science: "emerald",
  Mathematics: "sky",
  Tamil: "amber",
  English: "rose",
};

const cycle = ["violet", "teal"];

export function themeFor(course: string): SubjectTheme {
  const key = named[course];
  if (key) return themes[key];
  const sum = Array.from(course).reduce((s, ch) => s + ch.charCodeAt(0), 0);
  return themes[cycle[sum % cycle.length]];
}

interface ArtProps {
  className?: string;
}

function ScienceArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      <circle cx="112" cy="62" r="50" className="fill-emerald-100" />
      <g className="stroke-emerald-500" fill="none" strokeWidth="2.5">
        <ellipse cx="38" cy="34" rx="22" ry="8" />
        <ellipse cx="38" cy="34" rx="22" ry="8" transform="rotate(60 38 34)" />
        <ellipse cx="38" cy="34" rx="22" ry="8" transform="rotate(120 38 34)" />
      </g>
      <circle cx="38" cy="34" r="5" className="fill-emerald-500" />
      <path d="M24 104 Q30 78 56 74 Q56 100 24 104 Z" className="fill-emerald-300" />
      <path d="M96 22 H116 V50 L138 92 Q142 102 132 102 H80 Q70 102 74 92 L96 50 Z" className="fill-white" />
      <path d="M81 78 H131 L138 92 Q142 102 132 102 H80 Q70 102 74 92 Z" className="fill-emerald-300" />
      <path
        d="M96 22 H116 V50 L138 92 Q142 102 132 102 H80 Q70 102 74 92 L96 50 Z"
        className="fill-none stroke-emerald-600"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="104" cy="68" r="4" className="fill-none stroke-emerald-400" strokeWidth="2.5" />
      <circle cx="113" cy="58" r="3" className="fill-none stroke-emerald-400" strokeWidth="2.5" />
      <circle cx="106" cy="46" r="2.5" className="fill-none stroke-emerald-400" strokeWidth="2" />
    </svg>
  );
}

function MathArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      <circle cx="112" cy="62" r="50" className="fill-sky-100" />
      <path
        d="M82 102 V40 L140 102 Z"
        className="fill-white stroke-sky-600"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M91 94 V62 L120 94 Z" className="fill-sky-200" />
      <circle cx="44" cy="82" r="20" className="fill-sky-300" />
      <path d="M26 38 H50 M38 26 V50" className="stroke-sky-600" fill="none" strokeWidth="5" strokeLinecap="round" />
      <path d="M118 22 H144 M118 34 H144" className="stroke-sky-600" fill="none" strokeWidth="5" strokeLinecap="round" />
      <rect x="58" y="38" width="14" height="14" rx="3" className="fill-sky-500" transform="rotate(18 65 45)" />
    </svg>
  );
}

function TamilArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      <circle cx="112" cy="62" r="50" className="fill-amber-100" />
      <path
        d="M34 54 Q60 44 86 58 V104 Q60 92 34 102 Z"
        className="fill-white stroke-amber-600"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M138 54 Q112 44 86 58 V104 Q112 92 138 102 Z"
        className="fill-amber-50 stroke-amber-600"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M44 68 Q60 62 76 70 M44 80 Q60 74 76 82"
        className="stroke-amber-300"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M96 70 Q112 62 128 68 M96 82 Q112 74 128 80"
        className="stroke-amber-300"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <text x="62" y="46" textAnchor="middle" fontSize="30" fontWeight="700" className="fill-amber-600">
        {"\u0B85"}
      </text>
      <path d="M126 22 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z" className="fill-amber-400" />
      <circle cx="22" cy="40" r="5" className="fill-amber-300" />
    </svg>
  );
}

function EnglishArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      <circle cx="112" cy="62" r="50" className="fill-rose-100" />
      <path
        d="M82 26 H134 Q144 26 144 36 V64 Q144 74 134 74 H112 L98 90 V74 H82 Q72 74 72 64 V36 Q72 26 82 26 Z"
        className="fill-white stroke-rose-500"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <text x="108" y="59" textAnchor="middle" fontSize="26" fontWeight="700" className="fill-rose-500">
        Aa
      </text>
      <path
        d="M32 62 H54 Q62 62 62 70 V88 Q62 96 54 96 H46 L38 106 V96 H32 Q24 96 24 88 V70 Q24 62 32 62 Z"
        className="fill-rose-300"
      />
      <circle cx="34" cy="79" r="2.5" className="fill-white" />
      <circle cx="43" cy="79" r="2.5" className="fill-white" />
      <circle cx="52" cy="79" r="2.5" className="fill-white" />
      <path d="M30 20 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z" className="fill-rose-300" />
    </svg>
  );
}

function GenericArt({ className, theme }: ArtProps & { theme: SubjectTheme }) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      <circle cx="112" cy="62" r="50" className={theme.soft} />
      <path
        d="M34 54 Q60 44 86 58 V104 Q60 92 34 102 Z"
        className={`fill-white ${theme.stroke}`}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M138 54 Q112 44 86 58 V104 Q112 92 138 102 Z"
        className={`${theme.mid} ${theme.stroke}`}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M126 22 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z" className={theme.mid} />
      <circle cx="24" cy="40" r="5" className={theme.mid} />
    </svg>
  );
}

export function SubjectArt({ course, className }: { course: string; className?: string }) {
  switch (course) {
    case "Science":
      return <ScienceArt className={className} />;
    case "Mathematics":
      return <MathArt className={className} />;
    case "Tamil":
      return <TamilArt className={className} />;
    case "English":
      return <EnglishArt className={className} />;
    default:
      return <GenericArt className={className} theme={themeFor(course)} />;
  }
}

export function SubjectBanner({ course }: { course: string }) {
  const t = themeFor(course);
  return (
    <div className={`relative mb-3 flex min-h-[130px] items-end overflow-hidden rounded-3xl border p-5 sm:p-6 ${t.card}`}>
      <SubjectArt course={course} className="pointer-events-none absolute -right-2 -top-1 h-24 w-32 sm:h-36 sm:w-52" />
      <h1 className="relative text-2xl font-bold text-slate-900 sm:text-3xl">{course}</h1>
    </div>
  );
}



