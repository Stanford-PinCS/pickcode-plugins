# Memory Model

You hear and see thousands of things a day, but you only remember a few. You'll send ten words through a model of memory and watch which ones are kept and which ones disappear. Along the way you'll change **variables**, read **if statements**, and add your own rules to a **loop**.

Click **Next** to continue.

## How memory works

The **Atkinson-Shiffrin model** has three stages. **Sensory memory** holds what you just saw or heard for about a second or a few seconds. **Short-term memory** holds a small amount, about 7 items, for roughly 20 to 30 seconds. **Long-term memory** can hold information for years.

Two actions move information along. **Attention** moves it from sensory memory to short-term memory. **Rehearsal**, or repeating it, helps move it into long-term memory.

Short-term memory has a **limit**. When it is full, a new item can only get in if an older one leaves. This limit is the most important idea in the model, so keep an eye on it.

## Reading the code

Your code starts with the list of words and three numbers:

<JavaScript>

```js
const capacity = 3; // kept small so words get pushed out (real capacity is about 7)
const attentionChance = 0.4; // chance a word gets noticed
const rehearsalChance = 0.2; // chance a rehearsed word is stored
```

</JavaScript>

A chance of `0` means never, and `1` means every time. The loop takes one word at a time. First the word lands in sensory memory. If it is noticed, it joins short-term memory. Then the **oldest** word in short-term memory may be stored in long-term memory.

Some setup code is hidden so you can focus on the loop. It creates the three memory lists, defines `saveStep()`, and replays the whole run on the right when your code finishes.

## Step 1: Run it

Press the **Run** button. Then run it two more times.

**Look for:** words move between the three memory boxes while the graph tracks short-term load, stored words, and forgotten words. Each run can turn out differently, because attention and rehearsal are left to chance.

## Step 2: Pay no attention

Change the `attentionChance` line to:

<JavaScript>

```js
const attentionChance = 0;
```

</JavaScript>

Run it again.

**Look for:** every word appears in sensory memory and then fades. Nothing is stored, and all 10 words are forgotten.

## Step 3: Hit the limit

Change these two lines to:

<JavaScript>

```js
const attentionChance = 1;
const rehearsalChance = 0;
```

</JavaScript>

Before you run it, predict which 3 words will be in short-term memory at the end. Then run it.

**Look for:** the Short-term box fills up and is marked **FULL**. From the fourth word on, every new word **pushes out the oldest one**, and the caption under the boxes names both words. On the graph, the short-term line climbs to the dashed capacity line and stays there. At the end the box holds **candle**, **mirror**, and **ocean**. The other 7 are forgotten.

## Step 4: Read the limit

The pushing out happens in this `if` statement in your loop:

<JavaScript>

```js
if (shortTerm.length > capacity) {
  shortTerm.shift(); // the oldest item gets pushed out
}
```

</JavaScript>

Read it out loud: **if** short-term memory holds more items than its capacity, **then** remove the oldest one. The condition is `true` only when memory is over the limit, so the code inside runs only on those steps.

**Look for:** in your last run, count the steps where the caption said a word was pushed out. That number is how many times this `if` was `true`.

## Step 5: Make short-term memory bigger

Change the `capacity` line to:

<JavaScript>

```js
const capacity = 7;
```

</JavaScript>

Run it again.

**Look for:** short-term memory holds 7 words, so only 3 are pushed out. The limit is higher, but it is still there. Long-term memory is still empty, because more space is not the same as lasting memory.

## Step 6: Rehearse every time

Change the `rehearsalChance` line to:

<JavaScript>

```js
const rehearsalChance = 1;
```

</JavaScript>

Run it again.

**Look for:** **apple**, **river**, **chair**, and **lamp** are stored. Only the oldest word is rehearsed, so a newer word has to wait until the words ahead of it are pushed out.

## Step 7: Back to real life

Change the three lines back:

<JavaScript>

```js
const capacity = 3;
const attentionChance = 0.4;
const rehearsalChance = 0.2;
```

</JavaScript>

Before you run it, write down how many words you think will be stored. Then run it three times.

**Look for:** the results change from run to run. Compare them with your prediction.

## Step 8: First, middle, and last

When you hear a long list, you tend to remember the first and last items better than the middle ones. Set the numbers like this:

<JavaScript>

```js
const capacity = 3;
const attentionChance = 1;
const rehearsalChance = 0.4;
```

</JavaScript>

Run it five times. When a run ends, the caption reports how many words you remember from the **first**, **middle**, and **last** part of the list.

