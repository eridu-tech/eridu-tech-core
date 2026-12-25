import { TimeSpan } from "eridu-tech/time-span";
import { delay } from "eridu-tech/utilities";

import { addEvent, eventBus } from "./event-bus-initial-config.js";

// Register the promise before dispatching the event.
const eventPromise = eventBus.asPromise(addEvent);

await delay(TimeSpan.fromSeconds(1));
await eventBus.dispatch(addEvent, {
    a: 30,
    b: 20,
});

const event = await eventPromise;
