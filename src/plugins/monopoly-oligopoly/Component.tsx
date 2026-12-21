import { observer } from "mobx-react-lite";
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

// Timeline of one run, in ms: the three curves draw, then the profit boxes
// rise from the marginal cost line, then the deadweight loss fades in.
const CURVES_MS = 700;
const BOXES_START = 700;
const BOXES_MS = 500;
const LOSS_START = 1200;
const LOSS_MS = 500;
const ANIM_TOTAL_MS = LOSS_START + LOSS_MS;

// A label only goes inside a shape that is at least this big, in SVG units.
const LABEL_MIN_WIDTH = 46;
const LABEL_MIN_HEIGHT = 18;

const CLIP_ID = "monopoly-oligopoly-plot";

const fmt = (value: number) => String(Number(value.toFixed(2)));
const money = (value: number) => `$${fmt(value)}`;

/**
 * The price buyers pay at a quantity. The student's prices are for whole
 * quantities 1, 2, 3, ...; in between, the line joining them is used, and past
 * either end the nearest segment is continued (never below $0).
 */
function priceAt(prices: readonly number[], quantity: number): number {
  const n = prices.length;
  if (n === 0) return 0;
  if (n === 1) return prices[0];
  const i = Math.min(Math.max(Math.floor(quantity) - 1, 0), n - 2);
  const slope = prices[i + 1] - prices[i];
  return Math.max(0, prices[i] + slope * (quantity - (i + 1)));
}

/**
 * Where demand falls to marginal cost: what a competitive market would sell.
 * Null when demand never gets that low in the quantities given.
 */
function competitiveQuantity(
  prices: readonly number[],
  marginalCost: number
): number | null {
  if (prices.length === 0) return null;
  if (prices[0] < marginalCost) return 0;
  for (let i = 0; i + 1 < prices.length; i++) {
    if (prices[i] >= marginalCost && prices[i + 1] < marginalCost) {
      const share = (prices[i] - marginalCost) / (prices[i] - prices[i + 1]);
      return i + 1 + share;
    }
  }
  return null;
}

/**
 * Where to put the "MR" label: where marginal revenue reaches $0 (the curve
 * leaves the chart there), or at its last point if it never does.
 */
function revenueLabelSpot(revenues: readonly number[]): {
  quantity: number;
  value: number;
} {
  const zero = revenues.findIndex((r) => r <= 0);
  if (zero > 0) {
    const share = revenues[zero - 1] / (revenues[zero - 1] - revenues[zero]);
    return { quantity: zero - 0.5 + share, value: 0 };
  }
  const last = revenues.length - 1;
  return { quantity: last + 0.5, value: revenues[last] };
}