**Look for:** the last words are almost always remembered, because they are still sitting in short-term memory when the list ends. The middle words are remembered least, because they were pushed out before rehearsal could store them. The first word does a little better than the ones after it, because it stays at the front of short-term memory for a few steps and gets extra chances to be rehearsed. Real memory shows an even stronger first-item effect than this simple model.

## Step 9: A full memory is harder to use

Here is a rule tied to the capacity limit. Find the line `const oldest = shortTerm[0];` and add this right under it:

<JavaScript>

```js
let chance = rehearsalChance;
if (shortTerm.length >= capacity) {
  chance = rehearsalChance / 2; // a full short-term memory makes rehearsal harder
}
```

</JavaScript>

Then, in the `if` below it, change `Math.random() < rehearsalChance` to `Math.random() < chance`. Set `rehearsalChance` to `0.6`, and run it five times.

**Look for:** `>=` is true when memory is full, not only when it is over the limit. Only the early words get the full 0.6 chance, while there is still room. Once memory is full, every rehearsal is half as likely. Try `chance = 0` inside the `if` to see what happens when a full memory blocks rehearsal completely.

## Step 10: Add meaning

Thinking about what a word **means to you** is deeper processing, and it leads to stronger memories. Add these lines under `rehearsalChance`:

<JavaScript>

```js
const meaningfulWords = ["piano", "ocean", "tiger"];
const meaningfulChance = 1;
```

</JavaScript>

Then add this right after the `if` from Step 9 that sets `chance`:

<JavaScript>

```js
if (meaningfulWords.includes(oldest)) {
  chance = meaningfulChance;
}
```

</JavaScript>

Now set `attentionChance` to `1` and `rehearsalChance` to `0`, and run it.

**Look for:** only **piano** and **tiger** are stored. **Ocean** is meaningful too, but it arrives last and never becomes the oldest word.

## Step 11: Get distracted

Add this inside the loop, just before its closing `}`:

<JavaScript>

```js
if (word === "tiger") {
  shortTerm = []; // a loud noise interrupts you
  saveStep();
}
```

</JavaScript>

Run it again.

**Look for:** short-term memory empties after **tiger**. This time nothing is stored, because **piano** and **tiger** were lost before they could be rehearsed.

## Step 12: Choose what matters to you

Replace the words in `meaningfulWords` with three other words from the `words` list. Change `meaningfulChance` to `0.8`, `attentionChance` to `0.4`, and `rehearsalChance` to `0.2`. Delete the distraction you added in Step 11.

Run it five times.

**Look for:** whether your words are stored more often than the others. Remember that they still have to be noticed first.

## Step 13: Use your own list

Replace the ten words in `words` with ten words from something you are studying. Use each word only once. Update `meaningfulWords` to match.

Run it again.

**Look for:** which of your words were stored, and where the others were lost.

## Step 14: Run your own experiment

Pick **one** number: `capacity` (from 1 to 10), `attentionChance`, or `rehearsalChance`. Write down a prediction. Run a low value five times, then a high value five times, keeping everything else the same.

**Look for:** whether your results support your prediction. Changing only one thing tells you what caused the difference.

## Check your understanding

<Question>
What moves information from sensory memory to short-term memory?
- [ ] Rehearsal
- [x] Attention
- [ ] Forgetting
> Information you don't pay attention to fades from sensory memory.
</Question>

<Question>
Short-term memory is full and a new word is noticed. What happens in this program?
- [ ] The new word is ignored
- [x] The oldest word is pushed out
- [ ] Every word moves to long-term memory
> `shortTerm.shift()` removes the oldest item. Real forgetting is less orderly than this.
</Question>

<Question>
What does the condition `shortTerm.length >= capacity` check?
- [ ] Whether a word is meaningful
- [x] Whether short-term memory is full
- [ ] Whether long-term memory is empty
> The condition is true when short-term memory has reached its limit.
</Question>

<Question>
When a long list ends, why are the last words usually still remembered?
- [ ] They were rehearsed the most
- [x] They are still in short-term memory
- [ ] They are always meaningful
> The last items have not had time to be pushed out, so they are still held when the list ends.
</Question>

<Question>
Why do meaningful words have a better chance of being stored?
- [x] They are processed more deeply
- [ ] They are shorter
- [ ] They make short-term memory bigger
> Connecting information to meaning leads to stronger memories than shallow processing.
</Question>

## Wrap up

You sent words through **sensory**, **short-term**, and **long-term** memory. You saw that attention gets information in, a limited space pushes older items out, and rehearsal and meaning help information stay. You also saw why the end of a long list is easy to remember and the middle is not.

This is a simplified model. Real memory doesn't follow a fixed chance, and psychologists also use the **working memory model** to explain how you actively use information. Next, look into retrieval: why can you recognize something you couldn't recall?