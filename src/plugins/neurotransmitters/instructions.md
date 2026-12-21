# Neural Communication

Your brain has billions of neurons, and none of them touch. So how does a message get from one neuron to the next? You'll watch **neurotransmitters** cross a **synapse**, see which parts of the brain use each one, and find out why some messages make the next neuron fire and others don't. Along the way you'll write a **loop** that counts how many molecules fit a receptor, and **if** statements that change the odds.

Click **Next** to continue.

## How one neuron talks to the next

A neuron sends a message down its **axon** as an **action potential**, a brief electrical charge. When it reaches the end of the axon, the message has to cross the **synapse**, the tiny gap between the sending neuron and the receiving neuron. Here is how it crosses:

1. The action potential reaches the **terminal buttons** at the end of the sending neuron's axon.
2. Little sacs called **vesicles** open and release **neurotransmitters**, chemical messengers, into the synaptic gap.
3. The molecules cross the gap and fit into **receptors** on the receiving neuron, like keys fitting locks. Only a molecule with the right shape fits.
4. The receiving neuron adds up the signals it gets. If the total reaches its **threshold**, it fires an action potential of its own.
5. Molecules that didn't bind are taken back into the sending neuron, a process called **reuptake**, or broken down.

A neurotransmitter can be **excitatory**, making the receiving neuron more likely to fire, or **inhibitory**, making it less likely. Firing is **all-or-none**: the neuron either fires completely or doesn't fire at all. A stronger signal doesn't make a bigger action potential, it just makes the neuron fire more often.

## Six neurotransmitters

Each neurotransmitter is tied to particular jobs and parts of the brain:

- **Acetylcholine** makes muscles contract and helps form memories. The **hippocampus**, which forms new memories, relies on it, and it is lost in Alzheimer's disease.
- **Dopamine** is involved in movement, motivation, and reward. The **basal ganglia** use it to control movement, and too little is linked to Parkinson's disease. The **nucleus accumbens** is part of the reward pathway.
- **Serotonin** affects mood, sleep, and appetite. Most of it is made in the **raphe nuclei** in the brainstem, and low levels are linked to depression.
- **Norepinephrine** raises alertness and arousal. It is made in the **locus coeruleus** in the brainstem.
- **GABA** is the brain's main inhibitory neurotransmitter. It calms neural activity throughout the brain.
- **Glutamate** is the main excitatory neurotransmitter, found throughout the brain, and it is key to learning and memory.

Many of these, like dopamine and serotonin, can excite or inhibit depending on which receptor they bind. In this lesson you choose the effect.

## Drugs and the synapse

Drugs change how a message crosses the gap:

- An **agonist** mimics a neurotransmitter and fits its receptors, so it strengthens the message.
- An **antagonist** blocks the receptors, so the real neurotransmitter can't bind.
- A **reuptake inhibitor** stops molecules from being taken back up, so they stay in the gap longer and can bind again. Many antidepressants work this way on serotonin.

## The code

Here are your settings:

```js
let neurotransmitter = "glutamate";
let effect = "excitatory";
let drug = "none";
let released = 12;
let threshold = 5;
```

Each one is a **variable**, a named value you can change. `released` is how many molecules leave the sending neuron, and `threshold` is how many must bind for the receiving neuron to fire.

An **if / else if** chain sets `bindChance`, the chance that one molecule fits a receptor. A drug changes it:

```js
let bindChance = 0.6;
if (drug === "agonist") {
    bindChance = 0.9;
} else if (drug === "antagonist") {
    bindChance = 0.1;
}
```

Then a **for loop** goes through each molecule. `Math.random()` gives a random number from 0 up to 1, so `Math.random() < bindChance` is true that fraction of the time. Each time it's true, `bound` goes up by one:

```js
let bound = 0;
for (let i = 0; i < released; i++) {
    if (Math.random() < bindChance) {
        bound = bound + 1;
    }
}
```

Last, `showSynapse(neurotransmitter, effect, released, bound, threshold, drug)` shows what happened.

## Run it

Press the **Run** button.

