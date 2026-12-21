# Externalities

A factory makes a product and also pollutes the air near a town. The people buying and selling don't pay for that harm, so the market makes more than is best for everyone. You'll measure how much too much, and fix it with a tax. Along the way you'll change **variables**, use them in **formulas**, and pass an extra **argument** to a function.

Click **Next** to continue.

## What is an externality?

An **externality** is a cost or benefit that lands on someone outside the sale. Pollution is a **negative externality**. A vaccine is a **positive externality**, because it also protects people who didn't get the shot.

**Demand** shows what buyers are willing to pay. **Supply** shows what it costs sellers to make each unit, called **marginal private cost**. Adding the harm to others gives **marginal social cost**:

> marginal social cost = marginal private cost + external cost

## Reading the code

Each line on the graph follows this rule:

> price = intercept + slope × quantity

Your code starts with these numbers:

<JavaScript>

```js
const demandIntercept = 100;
const demandSlope = -2; // demand slopes down
const supplyIntercept = 10;
const supplySlope = 1; // supply slopes up
const externalCost = 30; // harm to others from each unit
```

</JavaScript>

`marketQuantity` is where demand meets supply. `socialQuantity` is where demand meets supply plus `externalCost`. The last part, `showExternality(...)`, sends your numbers to the graph.

## Step 1: Run it

Press the **Run** button.

**Look for:** the market quantity is **30** and the best quantity for society is **20**. The market makes 10 units too many.

## Step 2: Measure the loss

The shaded triangle is **deadweight loss**: the value society loses by making the wrong amount. Work out its area yourself:

> ½ × (30 − 20) × 30 = 150

**Look for:** the triangle's width runs from quantity 20 to 30. Its height at quantity 30 is the external cost.

## Step 3: Make the harm bigger

Predict what happens to the triangle. Then change the `externalCost` line to:

<JavaScript>

```js
const externalCost = 60;
```

</JavaScript>

Run it again.

**Look for:** the market quantity stays at **30**, but the best quantity drops to **10**. Deadweight loss grows from 150 to **600**. Doubling the harm made the loss four times as big.

## Step 4: Add a tax

Change `externalCost` back to `30`. Then add it as a sixth value in `showExternality`:

<JavaScript>

```js
showExternality(
  [demandIntercept, demandSlope],
  [supplyIntercept, supplySlope],
  externalCost,
  marketQuantity,
  socialQuantity,
  externalCost,
);
```

</JavaScript>

Run it again.

**Look for:** the tax line meets demand at quantity **20**, the best quantity. A tax equal to the harm is called a **Pigouvian tax**.

## Step 5: Tax too little

Change only the sixth value, the last one in `showExternality`, to `15`. Run it again.

**Look for:** the quantity with the tax is **25**. This is better than 30, but still more than society wants.

## Step 6: Tax too much

Change the sixth value to `60`. Run it again.

**Look for:** the quantity with the tax is **10**. Now too little is made. A bigger tax is not always better.

## Step 7: Help others instead

Delete the sixth value and the comma before it. Then change the `externalCost` line to:

<JavaScript>

```js
const externalCost = -30; // a benefit to others
```

</JavaScript>

Run it again.

**Look for:** the best quantity is **40**, which is more than the market's **30**. The market now makes too little.

## Step 8: Add a subsidy

Add `externalCost` as the sixth value again. Because it is negative, it works as a **subsidy**.

Run it again.

**Look for:** the subsidy moves the quantity to **40**, matching what society wants.

## Step 9: Change how buyers react

Delete the sixth value. Set `externalCost` back to `30`, and change the `demandSlope` line to:

<JavaScript>

```js
const demandSlope = -4;
```

</JavaScript>

Run it again.

**Look for:** the market quantity is **18** and the best quantity is **12**. With a steeper demand line, the same harm causes a smaller gap. Deadweight loss is **90**.

## Step 10: Make a mistake on purpose

Change `demandSlope` back to `-2`. Then replace the whole `marketQuantity` formula with:

<JavaScript>

```js
const marketQuantity = 25;
```

</JavaScript>

Run it again.

**Look for:** a hint tells you to check `marketQuantity`, because demand and supply don't meet at 25. Put the formula back and run it again:

<JavaScript>

```js
const marketQuantity =
  (demandIntercept - supplyIntercept) / (supplySlope - demandSlope);
```

</JavaScript>

## Step 11: Build your own market

Pick a product with an externality, such as loud concerts or planting trees. Choose your own `externalCost`, using a positive number for harm and a negative number for a benefit. Predict both quantities, then run it. Next, add the tax or subsidy that fixes it.

**Look for:** whether your sixth value moves the quantity to the best quantity for society.

## Check your understanding

<Question>
Why does a market with pollution make too much?
- [x] Buyers and sellers don't pay the harm to others
- [ ] Sellers don't know how to count their products
- [ ] Demand slopes upward
> The harm is left out of the price, so the market ignores it.
</Question>

<Question>
What tax per unit leads to the best quantity here?
- [x] One equal to the external cost
- [ ] The biggest tax possible
- [ ] One equal to the demand intercept
> A smaller tax leaves too much production, and a bigger one leaves too little.
</Question>

<Question>
What can fix a positive externality?
- [ ] A tax
- [x] A subsidy
- [ ] Nothing, because it is already efficient
> The market makes too little, and a subsidy encourages more.
</Question>

## Wrap up

You found the **market quantity** and the **best quantity for society**, measured the **deadweight loss**, and fixed the gap with a **tax** or a **subsidy**.

In real life, the external cost is hard to measure, so governments have to estimate it. Next, look at other tools, such as pollution permits and rules that limit how much can be released.
