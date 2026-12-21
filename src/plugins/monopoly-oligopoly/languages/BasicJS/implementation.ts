import { Message } from "../../messages";

const MAX_QUANTITIES = 30;
const MAX_FIRMS = 3;

/** Reads a list of numbers, or throws an error a student can act on. */
function readNumbers(
    values: unknown,
    name: string,
    options: { min?: number } = {}
): number[] {
    if (values === null || typeof values !== "object") {
        throw new Error(`${name} should be a list of numbers, like [75, 65, 55].`);
    }
    const list = Array.from(values as ArrayLike<unknown>);
    for (const value of list) {
        if (typeof value !== "number" || !Number.isFinite(value)) {
            throw new Error(`${name} should only hold numbers, but it has ${String(value)}.`);
        }
        if (options.min !== undefined && value < options.min) {
            throw new Error(
                `${name} should only hold numbers that are ${options.min} or more, but it has ${value}.`
            );
        }
    }
    return list as number[];
}

const createExports = (sendMessage: (message: Message) => void) => {
    let marketShown = false;

    return Promise.resolve({
        /**
         * Draws the demand curve, the marginal revenue curve and the marginal
         * cost line, then marks the output the firm chose with its profit and
         * the deadweight loss. `prices[i]` and `marginalRevenues[i]` are for
         * selling i + 1 units, and `quantity` is the output the firm chose.
         */
        showMarket: (
            prices: ArrayLike<number> | Iterable<number>,
            marginalRevenues: ArrayLike<number> | Iterable<number>,
            marginalCost: number,
            quantity: number
        ) => {
            const priceList = readNumbers(prices, "prices", { min: 0 });
            const revenueList = readNumbers(marginalRevenues, "marginalRevenues");
            if (priceList.length < 2 || priceList.length > MAX_QUANTITIES) {
                throw new Error(
                    `prices should have from 2 to ${MAX_QUANTITIES} numbers, one for each quantity, but it has ${priceList.length}.`
                );
            }
            if (revenueList.length !== priceList.length) {
                throw new Error(
                    `marginalRevenues has ${revenueList.length} numbers but prices has ${priceList.length}. They need one number for each quantity.`
                );
            }
            if (typeof marginalCost !== "number" || !Number.isFinite(marginalCost) || marginalCost < 0) {
                throw new Error(
                    `marginalCost should be a number that is 0 or more, but it was ${String(marginalCost)}.`
                );
            }
            if (!Number.isInteger(quantity) || quantity < 0 || quantity > priceList.length) {
                throw new Error(
                    `quantity should be a whole number from 0 to ${priceList.length}, but it was ${String(quantity)}.`
                );
            }
            marketShown = true;
            sendMessage({
                type: "showMarket",
                prices: priceList,
                marginalRevenues: revenueList,
                marginalCost,
                quantity,
            });
        },

        /**
         * Splits the market between firms. `outputs[i]` is how much firm i + 1
         * produces and `profits[i]` is the profit your code found for it. Call
         * it after showMarket.
         */
        showFirms: (
            outputs: ArrayLike<number> | Iterable<number>,
            profits: ArrayLike<number> | Iterable<number>
        ) => {
            if (!marketShown) {
                throw new Error("Call showMarket before showFirms, so the firms have a demand curve.");
            }
            const outputList = readNumbers(outputs, "outputs", { min: 0 });
            const profitList = readNumbers(profits, "profits");
            if (outputList.length < 1 || outputList.length > MAX_FIRMS) {
                throw new Error(
                    `showFirms can draw 1 to ${MAX_FIRMS} firms, but outputs has ${outputList.length}.`
                );
            }
            if (profitList.length !== outputList.length) {
                throw new Error(
                    `profits has ${profitList.length} numbers but outputs has ${outputList.length}. They need one number for each firm.`
                );
            }
            sendMessage({ type: "showFirms", outputs: outputList, profits: profitList });
        },
    });
};

export default createExports;