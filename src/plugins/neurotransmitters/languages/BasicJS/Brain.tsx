import { useEffect, useState } from "react";
import { color, type } from "../../../../common/tokens";
import type { Effect, Neurotransmitter } from "../../messages";

type Pt = [number, number];

// ---------------------------------------------------------------------------
// Where the brain sits in the plugin's panel. The drawing is a side view with
// the front of the brain on the left, in a 205 x 150 space.
// ---------------------------------------------------------------------------
export const BRAIN_X = 14;
export const BRAIN_Y = 34;
export const BRAIN_SCALE = 0.82;
/** Where the hover hint sits, measured down from the top of the brain panel. */
export const BRAIN_PANEL_HINT_Y = 162;
export const brainToPanel = ([x, y]: Pt): Pt => [
  BRAIN_X + x * BRAIN_SCALE,
  BRAIN_Y + y * BRAIN_SCALE,
];

export type RegionId =
  | "frontal"
  | "parietal"
  | "occipital"
  | "temporal"
  | "motor"
  | "cerebellum"
  | "stem"
  | "hippocampus"
  | "basalGanglia"
  | "accumbens"
  | "raphe"
  | "coeruleus";

/** `at` is a point inside the part, in brain space. */
export const REGIONS: Record<
  RegionId,
  { name: string; about: string; at: Pt }
> = {
  frontal: {
    name: "Frontal lobe",
    about: "Frontal lobe: planning, judgment, speaking",
    at: [38, 48],
  },
  parietal: {
    name: "Parietal lobe",
    about: "Parietal lobe: touch and sense of space",
    at: [124, 28],
  },
  occipital: {
    name: "Occipital lobe",
    about: "Occipital lobe: vision",
    at: [174, 46],
  },
  temporal: {
    name: "Temporal lobe",
    about: "Temporal lobe: hearing, language, memory",
    at: [86, 106],
  },
  motor: {
    name: "Motor cortex",
    about: "Motor cortex: sends movement commands",
    at: [91, 24],
  },
  cerebellum: {
    name: "Cerebellum",
    about: "Cerebellum: balance and coordination",
    at: [158, 118],
  },
  stem: {
    name: "Brainstem",
    about: "Brainstem: breathing, heartbeat, alertness",
    at: [121, 140],
  },
  hippocampus: {
    name: "Hippocampus",
    about: "Hippocampus: forms new memories",
    at: [118, 92],
  },
  basalGanglia: {
    name: "Basal ganglia",
    about: "Basal ganglia: start and smooth movement",
    at: [80, 66],
  },
  accumbens: {
    name: "Nucleus accumbens",
    about: "Nucleus accumbens: pleasure and reward",
    at: [60, 76],
  },
  raphe: {
    name: "Raphe nuclei",
    about: "Raphe nuclei: make serotonin",
    at: [119, 128],
  },
  coeruleus: {
    name: "Locus coeruleus",
    about: "Locus coeruleus: makes norepinephrine",
    at: [126, 107],
  },
};

// ---------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------
const CEREBRUM =
  "M14,74 C9,50 26,22 60,13 C92,5 134,6 160,19 C184,30 197,54 192,78 C190,92 180,100 166,101 C156,102 148,98 140,99 C128,101 124,112 106,117 C88,122 66,118 56,108 C50,101 46,97 38,96 C24,94 16,86 14,74 Z";

// The grooves that divide the lobes. The lobe shapes below follow the same curves.
const CENTRAL =
  "M99,4 C96,20 98,32 91,44 C86,54 88,64 84,74 C82,80 82,86 82,89";
const LATERAL = "M58,98 C72,92 84,86 98,83 C116,79 136,76 152,68";
const PARIETO_OCCIPITAL = "M150,4 C146,22 150,38 147,52 C145,60 148,64 152,68";
const SUPERIOR_TEMPORAL = "M66,100 C84,96 106,90 128,86 C138,84 146,82 154,80";

