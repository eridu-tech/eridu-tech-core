import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";

type AddEvent = {
    a: number;
    b: number;
};

const addEvent = eventToken<AddEvent>("add");

const eventBus = new EventBus({
    adapter: new MemoryEventBusAdapter(),
});

await eventBus.dispatch(addEvent, {
    a: 2,
    b: 2,
});

// A typescript error will show up because the event fields doesnt match
await eventBus.dispatch(addEvent, {
    // oxlint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    nbr1: 1,
    nbr2: 2,
});
