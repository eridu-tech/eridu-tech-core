import { addEvent, eventBus, removeEvent } from "./event-bus-initial-config.js";

const unsubscribe = await eventBus.subscribe({ add: addEvent, remove: removeEvent }, (event) => {
    console.log("EVENT:", event);
});

await eventBus.dispatch(addEvent, { a: 1, b: 2 });
await eventBus.dispatch(removeEvent, { id: 42 });

// Unsubscribes from both "add" and "remove" in one call
await unsubscribe();
