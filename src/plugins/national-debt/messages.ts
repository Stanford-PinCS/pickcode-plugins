/**
 * Every message the student's code can send to this plugin.
 *
 * Rules:
 *  - Discriminated union on `type`. No optional fields on a variant — if two
 *    shapes differ, they are two variants.
 *  - `type` is camelCase and names an action the student performs
 *    (`plotDebt`), not an internal event (`dataChanged`).
 *  - Payloads are plain JSON-safe values. No functions, no class instances.
 *  - Arrays arrive as `readonly` here and are copied in state.ts.
 */

/** One recorded year: the national debt in millions of pounds. */
export type DebtEntry = { year: number; debt: number };

export type Message = { type: "plotDebt"; entries: readonly DebtEntry[] };
