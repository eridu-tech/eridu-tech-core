import { use } from "eridu-tech/middleware";
import { retry } from "eridu-tech/resilience";
import { LimitReachedSemaphoreError } from "eridu-tech/semaphore/contracts";

import { semaphoreFactory } from "./semaphore-factory-initial-config.js";

const semaphore = semaphoreFactory.create("semaphore", {
    limit: 2,
});

try {
    await use(async () => {
        await semaphore.acquireOrFail();
    }, [
        retry({
            maxAttempts: 4,
            errorPolicy: LimitReachedSemaphoreError,
        }),
    ])();
    // The critical section
} finally {
    await semaphore.release();
}
