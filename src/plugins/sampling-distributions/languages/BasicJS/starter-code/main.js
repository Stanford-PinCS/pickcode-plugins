// A family has owned five cars for these many years.
let carAges = [2, 4, 8, 10, 12];

// Returns the mean of a list of numbers.
function mean(values) {
    let total = 0;
    for (let i = 0; i < values.length; i++) {
        total += values[i];
    }
    return total / values.length;
}

// Draw the five cars on the top number line.
showAges(carAges);

// Calculate and display every possible pair.
calculateAllPairMeans(carAges, mean);