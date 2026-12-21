import { observer } from "mobx-react-lite";
import { useId, useMemo } from "react";
import { PAD, VIEW, makeScales, niceStep, ticks } from "../../common/chart";
import { progressBetween, useRunAnimation } from "../../common/useRunAnimation";
import {
  EmptyState,
  PluginStage,
  PluginSurface,
  StatRow,
} from "../../common/PluginSurface";
import { color, font, type } from "../../common/tokens";
import State from "./state";
import instructions from "./instructions.md?raw";

// One step plays at a time. A short run plays slowly enough to follow each
// item; a long run speeds up so the whole replay stays near RUN_MS.
const RUN_MS = 10000;
const MAX_STEP_MS = 1100;
const MIN_STEP_MS = 220;

// Within one step (0 to 1): items glide to their new boxes, then the chart
// gets this step's point once everything has settled.
const MOVE = { start: 0.05, length: 0.55 };
const SETTLED = MOVE.start + MOVE.length;

const panelStyle = { minWidth: 0, minHeight: 0, overflow: "hidden" } as const;

type BoxName = "sensory" | "shortTerm" | "longTerm";
const BOX_NAMES: BoxName[] = ["sensory", "shortTerm", "longTerm"];

/** What every box holds after one step. */
type Snapshot = Record<BoxName, string[]>;

type Tally = { load: number; stored: number; forgotten: number };

const BOX_INFO: Record<BoxName, { title: string; seriesIndex: number }> = {
  sensory: { title: "Sensory memory", seriesIndex: 0 },
  shortTerm: { title: "Short-term memory", seriesIndex: 1 },
  longTerm: { title: "Long-term memory", seriesIndex: 2 },
};

const ease = (p: number) => p * p * (3 - 2 * p);

/* -------------------------------------------------------------------------- */
/* Layout                                                                      */
/* -------------------------------------------------------------------------- */

const GAP = 40; // space between boxes, where the arrows go
const BOX_PAD = 8;

type BoxLayout = {
  x: number;
  y: number;
  w: number;
  h: number;
  cols: number;
  rows: number;
  slots: number;
  cellW: number;
  cellH: number;
  tokenW: number;
  tokenH: number;
};
type Layout = Record<BoxName, BoxLayout>;
type Pt = { x: number; y: number };

function makeLayout(capacity: number): Layout {
  const left = PAD.left + 6;
  const right = VIEW.width - PAD.right - 6;
  const boxW = (right - left - 2 * GAP) / 3;
  const top = PAD.top + 80;
  const bottom = Math.max(top + 130, VIEW.height - PAD.bottom - 46);
  const h = bottom - top;

  const make = (
    index: number,
    cols: number,
    rows: number,
    slots: number,
  ): BoxLayout => {
    const cellW = (boxW - 2 * BOX_PAD) / cols;
    const cellH = (h - 2 * BOX_PAD) / rows;
    return {
      x: left + index * (boxW + GAP),
      y: top,
      w: boxW,
      h,
      cols,
      rows,
      slots,
      cellW,
      cellH,
      tokenW: Math.min(cellW - 6, 66),
      tokenH: Math.min(cellH - 6, 24),
    };
  };

  return {
    sensory: make(0, 1, 5, 5),
    shortTerm: make(1, 2, Math.ceil(capacity / 2), capacity),
    longTerm: make(2, 2, 5, 10),
  };
}

function slotCenter(b: BoxLayout, displayIndex: number): Pt {
  const col = displayIndex % b.cols;
  const row = Math.floor(displayIndex / b.cols);
  return {
    x: b.x + BOX_PAD + (col + 0.5) * b.cellW,
    y: b.y + BOX_PAD + (row + 0.5) * b.cellH,
  };
}

/** How many items of a box have no slot to sit in. */
function hiddenCount(b: BoxLayout, listLength: number): number {
  return Math.max(0, listLength - b.slots);
}

/**
 * Where an item sits, or null when it has no visible slot. Short boxes show
 * the first items; long-term memory shows the most recent ones.
 */
function slotPoint(
  layout: Layout,
  box: BoxName,
  list: string[],
  index: number,
): Pt | null {
  const b = layout[box];
  const offset = box === "longTerm" ? hiddenCount(b, list.length) : 0;
  const d = index - offset;
  if (d < 0 || d >= b.slots) return null;
  return slotCenter(b, d);
}

