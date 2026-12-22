import { addEvent, eventBus } from "./event-bus-initial-config.js";

await eventBus.listenOnce(addEvent, (event) => {
    console.log(event);
});

// Listener will be only triggered here
await eventBus.dispatch(addEvent, {
    a: 5,
    b: 5,
});

// Listener will not be triggered because it removed after the first dispatch.
await eventBus.dispatch(addEvent, {
    a: 3,
    b: 3,
});
