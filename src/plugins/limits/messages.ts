// null means f isn't defined at that x
export type Height = number | null;

// ys[i] is f(xs[i])
export type Samples = {
  xs: readonly number[];
  ys: readonly Height[];
};

export type Message = {
  type: "showLimit";
  c: number;
  fc: Height;
  // the student's x-values, in the order approach returned them
  left: Samples;
  right: Samples;
  // samples for drawing f on each side of c, in increasing x, never at c itself
  curveLeft: Samples;
  curveRight: Samples;
};
