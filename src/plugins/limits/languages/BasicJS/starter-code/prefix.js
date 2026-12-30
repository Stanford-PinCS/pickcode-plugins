// Hidden helper. Asks the student's approach function for x-values on each side of c, finds the student's f at each one and along the curve, and sends it all to the graph on the right.
function drawLimit(f, c, approach) {
    const SPAN = 3; // how far the graph reaches on each side of c
    const SAMPLES = 150; // curve points on each side
    const NEAR = 1e-6; // the curve stops this far from c, so f(c) is never part of it

    if (typeof f !== "function") {
        throw new Error("drawLimit needs your function f as its first input.");
    }
    if (typeof c !== "number" || !Number.isFinite(c)) {
        throw new Error(`drawLimit needs the x-value to approach as its second input, but it got ${String(c)}.`);
    }
    if (typeof approach !== "function") {
        throw new Error("drawLimit needs your approach function as its third input.");
    }

    // f at x, or null where f isn't defined (0 / 0, for example, is NaN).
    const heightAt = (x) => {
        const y = f(x);
        if (y === undefined) {
            throw new Error(`f returned undefined for x = ${x}. Make sure every path through f ends with a return line.`);
        }
        if (typeof y !== "number") {
            throw new Error(`f should return a number, but for x = ${x} it returned ${typeof y === "string" ? JSON.stringify(y) : String(y)}.`);
        }
        return Number.isFinite(y) ? y : null;
    };

    const approachFrom = (side) => {
        const call = `approach(${c}, ${side})`;
        const xs = approach(c, side);
        if (xs === undefined) {
            throw new Error("approach returned undefined. Make sure it ends with return xs.");
        }
        if (!Array.isArray(xs)) {
            throw new Error(`approach should return a list of x-values, but ${call} returned ${String(xs)}.`);
        }
        if (xs.length < 1 || xs.length > 50) {
            throw new Error(`approach should return from 1 to 50 x-values, but ${call} returned ${xs.length}.`);
        }
        for (const x of xs) {
            if (typeof x !== "number" || !Number.isFinite(x)) {
                throw new Error(`Every value in the list from approach should be a number, but one from ${call} is ${typeof x === "string" ? JSON.stringify(x) : String(x)}.`);
            }
            if (x === c) {
                throw new Error(`${call} includes ${c} itself. A limit is about x-values close to ${c}, not at ${c}. If you divide distance many times, it gets too small for the computer to tell apart from 0, so use fewer passes.`);
            }
            if (side * (x - c) < 0) {
                throw new Error(`${call} should stay to the ${side < 0 ? "left" : "right"} of ${c}, but it includes ${x}. Use c + side * distance.`);
            }
        }
        return [...xs];
    };

    // Curve samples from far to near, ending with two right next to c.
    const curveFrom = (side) => {
        const xs = [];
        for (let i = 0; i < SAMPLES; i++) {
            xs.push(c + side * SPAN * (1 - i / SAMPLES));
        }
        xs.push(c + side * 3 * NEAR, c + side * NEAR);
        return side < 0 ? xs : xs.reverse();
    };

    const leftXs = approachFrom(-1);
    const rightXs = approachFrom(1);
    const curveLeft = curveFrom(-1);
    const curveRight = curveFrom(1);
    showLimit(
        c, heightAt(c),
        leftXs, leftXs.map(heightAt), rightXs, rightXs.map(heightAt),
        curveLeft, curveLeft.map(heightAt), curveRight, curveRight.map(heightAt)
    );
}
