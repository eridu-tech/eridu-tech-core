import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";

import type { IEventBus } from "eridu-tech/event-bus/contracts";

export const eventBus: IEventBus = new EventBus({
    // You can choose the adapter to use
    adapter: new MemoryEventBusAdapter(),
});

export const addEvent = eventToken<{ a: number; b: number }>("add");
export const removeEvent = eventToken<{ id: number }>("remove");
