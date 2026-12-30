import { Height, Message, Samples } from "../../messages";

const MAX_POINTS = 50;

// could be a JS array or a Python list proxy
const toList = (input: unknown, name: string): unknown[] => {
  if (
    input == null ||
    typeof input === "string" ||
    typeof (input as Iterable<unknown>)[Symbol.iterator] !== "function"
  ) {
    throw new Error(`showLimit expects ${name} to be a list of numbers.`);
  }
  return Array.from(input as Iterable<unknown>);
};

const toNumber = (value: unknown, name: string) => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`showLimit expects ${name} to be a number.`);
  }
  return value;
};

// f isn't defined everywhere, so a missing or infinite height is allowed
const toHeight = (value: unknown): Height =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const toSamples = (
  xs: unknown,
  ys: unknown,
  name: string,
  min: number,
  max = Infinity,
): Samples => {
  const xList = toList(xs, `the ${name} x-values`).map((x, i) =>
    toNumber(x, `item ${i} of the ${name} x-values`),
  );
  const yList = toList(ys, `the ${name} heights`).map(toHeight);
  if (xList.length !== yList.length) {
    throw new Error(
      `showLimit needs one height for each of the ${name} x-values, but it got ${xList.length} x-values and ${yList.length} heights.`,
    );
  }
  if (xList.length < min) {
    throw new Error(
      `showLimit needs at least ${min} of the ${name} x-values, but it got ${xList.length}.`,
    );
  }
  if (xList.length > max) {
    throw new Error(
      `showLimit can show at most ${max} of the ${name} x-values, but it got ${xList.length}.`,
    );
  }
  return { xs: xList, ys: yList };
};

const createExports = (sendMessage: (message: Message) => void) =>
  Promise.resolve({
    // students call drawLimit in the hidden prefix, which calls this
    showLimit: (
      c: unknown,
      fc: unknown,
      leftXs: unknown,
      leftYs: unknown,
      rightXs: unknown,
      rightYs: unknown,
      curveLeftXs: unknown,
      curveLeftYs: unknown,
      curveRightXs: unknown,
      curveRightYs: unknown,
    ) => {
      sendMessage({
        type: "showLimit",
        c: toNumber(c, "c"),
        fc: toHeight(fc),
        left: toSamples(leftXs, leftYs, "left", 1, MAX_POINTS),
        right: toSamples(rightXs, rightYs, "right", 1, MAX_POINTS),
        // state.ts compares the two samples nearest c
        curveLeft: toSamples(curveLeftXs, curveLeftYs, "left curve", 2),
        curveRight: toSamples(curveRightXs, curveRightYs, "right curve", 2),
      });
    },
  });

export default createExports;