const Component = observer(({ state }: { state: State }) => {
  const market = state.market;
  const firms = state.firms;

  const elapsed = useRunAnimation(market, ANIM_TOTAL_MS);

  if (market === null) {
    return (
      <PluginSurface instructions={instructions}>
        <PluginStage>
          <EmptyState message="Run your code to see the market's demand, marginal revenue, and marginal cost." />
        </PluginStage>
      </PluginSurface>
    );
  }

  const prices = Array.from(market.prices);
  const revenues = Array.from(market.marginalRevenues);
  const marginalCost = market.marginalCost;
  const n = prices.length;

  const outputs = firms ? Array.from(firms.outputs) : [];
  const profits = firms ? Array.from(firms.profits) : [];
  const soldQuantity = firms
    ? outputs.reduce((a, b) => a + b, 0)
    : market.quantity;

  // The axes are sized for everything that could be drawn, so they hold still.
  const xTop = Math.max(n, soldQuantity, 1);
  const xStep = niceStep(xTop, 6);
  const xMax = Math.ceil(xTop / xStep - 1e-9) * xStep;
  const yTop = Math.max(...prices, ...revenues, marginalCost, 1);
  const yStep = niceStep(yTop, 4);
  const yMax = Math.ceil(yTop / yStep - 1e-9) * yStep;
  const scales = makeScales(xMax, yMax, VIEW, PAD);
  const { sx, sy } = scales;

  const price = soldQuantity > 0 ? priceAt(prices, soldQuantity) : null;
  const competitive = competitiveQuantity(prices, marginalCost);
  const margin = price === null ? 0 : price - marginalCost;
  const lossArea =
    price !== null && competitive !== null && competitive > soldQuantity && margin > 0
      ? 0.5 * (competitive - soldQuantity) * margin
      : 0;
  const monopolyProfit = margin * market.quantity;

  const mrLabel = revenueLabelSpot(revenues);

  const curveP = easeInOut(progressBetween(elapsed, 0, CURVES_MS));
  const boxP = easeInOut(progressBetween(elapsed, BOXES_START, BOXES_MS));
  const lossP = progressBetween(elapsed, LOSS_START, LOSS_MS);

  // A curve draws itself from its first point, using a path of length 1.
  const drawing =
    curveP < 1
      ? { strokeDasharray: 1, strokeDashoffset: 1 - curveP }
      : undefined;
  const demandPath = prices
    .map((p, i) => `${i === 0 ? "M" : "L"}${sx(i + 1)},${sy(p)}`)
    .join(" ");
  // Unit i + 1 adds revenue between quantities i and i + 1, so its marginal
  // revenue sits halfway between them.
  const revenuePath = revenues
    .map((r, i) => `${i === 0 ? "M" : "L"}${sx(i + 0.5)},${sy(r)}`)
    .join(" ");

  // Boxes stand on the marginal cost line and rise to the price.
  const boxTop = price === null ? 0 : sy(marginalCost + margin * boxP);
  const boxHeight = Math.max(0, sy(marginalCost) - boxTop);
  const showBoxes = price !== null && margin > 0;

  const firmBoxes: { x0: number; x1: number; index: number }[] = [];
  let used = 0;
  outputs.forEach((out, index) => {
    firmBoxes.push({ x0: sx(used), x1: sx(used + out), index });
    used += out;
  });

  const priceLabel = price === null ? EMPTY : money(price);
  const firmStats = profits.map((profit, index) => ({
    label: `Firm ${index + 1}`,
    value: money(profit),
    color: color.series[index % color.series.length],
  }));
  const lossValue = price === null ? EMPTY : money(lossArea);

  const ariaLabel =
    `Demand falls from ${money(prices[0])} at 1 unit to ${money(prices[n - 1])} at ${n} units. ` +
    `Marginal cost is ${money(marginalCost)}. ` +
    (firms
      ? `${outputs.length} firms together sell ${fmt(soldQuantity)} units at ${priceLabel}, with profits of ${profits.map(money).join(", ")}.`
      : `The firm sells ${market.quantity} units at ${priceLabel}, for a profit of ${money(monopolyProfit)}.`) +
    ` The deadweight loss is ${lossValue}.`;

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
          <defs>
            <clipPath id={CLIP_ID}>
              <rect
                x={PAD.left}
                y={PAD.top}
                width={scales.plotWidth}
                height={scales.plotHeight}
              />
            </clipPath>
          </defs>

          <rect
            x={PAD.left}
            y={PAD.top}
            width={scales.plotWidth}
            height={scales.plotHeight}
            fill={color.surfaceRaised}
            stroke={color.border}
            rx={4}
          />

          {ticks(yMax, 4).map((value) => (
            <line
              key={`grid-${value}`}
              x1={PAD.left}
              y1={sy(value)}
              x2={PAD.left + scales.plotWidth}
              y2={sy(value)}
              stroke={color.grid}
            />
          ))}

          {/* Deadweight loss: the triangle between what is sold and what a competitive market would sell. */}
          {price !== null && lossArea > 0 && competitive !== null && (
            <g opacity={lossP}>
              <polygon
                points={`${sx(soldQuantity)},${sy(price)} ${sx(soldQuantity)},${sy(marginalCost)} ${sx(competitive)},${sy(marginalCost)}`}
                fill={color.series[3]}
                fillOpacity={0.35}
                stroke={color.series[3]}
              />
              <text
                x={(2 * sx(soldQuantity) + sx(competitive)) / 3 + 4}
                y={(sy(price) + 2 * sy(marginalCost)) / 3 + 4}
                textAnchor="middle"
                style={{ ...type.tick, fill: color.ink }}
              >
                DWL
              </text>
            </g>
          )}

          {/* Profit: one box for a monopoly, or one box per firm, side by side. */}
          {showBoxes && !firms && (
            <g>
              <rect
                x={sx(0)}
                y={boxTop}
                width={sx(market.quantity) - sx(0)}
                height={boxHeight}
                fill={color.series[0]}
                fillOpacity={0.3}
                stroke={color.series[0]}
              />
              {boxP === 1 &&
                sx(market.quantity) - sx(0) >= LABEL_MIN_WIDTH &&
                boxHeight >= LABEL_MIN_HEIGHT && (
                  <text
                    x={(sx(0) + sx(market.quantity)) / 2}
                    y={boxTop + boxHeight / 2 + 4}
                    textAnchor="middle"
                    style={{ ...type.axisTitle, fill: color.ink }}
                  >
                    Profit
                  </text>
                )}
            </g>
          )}
          {showBoxes &&
            firms &&
            firmBoxes.map(({ x0, x1, index }) => (
              <g key={`firm-${index}`}>
                <rect
                  x={x0}
                  y={boxTop}
                  width={Math.max(0, x1 - x0)}
                  height={boxHeight}
                  fill={color.series[index % color.series.length]}
                  fillOpacity={0.3}
                  stroke={color.series[index % color.series.length]}
                />
                {boxP === 1 &&
                  x1 - x0 >= LABEL_MIN_WIDTH &&
                  boxHeight >= LABEL_MIN_HEIGHT && (
                    <text
                      x={(x0 + x1) / 2}
                      y={boxTop + boxHeight / 2 + 4}
                      textAnchor="middle"
                      style={{ ...type.axisTitle, fill: color.ink }}
                    >
                      {`Firm ${index + 1}`}
                    </text>
                  )}
              </g>
            ))}

          {/* The curves. Marginal revenue goes below zero, so it is clipped at the axis. */}
          <g clipPath={`url(#${CLIP_ID})`}>
            <path
              d={revenuePath}
              pathLength={1}
              fill="none"
              stroke={color.inkMuted}
              strokeWidth={2.5}
              style={drawing}
            />
            <path
              d={demandPath}
              pathLength={1}
              fill="none"
              stroke={color.ink}
              strokeWidth={2.5}
              style={drawing}
            />
            <line
              x1={sx(0)}
              y1={sy(marginalCost)}
              x2={sx(0) + scales.plotWidth * curveP}
              y2={sy(marginalCost)}
              stroke={color.reference}
              strokeWidth={2.5}
            />
          </g>

          {/* Curve labels */}
          {curveP === 1 && (
            <g>
              <text
                x={sx(1) + 8}
                y={sy(prices[0]) - 2}
                style={{ ...type.axisTitle, fill: color.ink }}
              >
                Demand
              </text>
              <text
                x={PAD.left + scales.plotWidth - 6}
                y={sy(marginalCost) - 6}
                textAnchor="end"
                style={{ ...type.axisTitle, fill: color.reference }}
              >
                MC
              </text>
              <text
                x={sx(mrLabel.quantity) + 6}
                y={sy(mrLabel.value) - 6}
                style={{ ...type.axisTitle, fill: color.inkMuted }}
              >
                MR
              </text>
            </g>
          )}

          {/* Chosen output: the price on demand, and marginal cost at that quantity. */}
          {price !== null && boxP > 0 && (
            <g>
              <circle
                cx={sx(soldQuantity)}
                cy={sy(price)}
                r={5}
                fill={color.ink}
              />
              <circle
                cx={sx(soldQuantity)}
                cy={sy(marginalCost)}
                r={4}
                fill={color.surfaceRaised}
                stroke={color.reference}
                strokeWidth={2}
              />
            </g>
          )}

          {/* Axes */}
          <line
            x1={PAD.left}
            y1={sy(0)}
            x2={PAD.left + scales.plotWidth}
            y2={sy(0)}
            stroke={color.axis}
          />
          <line
            x1={PAD.left}
            y1={PAD.top}
            x2={PAD.left}
            y2={sy(0)}
            stroke={color.axis}
          />

          {ticks(xMax, 6).map((value) => (
            <text
              key={`xt-${value}`}
              x={sx(value)}
              y={sy(0) + 20}
              textAnchor="middle"
              style={type.tick}
            >
              {fmt(value)}
            </text>
          ))}

          {ticks(yMax, 4).map((value) => (
            <text
              key={`yt-${value}`}
              x={PAD.left - 8}
              y={sy(value) + 4}
              textAnchor="end"
              style={type.tick}
            >
              {money(value)}
            </text>
          ))}

          <text
            x={PAD.left + scales.plotWidth / 2}
            y={VIEW.height - 8}
            textAnchor="middle"
            style={type.axisTitle}
          >
            Quantity
          </text>

          <text
            x={14}
            y={PAD.top + scales.plotHeight / 2}
            textAnchor="middle"
            transform={`rotate(-90, 14, ${PAD.top + scales.plotHeight / 2})`}
            style={type.axisTitle}
          >
            Price and cost ($)
          </text>
        </svg>
      </PluginStage>

      <StatRow
        stats={[
          {
            label: firms ? "Total Quantity" : "Quantity",
            value: fmt(soldQuantity),
          },
          { label: "Price", value: priceLabel },
          ...(firms
            ? firmStats
            : [
                {
                  label: "Profit",
                  value: price === null ? EMPTY : money(monopolyProfit),
                  color: color.series[0],
                },
              ]),
          {
            label: "Deadweight Loss",
            value: lossValue,
            color: color.series[3],
          },
        ]}
      />
    </PluginSurface>
  );
});

export default Component;