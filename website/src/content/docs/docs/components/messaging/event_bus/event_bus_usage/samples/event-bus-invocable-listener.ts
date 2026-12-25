import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";

import type { IEventListenerObject } from "eridu-tech/event-bus/contracts";

type AddEvent = {
    a: number;
    b: number;
};
const addEvent = eventToken<AddEvent>("add");

class Listener implements IEventListenerObject<AddEvent> {
    private count = 0;

    invoke(event: AddEvent): void {
        console.log("EVENT:", event);
        console.log("COUNT:", this.count);
        this.count++;
    }
}

const eventBus = new EventBus({
    adapter: new MemoryEventBusAdapter(),
});

await eventBus.addListener(addEvent, new Listener());
await eventBus.dispatch(addEvent, {
    a: 1,
    b: 2,
});
await eventBus.dispatch(addEvent, {
    a: 3,
    b: -1,
});
