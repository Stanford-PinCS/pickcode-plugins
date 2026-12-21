// Hidden helper. Visits every possible pair of cars and calculates
// each pair's sample mean.
function calculateAllPairMeans(carAges, mean) {
    for (let i = 0; i < carAges.length; i++) {
        for (let j = i + 1; j < carAges.length; j++) {
            let sample = [carAges[i], carAges[j]];
            addSampleMean(sample, mean(sample));
        }
    }
}