import { observer } from "mobx-react-lite";
import { useMemo, useState } from "react";
import { color, type } from "../../common/tokens";
import { VIEW } from "../../common/chart";
import {
  easeInOut,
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
import type { Neurotransmitter } from "./messages";
import State, { type Synapse } from "./state";
import {
  Brain,
  BRAIN_PANEL_HINT_Y,
  REGIONS,
  brainToPanel,
  type RegionId,
} from "./languages/BasicJS/Brain";
import instructions from "./instructions.md?raw";

// ---------------------------------------------------------------------------
// Timeline of one run, in ms. The brain lights up, the vesicles slide to the
// sending neuron's membrane and open, the molecules cross one after another,
// and the receiving neuron's potential responds as they bind.
// ---------------------------------------------------------------------------
const BRAIN_MS = 500;
const VESICLE_START = 400;
const VESICLE_MS = 500;
const RELEASE_START = 900;
const RELEASE_GAP = 130;
const FLY_MS = 700;
const HOLD_MS = 500;
const RETURN_MS = 600;
const RAMP_MS = 200;
const END_MS = 4400;

// The receiving neuron's membrane potential, in millivolts.
const REST_MV = -70;
const MV_PER_MOLECULE = 3;
const PEAK_MV = 40;
const UNDERSHOOT_MV = -78;
const FLOOR_MV = -90;
const SPIKE_UP_MS = 120;
const SPIKE_DOWN_MS = 180;
const SPIKE_RECOVER_MS = 400;

// ---------------------------------------------------------------------------
// Layout, in the shared VIEW width.
// ---------------------------------------------------------------------------
const BRAIN_PANEL = { x: 10, y: 10, w: 272, h: 170 };
const INFO_PANEL = { x: 292, y: 10, w: 238, h: 170 };
const SYNAPSE_PANEL = { x: 10, y: 192, w: 362, h: 178 };
const GRAPH_PANEL = { x: 382, y: 192, w: 148, h: 178 };

const PRE_MEMBRANE_X = 176;
const POST_MEMBRANE_X = 222;
const MID_GAP_X = (PRE_MEMBRANE_X + POST_MEMBRANE_X) / 2;
const SITE_COUNT = 12;
const siteY = (site: number) => 226 + site * 10;
const VESICLE_Y = [250, 272, 294, 316];
const PUMP_Y = [261, 283, 305];

const GRAPH_PLOT = { x: 426, y: 216, w: 96, h: 130 };
const V_MIN = -90;
const V_MAX = 50;
const potentialY = (mv: number) =>
  GRAPH_PLOT.y + GRAPH_PLOT.h - ((mv - V_MIN) / (V_MAX - V_MIN)) * GRAPH_PLOT.h;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Each run, and each press of Replay, gets a new number so the brain's pathway animation starts over.
let runCounter = 0;

// ---------------------------------------------------------------------------
// What each neurotransmitter does and which parts of the brain use it.
// (The parts themselves are drawn in Brain.tsx.)
// ---------------------------------------------------------------------------

// GABA and glutamate are found everywhere, so every part of the brain lights up.
const WIDESPREAD = Object.keys(REGIONS) as RegionId[];

const TRANSMITTERS: Record<
  Neurotransmitter,
  { label: string; role: string[]; where: string; regions: RegionId[] }
> = {
  acetylcholine: {
    label: "Acetylcholine",
    role: ["Makes muscles contract and", "helps form memories"],
    where: "Motor cortex, hippocampus",
    regions: ["motor", "hippocampus"],
  },
  dopamine: {
    label: "Dopamine",
    role: ["Movement, motivation, reward"],
    where: "Basal ganglia, nucleus accumbens",
    regions: ["basalGanglia", "accumbens"],
  },
  serotonin: {
    label: "Serotonin",
    role: ["Mood, sleep, and appetite"],
    where: "Raphe nuclei in the brainstem",
    regions: ["raphe"],
  },
  norepinephrine: {
    label: "Norepinephrine",
    role: ["Alertness and arousal"],
    where: "Locus coeruleus in the brainstem",
    regions: ["coeruleus"],
  },
  GABA: {
    label: "GABA",
    role: [
      "The main inhibitory",
      "neurotransmitter: it calms",
      "neural activity",
    ],
    where: "Throughout the brain",
    regions: WIDESPREAD,
  },
  glutamate: {
    label: "Glutamate",
    role: [
      "The main excitatory",
      "neurotransmitter: key to",
      "learning and memory",
    ],
    where: "Throughout the brain",
    regions: WIDESPREAD,
  },
};

const DRUG_NOTES = {
  none: "",
  agonist: "Drug: agonist (mimics it)",
  antagonist: "Drug: antagonist (blocks receptors)",
  "reuptake inhibitor": "Drug: reuptake inhibitor (no cleanup)",
} as const;

// ---------------------------------------------------------------------------
// The molecules' journeys and the receiving neuron's potential.
// ---------------------------------------------------------------------------
interface Molecule {
  index: number;
  releasedAt: number;
  startY: number;
  /** The receptor it fits, or null if it never binds. */
  site: number | null;
}

interface Plan {
  molecules: Molecule[];
  /** When each bound molecule lands in its receptor. */
  arrivals: number[];
  fired: boolean;
  /** When the potential reaches threshold, or null if it never does. */
  crossedAt: number | null;
}

function netBound(time: number, arrivals: readonly number[]): number {
  return arrivals.reduce((sum, at) => sum + clamp01((time - at) / RAMP_MS), 0);
}

function makePlan(synapse: Synapse): Plan {
  const { released, bound, threshold, effect } = synapse;
  const molecules: Molecule[] = [];
  const arrivals: number[] = [];
  let nextSite = 0;
  for (let i = 0; i < released; i++) {
    // Bound molecules are spread evenly through the order they were released.
    const binds =
      Math.floor(((i + 1) * bound) / released) >
      Math.floor((i * bound) / released);
    const releasedAt = RELEASE_START + i * RELEASE_GAP;
    molecules.push({
      index: i,
      releasedAt,
      startY: VESICLE_Y[i % VESICLE_Y.length],
      site: binds ? nextSite : null,
    });
    if (binds) {
      arrivals.push(releasedAt + FLY_MS);
      nextSite++;
    }
  }
  const fired = effect === "excitatory" && bound >= threshold;
  let crossedAt: number | null = null;
  if (fired) {
    for (let time = 0; time <= END_MS; time += 5) {
      if (netBound(time, arrivals) >= threshold - 1e-9) {
        crossedAt = time;
        break;
      }
    }
  }
  return { molecules, arrivals, fired, crossedAt };
}

function potentialAt(time: number, plan: Plan, synapse: Synapse): number {
  const thresholdMv = REST_MV + MV_PER_MOLECULE * synapse.threshold;
  if (plan.crossedAt !== null && time >= plan.crossedAt) {
    const t = time - plan.crossedAt;
    if (t < SPIKE_UP_MS) return lerp(thresholdMv, PEAK_MV, t / SPIKE_UP_MS);
    if (t < SPIKE_UP_MS + SPIKE_DOWN_MS) {
      return lerp(PEAK_MV, UNDERSHOOT_MV, (t - SPIKE_UP_MS) / SPIKE_DOWN_MS);
    }
    const recovered = t - SPIKE_UP_MS - SPIKE_DOWN_MS;
    if (recovered < SPIKE_RECOVER_MS) {
      return lerp(UNDERSHOOT_MV, REST_MV, recovered / SPIKE_RECOVER_MS);
    }
    return REST_MV;
  }
  const sign = synapse.effect === "excitatory" ? 1 : -1;
  const net = netBound(time, plan.arrivals);
  return Math.max(FLOOR_MV, REST_MV + sign * MV_PER_MOLECULE * net);
}

/** Where a molecule is at this time, or null while it is still in a vesicle or once it has been taken back up. */
function moleculeAt(
  m: Molecule,
  time: number,
  keepsLingering: boolean,
): { x: number; y: number } | null {
  const t = time - m.releasedAt;
  if (t < 0) return null;
  const wobbleX = Math.sin(t / 150 + m.index) * 2.5;
  const wobbleY = Math.cos(t / 170 + m.index * 2) * 3;
  const startX = PRE_MEMBRANE_X + 3;
  const fly = easeInOut(clamp01(t / FLY_MS));
  if (m.site !== null) {
    return {
      x: lerp(startX, POST_MEMBRANE_X - 7, fly),
      y: lerp(m.startY, siteY(m.site), fly),
    };
  }
  const gapX = MID_GAP_X + ((m.index % 3) - 1) * 9;
  const gapY = m.startY + (((m.index * 7) % 5) - 2) * 7;
  if (t < FLY_MS) {
    return {
      x: lerp(startX, gapX, fly) + wobbleX,
      y: lerp(m.startY, gapY, fly) + wobbleY,
    };
  }
  if (keepsLingering || t < FLY_MS + HOLD_MS) {
    return { x: gapX + wobbleX, y: gapY + wobbleY };
  }
  const back = easeInOut(clamp01((t - FLY_MS - HOLD_MS) / RETURN_MS));
  if (back >= 1) return null;
  return {
    x: lerp(gapX, PRE_MEMBRANE_X - 2, back),
    y: lerp(gapY, PUMP_Y[m.index % PUMP_Y.length], back),
  };
}

const textStyle = {
  ...type.axisTitle,
  fontWeight: 400,
  fontSize: 12,
  fill: color.ink,
};
const smallStyle = { ...type.tick, fill: color.inkMuted };

const Component = observer(({ state }: { state: State }) => {
  const synapse = state.synapse;
  const [hovered, setHovered] = useState<RegionId | null>(null);
  const [replays, setReplays] = useState(0);

  // A new run, or a press of Replay, starts the animation over.
  const run = useMemo(() => (synapse ? {} : null), [synapse, replays]);
  const runId = useMemo(() => ++runCounter, [synapse, replays]);
  const elapsed = Math.max(0, useRunAnimation(run, END_MS));
  const plan = useMemo(() => (synapse ? makePlan(synapse) : null), [synapse]);

  if (synapse === null || plan === null) {
    return (
      <PluginSurface instructions={instructions}>
        <PluginStage>
          <EmptyState message="Run your code to watch a neurotransmitter cross a synapse." />
        </PluginStage>
      </PluginSurface>
    );
  }

  const info = TRANSMITTERS[synapse.neurotransmitter];
  const lit = new Set<RegionId>(info.regions);
  const effectColor =
    synapse.effect === "excitatory" ? color.series[0] : color.series[3];
  const brainShown = easeInOut(progressBetween(elapsed, 0, BRAIN_MS));
  const vesiclesMoved = easeInOut(
    progressBetween(elapsed, VESICLE_START, VESICLE_MS),
  );
  const vesiclesFade = 1 - progressBetween(elapsed, RELEASE_START, 300);
  const lingers = synapse.drug === "reuptake inhibitor";
  const blocked = synapse.drug === "antagonist";

  const thresholdMv = REST_MV + MV_PER_MOLECULE * synapse.threshold;
  const potentialNow = potentialAt(elapsed, plan, synapse);
  const spiking =
    plan.crossedAt !== null &&
    elapsed >= plan.crossedAt &&
    elapsed < plan.crossedAt + SPIKE_UP_MS + SPIKE_DOWN_MS + SPIKE_RECOVER_MS;
  const afterSpike = plan.crossedAt !== null && elapsed >= plan.crossedAt;

  const tracePoints: string[] = [];
  const traceEnd = Math.min(elapsed, END_MS);
  for (let time = RELEASE_START; time <= traceEnd; time += 20) {
    const x =
      GRAPH_PLOT.x +
      ((time - RELEASE_START) / (END_MS - RELEASE_START)) * GRAPH_PLOT.w;
    tracePoints.push(`${x},${potentialY(potentialAt(time, plan, synapse))}`);
  }
  const headX =
    GRAPH_PLOT.x +
    ((Math.max(traceEnd, RELEASE_START) - RELEASE_START) /
      (END_MS - RELEASE_START)) *
      GRAPH_PLOT.w;

  const bindsSoFar = plan.arrivals.filter((at) => elapsed >= at).length;
  const hint = hovered
    ? REGIONS[hovered].about
    : "Hover over a brain part to see what it does";
  const [zoomX, zoomY] = brainToPanel(REGIONS[info.regions[0]].at);

  const ariaLabel =
    `${info.label} crossing a synapse. The sending neuron releases ${synapse.released} molecules and ${synapse.bound} fit a receptor. ` +
    `The effect is ${synapse.effect} and ${synapse.threshold} must bind to reach threshold, so the receiving neuron ${plan.fired ? "fires" : "does not fire"}.`;

  return (
    <PluginSurface instructions={instructions}>
      <PluginStage>
        <svg
          viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
          preserveAspectRatio="xMidYMid meet"
          style={{ width: "100%", height: "100%" }}
          role="group"
          aria-label={ariaLabel}
        >
          {/* Panels */}
          {[BRAIN_PANEL, INFO_PANEL, SYNAPSE_PANEL, GRAPH_PANEL].map((p, i) => (
            <rect
              key={`panel-${i}`}
              x={p.x}
              y={p.y}
              width={p.w}
              height={p.h}
              fill={color.surfaceRaised}
              stroke={color.border}
              rx={6}
            />
          ))}

          {/* A dashed line from the lit part of the brain down to the synapse it zooms in on */}
          <line
            x1={zoomX}
            y1={zoomY}
            x2={SYNAPSE_PANEL.x + 120}
            y2={SYNAPSE_PANEL.y}
            stroke={effectColor}
            strokeWidth={1.5}
            strokeDasharray="4 4"
            opacity={brainShown * 0.8}
          />

          {/* ---------------------------- Brain ---------------------------- */}
          <text
            x={BRAIN_PANEL.x + 10}
            y={BRAIN_PANEL.y + 18}
            style={type.axisTitle}
          >
            Brain
          </text>
          <Brain
            key={runId}
            neurotransmitter={synapse.neurotransmitter}
            effect={synapse.effect}
            lit={lit}
            effectColor={effectColor}
            shown={brainShown}
            hovered={hovered}
            onHover={setHovered}
          />
          <text
            x={BRAIN_PANEL.x + BRAIN_PANEL.w / 2}
            y={BRAIN_PANEL.y + BRAIN_PANEL_HINT_Y}
            textAnchor="middle"
            style={{
              ...type.tick,
              fontSize: 10.5,
              fontWeight: 600,
              fill: hovered ? color.ink : color.inkMuted,
              paintOrder: "stroke",
              stroke: color.surfaceRaised,
              strokeWidth: 3,
              strokeLinejoin: "round",
            }}
          >
            {hint}
          </text>

          {/* ------------------------ Information ------------------------- */}
          <text
            x={INFO_PANEL.x + 12}
            y={INFO_PANEL.y + 28}
            style={{ ...type.axisTitle, fontSize: 18, fill: color.ink }}
          >
            {info.label}
          </text>
          <rect
            x={INFO_PANEL.x + 12}
            y={INFO_PANEL.y + 38}
            width={9}
            height={9}
            rx={2}
            fill={effectColor}
          />
          <text
            x={INFO_PANEL.x + 26}
            y={INFO_PANEL.y + 46}
            style={{ ...textStyle, fill: effectColor, fontWeight: 600 }}
          >
            {synapse.effect === "excitatory"
              ? "Excitatory: toward firing"
              : "Inhibitory: away from firing"}
          </text>
          {info.role.map((line, i) => (
            <text
              key={line}
              x={INFO_PANEL.x + 12}
              y={INFO_PANEL.y + 68 + i * 15}
              style={textStyle}
            >
              {line}
            </text>
          ))}
          <text x={INFO_PANEL.x + 12} y={INFO_PANEL.y + 124} style={smallStyle}>
            Where in the brain:
          </text>
          <text
            x={INFO_PANEL.x + 12}
            y={INFO_PANEL.y + 138}
            style={{ ...smallStyle, fill: color.ink, fontWeight: 600 }}
          >
            {info.where}
          </text>
          {synapse.drug !== "none" && (
            <text
              x={INFO_PANEL.x + 12}
              y={INFO_PANEL.y + 158}
              style={{ ...smallStyle, fill: color.reference }}
            >
              {DRUG_NOTES[synapse.drug]}
            </text>
          )}

          {/* Replay */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Replay the animation"
            style={{ cursor: "pointer", outline: "none" }}
            onClick={() => setReplays((n) => n + 1)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setReplays((n) => n + 1);
              }
            }}
          >
            <rect
              x={INFO_PANEL.x + INFO_PANEL.w - 74}
              y={INFO_PANEL.y + 10}
              width={64}
              height={22}
              rx={11}
              fill={color.accentSoft}
              stroke={color.accent}
            />
            <text
              x={INFO_PANEL.x + INFO_PANEL.w - 42}
              y={INFO_PANEL.y + 25}
              textAnchor="middle"
              style={{ ...type.axisTitle, fill: color.accent }}
            >
              Replay
            </text>
          </g>

          {/* ---------------------------- Synapse --------------------------- */}
          <text
            x={SYNAPSE_PANEL.x + 10}
            y={SYNAPSE_PANEL.y + 17}
            style={type.axisTitle}
          >
            Synapse
          </text>
          <text
            x={MID_GAP_X}
            y={SYNAPSE_PANEL.y + 32}
            textAnchor="middle"
            style={smallStyle}
          >
            gap
          </text>

          {/* Sending neuron: the axon and its terminal */}
          <path
            d="M12,262 L60,262 C90,226 140,220 176,222 L176,336 C140,338 90,332 60,300 L12,300 Z"
            fill={color.surface}
            stroke={color.ink}
            strokeWidth={2}
          />
          <text x={22} y={360} style={smallStyle}>
            Sending neuron
          </text>

          {/* Vesicles slide to the membrane, then open and fade */}
          {VESICLE_Y.map((y, i) => {
            const x = lerp(
              104 + (i % 2) * 14,
              PRE_MEMBRANE_X - 12,
              vesiclesMoved,
            );
            return (
              <g key={`vesicle-${i}`} opacity={vesiclesFade}>
                <circle
                  cx={x}
                  cy={y}
                  r={11}
                  fill={color.surfaceRaised}
                  stroke={color.inkMuted}
                  strokeWidth={1.5}
                />
                {[-4, 0, 4].map((dy) => (
                  <circle
                    key={dy}
                    cx={x + (dy === 0 ? 0 : -dy / 2)}
                    cy={y + dy}
                    r={2.2}
                    fill={effectColor}
                  />
                ))}
              </g>
            );
          })}

          {/* Reuptake pumps on the sending neuron's membrane */}
          {PUMP_Y.map((y, i) => (
            <g key={`pump-${i}`}>
              <rect
                x={PRE_MEMBRANE_X - 6}
                y={y - 5}
                width={6}
                height={10}
                rx={1.5}
                fill={color.inkMuted}
              />
              {lingers && (
                <path
                  d={`M${PRE_MEMBRANE_X - 12},${y - 5} L${PRE_MEMBRANE_X - 4},${y + 5} M${PRE_MEMBRANE_X - 4},${y - 5} L${PRE_MEMBRANE_X - 12},${y + 5}`}
                  stroke={color.reference}
                  strokeWidth={2}
                  transform={`translate(-2 0)`}
                />
              )}
            </g>
          ))}

          {/* Receiving neuron, lit while it fires */}
          <path
            d="M222,214 L322,214 Q332,214 332,224 L332,334 Q332,344 322,344 L222,344 Z"
            fill={spiking ? color.accentSoft : color.surface}
            stroke={color.ink}
            strokeWidth={2}
          />
          <circle
            cx={276}
            cy={279}
            r={26}
            fill={color.surfaceRaised}
            stroke={color.border}
            strokeWidth={1.5}
          />
          <line
            x1={332}
            y1={279}
            x2={366}
            y2={279}
            stroke={afterSpike ? color.accent : color.border}
            strokeWidth={afterSpike ? 5 : 3}
            strokeLinecap="round"
          />
          <text x={232} y={360} style={smallStyle}>
            Receiving neuron
          </text>
          {afterSpike && (
            <text
              x={340}
              y={268}
              textAnchor="middle"
              style={{ ...type.tick, fill: color.accent }}
            >
              fires!
            </text>
          )}

          {/* Receptors, and blockers if a drug blocks them */}
          {Array.from({ length: SITE_COUNT }, (_, site) => {
            const takenBy = plan.molecules.find((m) => m.site === site);
            const filled = takenBy
              ? elapsed >= takenBy.releasedAt + FLY_MS
              : false;
            return (
              <g key={`site-${site}`}>
                <path
                  d={`M${POST_MEMBRANE_X},${siteY(site) - 4.5} a4.5,4.5 0 0 0 0,9`}
                  fill={color.series[1]}
                  stroke={color.series[1]}
                />
                {blocked && !takenBy && (
                  <rect
                    x={POST_MEMBRANE_X - 10}
                    y={siteY(site) - 3}
                    width={6}
                    height={6}
                    fill={color.ink}
                    opacity={progressBetween(elapsed, VESICLE_START, 300)}
                  />
                )}
                {filled && (
                  <circle
                    cx={POST_MEMBRANE_X - 6}
                    cy={siteY(site)}
                    r={3.6}
                    fill={effectColor}
                  />
                )}
              </g>
            );
          })}

          {/* Molecules crossing the gap */}
          {plan.molecules.map((m) => {
            if (m.site !== null && elapsed >= m.releasedAt + FLY_MS)
              return null; // drawn in its receptor
            const pos = moleculeAt(m, elapsed, lingers);
            if (!pos) return null;
            return (
              <circle
                key={`molecule-${m.index}`}
                cx={pos.x}
                cy={pos.y}
                r={3.6}
                fill={effectColor}
              />
            );
          })}

          {/* ---------------------------- Graph --------------------------- */}
          <text
            x={GRAPH_PANEL.x + 10}
            y={GRAPH_PANEL.y + 17}
            style={type.axisTitle}
          >
            Potential (mV)
          </text>
          <line
            x1={GRAPH_PLOT.x}
            y1={GRAPH_PLOT.y}
            x2={GRAPH_PLOT.x}
            y2={GRAPH_PLOT.y + GRAPH_PLOT.h}
            stroke={color.axis}
          />
          <line
            x1={GRAPH_PLOT.x}
            y1={GRAPH_PLOT.y + GRAPH_PLOT.h}
            x2={GRAPH_PLOT.x + GRAPH_PLOT.w}
            y2={GRAPH_PLOT.y + GRAPH_PLOT.h}
            stroke={color.axis}
          />
          {[PEAK_MV, 0, REST_MV].map((mv) => (
            <g key={`tick-${mv}`}>
              <line
                x1={GRAPH_PLOT.x}
                y1={potentialY(mv)}
                x2={GRAPH_PLOT.x + GRAPH_PLOT.w}
                y2={potentialY(mv)}
                stroke={color.grid}
              />
              <text
                x={GRAPH_PLOT.x - 4}
                y={potentialY(mv) + 4}
                textAnchor="end"
                style={type.tick}
              >
                {mv}
              </text>
            </g>
          ))}
          <line
            x1={GRAPH_PLOT.x}
            y1={potentialY(thresholdMv)}
            x2={GRAPH_PLOT.x + GRAPH_PLOT.w}
            y2={potentialY(thresholdMv)}
            stroke={color.reference}
            strokeWidth={2}
            strokeDasharray="5 3"
          />
          <text
            x={GRAPH_PLOT.x - 4}
            y={potentialY(thresholdMv) + 4}
            textAnchor="end"
            style={{ ...type.tick, fill: color.reference }}
          >
            {thresholdMv}
          </text>
          <text
            x={GRAPH_PLOT.x + GRAPH_PLOT.w - 2}
            y={potentialY(thresholdMv) - 4}
            textAnchor="end"
            style={{ ...type.tick, fill: color.reference }}
          >
            threshold
          </text>
          {tracePoints.length > 1 && (
            <polyline
              points={tracePoints.join(" ")}
              fill="none"
              stroke={effectColor}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
          )}
          <circle
            cx={headX}
            cy={potentialY(potentialNow)}
            r={3.5}
            fill={effectColor}
          />
          <text
            x={GRAPH_PLOT.x + GRAPH_PLOT.w / 2}
            y={GRAPH_PANEL.y + GRAPH_PANEL.h - 8}
            textAnchor="middle"
            style={type.axisTitle}
          >
            Time
          </text>
        </svg>
      </PluginStage>

      <StatRow
        stats={[
          {
            label: "Released",
            value: String(synapse.released),
            color: effectColor,
          },
          {
            label: "Bound",
            value: String(Math.min(bindsSoFar, synapse.bound)),
            color: color.series[1],
          },
          {
            label: "Needed",
            value: String(synapse.threshold),
            color: color.reference,
          },
          {
            label: "Result",
            value:
              elapsed < END_MS
                ? EMPTY
                : plan.fired
                  ? "Fires"
                  : synapse.effect === "inhibitory"
                    ? "Calmed"
                    : "No signal",
          },
        ]}
      />
    </PluginSurface>
  );
});

export default Component;
