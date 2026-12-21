import { action, observable } from "mobx";
import { Message } from "./messages";

/** One sample the student's code took, and the mean it reported for it. */
export interface SampleMean {
    sample: number[];
    mean: number;
}

export class State {
    @observable accessor ages: number[] = [];
    /** In the order the student's code sent them. */
    @observable accessor samples: SampleMean[] = [];

    public init = () => {};

    @action
    public onMessage = (m: Message) => {
        switch (m.type) {
            case "showAges":
                this.ages = Array.from(m.ages);
                break;
            case "addSampleMean":
                // A new array each time, so the component sees every sample arrive.
                this.samples = [
                    ...this.samples,
                    { sample: Array.from(m.sample), mean: m.mean },
                ];
                break;
            default:
                assertNever(m);
        }
    };
}

function assertNever(x: never): never {
    throw new Error(`Unhandled message: ${JSON.stringify(x)}`);
}

export default State;