const LOBES: { id: RegionId; d: string }[] = [
  {
    id: "frontal",
    d: "M-5,-5 L99,-5 L99,4 C96,20 98,32 91,44 C86,54 88,64 84,74 C82,80 82,86 82,89 L58,98 L-5,98 Z",
  },
  {
    id: "parietal",
    d: "M99,-5 L99,4 C96,20 98,32 91,44 C86,54 88,64 84,74 C82,80 82,86 82,89 L98,83 C116,79 136,76 152,68 C148,64 145,60 147,52 C150,38 146,22 150,4 L150,-5 Z",
  },
  {
    id: "occipital",
    d: "M150,-5 L150,4 C146,22 150,38 147,52 C145,60 148,64 152,68 L162,130 L205,130 L205,-5 Z",
  },
  {
    id: "temporal",
    d: "M58,98 C72,92 84,86 98,83 C116,79 136,76 152,68 L162,130 L40,130 Z",
  },
  // The strip of cortex just in front of the central groove.
  {
    id: "motor",
    d: "M99,-3 L99,4 C96,20 98,32 91,44 C86,54 88,64 84,74 L73,77 C77,64 75,54 80,44 C87,32 85,20 88,4 L88,-3 Z",
  },
];

const CEREBELLUM = { cx: 158, cy: 113, rx: 31, ry: 17, rot: 10 };
const CEREBELLUM_TRANSFORM = `rotate(${CEREBELLUM.rot} ${CEREBELLUM.cx} ${CEREBELLUM.cy})`;
const STEM =
  "M106,96 C106,82 134,82 134,96 C136,104 134,108 129,114 C128,126 128,138 128,150 L114,150 C113,138 112,126 112,114 C108,110 106,104 106,96 Z";
const HIPPOCAMPUS =
  "M95,94 C110,102 132,97 139,77 L134,76 C130,89 112,92 96,87 Z";
const BASAL_GANGLIA = { cx: 80, cy: 66, rx: 12, ry: 9 };
const ACCUMBENS = { cx: 60, cy: 76, r: 5 };
const COERULEUS = { cx: 126, cy: 107, r: 3.5 };
const RAPHE = { cx: 119, cy: 128, rx: 3.5, ry: 12 };

// ---------------------------------------------------------------------------
// Folds. Contour lines of smooth noise wander like gyri and sulci. They are
// worked out once, so every run draws the same brain.
// ---------------------------------------------------------------------------
function hash(i: number, j: number): number {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number): number {
  // Warping the position first makes the lines twist like real folds instead of making round blobs.
  const wx = x + 11 * (valueNoise(x * 0.06 + 1.7, y * 0.06 + 9.2) - 0.5);
  const wy = y + 11 * (valueNoise(x * 0.06 + 4.4, y * 0.06 + 2.8) - 0.5);
  return (
    (valueNoise(wx * 0.115 + 7.3, wy * 0.14) +
      0.45 * valueNoise(wx * 0.23 + 3.1, wy * 0.28 + 5.7)) /
    1.45
  );
}

