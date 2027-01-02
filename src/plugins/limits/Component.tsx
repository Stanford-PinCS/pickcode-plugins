import { observer } from "mobx-react-lite";
import { useId } from "react";
import { PAD, VIEW, niceStep } from "../../common/chart";
import {
  EMPTY,
  EmptyState,
  PluginStage,
  PluginSurface,
  StatRow,
} from "../../common/PluginSurface";
import {
  easeInOut,
  progressBetween,
  useRunAnimation,
} from "../../common/useRunAnimation";
import { color, type } from "../../common/tokens";
import instructions from "./instructions.md?raw";
import { Height } from "./messages";
import State, { Limit, Point, Side } from "./state";

// the curve shows first, then one dot from each side at a time
const FIRST_DOT_MS = 500;
const DOT_MS = 700;
const MAX_DOTS_MS = 6000; // long lists speed up to fit in this
const POP_SHARE = 0.6; // how much of its turn a dot spends growing

// plot on the left, tables stacked on the right
const LEFT = PAD.left;
const RIGHT = 350;
const TOP = 26;
const BOTTOM = 240;
const HEIGHT = BOTTOM + 38;
const TABLE_LEFT = 374;
const TABLE_RIGHT = VIEW.width - 4;
const TABLE_VALUES = TABLE_LEFT + 86;
const ROW_HEIGHT = 16;
const MAX_ROWS = 6;

const DOT_RADIUS = 4.5;
const HOLE_RADIUS = 5.5;
const LEFT_COLOR = color.series[0];
const RIGHT_COLOR = color.series[1];

const formatNumber = (value: number) => {
  if (Math.abs(value) >= 1e7) {
    return value.toExponential(2).replace("e+", "e").replace("-", "−");
  }
  const rounded = Number(Number(value.toFixed(7)).toPrecision(9));
  const digits = Math.abs(rounded)
    .toFixed(7)
    .replace(/\.?0+$/, "");
  return rounded < 0 ? `−${digits}` : digits;
};

const formatHeight = (y: Height) =>
  y === null ? "undefined" : formatNumber(y);

type Axis = { start: number; end: number; ticks: number[] };

// the 1e-9s keep rounding errors from dropping the first or last tick
const makeAxis = (start: number, end: number, step: number): Axis => {
  const ticks: number[] = [];
  const first = Math.ceil(start / step - 1e-9) * step;
  for (let v = first; v <= end + step * 1e-9; v += step) {
    ticks.push(Number(v.toFixed(10)) + 0); // + 0 turns -0 into 0
  }
  return { start, end, ticks };
};

const makeYAxis = ({ left, right, fc }: Limit) => {
  const heights: number[] = [];
  for (const { y } of [...left.curve, ...right.curve]) {
    if (y !== null) heights.push(y);
  }
  heights.sort((a, b) => a - b);
  const heightAt = (share: number) =>
    heights[Math.round(share * (heights.length - 1))] ?? 0;
  let low = heightAt(0);
  let high = heightAt(1);
  // if f shoots off to infinity, fit the middle 80% and let the rest run off
  const middle = heightAt(0.9) - heightAt(0.1);
  if (middle > 0 && high - low > 4 * middle) {
    low = Math.max(low, heightAt(0.1) - middle);
    high = Math.min(high, heightAt(0.9) + middle);
  }
  // always show 0 and f(c)
  low = Math.min(low, 0, fc ?? 0);
  high = Math.max(high, 0, fc ?? 0);
  const step = niceStep(high - low, 5);
  const start = Math.floor(low / step + 1e-6) * step;
  let end = Math.ceil(high / step - 1e-6) * step;
  // leave room above a peak that lands right on the top tick
  const peakOnTop = high > 0 && Math.abs(end - high) < step * 1e-3;
  if (end <= start || peakOnTop) end += step;
  return makeAxis(start, end, step);
};

