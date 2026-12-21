import { Message } from "../../messages";

/** Student code may hand us a list (or a Python list proxy) of numbers. */
function toNumbers(input: unknown, message: string): number[] {
    if (
        input == null ||
        typeof input === "string" ||
        typeof (input as Iterable<unknown>)[Symbol.iterator] !== "function"
    ) {
        throw new Error(message);
    }
    return Array.from(input as Iterable<unknown>, (v) => {
        const n = Number(v);
        if (typeof v === "string" || typeof v === "boolean" || !Number.isFinite(n)) {
            throw new Error(message);
        }
        return n;
    });
}

function toNumber(input: unknown, message: string): number {
    if (input == null || typeof input === "string" || typeof input === "boolean") {
        throw new Error(message);
    }
    const n = Number(input);
    if (!Number.isFinite(n)) throw new Error(message);
    return n;
}

/** A line is [intercept, slope], like price = intercept + slope * quantity. */
function toLine(input: unknown, name: string): number[] {
    const hint = `showExternality expects ${name} as a list of two numbers: [intercept, slope].`;
    const values = toNumbers(input, hint);
    if (values.length !== 2) throw new Error(hint);
    return values;
}

const createExports = (sendMessage: (message: Message) => void) => {
    return Promise.resolve({
        /**
         * Draws a market with an externality.
         *  - demand, supply: [intercept, slope] lines (price = intercept + slope * quantity)
         *  - externalCost: harm to others per unit (positive) or benefit to
         *    others per unit (negative)
         *  - marketQuantity: where demand meets supply
         *  - socialQuantity: the best quantity for society
         *  - tax: optional per-unit tax (a negative number is a subsidy)
         */
        showExternality: (
            demand: unknown,
            supply: unknown,
            externalCost: unknown,
            marketQuantity: unknown,
            socialQuantity: unknown,
            tax?: unknown
        ) => {
            const d = toLine(demand, "demand");
            const s = toLine(supply, "supply");

            if (d[0] <= 0) {
                throw new Error("The demand intercept (the first number in demand) should be above 0.");
            }
            if (d[1] >= 0) {
                throw new Error("Demand slopes down, so its slope (the second number in demand) should be negative.");
            }
            if (s[1] <= 0) {
                throw new Error("Supply slopes up, so its slope (the second number in supply) should be positive.");
            }

            const ext = toNumber(externalCost, "externalCost should be a number.");
            const qMarket = toNumber(marketQuantity, "marketQuantity should be a number.");
            const qSocial = toNumber(socialQuantity, "socialQuantity should be a number.");
            if (qMarket < 0 || qSocial < 0) {
                throw new Error("Quantities can't be negative.");
            }

            const message: Message = {
                type: "showExternality",
                demand: d,
                supply: s,
                externalCost: ext,
                marketQuantity: qMarket,
                socialQuantity: qSocial,
            };
            if (tax != null) {
                message.tax = toNumber(tax, "tax should be a number (use a negative number for a subsidy).");
            }
            sendMessage(message);
        },
    });
};

export default createExports;