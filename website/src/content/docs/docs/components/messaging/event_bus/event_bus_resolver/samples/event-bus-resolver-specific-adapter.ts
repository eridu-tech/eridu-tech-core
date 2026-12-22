import { addEvent, eventBusResolver } from "./event-bus-resolver-initial-config.js";

await eventBusResolver.use("redis").dispatch(addEvent, { a: 1, b: 2 });
