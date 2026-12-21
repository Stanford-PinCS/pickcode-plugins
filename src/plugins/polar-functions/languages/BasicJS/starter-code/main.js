// This code graphs a polar function: r depends on the angle theta.
// Change the function r, then press Run.

// The polar function. It gives the distance r for each angle theta (in radians).
function r(theta) {
    return 2 + 2 * Math.cos(theta); // a cardioid (heart shape)
}

let thetaStart = 0;
let thetaEnd = 2 * Math.PI;
let numPoints = 200;

let thetas = [];
let rs = [];
let xs = [];
let ys = [];

for (let i = 0; i <= numPoints; i++) {
    let theta = thetaStart + i * (thetaEnd - thetaStart) / numPoints;
    let radius = r(theta);

    thetas.push(theta);
    rs.push(radius);

    // Convert the polar point (radius, theta) to x and y.
    xs.push(radius * Math.cos(theta));
    ys.push(radius * Math.sin(theta));
}

showPolar(thetas, rs, xs, ys);