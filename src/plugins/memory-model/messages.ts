export type Message =
    // One entry per step, in order. Each entry lists the items sitting in that
    // memory box after the step. capacity is the short-term memory limit and is
    // optional: older code that leaves it out gets the usual 7.
    | {
          type: "showMemory";
          sensory: string[][];
          shortTerm: string[][];
          longTerm: string[][];
          capacity?: number;
      };