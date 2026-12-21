// A monopoly is the only seller in its market. This code finds how much it
// should produce and draws its demand, marginal revenue and marginal cost.
// Change marginalCost, then press Run.

let marginalCost = 20;
let maxQuantity = 15;

// Returns the price buyers will pay when this many units are sold.
function demandPrice(quantity) {
    return 80 - 5 * quantity;
}

// For each quantity from 1 up, find the price and the marginal revenue: the
// extra revenue the last unit brings in.
let prices = [];
let marginalRevenues = [];
let previousRevenue = 0;
for (let quantity = 1; quantity <= maxQuantity; quantity++) {
    let price = demandPrice(quantity);
    let totalRevenue = price * quantity;
    prices.push(price);
    marginalRevenues.push(totalRevenue - previousRevenue);
    previousRevenue = totalRevenue;
}

// Marginal revenue falls as quantity grows. Keep selling while one more unit
// adds at least as much revenue as it costs.
let monopolyQuantity = 0;
for (let i = 0; i < marginalRevenues.length; i++) {
    if (marginalRevenues[i] >= marginalCost) {
        monopolyQuantity = i + 1;
    }
}

showMarket(prices, marginalRevenues, marginalCost, monopolyQuantity);