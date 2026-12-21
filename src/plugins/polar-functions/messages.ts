export type Message = {
    type: "showPolar";
    /** The angles, in radians, in increasing order. */
    thetas: number[];
    /** The value of r at each angle. */
    rs: number[];
    /** The x-coordinate of each point, as computed by the student's code. */
    xs: number[];
    /** The y-coordinate of each point, as computed by the student's code. */
    ys: number[];
};