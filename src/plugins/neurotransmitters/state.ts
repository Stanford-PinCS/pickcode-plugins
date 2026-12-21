import { action, observable } from "mobx";
import { Drug, Effect, Message, Neurotransmitter } from "./messages";

export interface Synapse {
    neurotransmitter: Neurotransmitter;
    effect: Effect;
    released: number;
    bound: number;
    threshold: number;
    drug: Drug;
}

export class State {
    /** The synapse the student's code described. A newer one replaces it. */
    @observable accessor synapse: Synapse | null = null;

    public init = () => {};

    @action
    public onMessage = (m: Message) => {
        switch (m.type) {
            case "showSynapse":
                this.synapse = {
                    neurotransmitter: m.neurotransmitter,
                    effect: m.effect,
                    released: m.released,
                    bound: m.bound,
                    threshold: m.threshold,
                    drug: m.drug,
                };
                break;
            default:
                assertNever(m.type);
        }
    };
}

function assertNever(x: never): never {
    throw new Error(`Unhandled message: ${String(x)}`);
}

export default State;