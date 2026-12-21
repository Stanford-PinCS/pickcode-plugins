import { observer } from "mobx-react-lite";
import { useMemo } from "react";
import { color, type } from "../../common/tokens";
import { PAD, VIEW, makeScales, niceStep, ticks } from "../../common/chart";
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
import State from "./state";
import instructions from "./instructions.md?raw";

// Samples are replayed one at a time. Each gets SLOT_MS, unless there are so
// many that the whole replay would pass ANIM_TOTAL_MS; then they share it.
const ANIM_TOTAL_MS = 6000;
const SLOT_MS = 700;
// Inside one sample's slot: its cars light up, then its mean drops down.
const DROP_START = 0.35;
const DROP_LENGTH = 0.65;
// Below this slot length the highlights would only flicker, so they are skipped.
const MIN_HIGHLIGHT_SLOT_MS = 150;

// Layout, in the shared VIEW width. The cars sit on a number line near the
// top, and the means pile up on the axis at the bottom, on the same x scale.
const AGES_LINE_OFFSET = 70;
const AGE_DOT_R = 7;
const RING_R = 11;
const MAX_MEAN_DOT_R = 9;
const MIN_MEAN_DOT_R = 2;
// Room kept clear under the top number line for the falling dots to start.
const DROP_CLEARANCE = 36;

const meanOf = (values: readonly number[]) =>
  values.reduce((a, b) => a + b, 0) / values.length;

/** Standard deviation of a whole list (divides by the count): the list is the entire distribution. */
const sdOf = (values: readonly number[]) => {
  const center = meanOf(values);
  return Math.sqrt(meanOf(values.map((v) => (v - center) ** 2)));
};

/** Two decimals, with trailing zeros dropped: 7.2, 2.27, 3. */
const fmt = (value: number) => String(Number(value.toFixed(2)));

/**
 * Where each mean's dot rests: means with the same value pile up, so each gets
 * a level (0 sits on the axis, 1 on top of it, and so on). Fixed by the order
 * the samples arrived in, so a dot never moves after it lands.
 */
function stackDots(means: readonly number[]) {
  const seen = new Map<number, number>();
  const levels = means.map((m) => {
    const key = Math.round(m * 1e6);
    const level = seen.get(key) ?? 0;
    seen.set(key, level + 1);
    return level;
  });
  const keys = Array.from(seen.keys()).sort((a, b) => a - b);
  let minGap = Infinity;
  for (let i = 1; i < keys.length; i++) {
    minGap = Math.min(minGap, (keys[i] - keys[i - 1]) / 1e6);
  }
  const maxLevel = Math.max(0, ...Array.from(seen.values()));
  return { levels, minGap, maxLevel };
}

