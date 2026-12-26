// Colonial Printing Company: a 30-day classroom simulation.
// Change the values or functions, then click Run.

const PRICE = 5;           // pence per paper
const PRINTING_COST = 2;   // pence per paper
const STAMP_DUTY = 1;      // pence per paper, charged on the "After Stamp Act" tab

function priceForDay(day) {
    // Try charging a different price on later days.
    return PRICE;
}

function copiesSold(day, price) {
    // At 5d, 10 customers buy; at 6d, 8 customers buy.
    return Math.max(0, 20 - 2 * price);
}