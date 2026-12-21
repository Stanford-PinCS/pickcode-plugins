import { observer } from "mobx-react-lite";
import { color, type } from "../../common/tokens";
import { PAD, VIEW, makeScales, niceStep } from "../../common/chart";
import {
  progressBetween,
  useRunAnimation,
} from "../../common/useRunAnimation";
import {
  EMPTY,
  EmptyState,
  PluginStage,
  PluginSurface,
  StatRow,
} from "../../common/PluginSurface";
import State from "./state";
import instructions from "./instructions.md?raw";

// The angle sweeps through its whole range over this long.
const ANIM_TOTAL_MS = 5000;

// Polar panel geometry (its own square viewBox).
const PANE = 420;
const CENTER = PANE / 2;
const RADIUS_PX = 165;

const SPOKE_LABELS = [
  "0", "π/6", "π/3", "π/2", "2π/3", "5π/6",
  "π", "7π/6", "4π/3", "3π/2", "5π/3", "11π/6",
];

/** Label for an angle that is a multiple of π/2, like 3π/2. */
function piLabel(theta: number): string {
  const n = Math.round(theta / (Math.PI / 2));
  if (n === 0) return "0";
  const sign = n < 0 ? "-" : "";
  const a = Math.abs(n);
  if (a % 2 === 0) {
    const k = a / 2;
    return `${sign}${k === 1 ? "" : k}π`;
  }
  return `${sign}${a === 1 ? "" : a}π/2`;
}

const num = (value: number) => String(Number(value.toFixed(2)));

function signColor(r: number): string {
  return r >= 0 ? color.series[1] : color.series[3];
}

