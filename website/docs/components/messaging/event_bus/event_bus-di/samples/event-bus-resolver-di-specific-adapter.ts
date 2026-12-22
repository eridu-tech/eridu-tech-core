import { eventBus, userCreatedEvent } from "./event-bus-resolver-di.js";

await eventBus.use("redis").dispatch(userCreatedEvent, { userId: "user-1" });
