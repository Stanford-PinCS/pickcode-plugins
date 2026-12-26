import { action, observable } from "mobx";
import { DebtEntry, Message } from "./messages";

/**
 * The data from the most recent run that drew a graph. It lives outside the
 * State class on purpose: the site may create a fresh State each time the
 * student presses Play, and the comparison with the last run has to survive
 * that. (It resets when the page is reloaded.)
 */
let lastDrawn: DebtEntry[] = [];

/**
 * All plugin state. No JSX, no formatting, no colors in this file.
 *
 * `previous` holds the run before the current one, so the chart can show
 * the student what their edit changed.
 */
export class State {
  @observable accessor entries: DebtEntry[] = [];
  @observable accessor previous: DebtEntry[] = lastDrawn;

  /** Runs once before the student's code. Clears the graph; `previous` is kept. */
  public init = () => {
    this.entries = [];
  };

  /**
   * The debt recorded for `year` in the previous run, but only if it differs
   * from the current run. Returns null when there is nothing to compare.
   */
  public previousDebtFor = (year: number): number | null => {
    const current = this.entries.find((e) => e.year === year);
    const before = this.previous.find((e) => e.year === year);
    if (current === undefined || before === undefined) return null;
    return before.debt === current.debt ? null : before.debt;
  };

  @action
  public onMessage = (m: Message) => {
    switch (m.type) {
      case "plotDebt": {
        const next = Array.from(m.entries, (e) => ({
          year: e.year,
          debt: e.debt,
        }));
        this.previous = lastDrawn;
        this.entries = next;
        lastDrawn = next;
        break;
      }
      default:
        assertNever(m.type);
    }
  };
}

/** Compile-time guarantee that the switch above handles every Message variant. */
function assertNever(x: never): never {
  throw new Error(`Unhandled message: ${JSON.stringify(x)}`);
}

export default State;