/* -------------------------------------------------------------------------- */
/* Turning snapshots into moving tokens                                        */
/* -------------------------------------------------------------------------- */

type Token = {
  key: string;
  label: string;
  box: BoxName;
  x: number;
  y: number;
  opacity: number;
  gone: boolean;
  w: number;
  h: number;
};

/**
 * Compares the previous step with this one. An item that was in another box
 * glides over from it, a new item fades in, and an item that left every box
 * fades out where it was.
 */
function buildTokens(
  prev: Snapshot | null,
  cur: Snapshot,
  layout: Layout,
  p: number,
): Token[] {
  const tokens: Token[] = [];
  const heldNow = new Set(BOX_NAMES.flatMap((b) => cur[b]));

  if (prev) {
    for (const box of BOX_NAMES) {
      prev[box].forEach((item, index) => {
        if (heldNow.has(item)) return;
        const from = slotPoint(layout, box, prev[box], index);
        if (!from) return;
        tokens.push({
          key: `gone-${box}-${item}`,
          label: item,
          box,
          x: from.x,
          y: from.y + 10 * p,
          opacity: 1 - p,
          gone: true,
          w: layout[box].tokenW,
          h: layout[box].tokenH,
        });
      });
    }
  }

  for (const box of BOX_NAMES) {
    cur[box].forEach((item, index) => {
      const to = slotPoint(layout, box, cur[box], index);
      if (!to) return;

      // Prefer where the item was in this same box, then the other boxes in
      // pipeline order. A copy stored in long-term glides out of short-term.
      let from: Pt | null = null;
      if (prev) {
        const sameBox = prev[box].indexOf(item);
        if (sameBox >= 0) {
          from = slotPoint(layout, box, prev[box], sameBox);
        } else {
          for (const other of BOX_NAMES) {
            if (other === box) continue;
            const at = prev[other].indexOf(item);
            if (at >= 0) {
              from = slotPoint(layout, other, prev[other], at);
              break;
            }
          }
        }
      }

      let x = to.x;
      let y = to.y;
      let opacity = 1;
      if (from) {
        x = from.x + (to.x - from.x) * p;
        y = from.y + (to.y - from.y) * p;
      } else {
        // Brand new: new sensory input slides in from the left.
        opacity = p;
        if (box === "sensory") x = to.x - 26 * (1 - p);
      }

      tokens.push({
        key: `${box}-${item}`,
        label: item,
        box,
        x,
        y,
        opacity,
        gone: false,
        w: layout[box].tokenW,
        h: layout[box].tokenH,
      });
    });
  }

  return tokens;
}

function truncate(label: string, width: number): string {
  const max = Math.max(3, Math.floor((width - 8) / 6.4));
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}

function clip(text: string): string {
  return text.length > 46 ? `${text.slice(0, 45)}…` : text;
}

/**
 * Up to two plain-language lines about what changed in this step. When
 * short-term memory was already full and a new item got in, the push-out
 * comes first, because that is the capacity limit at work.
 */
function describeStep(
  prev: Snapshot | null,
  cur: Snapshot,
  capacity: number,
): string[] {
  const heldNow = new Set(BOX_NAMES.flatMap((b) => cur[b]));

  const enteredShort = cur.shortTerm.filter(
    (x) => !prev?.shortTerm.includes(x),
  );
  const leftShort = prev
    ? prev.shortTerm.filter((x) => !cur.shortTerm.includes(x))
    : [];
  const pushed =
    prev && prev.shortTerm.length >= capacity && enteredShort.length > 0
      ? leftShort
      : [];

  const forgotten = (
    prev
      ? Array.from(new Set(BOX_NAMES.flatMap((b) => prev[b]))).filter(
          (x) => !heldNow.has(x),
        )
      : []
  ).filter((x) => !pushed.includes(x));
  const stored = cur.longTerm.filter((x) => !prev?.longTerm.includes(x));
  const arrived = cur.sensory.filter((x) => !prev?.sensory.includes(x));

  const lines: string[] = [];
  if (pushed.length) {
    const lost = pushed.filter((x) => !heldNow.has(x));
    const fate =
      lost.length === pushed.length
        ? " (forgotten)"
        : lost.length === 0
          ? " (kept in long-term)"
          : "";
    lines.push(
      `Full: ${enteredShort.join(", ")} pushes out ${pushed.join(", ")}${fate}`,
    );
  }
  if (forgotten.length) lines.push(`Forgotten: ${forgotten.join(", ")}`);
  if (stored.length) lines.push(`Stored in long-term: ${stored.join(", ")}`);
  if (arrived.length) lines.push(`Sensing: ${arrived.join(", ")}`);
  if (!lines.length) lines.push("No change");
  return lines.slice(0, 2).map(clip);
}