// split the curve wherever f isn't defined, so the line breaks there
const splitCurve = (curve: Point[]) => {
  const pieces: { x: number; y: number }[][] = [[]];
  for (const { x, y } of curve) {
    if (y === null) {
      pieces.push([]);
    } else {
      pieces[pieces.length - 1].push({ x, y });
    }
  }
  return pieces.filter((piece) => piece.length > 1);
};

type SideInfo = {
  name: string;
  side: Side;
  sideColor: string;
  plotEdge: number;
  tableTop: number;
};

type AxesProps = {
  xAxis: Axis;
  yAxis: Axis;
  sx: (x: number) => number;
  sy: (y: number) => number;
};

const Grid = ({ xAxis, yAxis, sx, sy }: AxesProps) => (
  <>
    {yAxis.ticks.map((v) => (
      <line
        key={`y-${v}`}
        x1={LEFT}
        y1={sy(v)}
        x2={RIGHT}
        y2={sy(v)}
        stroke={color.grid}
      />
    ))}
    {xAxis.ticks.map((v) => (
      <line
        key={`x-${v}`}
        x1={sx(v)}
        y1={TOP}
        x2={sx(v)}
        y2={BOTTOM}
        stroke={color.grid}
      />
    ))}
  </>
);

const Axes = ({ xAxis, yAxis, sx, sy }: AxesProps) => {
  const middleY = (TOP + BOTTOM) / 2;
  return (
    <>
      <line x1={LEFT} y1={sy(0)} x2={RIGHT} y2={sy(0)} stroke={color.axis} />
      <line x1={LEFT} y1={TOP} x2={LEFT} y2={BOTTOM} stroke={color.axis} />
      {xAxis.ticks.map((v) => (
        <text
          key={`x-${v}`}
          x={sx(v)}
          y={BOTTOM + 16}
          textAnchor="middle"
          style={type.tick}
        >
          {formatNumber(v)}
        </text>
      ))}
      {yAxis.ticks.map((v) => (
        <text
          key={`y-${v}`}
          x={LEFT - 8}
          y={sy(v) + 4}
          textAnchor="end"
          style={type.tick}
        >
          {formatNumber(v)}
        </text>
      ))}
      <text
        x={(LEFT + RIGHT) / 2}
        y={BOTTOM + 32}
        textAnchor="middle"
        style={type.axisTitle}
      >
        x
      </text>
      <text
        x={14}
        y={middleY}
        textAnchor="middle"
        transform={`rotate(-90, 14, ${middleY})`}
        style={type.axisTitle}
      >
        f(x)
      </text>
    </>
  );
};

type TableProps = {
  info: SideInfo;
  c: number;
  dotsShown: number;
  dotProgress: (i: number) => number;
};

const Table = ({ info, c, dotsShown, dotProgress }: TableProps) => {
  const { name, side, sideColor, tableTop } = info;
  // drop the oldest rows, since the x-values closest to c matter most
  const end = Math.min(dotsShown, side.points.length);
  const start = Math.max(0, end - MAX_ROWS);
  return (
    <g>
      <text
        x={TABLE_LEFT}
        y={tableTop - 6}
        style={{ ...type.tick, fill: sideColor, fontWeight: 600 }}
      >
        ● x → {formatNumber(c)} from the {name}
      </text>
      <line
        x1={TABLE_LEFT}
        y1={tableTop}
        x2={TABLE_RIGHT}
        y2={tableTop}
        stroke={color.axis}
      />
      {side.points.slice(start, end).map(({ x, y }, i) => {
        const rowY = tableTop + ROW_HEIGHT * (i + 1) - 2;
        return (
          <g key={start + i} opacity={dotProgress(start + i)}>
            <text x={TABLE_LEFT} y={rowY} style={type.tick}>
              f({formatNumber(x)})
            </text>
            <text
              x={TABLE_VALUES}
              y={rowY}
              style={{ ...type.tick, fill: sideColor }}
            >
              = {formatHeight(y)}
            </text>
          </g>
        );
      })}
    </g>
  );
};

