# Monopoly and Oligopoly

One firm is the only seller of a product. How much should it sell, and what price does it charge? You'll use **marginal revenue** and **marginal cost** to find a **monopoly's** profit-maximizing output, then see the **deadweight loss** it causes. Then a second firm joins the market, and the two **collude** to act like one monopoly. You'll see why each firm is tempted to cheat. Along the way you'll write **loops** that build a list of prices and marginal revenues.

Click **Next** to continue.

## A firm with no competitors

A **monopoly** is the only seller in its market, and other firms can't enter. Because it is the only seller, it faces the whole market's **demand curve**. To sell more, it has to lower its price, and it lowers the price on **every** unit it sells, not just the last one.

That makes **marginal revenue** (MR), the extra revenue from one more unit, smaller than the price. Selling the 4th unit means lowering the price for all four. A monopoly keeps selling while one more unit adds at least as much revenue as it costs:

> produce where MR = MC, and charge the price on the demand curve at that quantity

In this lesson, **marginal cost** (MC) is the same for every unit, and there are no fixed costs. That means MC is also the average cost of a unit, so:

> profit = (price − MC) × quantity

A market with many competing firms would push the price down to MC. The units the monopoly doesn't sell, between its quantity and that competitive quantity, are worth more to buyers than they cost to make. That lost value is the **deadweight loss**.

## Building the market with loops

Here is your code:

```js
let marginalCost = 20;
let maxQuantity = 15;

function demandPrice(quantity) {
    return 80 - 5 * quantity;
}
```

`demandPrice` is a **function**. It takes a quantity and **returns** the price buyers will pay for it. At 1 unit the price is $75, and each extra unit lowers it by $5.

A **for loop** goes through the quantities 1 to 15. For each one it finds the price and the total revenue (price × quantity). The marginal revenue is how much total revenue changed from the previous quantity:

```js
for (let quantity = 1; quantity <= maxQuantity; quantity++) {
    let price = demandPrice(quantity);
    let totalRevenue = price * quantity;
    prices.push(price);
    marginalRevenues.push(totalRevenue - previousRevenue);
    previousRevenue = totalRevenue;
}
```

`push` adds a number to the end of a list. A second loop walks the marginal revenues and remembers the last quantity where marginal revenue is still at least `marginalCost`. Marginal revenue only falls, so that is the monopoly's output.

Finally, `showMarket(prices, marginalRevenues, marginalCost, monopolyQuantity)` draws everything.

## Run it

Press the **Run** button.

The chart has quantity along the bottom and price and cost up the side. A dark line is **Demand**, sloping down. A gray line below it is **MR**, which falls twice as fast. A flat amber line is **MC**, at $20. Then a pink box rises from the MC line up to the price: that's the monopoly's **Profit**. A purple triangle fades in to the right of the box, labeled **DWL**, for deadweight loss.

The bottom row shows **Quantity**, **Price**, **Profit**, and **Deadweight Loss**.

## Step 1: Read the monopoly's choice

**Look for:** the output is 6 units. The MR line crosses the MC line right above 6 on the quantity axis. The price is $50, read up from 6 to the demand curve, and that is higher than the $20 marginal cost. **Profit** is ($50 − $20) × 6 = $180.

**Deadweight Loss** is $90. A competitive market would sell 12 units, where demand meets MC. The triangle's base is the 6 units the monopoly leaves unsold, and its height is the $30 gap between price and MC.

## Step 2: Raise the marginal cost

Change `marginalCost` from `20` to `40`:

```js
let marginalCost = 40;
```

Run it again.

**Look for:** the MC line rises and the MR line now crosses it earlier. The monopoly sells **4** units and charges **$60**. **Profit** falls to $80, and **Deadweight Loss** falls to $40. A costlier product makes a smaller market, but the price is still above MC.

Change `marginalCost` back to `20` before the next step.

## Step 3: Let a second firm in

Now suppose the monopoly's market has two firms, an **oligopoly**: a market with a few large firms, where each firm's choice affects the others. The two firms **collude**: they agree to produce the monopoly output together and split it evenly. A group of firms that colludes like this is a **cartel**.

Add this code at the bottom:

```js
// Each firm's profit: the price at everyone's combined output, minus marginal
// cost, times the firm's own output.
function firmProfit(firmOutput, totalOutput) {
    return (demandPrice(totalOutput) - marginalCost) * firmOutput;
}

let outputs = [monopolyQuantity / 2, monopolyQuantity / 2];
let totalOutput = outputs[0] + outputs[1];
let profits = [];
for (let i = 0; i < outputs.length; i++) {
    profits.push(firmProfit(outputs[i], totalOutput));
}
showFirms(outputs, profits);
```

Run it again.

**Look for:** the single profit box splits in two, one pink and one teal, side by side. Each firm makes **$90**, half of the monopoly's $180. The price and the **Deadweight Loss** are the same as before: two firms that collude behave like one monopoly.

## Step 4: One firm cheats

The cartel earns $90 for each firm, but each firm can do better by breaking the deal. Change the first firm's output to one more than its share:

```js
let outputs = [monopolyQuantity / 2 + 1, monopolyQuantity / 2];
```

Run it again.

**Look for:** the firms together sell 7 units, so the price slips from $50 to $45. Firm 1's box is wider, and its profit rises to **$100**. Firm 2 kept its share, but its profit drops to **$75**. The cheater gains and the honest firm loses. The **Deadweight Loss** falls to $62.5, because more units are sold.

## Step 5: Both firms cheat

The other firm can cheat too. Change both outputs:

```js
let outputs = [monopolyQuantity / 2 + 1, monopolyQuantity / 2 + 1];
```

Run it again.

**Look for:** the firms together sell 8 units and the price falls to $40. Each firm makes **$80**, less than the $90 each earned by keeping the deal. **Deadweight Loss** falls again, to $40. Each firm's output was a better choice no matter what the other firm did, yet both ended up worse off. That is the same trap as the **prisoner's dilemma**, and the outcome where both cheat is a **Nash equilibrium**: neither firm gains by changing its output alone.

## Check your understanding

<Question>
Why is a monopoly's marginal revenue lower than its price?
- [ ] Its marginal cost is higher than the price
- [x] To sell one more unit it must lower the price on all the units it sells, not just the last one
- [ ] Buyers pay less for each unit after the first
> The extra unit brings in its price, but cutting the price on the earlier units loses revenue. The net gain is less than the price.
</Question>

<Question>
Each firm in the cartel earned $90. When both cheated, each earned $80. Why did they cheat anyway?
- [ ] Cheating always raises the total profit of the cartel
- [x] Whatever the other firm did, a firm earned more by producing extra, so cheating looked best to each one
- [ ] The firms didn't know the price would fall
> If the other firm kept its share, cheating gave $100 instead of $90. If the other firm cheated, cheating gave $80 instead of $75.
</Question>

<Question>
What happened to the deadweight loss as the firms went from colluding, to one cheating, to both cheating?
- [ ] It grew, because the firms earned less profit
- [x] It shrank, because more units were sold and the price moved toward marginal cost
- [ ] It stayed the same, because demand didn't change
> It went from $90 to $62.5 to $40. The closer the output gets to the competitive 12 units, the smaller the lost value.
</Question>

## Wrap up

You found a monopoly's output where MR = MC, charged the price on the demand curve, and saw its profit and deadweight loss. Then two firms colluded to share the monopoly's output, and each was tempted to produce extra. When both did, the price fell, each earned less, and the deadweight loss shrank. Cartels tend to be unstable for this reason.

On the code side, you used loops to build lists, a function to return a price, and a second function that takes two inputs.