const Component = observer(({ state }: { state: State }) => {
  const thetas = state.thetas;
  const rs = state.rs;
  const xs = state.xs;
  const ys = state.ys;
  const m = thetas.length;

  const elapsed = useRunAnimation(m > 0 ? thetas : null, ANIM_TOTAL_MS);

  if (m === 0) {
    return (
      <PluginSurface instructions={instructions}>
        <PluginStage>
          <EmptyState message="Run your code to graph the polar function." />
        </PluginStage>
      </PluginSurface>
    );
  }

  // Axes are sized for the whole curve, so they hold still during the animation.
  const maxR = Math.max(...rs.map(Math.abs), 1e-9);
  const ringStep = niceStep(maxR, 4);
  const ringCount = Math.max(1, Math.ceil(maxR / ringStep - 1e-9));
  const ringMax = ringStep * ringCount;

  const progress = progressBetween(elapsed, 0, ANIM_TOTAL_MS);
  const shown = Math.max(1, Math.min(m, Math.ceil(m * progress)));
  const head = shown - 1;

  // Consecutive points with the same sign of r make one polyline.
  const buildRuns = (point: (i: number) => string) => {
    const runs: { positive: boolean; points: string[] }[] = [];
    for (let i = 1; i < shown; i++) {
      const positive = rs[i] >= 0;
      const last = runs[runs.length - 1];
      if (last && last.positive === positive) last.points.push(point(i));
      else runs.push({ positive, points: [point(i - 1), point(i)] });
    }
    return runs;
  };

  // --- Left panel: r against theta ---
  const scales = makeScales(1, 1, VIEW, PAD);
  const left = PAD.left;
  const right = PAD.left + scales.plotWidth;
  const t0 = thetas[0];
  const t1 = thetas[m - 1];
  const tx = (theta: number) => scales.sx((theta - t0) / (t1 - t0));
  const ty = (r: number) => scales.sy((r + ringMax) / (2 * ringMax));

  const span = t1 - t0;
  const thetaStep = span <= 2 * Math.PI + 1e-6 ? Math.PI / 2 : span <= 4 * Math.PI + 1e-6 ? Math.PI : 2 * Math.PI;
  const thetaTicks: number[] = [];
  for (let v = Math.ceil(t0 / thetaStep - 1e-9) * thetaStep; v <= t1 + 1e-9; v += thetaStep) {
    thetaTicks.push(v);
  }
  const rTicks: number[] = [];
  for (let j = -ringCount; j <= ringCount; j++) rTicks.push(j * ringStep);

  const rectRuns = buildRuns((i) => `${tx(thetas[i])},${ty(rs[i])}`);

  // --- Right panel: the polar graph ---
  const k = RADIUS_PX / ringMax;
  const px = (x: number) => CENTER + x * k;
  const py = (y: number) => CENTER - y * k;
  const polarRuns = buildRuns((i) => `${px(xs[i])},${py(ys[i])}`);

  const theta = thetas[head];
  const r = rs[head];
  const rayX = CENTER + RADIUS_PX * Math.cos(theta);
  const rayY = CENTER - RADIUS_PX * Math.sin(theta);

  let distance = EMPTY;
  if (head > 0) {
    const d = Math.abs(rs[head]) - Math.abs(rs[head - 1]);
    distance = Math.abs(d) < 1e-9 ? "Constant" : d > 0 ? "Increasing" : "Decreasing";
  }

  return (
    <PluginSurface instructions={instructions}>
      <PluginStage>
        <div style={{ display: "flex", gap: 8, width: "100%", height: "100%" }}>
          {/* r against theta */}
          <svg
            viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
            preserveAspectRatio="xMidYMid meet"
            style={{ flex: 1.2, minWidth: 0, height: "100%" }}
            role="img"
            aria-label="Graph of r against theta"
          >
            <rect
              x={left}
              y={PAD.top}
              width={scales.plotWidth}
              height={scales.plotHeight}
              fill={color.surfaceRaised}
              stroke={color.border}
              rx={4}
            />

            {rTicks.map((value) => (
              <g key={`rt-${value}`}>
                <line x1={left} y1={ty(value)} x2={right} y2={ty(value)} stroke={color.grid} />
                <text x={left - 8} y={ty(value) + 4} textAnchor="end" style={type.tick}>
                  {num(value)}
                </text>
              </g>
            ))}

            {thetaTicks.map((value) => (
              <g key={`tt-${value}`}>
                <line x1={tx(value)} y1={PAD.top} x2={tx(value)} y2={scales.sy(0)} stroke={color.grid} />
                <text x={tx(value)} y={scales.sy(0) + 20} textAnchor="middle" style={type.tick}>
                  {piLabel(value)}
                </text>
              </g>
            ))}

            {/* The theta axis is where r = 0 */}
            <line x1={left} y1={ty(0)} x2={right} y2={ty(0)} stroke={color.axis} strokeWidth={1.5} />

            {rectRuns.map((run, i) => (
              <polyline
                key={`rect-run-${i}`}
                points={run.points.join(" ")}
                fill="none"
                stroke={run.positive ? color.series[1] : color.series[3]}
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
            ))}

            {/* r at the current angle, measured from the axis */}
            <line
              x1={tx(theta)}
              y1={ty(0)}
              x2={tx(theta)}
              y2={ty(r)}
              stroke={signColor(r)}
              strokeWidth={2}
              strokeDasharray="4 3"
            />
            <circle cx={tx(theta)} cy={ty(r)} r={5} fill={color.ink} />

            <text
              x={left + scales.plotWidth / 2}
              y={VIEW.height - 8}
              textAnchor="middle"
              style={type.axisTitle}
            >
              θ (radians)
            </text>
            <text
              x={14}
              y={PAD.top + scales.plotHeight / 2}
              textAnchor="middle"
              transform={`rotate(-90, 14, ${PAD.top + scales.plotHeight / 2})`}
              style={type.axisTitle}
            >
              r
            </text>
          </svg>

          {/* The polar graph */}
          <svg
            viewBox={`0 0 ${PANE} ${PANE}`}
            preserveAspectRatio="xMidYMid meet"
            style={{ flex: 1, minWidth: 0, height: "100%" }}
            role="img"
            aria-label="Polar graph of the function"
          >
            {Array.from({ length: ringCount }, (_, j) => (j + 1) * ringStep).map((value) => (
              <g key={`ring-${value}`}>
                <circle cx={CENTER} cy={CENTER} r={value * k} fill="none" stroke={color.grid} />
                <text x={px(value) + 3} y={CENTER + 13} style={type.tick}>
                  {num(value)}
                </text>
              </g>
            ))}

            {SPOKE_LABELS.map((label, j) => {
              const a = (j * Math.PI) / 6;
              const cos = Math.cos(a);
              const sin = Math.sin(a);
              return (
                <g key={`spoke-${label}`}>
                  <line
                    x1={CENTER}
                    y1={CENTER}
                    x2={CENTER + RADIUS_PX * cos}
                    y2={CENTER - RADIUS_PX * sin}
                    stroke={color.grid}
                  />
                  <text
                    x={CENTER + (RADIUS_PX + 18) * cos}
                    y={CENTER - (RADIUS_PX + 18) * sin + 4}
                    textAnchor="middle"
                    style={type.tick}
                  >
                    {label}
                  </text>
                </g>
              );
            })}

            <line x1={CENTER - RADIUS_PX} y1={CENTER} x2={CENTER + RADIUS_PX} y2={CENTER} stroke={color.axis} />
            <line x1={CENTER} y1={CENTER - RADIUS_PX} x2={CENTER} y2={CENTER + RADIUS_PX} stroke={color.axis} />

            {polarRuns.map((run, i) => (
              <polyline
                key={`polar-run-${i}`}
                points={run.points.join(" ")}
                fill="none"
                stroke={run.positive ? color.series[1] : color.series[3]}
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
            ))}

            {/* The ray at angle theta, and the segment of length r along it */}
            <line
              x1={CENTER}
              y1={CENTER}
              x2={rayX}
              y2={rayY}
              stroke={color.axis}
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
            <line
              x1={CENTER}
              y1={CENTER}
              x2={px(xs[head])}
              y2={py(ys[head])}
              stroke={signColor(r)}
              strokeWidth={3}
            />
            <circle cx={px(xs[head])} cy={py(ys[head])} r={5} fill={color.ink} />
          </svg>
        </div>
      </PluginStage>

      <StatRow
        stats={[
          { label: "Angle θ", value: `${num(theta / Math.PI)}π` },
          { label: "r", value: num(r), color: signColor(r) },
          { label: "Point (x, y)", value: `(${num(xs[head])}, ${num(ys[head])})` },
          { label: "Distance From Origin", value: distance },
        ]}
      />
    </PluginSurface>
  );
});

export default Component;