const Component = observer(({ state }: { state: State }) => {
  const ages = state.ages;
  const samples = state.samples;
  const n = samples.length;

  const dots = useMemo(() => stackDots(samples.map((s) => s.mean)), [samples]);

  // The owner is the state itself, so the replay starts at the first sample
  // and keeps running while the rest of the burst arrives.
  const elapsed = useRunAnimation(n > 0 ? state : null, ANIM_TOTAL_MS);

  if (ages.length === 0 && n === 0) {
    return (
      <PluginSurface instructions={instructions}>
        <PluginStage>
          <EmptyState message="Run your code to see every sample's mean on a number line." />
        </PluginStage>
      </PluginSurface>
    );
  }

  // One axis sized for everything, so it holds still while the dots land.
  const means = samples.map((s) => s.mean);
  const maxValue = Math.max(1, ...ages, ...means);
  const step = niceStep(maxValue, 6);
  const xMax = Math.ceil(maxValue / step - 1e-9) * step;
  const scales = makeScales(xMax, 1, VIEW, PAD);
  const axisY = PAD.top + scales.plotHeight;
  const agesY = PAD.top + AGES_LINE_OFFSET;
  const xTicks = ticks(xMax, 6);

  // Mean dots shrink to fit: no wider than the closest two distinct means, and
  // no taller than the biggest pile fits above the axis.
  let dotR = MAX_MEAN_DOT_R;
  if (Number.isFinite(dots.minGap)) {
    dotR = Math.min(dotR, (dots.minGap * (scales.plotWidth / xMax)) / 2 - 1);
  }
  if (dots.maxLevel > 0) {
    const room = axisY - (agesY + DROP_CLEARANCE);
    dotR = Math.min(dotR, room / (2 * (dots.maxLevel + 1)) - 1);
  }
  dotR = Math.max(MIN_MEAN_DOT_R, dotR);
  const restY = (level: number) => axisY - dotR - 1 - level * (2 * dotR + 1);

  // Which sample is mid-replay, and how far along its slot is.
  const slot = n > 0 ? Math.min(SLOT_MS, ANIM_TOTAL_MS / n) : SLOT_MS;
  const active = Math.floor(elapsed / slot + 1e-9);
  const activeSample = active < n ? samples[active] : null;
  const slotProgress = activeSample ? elapsed / slot - active : 0;
  const highlight = activeSample !== null && slot >= MIN_HIGHLIGHT_SLOT_MS;

  const landed = samples.filter((_, k) => elapsed >= (k + 1) * slot - 1e-9);
  const landedMeans = landed.map((s) => s.mean);

  const populationMean = ages.length > 0 ? meanOf(ages) : null;
  const meanLineX = populationMean === null ? 0 : scales.sx(populationMean);

  const shownMeans = means.slice(0, 30).map(fmt).join(", ");
  const ariaLabel =
    `Car ages ${ages.join(", ")} years` +
    (populationMean === null ? "" : `, with mean ${fmt(populationMean)}`) +
    `. The means of ${n} samples: ${shownMeans}${n > 30 ? ", and more" : ""}.`;

  return (
    <PluginSurface instructions={instructions}>
      <PluginStage>
        <svg
          viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
          preserveAspectRatio="xMidYMid meet"
          style={{ width: "100%", height: "100%" }}
          role="img"
          aria-label={ariaLabel}
        >
          <rect
            x={PAD.left}
            y={PAD.top}
            width={scales.plotWidth}
            height={scales.plotHeight}
            fill={color.surfaceRaised}
            stroke={color.border}
            rx={4}
          />

          {/* Vertical gridlines run through both number lines, so a value lines up top and bottom. */}
          {xTicks.map((value) => (
            <line
              key={`grid-${value}`}
              x1={scales.sx(value)}
              y1={PAD.top}
              x2={scales.sx(value)}
              y2={axisY}
              stroke={color.grid}
            />
          ))}

          {/* Top number line: the cars. */}
          <line
            x1={PAD.left}
            y1={agesY}
            x2={PAD.left + scales.plotWidth}
            y2={agesY}
            stroke={color.axis}
          />
          <text
            x={PAD.left + 8}
            y={agesY - 24}
            textAnchor="start"
            style={type.axisTitle}
          >
            Car ages
          </text>

          {highlight && activeSample && (
            <line
              x1={scales.sx(Math.min(...activeSample.sample))}
              y1={agesY}
              x2={scales.sx(Math.max(...activeSample.sample))}
              y2={agesY}
              stroke={color.series[1]}
              strokeWidth={3}
            />
          )}

          {ages.map((age, index) => {
            const inSample =
              highlight && activeSample !== null && activeSample.sample.includes(age);
            return (
              <g key={`age-${index}`}>
                {inSample && (
                  <circle
                    cx={scales.sx(age)}
                    cy={agesY}
                    r={RING_R}
                    fill="none"
                    stroke={color.series[1]}
                    strokeWidth={3}
                  />
                )}
                <circle
                  cx={scales.sx(age)}
                  cy={agesY}
                  r={AGE_DOT_R}
                  fill={color.series[0]}
                />
              </g>
            );
          })}

          <text
            x={PAD.left + 8}
            y={agesY + 52}
            textAnchor="start"
            style={type.axisTitle}
          >
            Mean of each sample
          </text>

          {/* The mean of all the cars, as a reference for the means below. */}
          {populationMean !== null && (
            <g>
              <line
                x1={meanLineX}
                y1={agesY + 16}
                x2={meanLineX}
                y2={axisY}
                stroke={color.reference}
                strokeWidth={2}
                strokeDasharray="8 5"
              />
              <text
                x={meanLineX}
                y={agesY + 30}
                textAnchor="middle"
                style={{ ...type.tick, fill: color.reference }}
              >
                {`mean ${fmt(populationMean)}`}
              </text>
            </g>
          )}

          {/* Means that have landed, piled up wherever they share a value. */}
          {samples.map((s, k) =>
            elapsed >= (k + 1) * slot - 1e-9 ? (
              <circle
                key={`mean-${k}`}
                cx={scales.sx(s.mean)}
                cy={restY(dots.levels[k])}
                r={dotR}
                fill={color.series[1]}
                fillOpacity={0.85}
                stroke={color.surfaceRaised}
                strokeWidth={1}
              />
            ) : null
          )}

          {/* The mean that is falling right now: it starts on the top line, then drops. */}
          {activeSample && (
            <circle
              cx={scales.sx(activeSample.mean)}
              cy={
                agesY +
                (restY(dots.levels[active]) - agesY) *
                  easeInOut(progressBetween(slotProgress, DROP_START, DROP_LENGTH))
              }
              r={dotR}
              fill={color.series[1]}
              fillOpacity={0.85}
              stroke={color.surfaceRaised}
              strokeWidth={1}
            />
          )}

          {/* Bottom axis */}
          <line
            x1={PAD.left}
            y1={axisY}
            x2={PAD.left + scales.plotWidth}
            y2={axisY}
            stroke={color.axis}
          />

          {xTicks.map((value) => (
            <text
              key={`xt-${value}`}
              x={scales.sx(value)}
              y={axisY + 20}
              textAnchor="middle"
              style={type.tick}
            >
              {fmt(value)}
            </text>
          ))}

          <text
            x={PAD.left + scales.plotWidth / 2}
            y={VIEW.height - 8}
            textAnchor="middle"
            style={type.axisTitle}
          >
            Age or mean age (years)
          </text>
        </svg>
      </PluginStage>

      <StatRow
        stats={[
          { label: "Samples", value: String(landed.length) },
          {
            label: "Mean of Ages",
            value: populationMean === null ? EMPTY : fmt(populationMean),
            color: color.series[0],
          },
          {
            label: "Mean of Means",
            value: landedMeans.length ? fmt(meanOf(landedMeans)) : EMPTY,
            color: color.series[1],
          },
          {
            label: "SD of Ages",
            value: ages.length ? fmt(sdOf(ages)) : EMPTY,
            color: color.series[0],
          },
          {
            label: "SD of Means",
            value: landedMeans.length ? fmt(sdOf(landedMeans)) : EMPTY,
            color: color.series[1],
          },
        ]}
      />
    </PluginSurface>
  );
});

export default Component;