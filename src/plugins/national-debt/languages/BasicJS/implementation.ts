import { DebtEntry, Message } from "../../messages";

/**
 * The boundary between student code and the plugin. No `any`: everything the
 * student passes in is `unknown` until it has been checked.
 */

function toEntry(input: unknown, index: number): DebtEntry {
  const where = `printDebtGraph: item ${index}`;
  if (typeof input !== "object" || input === null) {
    throw new Error(`${where} should look like { year: 1757, debt: 76 }.`);
  }
  const record = input as Record<string, unknown>;
  const year = Number(record.year);
  const debt = Number(record.debt);
  if (record.year == null || !Number.isFinite(year)) {
    throw new Error(`${where} needs a year that is a number.`);
  }
  if (record.debt == null || !Number.isFinite(debt)) {
    throw new Error(`${where} needs a debt that is a number.`);
  }
  if (debt < 0) {
    throw new Error(`${where}: debt can't be less than 0.`);
  }
  return { year, debt };
}

function toEntries(input: unknown): DebtEntry[] {
  if (
    input == null ||
    typeof input === "string" ||
    typeof (input as Iterable<unknown>)[Symbol.iterator] !== "function"
  ) {
    throw new Error("printDebtGraph expects a list like debtData.");
  }
  const entries = Array.from(input as Iterable<unknown>, toEntry);
  if (entries.length === 0) {
    throw new Error("printDebtGraph needs at least one entry in the list.");
  }
  return entries;
}

const createExports = (sendMessage: (message: Message) => void) => {
  return Promise.resolve({
    printDebtGraph: (debtData: unknown) => {
      sendMessage({ type: "plotDebt", entries: toEntries(debtData) });
    },
  });
};

export default createExports;
