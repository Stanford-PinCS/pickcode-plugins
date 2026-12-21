import { action, observable } from "mobx";
import { Message } from "./messages";

export interface Market {
    prices: number[];
    marginalRevenues: number[];
    marginalCost: number;
    /** The output the student's code chose. */
    quantity: number;
}

export interface Firms {
    outputs: number[];
    profits: number[];
}

export class State {
    @observable accessor market: Market | null = null;
    @observable accessor firms: Firms | null = null;

    public init = () => {};

    @action
    public onMessage = (m: Message) => {
        switch (m.type) {
            case "showMarket":
                this.market = {
                    prices: Array.from(m.prices),
                    marginalRevenues: Array.from(m.marginalRevenues),
                    marginalCost: m.marginalCost,
                    quantity: m.quantity,
                };
                // Firms belong to one market, so a new market clears them.
                this.firms = null;
                break;
            case "showFirms":
                this.firms = {
                    outputs: Array.from(m.outputs),
                    profits: Array.from(m.profits),
                };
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