function contourPath(
  width: number,
  height: number,
  step: number,
  level: number,
): string {
  const cols = Math.ceil(width / step);
  const rows = Math.ceil(height / step);
  const grid: number[][] = [];
  for (let j = 0; j <= rows; j++) {
    const row: number[] = [];
    for (let i = 0; i <= cols; i++) row.push(fbm(i * step, j * step));
    grid.push(row);
  }
  const parts: string[] = [];
  const cross = (p: number, q: number, vp: number, vq: number) =>
    p + ((level - vp) / (vq - vp)) * (q - p);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const tl = grid[j][i];
      const tr = grid[j][i + 1];
      const br = grid[j + 1][i + 1];
      const bl = grid[j + 1][i];
      const x0 = i * step;
      const y0 = j * step;
      const x1 = x0 + step;
      const y1 = y0 + step;
      const top = (): Pt => [cross(x0, x1, tl, tr), y0];
      const right = (): Pt => [x1, cross(y0, y1, tr, br)];
      const bottom = (): Pt => [cross(x0, x1, bl, br), y1];
      const left = (): Pt => [x0, cross(y0, y1, tl, bl)];
      const code =
        (tl > level ? 8 : 0) |
        (tr > level ? 4 : 0) |
        (br > level ? 2 : 0) |
        (bl > level ? 1 : 0);
      const edges: [Pt, Pt][] = [];
      switch (code) {
        case 1:
        case 14:
          edges.push([left(), bottom()]);
          break;
        case 2:
        case 13:
          edges.push([bottom(), right()]);
          break;
        case 3:
        case 12:
          edges.push([left(), right()]);
          break;
        case 4:
        case 11:
          edges.push([top(), right()]);
          break;
        case 5:
          edges.push([top(), left()], [bottom(), right()]);
          break;
        case 6:
        case 9:
          edges.push([top(), bottom()]);
          break;
        case 7:
        case 8:
          edges.push([top(), left()]);
          break;
        case 10:
          edges.push([top(), right()], [left(), bottom()]);
          break;
      }
      for (const [a, b] of edges) {
        parts.push(
          `M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}`,
        );
      }
    }
  }
  return parts.join("");
}

const FOLDS_MAIN = contourPath(210, 130, 2, 0.5);
const FOLDS_FINE = contourPath(210, 130, 2, 0.43);

// Fine parallel ridges, like the folia of the cerebellum.
const FOLIA = Array.from({ length: 13 }, (_, i) => {
  const y = 94 + i * 3.1;
  return `M120,${y} Q158,${y + 5} 196,${y}`;
});

// ---------------------------------------------------------------------------
// Pathways: where each neurotransmitter's messages travel. Each is a chain of
// curves in brain space, drawn from where the neurons start to where they end.
// ---------------------------------------------------------------------------
interface Sampled {
  d: string;
  pts: Pt[];
  cum: number[];
  length: number;
}

function sample(d: string): Sampled {
  const tokens = d.match(/[MLC]|-?\d+(?:\.\d+)?/g) ?? [];
  let i = 0;
  const num = () => Number(tokens[i++]);
  const pt = (): Pt => [num(), num()];
  let cur: Pt = [0, 0];
  const pts: Pt[] = [];
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === "M") {
      cur = pt();
      pts.push(cur);
    } else if (cmd === "L") {
      const p = pt();
      for (let k = 1; k <= 6; k++)
        pts.push([
          cur[0] + ((p[0] - cur[0]) * k) / 6,
          cur[1] + ((p[1] - cur[1]) * k) / 6,
        ]);
      cur = p;
    } else if (cmd === "C") {
      const c1 = pt();
      const c2 = pt();
      const p = pt();
      for (let k = 1; k <= 18; k++) {
        const t = k / 18;
        const m = 1 - t;
        pts.push([
          m * m * m * cur[0] +
            3 * m * m * t * c1[0] +
            3 * m * t * t * c2[0] +
            t * t * t * p[0],
          m * m * m * cur[1] +
            3 * m * m * t * c1[1] +
            3 * m * t * t * c2[1] +
            t * t * t * p[1],
        ]);
      }
      cur = p;
    }
  }
  const cum = [0];
  for (let k = 1; k < pts.length; k++) {
    cum.push(
      cum[k - 1] +
        Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]),
    );
  }
  return { d, pts, cum, length: cum[cum.length - 1] };
}

function pointAt(s: Sampled, dist: number): Pt {
  let lo = 0;
  let hi = s.cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (s.cum[mid] <= dist) lo = mid;
    else hi = mid;
  }
  const span = s.cum[hi] - s.cum[lo] || 1;
  const f = (dist - s.cum[lo]) / span;
  return [
    s.pts[lo][0] + (s.pts[hi][0] - s.pts[lo][0]) * f,
    s.pts[lo][1] + (s.pts[hi][1] - s.pts[lo][1]) * f,
  ];
}

