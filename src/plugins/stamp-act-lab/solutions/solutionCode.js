// Reference solution: see languages/BasicJS/starter-code/main.js.
const PRICE = 5, PRINTING_COST = 2, STAMP_DUTY = 1;
const timeline = [];
for (let day = 1; day <= 30; day++) {
  const price = PRICE;
  const copies = Math.max(0, 20 - 2 * price);
  timeline.push({ day, price, copies, revenue: price * copies, costs: PRINTING_COST * copies });
}
showTimeline(timeline, STAMP_DUTY);
