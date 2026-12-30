// This code checks what f(x) gets close to as x gets close to 2, from both sides.
// Change approach so its x-values close in on c.

// The function to study. At x = 2 it's 0 / 0, so f(2) is undefined.
function f(x) {
    return (x * x - 4) / (x - 2);
}

// Returns a list of x-values that get closer and closer to c.
// side is -1 to come from the left of c, or 1 to come from the right.
function approach(c, side) {
    let xs = [];
    let distance = 1;
    xs.push(c + side * distance);
    return xs;
}

// Graph f near x = 2, and find f at each x-value from your approach function.
drawLimit(f, 2, approach);
