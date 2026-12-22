import { addEvent, eventBus } from "./event-bus-initial-config.js";

await eventBus.addListener(addEvent, (event) => {
    console.log(event);
});

await eventBus.dispatch(addEvent, {
    a: 5,
    b: 5,
});
