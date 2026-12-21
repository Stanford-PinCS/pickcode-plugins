// A neuron sends a message to the next neuron by releasing neurotransmitter
// molecules across the synapse, the gap between the two neurons. This code
// releases molecules, counts how many fit a receptor on the receiving neuron,
// and shows the message crossing the gap. Change the settings, then press Run.

let neurotransmitter = "serotonin"; 
//"acetylcholine", "dopamine", "serotonin", "norepinephrine", "GABA", or "glutamate"
let effect = "excitatory"; // "excitatory" or "inhibitory"
let drug = "none"; // "none", "agonist", "antagonist", or "reuptake inhibitor"

let released = 12; // how many molecules the sending neuron releases (up to 12)
let threshold = 5; // how many must bind for the receiving neuron to fire

// The chance that one molecule fits a receptor. A drug can change it.
let bindChance = 0.6;
if (drug === "agonist") {
    bindChance = 0.9; // mimics the neurotransmitter and fits the receptors
} else if (drug === "antagonist") {
    bindChance = 0.1; // blocks the receptors
} else if (drug === "reuptake inhibitor") {
    bindChance = 0.85; // keeps molecules in the gap longer
}

// Each molecule that crosses the gap either fits a receptor or it doesn't.
let bound = 0;
for (let i = 0; i < released; i++) {
    if (Math.random() < bindChance) {
        bound = bound + 1;
    }
}

showSynapse(neurotransmitter, effect, released, bound, threshold, drug);