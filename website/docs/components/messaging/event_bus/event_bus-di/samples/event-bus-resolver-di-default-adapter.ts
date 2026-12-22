import { eventBus, userCreatedEvent } from "./event-bus-resolver-di.js";

// Uses the adapter configured as the default (memory)
await eventBus.use().dispatch(userCreatedEvent, { userId: "user-1" });
