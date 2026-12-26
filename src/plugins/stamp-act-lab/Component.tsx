import { observer } from "mobx-react-lite";
import { useEffect, useState, type CSSProperties } from "react";
import { color, font, radius, space, type } from "../../common/tokens";
import { EMPTY, EmptyState, PluginStage, PluginSurface } from "../../common/PluginSurface";
import instructions from "./instructions.md?raw";
import { copy } from "./messages";
import State from "./state";

type Period = "before" | "after";
type Totals = { revenue: number; costs: number; taxes: number; earnings: number };

const money = (value: number) => `${Math.round(value).toLocaleString()}d`;
const signed = (value: number) => {
  const text = Number(Math.abs(value).toFixed(1)).toLocaleString();
  return value > 0 ? `+${text}d` : value < 0 ? `−${text}d` : `${text}d`;
};

const panel: CSSProperties = {
  border: `1px solid ${color.border}`,
  borderRadius: radius.lg,
  background: color.surfaceRaised,
  padding: space.md,
};

const Component = observer(({ state }: { state: State }) => {
  const [period, setPeriod] = useState<Period>("before");
  const [elapsed, setElapsed] = useState(0);
  const records = state.days;
  const duty = state.duty;

  // A new run replaces the records: start again from the beginning.
  useEffect(() => {
    setPeriod("before");
    setElapsed(0);
  }, [records]);

  if (!records.length) {
    return (
      <PluginSurface instructions={instructions}>
        <PluginStage>
          <EmptyState message={copy.empty} />
        </PluginStage>
      </PluginSurface>
    );
  }

  const lastDay = records[records.length - 1].day;
  const day = Math.min(elapsed, lastDay);
  const row = day > 0 ? records[day - 1] : null;

  // Running totals through `through` days. The duty is added here, not in the
  // student's code: the tab decides whether it applies.
  const totalsAt = (through: number, withDuty: boolean): Totals => {
    let revenue = 0;
    let costs = 0;
    let copies = 0;
    for (let i = 0; i < through; i++) {
      revenue += records[i].revenue;
      costs += records[i].costs;
      copies += records[i].copies;
    }
    const taxes = withDuty ? copies * duty : 0;
    return { revenue, costs, taxes, earnings: revenue - costs - taxes };
  };

  const withDuty = period === "after";
  const shown = totalsAt(day, withDuty);
  const before = totalsAt(day, false);
  const after = totalsAt(day, true);
  const compare = [
    { label: copy.compareRevenue, b: before.revenue, a: after.revenue },
    { label: copy.compareTaxes, b: before.taxes, a: after.taxes },
    { label: copy.compareEarnings, b: before.earnings, a: after.earnings },
  ];

  // The bar is as wide as the whole run will be, so on day 1 it is only a
  // small part of the bar and it grows toward full as the days pass.
  const finalTotals = totalsAt(lastDay, withDuty);
  const finalParts = finalTotals.costs + finalTotals.taxes + Math.max(0, finalTotals.earnings);
  const denominator = Math.max(1, finalTotals.revenue, finalParts);

  const segments = [
    { label: copy.production, value: shown.costs, color: color.series[1] },
    { label: copy.duty, value: shown.taxes, color: color.series[2] },
    { label: copy.earnings, value: Math.max(0, shown.earnings), color: color.series[0] },
  ];

  const reduceMotion =
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const note = day === 0 ? copy.noteReady : withDuty ? copy.noteAfter : copy.noteBefore;
  const priceRow = row ?? records[0];

  return (
    <PluginSurface instructions={instructions}>
      <PluginStage>
        <div
          style={{
            width: "100%",
            height: "100%",
            minHeight: 0,
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: space.md,
            padding: space.sm,
            boxSizing: "border-box",
            ...type.body,
          }}
        >
          <section style={panel}>
            <div
              role="tablist"
              aria-label={copy.tabsLabel}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: space.xs,
                padding: space.xs,
                background: color.surface,
                border: `1px solid ${color.border}`,
                borderRadius: radius.lg,
              }}
            >
              {(["before", "after"] as const).map((key) => {
                const active = period === key;
                return (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setPeriod(key)}
                    style={{
                      cursor: "pointer",
                      fontFamily: font.ui,
                      fontSize: 13,
                      fontWeight: active ? 700 : 500,
                      color: color.ink,
                      background: active ? color.accentSoft : "transparent",
                      border: `1px solid ${active ? color.accent : "transparent"}`,
                      borderRadius: radius.md,
                      padding: `${space.sm}px ${space.md}px`,
                    }}
                  >
                    {copy.tabs[key]}
                  </button>
                );
              })}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", gap: space.md, marginTop: space.md }}>
              <div>
                <div style={type.label}>{copy.daysElapsed}</div>
                <div style={{ ...type.value, fontSize: 26 }}>
                  {day}{" "}
                  <span style={{ fontFamily: font.ui, fontSize: 12, fontWeight: 400, color: color.inkMuted }}>
                    {copy.daysOf} {lastDay}
                  </span>
                </div>
              </div>
              <div>
                <div style={type.label}>{copy.price}</div>
                <div style={{ ...type.value, fontSize: 26 }}>
                  {money(priceRow.price)}{" "}
                  <span style={{ fontFamily: font.ui, fontSize: 12, fontWeight: 400, color: color.inkMuted }}>
                    {copy.perPaper}
                  </span>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={type.label}>{copy.customers}</div>
                <div style={{ ...type.value, fontSize: 26 }}>{row ? row.copies : EMPTY}</div>
              </div>
            </div>

            <input
              type="range"
              aria-label={copy.slider}
              min={0}
              max={lastDay}
              value={day}
              onChange={(e) => setElapsed(Number(e.target.value))}
              style={{ width: "100%", marginTop: space.md, accentColor: color.accent, cursor: "pointer" }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: color.inkMuted }}>
              <span>{copy.sliderStart}</span>
              <span>{copy.sliderEnd}</span>
            </div>
          </section>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: space.sm }}>
            {[
              { label: copy.revenue, value: shown.revenue, tint: color.ink },
              { label: copy.taxes, value: shown.taxes, tint: color.series[2] },
              { label: copy.earnings, value: shown.earnings, tint: color.series[0] },
            ].map((stat) => (
              <div key={stat.label} style={{ ...panel, padding: space.md }}>
                <div style={type.label}>{stat.label}</div>
                <div style={{ ...type.value, color: stat.tint, paddingTop: space.xs }}>{money(stat.value)}</div>
              </div>
            ))}
          </div>

          <section style={panel}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: space.sm }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>{copy.breakdown}</span>
              <span style={{ fontSize: 12, color: color.inkMuted }}>
                {money(shown.revenue)} {copy.total}
              </span>
            </div>
            <div
              role="img"
              aria-label={`Revenue ${money(shown.revenue)}: printing ${money(shown.costs)}, stamp duty ${money(shown.taxes)}, earnings ${money(shown.earnings)}`}
              style={{ display: "flex", height: 22, borderRadius: radius.sm, overflow: "hidden", background: color.accentSoft }}
            >
              {segments.map((s) => (
                <div
                  key={s.label}
                  style={{
                    width: `${(100 * s.value) / denominator}%`,
                    background: s.color,
                    transition: reduceMotion ? "none" : "width 130ms ease",
                  }}
                />
              ))}
            </div>
            <div style={{ display: "flex", gap: space.md, flexWrap: "wrap", marginTop: space.sm }}>
              {segments.map((s) => (
                <span key={s.label} style={{ display: "flex", alignItems: "center", gap: space.xs, fontSize: 11, color: color.inkMuted }}>
                  <span style={{ width: 9, height: 9, background: s.color, borderRadius: "50%" }} />
                  {s.label}
                </span>
              ))}
            </div>
          </section>

          <div style={{ fontSize: 12, color: color.inkMuted, minHeight: 32 }}>{note}</div>

          <section style={panel}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: space.sm }}>{copy.compareTitle}</div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1.3fr 1fr 1fr 1fr",
                rowGap: space.xs,
                columnGap: space.sm,
                alignItems: "baseline",
              }}
            >
              <span />
              {[copy.compareBefore, copy.compareAfter, copy.compareChange].map((h) => (
                <span key={h} style={{ ...type.label, fontSize: 10, textAlign: "right" }}>{h}</span>
              ))}
              {compare.map((r) => (
                <div key={r.label} style={{ display: "contents" }}>
                  <span style={{ fontSize: 12 }}>{r.label}</span>
                  <span style={{ ...type.value, fontSize: 13, textAlign: "right" }}>{money(r.b)}</span>
                  <span style={{ ...type.value, fontSize: 13, textAlign: "right" }}>{money(r.a)}</span>
                  <span style={{ ...type.value, fontSize: 13, textAlign: "right", fontWeight: 700 }}>{signed(r.a - r.b)}</span>
                </div>
              ))}
            </div>
          </section>

          <p style={{ fontSize: 10, color: color.inkMuted, margin: 0 }}>{copy.note}</p>
        </div>
      </PluginStage>
    </PluginSurface>
  );
});

export default Component;