The brain at the top left lights up in the parts that use the neurotransmitter. A dashed line zooms in from there to the synapse below. On the left of the synapse, the sending neuron's vesicles slide to its edge and release molecules. They cross the gap, and the ones that fit land in teal receptors on the receiving neuron. The molecules that don't fit drift for a moment, then get pulled back in by the sending neuron's reuptake pumps.

The graph on the right shows the receiving neuron's **membrane potential**, its electrical charge, in millivolts. It rests at −70. Each molecule that binds nudges it up by 3. The dashed amber line is the threshold. If the trace reaches it, the neuron fires, and a spike shoots up to +40 and falls back to rest.

Your code uses random numbers, so each run is a little different. You can also **hover** over any part of the brain to see what it does, and press **Replay** to watch again without rerunning.

The bottom row shows **Released**, **Bound**, **Needed**, and the **Result**.

## Step 1: Watch a message get through

**Look for:** about 7 of the 12 molecules fit a receptor, and almost every run has at least 5, so the receiving neuron **fires** (this happens about 94% of the time). Glutamate lights up the whole brain, because it is found everywhere.

## Step 2: Switch to a calming neurotransmitter

Change the neurotransmitter and the effect:

```js
let neurotransmitter = "GABA";
let effect = "inhibitory";
```

Run it again.

**Look for:** the potential **drops** below −70 and the neuron never fires, no matter how many molecules bind. An inhibitory neurotransmitter pushes the receiving neuron away from its threshold.

## Step 3: See where dopamine acts

Set the neurotransmitter back to excitatory and choose dopamine:

```js
let neurotransmitter = "dopamine";
let effect = "excitatory";
```

Run it again, then hover over the lit parts.

**Look for:** only the **basal ganglia** and the **nucleus accumbens** light up. They handle movement and reward. Try `"serotonin"` and `"norepinephrine"` too, and watch the brainstem light up in a different spot for each.

## Step 4: Block the receptors

Add a drug that blocks receptors:

```js
let drug = "antagonist";
```

Run it again.

**Look for:** dark blockers cover the receptors, and only about 1 of the 12 molecules gets in. The receiving neuron almost never reaches threshold, so there is no message. Now try `"agonist"` and `"reuptake inhibitor"`: more molecules bind, and with the reuptake inhibitor, the unbound ones **stay** in the gap instead of being pulled back.

## Step 5: Raise the threshold

Set the drug back to `"none"`, and raise the threshold:

```js
let threshold = 10;
```

Run it a few times.

**Look for:** now the neuron fires only on some runs, since 10 of 12 molecules need to bind. Every time it fires, the spike is the same size. That is the **all-or-none** principle.

## Check your understanding

<Question>
What happens to neurotransmitter molecules that don't bind to a receptor?
- [ ] They stay in the gap forever
- [x] The sending neuron takes them back up (reuptake), or they are broken down
- [ ] They travel down the receiving neuron's axon
> Reuptake clears the synapse so the message ends. A reuptake inhibitor blocks this, which is why the molecules stayed in the gap in Step 4.
</Question>

<Question>
Why didn't the receiving neuron fire when the neurotransmitter was GABA?
- [ ] GABA molecules can't cross the synaptic gap
- [x] GABA is inhibitory, so it pushes the neuron away from its threshold
- [ ] The molecules were too big to fit the receptors
> Inhibitory neurotransmitters make the receiving neuron less likely to fire. The potential dropped below resting instead of rising toward threshold.
</Question>

<Question>
Every time the neuron fired, the spike was the same size. Which principle is this?
- [ ] Reuptake
- [x] The all-or-none principle
- [ ] Agonist action
> A neuron either fires completely or not at all. A stronger signal makes it fire more often, not with a bigger spike.
</Question>

## Wrap up

You watched a message cross a synapse: vesicles released neurotransmitters, the molecules fit receptors like keys in locks, and the receiving neuron added up the signals and fired when it reached threshold. You saw which brain parts use each neurotransmitter, and how an antagonist, an agonist, and a reuptake inhibitor each change the message.

On the code side, you used variables for your settings, `if` / `else if` to set the odds, and a loop with `Math.random()` to count how many molecules bound.