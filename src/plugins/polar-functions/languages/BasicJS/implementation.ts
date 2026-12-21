import { Message } from "../../messages";

const MAX_POINTS = 5000;

const createExports = (sendMessage: (message: Message) => void) => {
    return Promise.resolve({
        /**
         * Graphs a polar function two ways: r against theta on the left, and
         * the curve in the plane on the right. thetas[i], rs[i], xs[i], and
         * ys[i] all describe point i. thetas are in radians and must increase.
         */
        showPolar: (
            thetas: ArrayLike<number> | Iterable<number>,
            rs: ArrayLike<number> | Iterable<number>,
            xs: ArrayLike<number> | Iterable<number>,
            ys: ArrayLike<number> | Iterable<number>
        ) => {
            const t = Array.from(thetas).map(Number);
            const r = Array.from(rs).map(Number);
            const x = Array.from(xs).map(Number);
            const y = Array.from(ys).map(Number);

            if (t.length < 2) {
                throw new Error("thetas must have at least 2 items.");
            }
            if (t.length > MAX_POINTS) {
                throw new Error(
                    `thetas has ${t.length} items, but the chart can show at most ${MAX_POINTS}.`
                );
            }
            if (t.length !== r.length || t.length !== x.length || t.length !== y.length) {
                throw new Error(
                    "thetas, rs, xs, and ys must all have the same number of items."
                );
            }
            if (![...t, ...r, ...x, ...y].every(Number.isFinite)) {
                throw new Error(
                    "All values must be numbers. Check for a division by zero or a square root of a negative number."
                );
            }
            if (!(t[t.length - 1] > t[0])) {
                throw new Error("thetas must increase from the first item to the last.");
            }

            sendMessage({ type: "showPolar", thetas: t, rs: r, xs: x, ys: y });
        },
    });
};

export default createExports;