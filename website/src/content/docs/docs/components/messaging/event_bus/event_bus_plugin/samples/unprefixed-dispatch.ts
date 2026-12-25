import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";

import type { BaseEvent } from "eridu-tech/event-bus/contracts";

const adapter = new MemoryEventBusAdapter();

// Event data to dispatch and listener to register
const data = { userId: "123" };
const listener = (event: BaseEvent): void => {
    console.log("Received event:", event);
};

await adapter.dispatch("user.created", data);
// -> dispatches "user.created"
await adapter.addListener("user.created", listener);
// -> listens to "user.created"
