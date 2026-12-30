// This code checks what f(x) gets close to as x gets close to 2, from both sides.
// Change approach so its x-values close in on c.

// The function to study. It follows one rule to the left of 2 and another from 2 on.
function f(x) {
    if (x < 2) {
        return x + 1;
    } else {
        return 7 - x;
    }
}

// Returns a list of x-values that get closer and closer to c.
// side is -1 to come from the left of c, or 1 to come from the right.
function approach(c, side) {
    let xs = [];
    let distance = 1;
    for (let i = 0; i < 6; i++) {
        xs.push(c + side * distance);
        distance = distance / 10;
    }
    return xs;
}

// Graph f near x = 2, and find f at each x-value from your approach function.
drawLimit(f, 2, approach);
