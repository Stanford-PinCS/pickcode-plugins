export type Neurotransmitter =
    | "acetylcholine"
    | "dopamine"
    | "serotonin"
    | "norepinephrine"
    | "GABA"
    | "glutamate";

export type Effect = "excitatory" | "inhibitory";

export type Drug = "none" | "agonist" | "antagonist" | "reuptake inhibitor";

export type Message =
    // One message crossing one synapse: how many molecules the sending neuron released, how many fit a receptor, and how many fits the receiving neuron needs to fire.
    {
        type: "showSynapse";
        neurotransmitter: Neurotransmitter;
        effect: Effect;
        released: number;
        bound: number;
        threshold: number;
        drug: Drug;
    };