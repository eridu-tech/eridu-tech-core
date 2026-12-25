import { use } from "eridu-tech/middleware";
import { retry } from "eridu-tech/resilience";

import { sharedLockFactory } from "./shared-lock-factory-initial-config.js";

const sharedLock = sharedLockFactory.create("shared-lock", {
    limit: 2,
});

const hasAquired = await use(async () => {
    return await sharedLock.acquireWriter();
}, [
    retry({
        maxAttempts: 4,
        errorPolicy: {
            treatFalseAsError: true,
        },
    }),
])();

if (hasAquired) {
    try {
        // The critical section
    } finally {
        await sharedLock.releaseWriter();
    }
}
