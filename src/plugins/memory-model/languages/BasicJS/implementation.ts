import { Message } from "../../messages";

const MAX_CAPACITY = 10;

/** Student code may hand us a list (or a Python list proxy), but not a string. */
function isIterable(value: unknown): boolean {
    return (
        value != null &&
        typeof value !== "string" &&
        typeof (value as Iterable<unknown>)[Symbol.iterator] === "function"
    );
}

/**
 * Turns "a list with one list of items per step" into string[][].
 * Items can be words or numbers; they are shown as text.
 */
function toSteps(input: unknown, name: string): string[][] {
    const hint =
        `showMemory expects ${name} to be a list with one list of items for each step, ` +
        `like [["cat"], [], ["dog"]].`;
    if (!isIterable(input)) throw new Error(hint);

    return Array.from(input as Iterable<unknown>, (step) => {
        if (!isIterable(step)) throw new Error(hint);
        const items = Array.from(step as Iterable<unknown>, (item) => {
            if (item == null) throw new Error(hint);
            return String(item);
        });
        if (new Set(items).size !== items.length) {
            throw new Error(
                `Each step in ${name} can list an item only once, but one step has a repeat.`
            );
        }
        return items;
    });
}

const createExports = (sendMessage: (message: Message) => void) => {
    return Promise.resolve({
        /**
         * Replays a memory experiment. Each argument has one entry per step,
         * and each entry lists the items in that box after the step:
         *   sensory, shortTerm, longTerm  (all the same length)
         * `capacity` is optional and sets how many items short-term memory
         * can hold (1 to 10, default 7).
         */
        showMemory: (
            sensory: unknown,
            shortTerm: unknown,
            longTerm: unknown,
            capacity?: number
        ) => {
            const sensorySteps = toSteps(sensory, "sensory memory");
            const shortTermSteps = toSteps(shortTerm, "short-term memory");
            const longTermSteps = toSteps(longTerm, "long-term memory");

            if (sensorySteps.length === 0) {
                throw new Error("showMemory needs at least one step.");
            }
            if (
                sensorySteps.length !== shortTermSteps.length ||
                sensorySteps.length !== longTermSteps.length
            ) {
                throw new Error(
                    "showMemory needs the same number of steps for sensory, short-term, and long-term memory. " +
                        "Save all three lists on every step."
                );
            }

            let validCapacity: number | undefined;
            if (capacity != null) {
                const c = Number(capacity);
                if (!Number.isInteger(c) || c < 1 || c > MAX_CAPACITY) {
                    throw new Error(
                        `capacity should be a whole number from 1 to ${MAX_CAPACITY}.`
                    );
                }
                validCapacity = c;
            }

            sendMessage({
                type: "showMemory",
                sensory: sensorySteps,
                shortTerm: shortTermSteps,
                longTerm: longTermSteps,
                ...(validCapacity !== undefined ? { capacity: validCapacity } : {}),
            });
        },
    });
};

export default createExports;