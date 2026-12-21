import { action, observable } from "mobx";
import { Message } from "./messages";

export const DEFAULT_CAPACITY = 7;

export class State {
    /** One list per step: the items in sensory memory after that step. */
    @observable accessor sensory: string[][] = [];
    /** One list per step: the items in short-term memory after that step. */
    @observable accessor shortTerm: string[][] = [];
    /** One list per step: the items in long-term memory after that step. */
    @observable accessor longTerm: string[][] = [];
    /** How many items short-term memory can hold. */
    @observable accessor capacity: number = DEFAULT_CAPACITY;

    public init = () => {};

    @action
    public onMessage = (m: Message) => {
        switch (m.type) {
            case "showMemory":
                this.sensory = m.sensory.map((step) => Array.from(step));
                this.shortTerm = m.shortTerm.map((step) => Array.from(step));
                this.longTerm = m.longTerm.map((step) => Array.from(step));
                this.capacity = m.capacity ?? DEFAULT_CAPACITY;
                break;
            default:
                assertNever(m.type);
        }
    };
}

/** Compile-time guarantee that the switch above handles every Message variant. */
function assertNever(x: never): never {
    throw new Error(`Unhandled message: ${JSON.stringify(x)}`);
}

export default State;