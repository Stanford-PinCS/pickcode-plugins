import type { DayRecord, Message } from "../../messages";

const KEYS: (keyof DayRecord)[] = ["day", "price", "copies", "revenue", "costs"];

const createExports = (sendMessage: (message: Message) => void) =>
  Promise.resolve({
    showTimeline: (input: unknown, duty: unknown) => {
      if (!Array.isArray(input) || input.length !== 30) {
        throw new Error("showTimeline expects a list of 30 daily records.");
      }
      if (typeof duty !== "number" || !Number.isFinite(duty) || duty < 0) {
        throw new Error("showTimeline expects the stamp duty as a number, like showTimeline(timeline, 1).");
      }
      const days: DayRecord[] = input.map((item: unknown, index: number) => {
        if (typeof item !== "object" || item === null) {
          throw new Error(`Day ${index + 1} is not a record.`);
        }
        const record = item as Record<string, unknown>;
        for (const key of KEYS) {
          const value = record[key];
          if (typeof value !== "number" || !Number.isFinite(value)) {
            throw new Error(`Day ${index + 1}: ${key} must be a number.`);
          }
        }
        if (record.day !== index + 1) throw new Error(`Expected day ${index + 1} in order.`);
        if (Number(record.copies) < 0 || Number(record.revenue) < 0 || Number(record.costs) < 0) {
          throw new Error(`Day ${index + 1}: amounts cannot be negative.`);
        }
        return {
          day: Number(record.day),
          price: Number(record.price),
          copies: Number(record.copies),
          revenue: Number(record.revenue),
          costs: Number(record.costs),
        };
      });
      sendMessage({ type: "showTimeline", days, duty });
    },
  });

export default createExports;
