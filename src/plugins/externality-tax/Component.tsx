import { observer } from "mobx-react-lite";
import { useId } from "react";
import { PAD, VIEW, makeScales, niceStep, ticks } from "../../common/chart";
import { progressBetween, useRunAnimation } from "../../common/useRunAnimation";
import {
  EMPTY,
  EmptyState,
  PluginStage,
  PluginSurface,
  StatRow,
} from "../../common/PluginSurface";
import { color, type } from "../../common/tokens";
import State from "./state";
import instructions from "./instructions.md?raw";

// The graph builds up in order: demand and supply, the market's quantity,
// the social curve, the best quantity for society, the lost value, then the
// tax. Each stage is a slice (start, length) of the whole animation (0 to 1).
const ANIM_MS = 5000;
const STAGE = {
  demand: { start: 0, length: 0.2 },
  supply: { start: 0.1, length: 0.2 },
  market: { start: 0.3, length: 0.1 },
  social: { start: 0.4, length: 0.15 },
  optimum: { start: 0.55, length: 0.1 },
  loss: { start: 0.65, length: 0.15 },
  tax: { start: 0.8, length: 0.2 },
};

type Line = { intercept: number; slope: number };
const priceAt = (line: Line, q: number) => line.intercept + line.slope * q;
const fmt = (v: number) => String(Math.round(v * 100) / 100);

