import { use } from "eridu-tech/middleware";
import { retryInterval } from "eridu-tech/resilience";
import { TimeSpan } from "eridu-tech/time-span";

import { sharedLockFactory } from "./shared-lock-factory-initial-config.js";

const sharedLock = sharedLockFactory.create("resource", {
    limit: 2,
});

const hasAcquired = await use(async () => {
    return await sharedLock.acquireReader();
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
        await sharedLock.releaseReader();
    }
}