type PlotProps = {
  limit: Limit;
  dotsShown: number;
  dotProgress: (i: number) => number;
};

const Plot = ({ limit, dotsShown, dotProgress }: PlotProps) => {
  const clipId = useId();
  const { c, fc, left, right } = limit;
  const xStart = left.curve[0].x;
  const xEnd = right.curve[right.curve.length - 1].x;
  const xAxis = makeAxis(xStart, xEnd, niceStep(xEnd - xStart, 6));
  const yAxis = makeYAxis(limit);
  const yRange = yAxis.end - yAxis.start;
  const sx = (x: number) =>
    LEFT + ((x - xStart) / (xEnd - xStart)) * (RIGHT - LEFT);
  const sy = (y: number) => {
    // cap huge heights so the SVG can still draw them, the clip hides them
    const capped = Math.min(
      Math.max(y, yAxis.start - 10 * yRange),
      yAxis.end + 10 * yRange,
    );
    return BOTTOM - ((capped - yAxis.start) / yRange) * (BOTTOM - TOP);
  };

  const sides: SideInfo[] = [
    {
      name: "left",
      side: left,
      sideColor: LEFT_COLOR,
      plotEdge: LEFT,
      tableTop: 28,
    },
    {
      name: "right",
      side: right,
      sideColor: RIGHT_COLOR,
      plotEdge: RIGHT,
      tableTop: 160,
    },
  ];

  // a hole is where the curve reaches c but f(c) doesn't fill it in
  const isHole = ({ end }: Side) => {
    if (end === null || end < yAxis.start || end > yAxis.end) return false;
    return fc === null || Math.abs(fc - end) >= 1e-3;
  };
  const holes = sides.filter(({ side }) => isHole(side));

  // read aloud by screen readers
  const describeSide = ({ name, side }: SideInfo) => {
    const count = side.points.length;
    const last = side.points[count - 1];
    const xValues = count === 1 ? "x-value is" : `${count} x-values end at`;
    return `From the ${name}, your ${xValues} ${formatNumber(last.x)}, where f(x) is ${formatHeight(last.y)}.`;
  };
  const describeHole = ({ name, side }: SideInfo) => {
    // the curve stops just short of c, so round to the height it's heading for
    const height = formatNumber(Number((side.end ?? 0).toFixed(4)));
    return `The curve from the ${name} ends at a hole at height ${height}.`;
  };
  const cText = formatNumber(c);
  const description = [
    `Graph of f near x = ${cText}, where f(${cText}) is ${formatHeight(fc)}.`,
    ...holes.map(describeHole),
    ...sides.map(describeSide),
  ].join(" ");

  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid meet"
      style={{ width: "100%", height: "100%" }}
      role="img"
      aria-label={description}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BOTTOM - TOP} />
        </clipPath>
      </defs>
      <text x={(LEFT + RIGHT) / 2} y={14} textAnchor="middle" style={type.tick}>
        {holes.length > 0 && <tspan>○ Hole</tspan>}
        {fc !== null && (
          <>
            <tspan dx={12} fill={color.ink}>
              ●
            </tspan>
            <tspan>
              {" "}
              f({cText}) = {formatNumber(fc)}
            </tspan>
          </>
        )}
      </text>
      <Grid xAxis={xAxis} yAxis={yAxis} sx={sx} sy={sy} />
      <line
        x1={sx(c)}
        y1={TOP}
        x2={sx(c)}
        y2={BOTTOM}
        stroke={color.reference}
        strokeWidth={1.5}
        strokeDasharray="6 5"
      />
      <g clipPath={`url(#${clipId})`}>
        {sides.map(({ name, side }) =>
          splitCurve(side.curve).map((piece, i) => (
            <polyline
              key={`${name}-${i}`}
              points={piece.map(({ x, y }) => `${sx(x)},${sy(y)}`).join(" ")}
              fill="none"
              stroke={color.inkMuted}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
          )),
        )}
        {/* when both sides agree, these two lines meet at the same height */}
        {sides.map(({ name, side, sideColor, plotEdge }) => {
          const newest =
            side.points[Math.min(dotsShown, side.points.length) - 1];
          if (newest === undefined || newest.y === null) return null;
          return (
            <line
              key={name}
              x1={plotEdge}
              y1={sy(newest.y)}
              x2={sx(newest.x)}
              y2={sy(newest.y)}
              stroke={sideColor}
              strokeWidth={1.5}
              strokeDasharray="2 4"
            />
          );
        })}
      </g>
      <g clipPath={`url(#${clipId})`}>
        {sides.map(({ name, side, sideColor }) =>
          side.points.map(({ x, y }, i) => {
            const size = easeInOut(dotProgress(i));
            if (size <= 0 || y === null) return null;
            return (
              <circle
                key={`${name}-${i}`}
                cx={sx(x)}
                cy={sy(y)}
                r={DOT_RADIUS * size}
                fill={sideColor}
                fillOpacity={0.75}
                stroke={color.surface}
                strokeWidth={1}
              />
            );
          }),
        )}
      </g>
      {/* drawn after the dots so they don't cover the hole */}
      {holes.map(({ name, side }) => (
        <circle
          key={name}
          cx={sx(c)}
          cy={sy(side.end ?? 0)}
          r={HOLE_RADIUS}
          fill={color.surface}
          stroke={color.inkMuted}
          strokeWidth={2}
        />
      ))}
      {fc !== null && (
        <circle cx={sx(c)} cy={sy(fc)} r={HOLE_RADIUS} fill={color.ink} />
      )}
      <Axes xAxis={xAxis} yAxis={yAxis} sx={sx} sy={sy} />
      {sides.map((info) => (
        <Table
          key={info.name}
          info={info}
          c={c}
          dotsShown={dotsShown}
          dotProgress={dotProgress}
        />
      ))}
    </svg>
  );
};

