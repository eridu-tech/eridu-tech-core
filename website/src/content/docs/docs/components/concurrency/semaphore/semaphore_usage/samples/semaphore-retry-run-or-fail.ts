import { use } from "eridu-tech/middleware";
import { retry } from "eridu-tech/resilience";
import { LimitReachedSemaphoreError } from "eridu-tech/semaphore/contracts";

import { semaphoreFactory } from "./semaphore-factory-initial-config.js";

const semaphore = semaphoreFactory.create("semaphore", {
    limit: 2,
});

await use(async () => {
    await semaphore.runOrFail(async () => {
        // The critical section
    });
}, [
    retry({
        maxAttempts: 4,
        errorPolicy: LimitReachedSemaphoreError,
    }),
])();
