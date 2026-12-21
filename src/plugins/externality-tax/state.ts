import { action, observable } from "mobx";
import { Message } from "./messages";

export class State {
    /** Demand line as [intercept, slope]. Empty until the code runs. */
    @observable accessor demand: number[] = [];
    /** Private supply line as [intercept, slope]. */
    @observable accessor supply: number[] = [];
    /** Harm to others per unit (positive) or benefit to others per unit (negative). */
    @observable accessor externalCost: number = 0;
    /** The quantity the student says the market produces. */
    @observable accessor marketQuantity: number = 0;
    /** The quantity the student says is best for society. */
    @observable accessor socialQuantity: number = 0;
    /** Per-unit tax (or subsidy, if negative), or null when none was given. */
    @observable accessor tax: number | null = null;

    public init = () => {};

    @action
    public onMessage = (m: Message) => {
        switch (m.type) {
            case "showExternality":
                this.demand = Array.from(m.demand);
                this.supply = Array.from(m.supply);
                this.externalCost = m.externalCost;
                this.marketQuantity = m.marketQuantity;
                this.socialQuantity = m.socialQuantity;
                this.tax = m.tax ?? null;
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