import { action, observable } from "mobx";
import { Message } from "./messages";

export class State {
    @observable accessor thetas: number[] = [];
    @observable accessor rs: number[] = [];
    @observable accessor xs: number[] = [];
    @observable accessor ys: number[] = [];

    public init = () => {};

    @action
    public onMessage = (m: Message) => {
        switch (m.type) {
            case "showPolar":
                this.thetas = Array.from(m.thetas);
                this.rs = Array.from(m.rs);
                this.xs = Array.from(m.xs);
                this.ys = Array.from(m.ys);
                break;
        }
    };
}

export default State;