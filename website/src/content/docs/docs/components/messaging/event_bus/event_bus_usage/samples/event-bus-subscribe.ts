import { addEvent, eventBus } from "./event-bus-initial-config.js";

const unsubscribe = await eventBus.subscribe(addEvent, (event) => {
    console.log(event);
});
await eventBus.dispatch(addEvent, {
    a: 20,
    b: 5,
});
await unsubscribe();