type ComponentProps = { state: State };

const Component = observer(({ state }: ComponentProps) => {
  const { limit } = state;
  const dotCount = limit
    ? Math.max(limit.left.points.length, limit.right.points.length)
    : 0;
  const dotMs = Math.min(DOT_MS, MAX_DOTS_MS / Math.max(dotCount, 1));
  const time = useRunAnimation(limit, FIRST_DOT_MS + dotCount * dotMs);
  if (limit === null) {
    return (
      <PluginSurface instructions={instructions}>
        <PluginStage>
          <EmptyState message="Press Run to graph f and see what it gets close to as your x-values close in from both sides." />
        </PluginStage>
      </PluginSurface>
    );
  }

  const { c, fc, left, right, gap } = limit;
  const dotProgress = (i: number) =>
    progressBetween(time, FIRST_DOT_MS + i * dotMs, dotMs * POP_SHARE);
  let dotsShown = 0;
  if (time > FIRST_DOT_MS) {
    const started = Math.floor((time - FIRST_DOT_MS) / dotMs) + 1;
    dotsShown = Math.min(dotCount, started);
  }
  const newestHeight = ({ points }: Side) => {
    if (dotsShown === 0) return EMPTY;
    return formatHeight(points[Math.min(dotsShown, points.length) - 1].y);
  };
  const done = dotsShown === dotCount;
  return (
    <PluginSurface instructions={instructions}>
      <PluginStage>
        <Plot limit={limit} dotsShown={dotsShown} dotProgress={dotProgress} />
      </PluginStage>
      <StatRow
        stats={[
          { label: "From Left", value: newestHeight(left), color: LEFT_COLOR },
          {
            label: "From Right",
            value: newestHeight(right),
            color: RIGHT_COLOR,
          },
          {
            label: "Gap",
            value: done && gap !== null ? formatNumber(gap) : EMPTY,
          },
          {
            label: `f(${formatNumber(c)})`,
            value: formatHeight(fc),
            keepCase: true,
          },
        ]}
      />
    </PluginSurface>
  );
});

export default Component;
