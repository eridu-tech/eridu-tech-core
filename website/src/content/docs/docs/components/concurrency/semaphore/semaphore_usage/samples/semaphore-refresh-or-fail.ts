import { TimeSpan } from "eridu-tech/time-span";

import { semaphoreFactory } from "./semaphore-factory-initial-config.js";

const semaphore = semaphoreFactory.create("resource", {
    limit: 2,
    ttl: TimeSpan.fromMinutes(1),
});

await semaphore.refreshOrFail();