/**
 * Shown when the run ends: how many words are remembered, and how that splits
 * across the first, middle, and last parts of the list. Null for lists too
 * short to split.
 */
function describeEnd(steps: Snapshot[]): string[] | null {
  const order: string[] = [];
  for (const s of steps) {
    for (const w of s.sensory) if (!order.includes(w)) order.push(w);
  }
  const total = order.length;
  if (total < 3 || steps.length === 0) return null;

  const last = steps[steps.length - 1];
  const held = new Set(BOX_NAMES.flatMap((b) => last[b]));
  const size = Math.max(1, Math.min(3, Math.floor(total / 3)));
  const middle = total - 2 * size;
  const count = (from: number, to: number) =>
    order.slice(from, to).filter((w) => held.has(w)).length;

  const first = count(0, size);
  const mid = count(size, total - size);
  const end = count(total - size, total);

  return [
    `Done: remembered ${first + mid + end} of ${total} words`,
    `By position: first ${first}/${size}, middle ${mid}/${middle}, last ${end}/${size}`,
  ].map(clip);
}

/** Per step: short-term load, long-term count, and how many seen items are gone. */
function summarize(steps: Snapshot[]): Tally[] {
  const seen = new Set<string>();
  return steps.map((s) => {
    const held = new Set(BOX_NAMES.flatMap((b) => s[b]));
    held.forEach((item) => seen.add(item));
    let forgotten = 0;
    seen.forEach((item) => {
      if (!held.has(item)) forgotten++;
    });
    return { load: s.shortTerm.length, stored: s.longTerm.length, forgotten };
  });
}

/* -------------------------------------------------------------------------- */
/* Left panel: the three memory boxes                                          */
/* -------------------------------------------------------------------------- */

