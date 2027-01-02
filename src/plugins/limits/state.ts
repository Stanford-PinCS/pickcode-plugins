import { action, observable } from "mobx";
import { Height, Message, Samples } from "./messages";

export type Point = { x: number; y: Height };

export type Side = {
  points: Point[];
  curve: Point[];
  // where the curve meets c, or null if it doesn't settle on a height
  end: Height;
  // f at the student's last x-value
  estimate: Height;
};

export type Limit = {
  c: number;
  fc: Height;
  left: Side;
  right: Side;
  gap: number | null;
};

// the two samples nearest c should be almost equal, unless f shoots off there
const SETTLED = 1e-3;

const endHeight = (nearest: Height, next: Height) => {
  if (nearest === null || next === null) return null;
  return Math.abs(nearest - next) < SETTLED ? nearest : null;
};

const toPoints = ({ xs, ys }: Samples): Point[] =>
  xs.map((x, i) => ({ x, y: ys[i] ?? null }));

const makeSide = (samples: Samples, curve: Point[], end: Height): Side => {
  const points = toPoints(samples);
  return { points, curve, end, estimate: points[points.length - 1].y };
};

const makeLimit = (m: Message): Limit => {
  const curveLeft = toPoints(m.curveLeft);
  const curveRight = toPoints(m.curveRight);
  // c is at the end of the left curve and the start of the right one
  const leftEnd = endHeight(
    curveLeft[curveLeft.length - 1].y,
    curveLeft[curveLeft.length - 2].y,
  );
  const rightEnd = endHeight(curveRight[0].y, curveRight[1].y);
  const left = makeSide(m.left, curveLeft, leftEnd);
  const right = makeSide(m.right, curveRight, rightEnd);
  let gap = null;
  if (left.estimate !== null && right.estimate !== null) {
    gap = Math.abs(right.estimate - left.estimate);
  }
  return { c: m.c, fc: m.fc, left, right, gap };
};

// compile error if onMessage misses a message type
const assertNever = (x: never): never => {
  throw new Error(`Unhandled message: ${JSON.stringify(x)}`);
};

export class State {
  @observable accessor limit: Limit | null = null;

  public init = () => {
    this.limit = null;
  };

  @action
  public onMessage = (m: Message) => {
    switch (m.type) {
      case "showLimit":
        this.limit = makeLimit(m);
        break;
      default:
        assertNever(m.type);
    }
  };
}

export default State;
