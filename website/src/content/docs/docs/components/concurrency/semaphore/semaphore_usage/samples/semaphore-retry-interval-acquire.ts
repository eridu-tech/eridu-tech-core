import { use } from "eridu-tech/middleware";
import { retryInterval } from "eridu-tech/resilience";
import { TimeSpan } from "eridu-tech/time-span";

import { semaphoreFactory } from "./semaphore-factory-initial-config.js";

const semaphore = semaphoreFactory.create("resource", {
    limit: 2,
});

const hasAcquired = await use(async () => {
    return await semaphore.acquire();
}, [
    retryInterval({
        time: TimeSpan.fromMinutes(1),
        interval: TimeSpan.fromSeconds(1),
        errorPolicy: {
            treatFalseAsError: true,
        },
    }),
])();

if (hasAcquired) {
    try {
        // ... critical section
    } finally {
        await semaphore.release();
    }
}