const CORTICOSPINAL = "M91,16 C90,44 104,74 114,98 C118,112 119,130 119,148";

const PATHWAY_DEFS: Record<
  Neurotransmitter,
  { sources: Pt[]; paths: string[] }
> = {
  // From the midbrain: to the striatum, to the reward center, and up to the front of the cortex.
  dopamine: {
    sources: [[112, 100]],
    paths: [
      "M112,100 C108,86 98,74 86,68",
      "M112,100 C100,96 76,92 62,80",
      "M112,100 C106,56 72,34 32,48",
    ],
  },
  // From the raphe nuclei: up to the whole cortex and down the spinal cord.
  serotonin: {
    sources: [[119, 122]],
    paths: [
      "M119,122 C112,80 70,40 36,44",
      "M119,122 C124,80 118,48 122,22",
      "M119,122 C146,96 172,80 178,60",
      "M119,122 C134,118 146,116 154,114",
      "M119,132 L119,148",
    ],
  },
  // From the locus coeruleus: widely spread to alert the whole brain.
  norepinephrine: {
    sources: [[126, 107]],
    paths: [
      "M126,107 C108,66 76,32 44,36",
      "M126,107 C134,70 132,40 130,18",
      "M126,107 C150,92 166,76 172,54",
      "M126,107 C138,110 146,112 152,114",
      "M126,107 C128,100 130,92 132,84",
    ],
  },
  // From the basal forebrain to the cortex and hippocampus, and from the motor cortex to the muscles.
  acetylcholine: {
    sources: [
      [74, 84],
      [91, 16],
    ],
    paths: [
      "M74,84 C86,98 110,98 126,86",
      "M74,84 C60,70 48,56 36,46",
      CORTICOSPINAL,
    ],
  },
  // Short loops: small cells that quiet their neighbors.
  GABA: {
    sources: [
      [34, 52],
      [112, 20],
      [162, 38],
      [72, 104],
      [142, 116],
      [70, 60],
    ],
    paths: [
      "M34,52 C40,40 52,36 62,42",
      "M112,20 C120,14 132,16 140,24",
      "M162,38 C170,42 176,50 178,60",
      "M72,104 C82,108 92,108 102,104",
      "M142,116 C152,122 164,122 174,116",
      "M70,60 C76,52 86,52 92,58",
    ],
  },
  // Long pathways between parts of the cortex, and down to the body.
  glutamate: {
    sources: [
      [44, 40],
      [130, 30],
      [120, 86],
      [170, 70],
      [91, 16],
    ],
    paths: [
      "M44,40 C66,14 100,14 124,28",
      "M130,30 C146,24 164,34 176,52",
      "M120,86 C122,70 124,50 124,34",
      "M170,70 C160,90 140,100 116,98",
      CORTICOSPINAL,
    ],
  },
};

const PATHWAYS = Object.fromEntries(
  Object.entries(PATHWAY_DEFS).map(([nt, def]) => [
    nt,
    { sources: def.sources, paths: def.paths.map(sample) },
  ]),
) as Record<Neurotransmitter, { sources: Pt[]; paths: Sampled[] }>;

const DOT_SPEED = 48; // brain-space units per second

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------
const INSIDE_LABELS: {
  id: RegionId;
  text: string;
  at: Pt;
  anchor?: "middle" | "end";
}[] = [
  { id: "frontal", text: "Frontal", at: [40, 56] },
  { id: "parietal", text: "Parietal", at: [124, 38] },
  { id: "occipital", text: "Occipital", at: [175, 40] },
  { id: "temporal", text: "Temporal", at: [86, 109] },
  { id: "cerebellum", text: "Cerebellum", at: [166, 124] },
  { id: "stem", text: "Brainstem", at: [102, 143], anchor: "end" },
];

