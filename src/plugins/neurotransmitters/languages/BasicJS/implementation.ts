import { Drug, Effect, Message, Neurotransmitter } from "../../messages";

// The most molecules one synapse can show: the receiving neuron has one receptor for each.
const MAX_MOLECULES = 12;

const NEUROTRANSMITTERS: readonly Neurotransmitter[] = [
    "acetylcholine",
    "dopamine",
    "serotonin",
    "norepinephrine",
    "GABA",
    "glutamate",
];
const EFFECTS: readonly Effect[] = ["excitatory", "inhibitory"];
const DRUGS: readonly Drug[] = ["none", "agonist", "antagonist", "reuptake inhibitor"];

/** Finds `value` in `allowed`, ignoring capital letters, or says what the choices are. */
function pick<T extends string>(value: unknown, allowed: readonly T[], name: string): T {
    const found =
        typeof value === "string"
            ? allowed.find((option) => option.toLowerCase() === value.trim().toLowerCase())
            : undefined;
    if (found === undefined) {
        throw new Error(
            `${name} should be one of ${allowed.map((option) => `"${option}"`).join(", ")}, but it was ${JSON.stringify(value) ?? "undefined"}.`
        );
    }
    return found;
}

function wholeNumber(value: unknown, name: string, min: number, max: number): number {
    if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
        throw new Error(`${name} should be a whole number from ${min} to ${max}, but it was ${String(value)}.`);
    }
    return value;
}

const createExports = (sendMessage: (message: Message) => void) => {
    return Promise.resolve({
        /**
         * Shows one message crossing a synapse. `released` molecules leave the
         * sending neuron, `bound` of them fit a receptor on the receiving
         * neuron, and the receiving neuron fires if it is excitatory and at
         * least `threshold` molecules bound. `drug` is optional: "none",
         * "agonist", "antagonist", or "reuptake inhibitor".
         */
        showSynapse: (
            neurotransmitter: string,
            effect: string,
            released: number,
            bound: number,
            threshold: number,
            drug?: string
        ) => {
            const releasedCount = wholeNumber(released, "released", 1, MAX_MOLECULES);
            sendMessage({
                type: "showSynapse",
                neurotransmitter: pick(neurotransmitter, NEUROTRANSMITTERS, "neurotransmitter"),
                effect: pick(effect, EFFECTS, "effect"),
                released: releasedCount,
                bound: wholeNumber(bound, "bound", 0, releasedCount),
                threshold: wholeNumber(threshold, "threshold", 1, MAX_MOLECULES),
                drug: drug === undefined ? "none" : pick(drug, DRUGS, "drug"),
            });
        },
    });
};

export default createExports;