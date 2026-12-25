import { use } from "eridu-tech/middleware";
import { retryInterval } from "eridu-tech/resilience";
import { LimitReachedReaderSemaphoreError } from "eridu-tech/shared-lock/contracts";
import { TimeSpan } from "eridu-tech/time-span";

import { sharedLockFactory } from "./shared-lock-factory-initial-config.js";

const sharedLock = sharedLockFactory.create("resource", {
    limit: 2,
});

await use(async () => {
    await sharedLock.runReaderOrFail(async () => {
        // ... critical section
    });
}, [
    retryInterval({
        time: TimeSpan.fromMinutes(1),
        interval: TimeSpan.fromSeconds(1),
        errorPolicy: LimitReachedReaderSemaphoreError,
    }),
])();
