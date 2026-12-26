const timeline = [];

for (let day = 1; day <= 30; day++) {
    const price = priceForDay(day);
    const copies = copiesSold(day, price);

    timeline.push({
        day,
        price,
        copies,
        revenue: price * copies,
        costs: PRINTING_COST * copies
    });
}

showTimeline(timeline, STAMP_DUTY);
