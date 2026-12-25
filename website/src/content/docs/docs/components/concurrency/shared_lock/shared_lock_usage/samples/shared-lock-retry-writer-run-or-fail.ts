import { use } from "eridu-tech/middleware";
import { retry } from "eridu-tech/resilience";
import { FailedAcquireWriterLockError } from "eridu-tech/shared-lock/contracts";

import { sharedLockFactory } from "./shared-lock-factory-initial-config.js";

const sharedLock = sharedLockFactory.create("shared-lock", {
    limit: 2,
});

await use(async () => {
    await sharedLock.runWriterOrFail(async () => {
        // The critical section
    });
}, [
    retry({
        maxAttempts: 4,
        errorPolicy: FailedAcquireWriterLockError,
    }),
])();
