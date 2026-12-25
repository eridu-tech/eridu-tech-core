import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";

import type { IEventListenable, IEventDispatcher } from "eridu-tech/event-bus/contracts";

type AddEvent = {
    a: number;
    b: number;
};
const addEvent = eventToken<AddEvent>("add");

async function listenerFunc(eventListenable: IEventListenable): Promise<void> {
    // You cannot access the dispatch method
    // You will get typescript error if you try

    await eventListenable.addListener(addEvent, (event) => {
        console.log("EVENT:", event);
    });
}

async function dispatchingFunc(eventDispatcher: IEventDispatcher): Promise<void> {
    // You cannot access the listener methods
    // You will get typescript error if you try

    await eventDispatcher.dispatch(addEvent, {
        a: 20,
        b: 5,
    });
}

const eventBus = new EventBus({
    // You can choose the adapter to use
    adapter: new MemoryEventBusAdapter(),
});

await listenerFunc(eventBus);
await dispatchingFunc(eventBus);
