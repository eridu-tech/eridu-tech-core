import { addEvent, eventBus } from "./event-bus-initial-config.js";

const listener = (event: { a: number; b: number }) => {
    console.log(event);
};

await eventBus.addListener(addEvent, listener);

await eventBus.removeListener(addEvent, listener);

// The listener is removed before dispatch and won't be triggered.
await eventBus.dispatch(addEvent, {
    a: 5,
    b: 5,
});
