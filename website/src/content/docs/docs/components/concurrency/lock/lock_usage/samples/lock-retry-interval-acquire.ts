import { use } from "eridu-tech/middleware";
import { retryInterval } from "eridu-tech/resilience";
import { TimeSpan } from "eridu-tech/time-span";

import { lockFactory } from "./lock-factory-initial-config.js";

const lock = lockFactory.create("resource");

const hasAcquired = await use(async () => {
    return await lock.acquire();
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
        await lock.release();
    }
}