const Component = observer(({ state }: { state: State }) => {
  const clipId = `ex-plot-${useId().replace(/:/g, "")}`;
  const hasData = state.demand.length === 2 && state.supply.length === 2;
  const elapsed = useRunAnimation(hasData ? state.demand : null, ANIM_MS);

  if (!hasData) {
    return (
      <PluginSurface instructions={instructions}>
        <PluginStage>
          <EmptyState message="Press Run to draw the market and see how an externality changes the best quantity." />
        </PluginStage>
      </PluginSurface>
    );
  }

  const t = Math.min(1, elapsed / ANIM_MS);
  const at = (stage: { start: number; length: number }) =>
    progressBetween(t, stage.start, stage.length);

  // The lines, all written as price = intercept + slope * quantity.
  const demand: Line = { intercept: state.demand[0], slope: state.demand[1] };
  const supply: Line = { intercept: state.supply[0], slope: state.supply[1] };
  const ext = state.externalCost;
  const qMarket = state.marketQuantity;
  const qSocial = state.socialQuantity;
  const tax = state.tax;

  // Harm to others lifts the supply line (social cost). A benefit to others
  // lifts the demand line (social benefit).
  const socialCost: Line = { intercept: supply.intercept + Math.max(0, ext), slope: supply.slope };
  const socialBenefit: Line = { intercept: demand.intercept + Math.max(0, -ext), slope: demand.slope };
  const taxed: Line | null =
    tax !== null ? { intercept: supply.intercept + tax, slope: supply.slope } : null;
  const qTax =
    tax !== null
      ? Math.max(0, (demand.intercept - supply.intercept - tax) / (supply.slope - demand.slope))
      : 0;

  // The axes are sized for the whole graph, so they hold still while it builds.
  const yRaw = Math.max(
    socialBenefit.intercept,
    socialCost.intercept,
    taxed ? taxed.intercept : 0
  );
  const yStep = niceStep(yRaw, 4);
  const yMax = Math.ceil(yRaw / yStep) * yStep;
  const xRaw = Math.max(socialBenefit.intercept / -demand.slope, qMarket, qSocial);
  const xStep = niceStep(xRaw, 5);
  const xMax = Math.ceil(xRaw / xStep) * xStep;
  const s = makeScales(xMax, yMax);

  // Progress of each stage.
  const demandP = at(STAGE.demand);
  const supplyP = at(STAGE.supply);
  const marketP = at(STAGE.market);
  const socialP = at(STAGE.social);
  const optimumP = at(STAGE.optimum);
  const lossP = at(STAGE.loss);
  const taxP = at(STAGE.tax);

  // The curve the externality adds, and the point that is best for society.
  const socialLine = ext > 0 ? socialCost : socialBenefit;
  const socialLabel = ext > 0 ? "Social cost" : "Social benefit";
  const marketPrice = priceAt(demand, qMarket);
  const optimumPrice = priceAt(socialLine, qSocial);

  // The lost value: a triangle between the market quantity and the best one.
  let lossPoints: [number, number][] = [];
  if (ext > 0) {
    lossPoints = [
      [qSocial, priceAt(demand, qSocial)],
      [qMarket, priceAt(demand, qMarket)],
      [qMarket, priceAt(socialCost, qMarket)],
    ];
  } else if (ext < 0) {
    lossPoints = [
      [qMarket, priceAt(demand, qMarket)],
      [qSocial, priceAt(supply, qSocial)],
      [qMarket, priceAt(socialBenefit, qMarket)],
    ];
  }
  const lossValue = 0.5 * Math.abs(ext) * Math.abs(qMarket - qSocial);

  // Gentle feedback when the quantities don't sit where curves meet.
  const tol = yMax * 0.02;
  let hint = "";
  if (t >= 0.4 && Math.abs(priceAt(demand, qMarket) - priceAt(supply, qMarket)) > tol) {
    hint = "Check marketQuantity: demand and supply do not meet there.";
  } else if (t >= 0.65) {
    if (ext > 0 && Math.abs(priceAt(demand, qSocial) - priceAt(socialCost, qSocial)) > tol) {
      hint = "Check socialQuantity: demand and the social cost line do not meet there.";
    } else if (ext < 0 && Math.abs(priceAt(socialBenefit, qSocial) - priceAt(supply, qSocial)) > tol) {
      hint = "Check socialQuantity: the social benefit line and supply do not meet there.";
    } else if (ext === 0 && Math.abs(qSocial - qMarket) > xMax * 0.02) {
      hint = "With no externality, socialQuantity should match marketQuantity.";
    }
  }

  const curve = (line: Line, stroke: string, progress: number) => (
    <line
      x1={s.sx(0)}
      y1={s.sy(priceAt(line, 0))}
      x2={s.sx(xMax)}
      y2={s.sy(priceAt(line, xMax))}
      stroke={stroke}
      strokeWidth={2.5}
      pathLength={1}
      strokeDasharray={`${progress} 1`}
    />
  );

  const guides = (q: number, price: number, progress: number) => (
    <g opacity={progress}>
      <line
        x1={s.sx(q)}
        y1={s.sy(0)}
        x2={s.sx(q)}
        y2={s.sy(price)}
        stroke={color.inkMuted}
        strokeWidth={1.5}
        strokeDasharray="3 4"
      />
      <line
        x1={s.sx(0)}
        y1={s.sy(price)}
        x2={s.sx(q)}
        y2={s.sy(price)}
        stroke={color.inkMuted}
        strokeWidth={1.5}
        strokeDasharray="3 4"
      />
    </g>
  );

  const dot = (q: number, price: number, fill: string, progress: number) => (
    <circle
      cx={s.sx(q)}
      cy={s.sy(price)}
      r={5}
      fill={fill}
      stroke={color.ink}
      strokeWidth={1.5}
      opacity={progress}
    />
  );

  const pointLabel = (q: number, price: number, text: string, progress: number) => (
    <text
      x={s.sx(q) + 9}
      y={s.sy(price) - 9}
      style={{ ...type.tick, fill: color.ink }}
      opacity={progress}
    >
      {text}
    </text>
  );

  const legend = [
    { label: "Demand", fill: color.series[0], show: true },
    { label: "Supply", fill: color.series[1], show: true },
    { label: socialLabel, fill: color.series[2], show: ext !== 0 },
    { label: tax !== null && tax < 0 ? "With subsidy" : "With tax", fill: color.series[3], show: tax !== null },
    { label: "Deadweight loss", fill: color.reference, show: ext !== 0 },
  ].filter((item) => item.show);

  return (
    <PluginSurface instructions={instructions}>
      <PluginStage>
        <svg
          viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
          preserveAspectRatio="xMidYMid meet"
          style={{ width: "100%", height: "100%" }}
          role="img"
          aria-label={`Supply and demand graph with ${
            ext > 0 ? "a negative externality" : ext < 0 ? "a positive externality" : "no externality"
          }. The market quantity is ${fmt(qMarket)} and the best quantity for society is ${fmt(qSocial)}.`}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={PAD.left} y={PAD.top - 8} width={s.plotWidth + 8} height={s.plotHeight + 16} />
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

          <g clipPath={`url(#${clipId})`}>
            {lossPoints.length === 3 && (
              <polygon
                points={lossPoints.map(([q, p]) => `${s.sx(q).toFixed(1)},${s.sy(p).toFixed(1)}`).join(" ")}
                fill={color.reference}
                fillOpacity={0.35 * lossP}
                stroke={color.reference}
                strokeWidth={1.5}
                strokeOpacity={lossP}
              />
            )}

            {curve(demand, color.series[0], demandP)}
            {curve(supply, color.series[1], supplyP)}
            {ext !== 0 && curve(socialLine, color.series[2], socialP)}

            {taxed && (
              <g opacity={taxP}>
                <line
                  x1={s.sx(0)}
                  y1={s.sy(priceAt(taxed, 0))}
                  x2={s.sx(xMax)}
                  y2={s.sy(priceAt(taxed, xMax))}
                  stroke={color.series[3]}
                  strokeWidth={2.5}
                  strokeDasharray="8 5"
                />
              </g>
            )}

            {guides(qMarket, marketPrice, marketP)}
            {dot(qMarket, priceAt(demand, qMarket), color.series[0], marketP)}
            {dot(qMarket, priceAt(supply, qMarket), color.series[1], marketP)}
            {pointLabel(qMarket, marketPrice, "Market", marketP)}

            {ext !== 0 && (
              <>
                {guides(qSocial, optimumPrice, optimumP)}
                {dot(qSocial, optimumPrice, color.series[2], optimumP)}
                {dot(qSocial, ext > 0 ? priceAt(demand, qSocial) : priceAt(supply, qSocial), color.series[ext > 0 ? 0 : 1], optimumP)}
                {pointLabel(qSocial, optimumPrice, "Best for society", optimumP)}
              </>
            )}

            {taxed && (
              <>
                {dot(qTax, priceAt(demand, qTax), color.series[3], taxP)}
                {pointLabel(qTax, priceAt(demand, qTax), tax !== null && tax < 0 ? "With subsidy" : "With tax", taxP)}
              </>
            )}
          </g>

          <line x1={PAD.left} y1={s.sy(0)} x2={PAD.left + s.plotWidth} y2={s.sy(0)} stroke={color.axis} />
          <line x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={s.sy(0)} stroke={color.axis} />

          {ticks(xMax).map((v) => (
            <text key={`xt-${v}`} x={s.sx(v)} y={s.sy(0) + 20} textAnchor="middle" style={type.tick}>
              {v}
            </text>
          ))}
          {ticks(yMax, 4).map((v) => (
            <text key={`yt-${v}`} x={PAD.left - 8} y={s.sy(v) + 4} textAnchor="end" style={type.tick}>
              {Math.round(v * 10) / 10}
            </text>
          ))}

          {hint && (
            <text x={PAD.left + 10} y={PAD.top + 18} style={{ ...type.tick, fill: color.ink }}>
              {hint}
            </text>
          )}

          <text x={PAD.left + s.plotWidth / 2} y={VIEW.height - 24} textAnchor="middle" style={type.axisTitle}>
            Quantity
          </text>
          <text
            x={14}
            y={PAD.top + s.plotHeight / 2}
            textAnchor="middle"
            transform={`rotate(-90, 14, ${PAD.top + s.plotHeight / 2})`}
            style={type.axisTitle}
          >
            Price
          </text>

          <text x={VIEW.width / 2} y={VIEW.height - 8} textAnchor="middle" style={type.tick}>
            {legend.map((item, i) => (
              <tspan key={item.label}>
                <tspan dx={i === 0 ? 0 : 14} fill={item.fill}>
                  ●
                </tspan>
                <tspan>{` ${item.label}`}</tspan>
              </tspan>
            ))}
          </text>
        </svg>
      </PluginStage>

      <StatRow
        stats={[
          { label: "Market quantity", value: t >= STAGE.market.start + STAGE.market.length ? fmt(qMarket) : EMPTY },
          {
            label: "Best quantity",
            value:
              t >= STAGE.optimum.start + STAGE.optimum.length ? fmt(ext === 0 ? qMarket : qSocial) : EMPTY,
            color: color.series[2],
          },
          {
            label: "Deadweight loss",
            value: t >= STAGE.loss.start + STAGE.loss.length ? fmt(lossValue) : EMPTY,
            color: color.reference,
          },
          ...(tax !== null
            ? [
                {
                  label: "Quantity with tax",
                  value: t >= 1 ? fmt(qTax) : EMPTY,
                  color: color.series[3],
                },
              ]
            : []),
        ]}
      />
    </PluginSurface>
  );
});

export default Component;