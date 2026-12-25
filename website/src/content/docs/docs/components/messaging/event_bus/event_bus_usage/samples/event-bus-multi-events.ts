import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";

type AddEvent = {
    a: number;
    b: number;
};
type RemoveEvent = {
    id: number;
};

const addEvent = eventToken<AddEvent>("add");
const removeEvent = eventToken<RemoveEvent>("remove");

const eventBus = new EventBus({
    adapter: new MemoryEventBusAdapter(),
});

// The same listener handles both "add" and "remove" events
await eventBus.addListener({ add: addEvent, remove: removeEvent }, (event) => {
    console.log("EVENT:", event);
    // event.type will be "add" or "remove" depending on which was dispatched
});

await eventBus.dispatch(addEvent, { a: 1, b: 2 });
await eventBus.dispatch(removeEvent, { id: 42 });
