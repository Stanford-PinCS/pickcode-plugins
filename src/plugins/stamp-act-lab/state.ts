import { action, observable } from "mobx";
import type { DayRecord, Message } from "./messages";

function assertNever(value: never): never {
  throw new Error(`Unexpected message type: ${String(value)}`);
}

export class State {
  @observable accessor days: DayRecord[] = [];
  @observable accessor duty: number = 0;

  @action
  public init = () => {
    this.days = [];
    this.duty = 0;
  };

  @action
  public onMessage = (message: Message) => {
    switch (message.type) {
      case "showTimeline":
        this.days = message.days.map((day) => ({ ...day }));
        this.duty = message.duty;
        break;
      default:
        assertNever(message.type);
    }
  };
}
export default State;