// Deep parts get a line out to a label beside the brain.
const CALLOUTS: {
  id: RegionId;
  text: string;
  from: Pt;
  to: Pt;
  side?: "bottom-left";
}[] = [
  { id: "motor", text: "Motor cortex", from: [91, 10], to: [212, 6] },
  { id: "basalGanglia", text: "Basal ganglia", from: [88, 62], to: [212, 44] },
  { id: "hippocampus", text: "Hippocampus", from: [135, 86], to: [212, 68] },
  { id: "coeruleus", text: "Locus coeruleus", from: [129, 106], to: [212, 90] },
  { id: "raphe", text: "Raphe nuclei", from: [121, 136], to: [212, 138] },
  {
    id: "accumbens",
    text: "Nucleus accumbens",
    from: [58, 80],
    to: [36, 119],
    side: "bottom-left",
  },
];

const labelStyle = { ...type.tick, fontSize: 8.5 };
const halo = {
  paintOrder: "stroke" as const,
  stroke: color.surfaceRaised,
  strokeWidth: 2.6,
  strokeLinejoin: "round" as const,
};

// ---------------------------------------------------------------------------
function useClock(frozen: boolean): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (frozen) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setT((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frozen]);
  return t;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;

interface BrainProps {
  neurotransmitter: Neurotransmitter;
  effect: Effect;
  /** The parts that use this neurotransmitter. */
  lit: ReadonlySet<RegionId>;
  effectColor: string;
  /** 0 to 1: how much of the reveal has played. */
  shown: number;
  hovered: RegionId | null;
  onHover: (id: RegionId | null) => void;
}

const P = "nc-brain";

/**
 * A side view of the brain, front on the left. The cerebrum is drawn as glass
 * over the deep parts, so the hippocampus, basal ganglia, and brainstem
 * nuclei show through. The neurotransmitter's pathways flow on top.
 * Mount it again (give it a new key) to restart the animation.
 */
