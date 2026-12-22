import { addEvent, eventBus } from "./event-bus-initial-config.js";

const unsubscribe = await eventBus.subscribeOnce(addEvent, (event) => {
    console.log(event);
});

await unsubscribe();

await eventBus.dispatch(addEvent, {
    a: 5,
    b: 5,
});
