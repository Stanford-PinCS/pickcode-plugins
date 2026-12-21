import { Message } from "../../messages";

const MAX_CARS = 20;
const MAX_SAMPLES = 500;

/** A list of whole-or-decimal numbers that are zero or more, or an error the student can read. */
function readNumbers(values: unknown, name: string): number[] {
    if (values === null || typeof values !== "object") {
        throw new Error(`${name} should be a list of numbers, like [2, 4, 8].`);
    }
    const list = Array.from(values as ArrayLike<unknown>);
    if (list.length === 0) {
        throw new Error(`${name} is empty. Put at least one number in it.`);
    }
    for (const value of list) {
        if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
            throw new Error(
                `${name} should only hold numbers that are 0 or more, but it has ${String(value)}.`
            );
        }
    }
    return list as number[];
}

const createExports = (sendMessage: (message: Message) => void) => {
    let sampleCount = 0;

    return Promise.resolve({
        /**
         * Draws every car's age as a dot on the top number line. Call it once,
         * before the loops.
         */
        showAges: (ages: ArrayLike<number> | Iterable<number>) => {
            const list = readNumbers(ages, "showAges");
            if (list.length > MAX_CARS) {
                throw new Error(
                    `showAges can draw up to ${MAX_CARS} cars, but you gave it ${list.length}.`
                );
            }
            sendMessage({ type: "showAges", ages: list });
        },

        /**
         * Adds one sample: highlights its cars on the top number line, then
         * drops its mean onto the number line below. Call it once per sample.
         */
        addSampleMean: (
            sample: ArrayLike<number> | Iterable<number>,
            sampleMean: number
        ) => {
            const list = readNumbers(sample, "addSampleMean's sample");
            if (typeof sampleMean !== "number" || !Number.isFinite(sampleMean)) {
                throw new Error(
                    `addSampleMean's second input should be the sample's mean, a number, but it was ${String(sampleMean)}.`
                );
            }
            sampleCount++;
            if (sampleCount > MAX_SAMPLES) {
                throw new Error(
                    `That is more than ${MAX_SAMPLES} samples. Use fewer cars or a smaller sample size.`
                );
            }
            sendMessage({ type: "addSampleMean", sample: list, mean: sampleMean });
        },
    });
};

export default createExports;