export function Brain({
  neurotransmitter,
  effect,
  lit,
  effectColor,
  shown,
  hovered,
  onHover,
}: BrainProps) {
  const reduced = prefersReducedMotion();
  const clock = useClock(reduced);
  const t = reduced ? 1.6 : clock;
  const pathways = PATHWAYS[neurotransmitter];
  const flow = Math.min(1, Math.max(0, (t - 0.35) / 0.5)) * shown;

  const regionProps = (id: RegionId) => ({
    tabIndex: 0,
    role: "img" as const,
    "aria-label": REGIONS[id].about,
    style: { cursor: "pointer", outline: "none" },
    onMouseEnter: () => onHover(id),
    onMouseLeave: () => onHover(null),
    onFocus: () => onHover(id),
    onBlur: () => onHover(null),
  });
  const isLit = (id: RegionId) => lit.has(id);
  const edge = (id: RegionId, base: string) =>
    hovered === id ? color.ink : base;
  const edgeWidth = (id: RegionId, base: number) =>
    hovered === id ? base + 0.8 : base;
  const litFill = (id: RegionId, off: string) =>
    isLit(id) ? effectColor : off;
  const litOpacity = (id: RegionId) => (isLit(id) ? 0.35 + 0.55 * shown : 1);

  const lobeFill = (id: RegionId) =>
    isLit(id) ? effectColor : hovered === id ? color.ink : "transparent";
  const lobeOpacity = (id: RegionId) =>
    isLit(id)
      ? (id === "motor" ? 0.2 : 0.1) + 0.3 * shown
      : hovered === id
        ? 0.08
        : 1;

  return (
    <g>
      {/* Hidden helpers: clip shapes, glass shading, and arrowheads */}
      <defs>
        <clipPath id={`${P}-cerebrum`}>
          <path d={CEREBRUM} />
        </clipPath>
        <clipPath id={`${P}-cerebellum`}>
          <ellipse
            cx={CEREBELLUM.cx}
            cy={CEREBELLUM.cy}
            rx={CEREBELLUM.rx}
            ry={CEREBELLUM.ry}
            transform={CEREBELLUM_TRANSFORM}
          />
        </clipPath>
        <linearGradient id={`${P}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0"
            style={{ stopColor: color.surfaceRaised, stopOpacity: 0.7 }}
          />
          <stop
            offset="1"
            style={{ stopColor: color.surface, stopOpacity: 0.38 }}
          />
        </linearGradient>
        <marker
          id={`${P}-arrow`}
          viewBox="0 0 6 6"
          refX="5"
          refY="3"
          markerWidth="5"
          markerHeight="5"
          orient="auto"
        >
          <path d="M0,0 L6,3 L0,6 Z" fill={effectColor} />
        </marker>
        <marker
          id={`${P}-bar`}
          viewBox="0 0 6 8"
          refX="3"
          refY="4"
          markerWidth="4"
          markerHeight="5.4"
          orient="auto"
        >
          <path
            d="M3,0 L3,8"
            stroke={effectColor}
            strokeWidth="2.4"
            fill="none"
          />
        </marker>
      </defs>

      <g transform={`translate(${BRAIN_X} ${BRAIN_Y}) scale(${BRAIN_SCALE})`}>
        {/* 1. Below the cerebrum: cerebellum and brainstem */}
        <ellipse
          cx={CEREBELLUM.cx}
          cy={CEREBELLUM.cy}
          rx={CEREBELLUM.rx}
          ry={CEREBELLUM.ry}
          transform={CEREBELLUM_TRANSFORM}
          fill={litFill("cerebellum", color.surfaceRaised)}
          fillOpacity={litOpacity("cerebellum")}
          stroke={edge("cerebellum", color.ink)}
          strokeWidth={edgeWidth("cerebellum", 1.6)}
          {...regionProps("cerebellum")}
        />
        <g clipPath={`url(#${P}-cerebellum)`} pointerEvents="none">
          {FOLIA.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke={color.inkMuted}
              strokeWidth={0.6}
              opacity={0.55}
            />
          ))}
        </g>
        <path
          d={STEM}
          fill={litFill("stem", color.surfaceRaised)}
          fillOpacity={litOpacity("stem")}
          stroke={edge("stem", color.ink)}
          strokeWidth={edgeWidth("stem", 1.6)}
          {...regionProps("stem")}
        />

        {/* 2. Deep parts, which show through the glass cerebrum */}
        <path
          d="M44,64 C48,44 84,36 104,38 C130,40 144,50 146,66"
          fill="none"
          stroke={color.inkMuted}
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.22}
          pointerEvents="none"
        />
        <ellipse
          cx={104}
          cy={70}
          rx={11}
          ry={8}
          fill={color.surfaceRaised}
          stroke={color.inkMuted}
          strokeWidth={0.8}
          opacity={0.4}
          pointerEvents="none"
        />
        <ellipse
          cx={BASAL_GANGLIA.cx}
          cy={BASAL_GANGLIA.cy}
          rx={BASAL_GANGLIA.rx}
          ry={BASAL_GANGLIA.ry}
          fill={litFill("basalGanglia", color.surfaceRaised)}
          fillOpacity={litOpacity("basalGanglia")}
          stroke={color.inkMuted}
          pointerEvents="none"
        />
        <circle
          cx={ACCUMBENS.cx}
          cy={ACCUMBENS.cy}
          r={ACCUMBENS.r}
          fill={litFill("accumbens", color.surfaceRaised)}
          fillOpacity={litOpacity("accumbens")}
          stroke={color.inkMuted}
          pointerEvents="none"
        />
        <path
          d={HIPPOCAMPUS}
          fill={litFill("hippocampus", color.surfaceRaised)}
          fillOpacity={litOpacity("hippocampus")}
          stroke={color.inkMuted}
          pointerEvents="none"
        />
        <circle
          cx={COERULEUS.cx}
          cy={COERULEUS.cy}
          r={COERULEUS.r}
          fill={litFill("coeruleus", color.surfaceRaised)}
          fillOpacity={litOpacity("coeruleus")}
          stroke={color.inkMuted}
          pointerEvents="none"
        />
        <ellipse
          cx={RAPHE.cx}
          cy={RAPHE.cy}
          rx={RAPHE.rx}
          ry={RAPHE.ry}
          fill={litFill("raphe", color.surfaceRaised)}
          fillOpacity={litOpacity("raphe")}
          stroke={color.inkMuted}
          pointerEvents="none"
        />

        {/* 3. The cerebrum as glass, with its lobes, folds, and grooves */}
        <path d={CEREBRUM} fill={`url(#${P}-glass)`} pointerEvents="none" />
        <g clipPath={`url(#${P}-cerebrum)`}>
          {LOBES.map(({ id, d }) => (
            <path
              key={id}
              d={d}
              fill={lobeFill(id)}
              fillOpacity={lobeOpacity(id)}
              stroke="none"
              {...regionProps(id)}
            />
          ))}
          <g pointerEvents="none" fill="none" strokeLinecap="round">
            <path
              d={FOLDS_FINE}
              stroke={color.inkMuted}
              strokeWidth={0.45}
              opacity={0.35}
            />
            <path
              d={FOLDS_MAIN}
              stroke={color.inkMuted}
              strokeWidth={0.75}
              opacity={0.6}
            />
            {[CENTRAL, LATERAL, PARIETO_OCCIPITAL, SUPERIOR_TEMPORAL].map(
              (d, i) => (
                <path
                  key={d}
                  d={d}
                  stroke={color.ink}
                  strokeWidth={i < 3 ? 1.5 : 1}
                  opacity={i < 3 ? 0.7 : 0.35}
                />
              ),
            )}
          </g>
        </g>
        <path
          d={CEREBRUM}
          fill="none"
          stroke={color.ink}
          strokeWidth={2}
          pointerEvents="none"
        />

        {/* 4. Outlines of the deep parts, drawn on top so they stay crisp and can be hovered */}
        <ellipse
          cx={BASAL_GANGLIA.cx}
          cy={BASAL_GANGLIA.cy}
          rx={BASAL_GANGLIA.rx}
          ry={BASAL_GANGLIA.ry}
          fill="transparent"
          stroke={edge(
            "basalGanglia",
            isLit("basalGanglia") ? effectColor : color.inkMuted,
          )}
          strokeDasharray="3 2"
          strokeWidth={edgeWidth(
            "basalGanglia",
            isLit("basalGanglia") ? 1.7 : 1.1,
          )}
          {...regionProps("basalGanglia")}
        />
        <circle
          cx={ACCUMBENS.cx}
          cy={ACCUMBENS.cy}
          r={ACCUMBENS.r}
          fill="transparent"
          stroke={edge(
            "accumbens",
            isLit("accumbens") ? effectColor : color.inkMuted,
          )}
          strokeDasharray="3 2"
          strokeWidth={edgeWidth("accumbens", isLit("accumbens") ? 1.7 : 1.1)}
          {...regionProps("accumbens")}
        />
        <path
          d={HIPPOCAMPUS}
          fill="transparent"
          stroke={edge(
            "hippocampus",
            isLit("hippocampus") ? effectColor : color.inkMuted,
          )}
          strokeDasharray="3 2"
          strokeWidth={edgeWidth(
            "hippocampus",
            isLit("hippocampus") ? 1.7 : 1.1,
          )}
          {...regionProps("hippocampus")}
        />
        <circle
          cx={COERULEUS.cx}
          cy={COERULEUS.cy}
          r={COERULEUS.r}
          fill="transparent"
          stroke={edge(
            "coeruleus",
            isLit("coeruleus") ? effectColor : color.inkMuted,
          )}
          strokeDasharray="2.5 1.5"
          strokeWidth={edgeWidth("coeruleus", isLit("coeruleus") ? 1.7 : 1.1)}
          {...regionProps("coeruleus")}
        />
        <ellipse
          cx={RAPHE.cx}
          cy={RAPHE.cy}
          rx={RAPHE.rx}
          ry={RAPHE.ry}
          fill="transparent"
          stroke={edge("raphe", isLit("raphe") ? effectColor : color.inkMuted)}
          strokeDasharray="3 2"
          strokeWidth={edgeWidth("raphe", isLit("raphe") ? 1.7 : 1.1)}
          {...regionProps("raphe")}
        />

        {/* 5. Pathways: dashes flow along each one and molecules of signal travel with them */}
        <g pointerEvents="none" opacity={flow}>
          {pathways.paths.map((s, i) => (
            <path
              key={`path-${i}`}
              d={s.d}
              fill="none"
              stroke={effectColor}
              strokeWidth={1.3}
              strokeLinecap="round"
              strokeDasharray="4 3"
              strokeDashoffset={-t * 14}
              opacity={0.7}
              markerEnd={`url(#${P}-${effect === "excitatory" ? "arrow" : "bar"})`}
            />
          ))}
          {pathways.paths.map((s, i) => {
            const count = Math.max(2, Math.round(s.length / 40));
            return Array.from({ length: count }, (_, k) => {
              const dist =
                (t * DOT_SPEED + (k * s.length) / count + i * 11) % s.length;
              const [x, y] = pointAt(s, dist);
              const fade = Math.min(1, dist / 8, (s.length - dist) / 8);
              return (
                <circle
                  key={`dot-${i}-${k}`}
                  cx={x}
                  cy={y}
                  r={2.3}
                  fill={effectColor}
                  stroke={color.surfaceRaised}
                  strokeWidth={0.7}
                  opacity={fade}
                />
              );
            });
          })}
          {pathways.sources.map(([x, y], i) => {
            const phase = (t * 0.7 + i * 0.3) % 1;
            return (
              <g key={`source-${i}`}>
                <circle
                  cx={x}
                  cy={y}
                  r={2 + 7 * phase}
                  fill="none"
                  stroke={effectColor}
                  strokeWidth={1}
                  opacity={(1 - phase) * 0.8}
                />
                <circle
                  cx={x}
                  cy={y}
                  r={2.8}
                  fill={effectColor}
                  stroke={color.surfaceRaised}
                  strokeWidth={0.8}
                />
              </g>
            );
          })}
        </g>
      </g>

      {/* 6. Labels, drawn at full size outside the scaled drawing */}
      <g pointerEvents="none">
        {CALLOUTS.map(({ id, text, from, to, side }) => {
          const [fx, fy] = brainToPanel(from);
          const [tx, ty] = brainToPanel(to);
          const on = isLit(id) || hovered === id;
          const textX = side === "bottom-left" ? BRAIN_X - 2 : tx + 3;
          const textY = side === "bottom-left" ? ty + 9 : ty + 3;
          return (
            <g key={`callout-${id}`}>
              <line
                x1={fx}
                y1={fy}
                x2={tx}
                y2={ty}
                stroke={on ? effectColor : color.axis}
                strokeWidth={on ? 1 : 0.6}
                opacity={on ? 0.9 : 0.6}
              />
              <circle
                cx={fx}
                cy={fy}
                r={1.5}
                fill={on ? effectColor : color.axis}
              />
              <text
                x={textX}
                y={textY}
                style={{
                  ...labelStyle,
                  ...halo,
                  fill:
                    hovered === id
                      ? color.ink
                      : on
                        ? color.ink
                        : color.inkMuted,
                  fontWeight: on ? 700 : 400,
                }}
              >
                {text}
              </text>
            </g>
          );
        })}
        {INSIDE_LABELS.map(({ id, text, at, anchor }) => {
          const [x, y] = brainToPanel(at);
          const on = isLit(id) || hovered === id;
          return (
            <text
              key={`label-${id}`}
              x={x}
              y={y}
              textAnchor={anchor ?? "middle"}
              style={{
                ...labelStyle,
                ...halo,
                fill: on ? color.ink : color.inkMuted,
                fontWeight: on ? 700 : 400,
              }}
            >
              {text}
            </text>
          );
        })}
      </g>
    </g>
  );
}

export default Brain;