const MemoryFlow = ({
  layout,
  tokens,
  cur,
  caption,
  step,
  total,
  capacity,
}: {
  layout: Layout;
  tokens: Token[];
  cur: Snapshot;
  caption: string[];
  step: number;
  total: number;
  capacity: number;
}) => {
  const top = layout.sensory.y;
  const bottom = layout.sensory.y + layout.sensory.h;
  const midY = top + layout.sensory.h / 2;
  const shortTermFull = cur.shortTerm.length >= capacity;
  const notes: Record<BoxName, string> = {
    sensory: "Lasts about a second",
    shortTerm: shortTermFull
      ? `FULL: ${capacity} of ${capacity}`
      : `Holds about ${capacity} items`,
    longTerm: "Lasts a long time",
  };
  const arrows: { from: BoxName; to: BoxName; label: string }[] = [
    { from: "sensory", to: "shortTerm", label: "Attention" },
    { from: "shortTerm", to: "longTerm", label: "Rehearsal" },
  ];

  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      preserveAspectRatio="xMidYMid meet"
      style={{ width: "100%", height: "100%" }}
      role="img"
      aria-label={`Step ${step} of ${total}: ${cur.sensory.length} items in sensory memory, ${cur.shortTerm.length} of ${capacity} in short-term memory${shortTermFull ? " (full)" : ""}, ${cur.longTerm.length} in long-term memory. ${caption.join(". ")}`}
    >
      <rect
        x={PAD.left}
        y={PAD.top}
        width={VIEW.width - PAD.left - PAD.right}
        height={VIEW.height - PAD.top - PAD.bottom}
        fill={color.surfaceRaised}
        stroke={color.border}
        rx={4}
      />

      <text
        x={PAD.left + 12}
        y={PAD.top + 24}
        style={{ ...type.axisTitle, fill: color.ink }}
      >
        Step{" "}
        <tspan
          style={{ fontFamily: font.data, fontVariantNumeric: "tabular-nums" }}
        >
          {step} of {total}
        </tspan>
      </text>

      {BOX_NAMES.map((name) => {
        const b = layout[name];
        const c =
          color.series[BOX_INFO[name].seriesIndex % color.series.length];
        const hidden = hiddenCount(b, cur[name].length);
        const isFull = name === "shortTerm" && shortTermFull;
        return (
          <g key={name}>
            <text
              x={b.x + b.w / 2}
              y={PAD.top + 54}
              textAnchor="middle"
              style={{ ...type.axisTitle, fill: color.ink }}
            >
              {BOX_INFO[name].title}
            </text>
            <text
              x={b.x + b.w / 2}
              y={PAD.top + 69}
              textAnchor="middle"
              style={
                isFull
                  ? { ...type.tick, fill: color.reference, fontWeight: 700 }
                  : type.tick
              }
            >
              {notes[name]}
            </text>
            <rect
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              rx={6}
              fill="none"
              stroke={isFull ? color.reference : c}
              strokeWidth={isFull ? 4 : 2}
            />
            {Array.from({ length: b.slots }, (_, d) => {
              const pt = slotCenter(b, d);
              return (
                <rect
                  key={`slot-${d}`}
                  x={pt.x - b.tokenW / 2}
                  y={pt.y - b.tokenH / 2}
                  width={b.tokenW}
                  height={b.tokenH}
                  rx={5}
                  fill="none"
                  stroke={color.grid}
                  strokeDasharray="3 3"
                />
              );
            })}
            {hidden > 0 && (
              <text
                x={b.x + b.w / 2}
                y={bottom + 16}
                textAnchor="middle"
                style={type.tick}
              >
                {`+${hidden} ${name === "longTerm" ? "earlier" : "more"}`}
              </text>
            )}
          </g>
        );
      })}

      {arrows.map(({ from, to, label }) => {
        const x1 = layout[from].x + layout[from].w + 6;
        const x2 = layout[to].x - 6;
        return (
          <g key={label}>
            <line
              x1={x1}
              y1={midY}
              x2={x2 - 6}
              y2={midY}
              stroke={color.inkMuted}
              strokeWidth={2}
            />
            <polygon
              points={`${x2},${midY} ${x2 - 8},${midY - 5} ${x2 - 8},${midY + 5}`}
              fill={color.inkMuted}
            />
            <text
              x={(x1 + x2) / 2}
              y={bottom + 16}
              textAnchor="middle"
              style={type.tick}
            >
              {label}
            </text>
          </g>
        );
      })}

      {tokens.map((t) => {
        const c =
          color.series[BOX_INFO[t.box].seriesIndex % color.series.length];
        return (
          <g key={t.key} opacity={t.opacity}>
            <title>{t.label}</title>
            <rect
              x={t.x - t.w / 2}
              y={t.y - t.h / 2}
              width={t.w}
              height={t.h}
              rx={5}
              fill={color.surfaceRaised}
              stroke={t.gone ? color.inkMuted : c}
              strokeWidth={2}
              strokeDasharray={t.gone ? "3 3" : undefined}
            />
            <text
              x={t.x}
              y={t.y + 4}
              textAnchor="middle"
              style={{
                ...type.tick,
                fill: t.gone ? color.inkMuted : color.ink,
              }}
            >
              {truncate(t.label, t.w)}
            </text>
          </g>
        );
      })}

      {caption.map((line, i) => (
        <text
          key={i}
          x={PAD.left + 12}
          y={bottom + 36 + i * 16}
          style={{ ...type.tick, fill: color.ink }}
        >
          {line}
        </text>
      ))}
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/* Right panel: how the counts change over the steps                           */
/* -------------------------------------------------------------------------- */

const LINES: { key: keyof Tally; label: string; seriesIndex: number }[] = [
  { key: "load", label: "Short-term load", seriesIndex: 1 },
  { key: "stored", label: "Stored in long-term", seriesIndex: 2 },
  { key: "forgotten", label: "Forgotten", seriesIndex: 3 },
];

const TallyChart = ({
  tally,
  shown,
  capacity,
  current,
}: {
  tally: Tally[];
  /** How many steps have a point on the chart so far. */
  shown: number;
  capacity: number;
  /** The step playing now, 1-based. */
  current: number;
}) => {
  const clipId = `mm-plot-${useId().replace(/:/g, "")}`;
  const n = tally.length;
  const xMax = Math.max(n, 5);

  // The axis is sized for the final chart, so it holds still while lines grow.
  const peak = Math.max(
    capacity,
    ...tally.map((t) => Math.max(t.load, t.stored, t.forgotten)),
  );
  const yStep = niceStep(peak, 4);
  const yMax = Math.ceil(peak / yStep) * yStep;
  const s = makeScales(xMax, yMax);

  const pointsFor = (key: keyof Tally) => [
    { step: 0, value: 0 },
    ...tally.slice(0, shown).map((t, i) => ({ step: i + 1, value: t[key] })),
  ];

  const latest =
    shown > 0 ? tally[shown - 1] : { load: 0, stored: 0, forgotten: 0 };

  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      preserveAspectRatio="xMidYMid meet"
      style={{ width: "100%", height: "100%" }}
      role="img"
      aria-label={`Line chart after ${shown} of ${n} steps: short-term load ${latest.load} of ${capacity}, ${latest.stored} stored in long-term memory, ${latest.forgotten} forgotten`}
    >
      <defs>
        <clipPath id={clipId}>
          <rect
            x={PAD.left}
            y={PAD.top - 8}
            width={s.plotWidth + 8}
            height={s.plotHeight + 16}
          />
        </clipPath>
      </defs>

      <rect
        x={PAD.left}
        y={PAD.top}
        width={s.plotWidth}
        height={s.plotHeight}
        fill={color.surfaceRaised}
        stroke={color.border}
        rx={4}
      />

      {ticks(yMax, 4).map((v) => (
        <line
          key={`grid-${v}`}
          x1={PAD.left}
          y1={s.sy(v)}
          x2={PAD.left + s.plotWidth}
          y2={s.sy(v)}
          stroke={color.grid}
        />
      ))}

      {/* Short-term capacity: the most the short-term line can reach. */}
      <line
        x1={PAD.left}
        y1={s.sy(capacity)}
        x2={PAD.left + s.plotWidth}
        y2={s.sy(capacity)}
        stroke={color.reference}
        strokeWidth={2}
        strokeDasharray="8 5"
      />
      <text
        x={PAD.left + s.plotWidth - 6}
        y={s.sy(capacity) - 6}
        textAnchor="end"
        style={{ ...type.tick, fill: color.reference }}
      >
        {`Capacity ${capacity}`}
      </text>

      {/* Current step marker. */}
      {current > 0 && (
        <line
          x1={s.sx(current)}
          y1={PAD.top}
          x2={s.sx(current)}
          y2={s.sy(0)}
          stroke={color.inkMuted}
          strokeWidth={1.5}
          strokeDasharray="3 4"
        />
      )}

      <g clipPath={`url(#${clipId})`}>
        {LINES.map(({ key, seriesIndex }) => {
          const c = color.series[seriesIndex % color.series.length];
          const pts = pointsFor(key);
          const path = pts
            .map(
              (p) => `${s.sx(p.step).toFixed(1)},${s.sy(p.value).toFixed(1)}`,
            )
            .join(" ");
          return (
            <g key={key}>
              {pts.length > 1 && (
                <polyline
                  points={path}
                  fill="none"
                  stroke={c}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}
              {pts.map((p) => (
                <circle
                  key={p.step}
                  cx={s.sx(p.step)}
                  cy={s.sy(p.value)}
                  r={p.step === current && p.step > 0 ? 5 : 3}
                  fill={c}
                />
              ))}
            </g>
          );
        })}
      </g>

      <line
        x1={PAD.left}
        y1={s.sy(0)}
        x2={PAD.left + s.plotWidth}
        y2={s.sy(0)}
        stroke={color.axis}
      />
      <line
        x1={PAD.left}
        y1={PAD.top}
        x2={PAD.left}
        y2={s.sy(0)}
        stroke={color.axis}
      />

      {ticks(xMax).map((v) => (
        <text
          key={`xt-${v}`}
          x={s.sx(v)}
          y={s.sy(0) + 20}
          textAnchor="middle"
          style={type.tick}
        >
          {v}
        </text>
      ))}
      {ticks(yMax, 4).map((v) => (
        <text
          key={`yt-${v}`}
          x={PAD.left - 8}
          y={s.sy(v) + 4}
          textAnchor="end"
          style={type.tick}
        >
          {Math.round(v * 10) / 10}
        </text>
      ))}

      <text
        x={PAD.left + s.plotWidth / 2}
        y={VIEW.height - 24}
        textAnchor="middle"
        style={type.axisTitle}
      >
        Step
      </text>
      <text
        x={14}
        y={PAD.top + s.plotHeight / 2}
        textAnchor="middle"
        transform={`rotate(-90, 14, ${PAD.top + s.plotHeight / 2})`}
        style={type.axisTitle}
      >
        Items
      </text>

      <text
        x={VIEW.width / 2}
        y={VIEW.height - 8}
        textAnchor="middle"
        style={type.tick}
      >
        {LINES.map(({ key, label, seriesIndex }, i) => (
          <tspan key={key}>
            <tspan
              dx={i === 0 ? 0 : 14}
              fill={color.series[seriesIndex % color.series.length]}
            >
              ●
            </tspan>
            <tspan>{` ${label}`}</tspan>
          </tspan>
        ))}
      </text>
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/* The plugin                                                                  */
/* -------------------------------------------------------------------------- */

const Component = observer(({ state }: { state: State }) => {
  const sensory = state.sensory ?? [];
  const shortTerm = state.shortTerm ?? [];
  const longTerm = state.longTerm ?? [];
  const capacity = state.capacity;
  const n = Math.min(sensory.length, shortTerm.length, longTerm.length);

  const steps = useMemo<Snapshot[]>(
    () =>
      Array.from({ length: n }, (_, i) => ({
        sensory: Array.from(sensory[i]),
        shortTerm: Array.from(shortTerm[i]),
        longTerm: Array.from(longTerm[i]),
      })),
    [sensory, shortTerm, longTerm, n],
  );
  const tally = useMemo(() => summarize(steps), [steps]);
  const endSummary = useMemo(() => describeEnd(steps), [steps]);
  const layout = useMemo(() => makeLayout(capacity), [capacity]);

  const stepMs = Math.min(
    MAX_STEP_MS,
    Math.max(MIN_STEP_MS, RUN_MS / Math.max(n, 1)),
  );
  const duration = stepMs * n;
  const elapsed = useRunAnimation(n > 0 ? shortTerm : null, duration);

  if (n === 0) {
    return (
      <PluginSurface instructions={instructions}>
        <PluginStage>
          <EmptyState message="Press Run to send information through memory and watch what gets stored or forgotten." />
        </PluginStage>
      </PluginSurface>
    );
  }

  // Which step is playing, and how far into it.
  const finished = elapsed >= duration;
  const index = finished
    ? n - 1
    : Math.min(n - 1, Math.floor(elapsed / stepMs));
  const phase = finished ? 1 : elapsed / stepMs - index;
  const step = index + 1;

  const prev = index > 0 ? steps[index - 1] : null;
  const cur = steps[index];
  const move = ease(progressBetween(phase, MOVE.start, MOVE.length));
  const tokens = buildTokens(prev, cur, layout, move);
  // When the run ends, the caption sums up how the list was remembered.
  const caption =
    finished && endSummary ? endSummary : describeStep(prev, cur, capacity);

  // The chart gets this step's point once the items have settled.
  const shown = phase >= SETTLED ? step : step - 1;
  const latest: Tally =
    shown > 0 ? tally[shown - 1] : { load: 0, stored: 0, forgotten: 0 };

  return (
    <PluginSurface instructions={instructions}>
      <PluginStage>
        <div
          style={{
            width: "100%",
            height: "100%",
            minHeight: 0,
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(320px, 100%), 1fr))",
            gridAutoRows: "minmax(0, 1fr)",
            gap: 12,
            overflow: "hidden",
          }}
        >
          <div style={panelStyle}>
            <MemoryFlow
              layout={layout}
              tokens={tokens}
              cur={cur}
              caption={caption}
              step={step}
              total={n}
              capacity={capacity}
            />
          </div>
          <div style={panelStyle}>
            <TallyChart
              tally={tally}
              shown={shown}
              capacity={capacity}
              current={step}
            />
          </div>
        </div>
      </PluginStage>

      <StatRow
        stats={[
          { label: "Step", value: `${step} / ${n}` },
          {
            label: "Short-term",
            value: `${latest.load} / ${capacity}`,
            color: color.series[1],
          },
          {
            label: "Stored",
            value: String(latest.stored),
            color: color.series[2],
          },
          { label: "Forgotten", value: String(latest.forgotten) },
        ]}
      />
    </PluginSurface>
  );
});

export default Component;