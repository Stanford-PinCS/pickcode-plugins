# Sampling Distribution of the Mean

A family has owned five cars for 2, 4, 8, 10, and 12 years. If you pick two of the cars and average their ages, what do you get? Now do that for **every possible pair** and drop each mean onto a number line. You'll write **nested loops** that visit every pair once, then change them to take samples of three cars and watch the spread shrink.

Click **Next** to continue.

## Samples and their means

The five cars are the whole **population**. Their mean age is

> (2 + 4 + 8 + 10 + 12) ÷ 5 = 7.2 years

A **sample** is some of the cars, picked from the population. A sample's own mean is its **sample mean**. Different samples give different sample means: the pair 2 and 4 has a mean of 3, but the pair 10 and 12 has a mean of 11.

If you find the sample mean for every possible sample of the same size, the list of all those means is the **sampling distribution** of the sample mean. Its shape, center, and spread tell you how far a sample mean can land from the population mean.

## Visiting every pair with nested loops

A **list** holds the five ages. Each one has a position, starting at 0:

```js
let carAges = [2, 4, 8, 10, 12];
```

A **for loop** repeats code, and a loop inside a loop is a **nested loop**. The outer loop picks the first car. The inner loop picks the second car from the cars that come after it:

```js
for (let i = 0; i < carAges.length; i++) {
    for (let j = i + 1; j < carAges.length; j++) {
        let sample = [carAges[i], carAges[j]];
        addSampleMean(sample, mean(sample));
    }
}
```

Starting `j` at `i + 1` matters. It keeps a car from being paired with itself, and it keeps the pair (2, 4) from also counting as (4, 2). With five cars there are 10 different pairs.

`mean` is a **function** that adds up a list and divides by how many numbers it has. `addSampleMean(sample, mean(sample))` sends the sample and its mean to the number line. `showAges(carAges)` draws the cars first.

## Run it

Press the **Run** button.

The five cars appear as pink dots on a number line near the top. For each pair, the two cars light up with a teal ring. The pair's mean appears as a teal dot on the top line, then drops down to the number line at the bottom. The dashed amber line marks the mean of the cars, 7.2.

The bottom row shows **Samples** (how many have landed so far), **Mean of Ages**, **Mean of Means**, **SD of Ages**, and **SD of Means**. "SD" is the standard deviation, a measure of spread.

## Step 1: Read the finished picture

When all 10 samples have landed, look at the bottom number line.

**Look for:** two dots stacked at 6 and two stacked at 7, because different pairs can have the same mean. The dots are piled toward the middle, and the lowest is 3 and the highest is 11. **Mean of Means** is 7.2, exactly the same as **Mean of Ages**. **SD of Means** is about 2.27, smaller than **SD of Ages**, about 3.71.

## Step 2: Add a sixth car

Add a car that is 14 years old to the list:

```js
let carAges = [2, 4, 8, 10, 12, 14];
```

Run it again.

**Look for:** 15 samples now, since six cars make 15 different pairs. The dashed line moves to about 8.33, and **Mean of Means** moves to match it. A different population gives a different sampling distribution, but the means still center on the population mean.

Change the list back to five cars before the next step.

## Step 3: Take samples of three cars

A sample can be any size. Replace the nested loops with three loops, so each sample has three cars:

```js
for (let i = 0; i < carAges.length; i++) {
    for (let j = i + 1; j < carAges.length; j++) {
        for (let k = j + 1; k < carAges.length; k++) {
            let sample = [carAges[i], carAges[j], carAges[k]];
            addSampleMean(sample, mean(sample));
        }
    }
}
```

Run it again.

**Look for:** 10 samples again, but the dots now sit closer together. They run from about 4.67 to 10, instead of 3 to 11. **Mean of Means** is still 7.2, but **SD of Means** drops from about 2.27 to about 1.51. Each sample mean averages more cars, so one very old or very new car pulls it around less.

## Check your understanding

<Question>
Why is the mean of all the sample means the same as the mean of the car ages?
- [ ] The loops are written to make them match
- [x] Every car appears in the same number of samples, so on average each car counts equally
- [ ] The oldest and newest cars cancel each other out
> Each car is in 4 of the 10 pairs. No car counts more than another, so the sample means balance around the population mean.
</Question>

<Question>
What happened to the spread of the sample means when each sample went from 2 cars to 3 cars?
- [ ] It got bigger, because each sample has more cars in it
- [x] It got smaller, because averaging more cars makes a sample mean vary less
- [ ] It stayed the same, because the population didn't change
> The population and its mean stayed the same. But a sample mean based on more cars is less likely to land far from the population mean, so the dots bunched closer together.
</Question>

## Wrap up

You listed every possible sample of two cars, found each sample's mean, and plotted the means on a number line. That is the **sampling distribution** of the sample mean. It centered on the population mean, and it was less spread out than the cars themselves. When you took samples of three cars, it was less spread out still.

On the code side, you used nested loops to visit every pair once, and you reused one `mean` function for samples of any size.

This pattern, bigger samples giving means that cluster tighter around the true mean, is a big reason surveys and experiments use large samples.