import { useState } from "react";
import { observer } from "mobx-react-lite";
import { color, type } from "../../common/tokens";
import { PAD, VIEW, makeScales, ticks } from "../../common/chart";
import {
  EMPTY,
  EmptyState,
  PluginStage,
  PluginSurface,
  StatRow,
} from "../../common/PluginSurface";
import State from "./state";
import instructions from "./instructions.md?raw";

/** Fraction of each bar's slot that the bar itself fills. */
const BAR_FILL = 0.6;
/** Extra room above the tallest bar so its label never touches the top. */
const HEADROOM = 1.1;

const pounds = (millions: number) => `£${millions}M`;

/**
 * Presentation only. The chart axis starts at zero so bar height is
 * proportional to debt. Hovering or focusing a bar selects it; with no
 * selection the most recent year is shown. Nothing animates, so there is
 * nothing to disable for prefers-reduced-motion.
 */
const Component = observer(({ state }: { state: State }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const entries = state.entries;
  const n = entries.length;

  if (n === 0) {
    return (
      <PluginSurface instructions={instructions}>
        <PluginStage>
          <EmptyState message="Run your code to see Britain's national debt as a bar graph." />
        </PluginStage>
      </PluginSurface>
    );
  }

  // Tallest value on screen, including any ghost bars from the previous run.
  const tallest = Math.max(
    ...entries.map((e) =>
      Math.max(e.debt, state.previousDebtFor(e.year) ?? 0)
    ),
    1
  );
  const yMax = tallest * HEADROOM;
  const s = makeScales(n, yMax);
  const slot = s.plotWidth / n;
  const barWidth = slot * BAR_FILL;
  const baseline = s.sy(0);

  const selectedIndex = hovered !== null && hovered < n ? hovered : n - 1;
  const selected = entries[selectedIndex];
  const selectedBefore = state.previousDebtFor(selected.year);

  const hasComparison = entries.some(
    (e) => state.previousDebtFor(e.year) !== null
  );
  const legendX = PAD.left + s.plotWidth - 170;
  const legendY = PAD.top / 2 + 4;

  const summary = entries
    .map((e) => `${e.year}: ${e.debt} million pounds`)
    .join("; ");

  return (
    <PluginSurface instructions={instructions}>
      <PluginStage>
        <svg
          viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
          preserveAspectRatio="xMidYMid meet"
          style={{ width: "100%", height: "100%" }}
          role="img"
          aria-label={`Britain's national debt in millions of pounds. ${summary}`}
        >
          {/* Plot area */}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={s.plotWidth}
            height={s.plotHeight}
            fill={color.surfaceRaised}
            stroke={color.border}
            rx={4}
          />

          {/* Horizontal gridlines */}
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

          {/* Bars, previous-run outlines, labels, and hover targets */}
          {entries.map((e, i) => {
            const cx = PAD.left + slot * (i + 0.5);
            const before = state.previousDebtFor(e.year);
            const isSelected = i === selectedIndex;
            const labelTop = Math.max(e.debt, before ?? 0);
            return (
              <g
                key={`${e.year}-${i}`}
                tabIndex={0}
                role="img"
                aria-label={`${e.year}: ${e.debt} million pounds`}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
              >
                <rect
                  x={cx - barWidth / 2}
                  y={s.sy(e.debt)}
                  width={barWidth}
                  height={baseline - s.sy(e.debt)}
                  fill={color.series[0]}
                  fillOpacity={isSelected ? 1 : 0.6}
                  rx={3}
                />
                {before !== null && (
                  <rect
                    x={cx - barWidth / 2}
                    y={s.sy(before)}
                    width={barWidth}
                    height={baseline - s.sy(before)}
                    fill="none"
                    stroke={color.reference}
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    rx={3}
                  />
                )}
                <text
                  x={cx}
                  y={s.sy(labelTop) - 6}
                  textAnchor="middle"
                  style={type.tick}
                >
                  {pounds(e.debt)}
                </text>
                <text
                  x={cx}
                  y={baseline + 20}
                  textAnchor="middle"
                  style={type.tick}
                >
                  {e.year}
                </text>
                {/* Full-height target so thin bars are easy to hover */}
                <rect
                  x={cx - slot / 2}
                  y={PAD.top}
                  width={slot}
                  height={s.plotHeight}
                  fill="transparent"
                />
              </g>
            );
          })}

          {/* Legend, shown only once there is a previous run to compare with */}
          {hasComparison && (
            <g>
              <circle
                cx={legendX}
                cy={legendY - 4}
                r={5}
                fill={color.series[0]}
              />
              <text x={legendX + 12} y={legendY} style={type.tick}>
                This run
              </text>
              <rect
                x={legendX + 90}
                y={legendY - 10}
                width={12}
                height={12}
                fill="none"
                stroke={color.reference}
                strokeWidth={2}
                strokeDasharray="3 2"
                rx={2}
              />
              <text x={legendX + 108} y={legendY} style={type.tick}>
                Last run
              </text>
            </g>
          )}

          {/* Axes */}
          <line
            x1={PAD.left}
            y1={baseline}
            x2={PAD.left + s.plotWidth}
            y2={baseline}
            stroke={color.axis}
          />
          <line
            x1={PAD.left}
            y1={PAD.top}
            x2={PAD.left}
            y2={baseline}
            stroke={color.axis}
          />

          {ticks(yMax, 4).map((v) => (
            <text
              key={`yt-${v}`}
              x={PAD.left - 8}
              y={s.sy(v) + 4}
              textAnchor="end"
              style={type.tick}
            >
              {v}
            </text>
          ))}

          <text
            x={PAD.left + s.plotWidth / 2}
            y={VIEW.height - 8}
            textAnchor="middle"
            style={type.axisTitle}
          >
            Year
          </text>
          <text
            x={14}
            y={PAD.top + s.plotHeight / 2}
            textAnchor="middle"
            transform={`rotate(-90, 14, ${PAD.top + s.plotHeight / 2})`}
            style={type.axisTitle}
          >
            Debt (£ millions)
          </text>
        </svg>
      </PluginStage>

      <StatRow
        stats={[
          { label: "Year", value: String(selected.year) },
          {
            label: "Debt",
            value: pounds(selected.debt),
            color: color.series[0],
          },
          {
            label: "Last run",
            value: selectedBefore === null ? EMPTY : pounds(selectedBefore),
            color: color.reference,
          },
        ]}
      />
    </PluginSurface>
  );
});

export default Component;
