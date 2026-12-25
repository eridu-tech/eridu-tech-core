import { use } from "eridu-tech/middleware";
import { retry } from "eridu-tech/resilience";
import { TimeSpan } from "eridu-tech/time-span";

import type { BackoffPolicy } from "eridu-tech/backoff-policies/contracts";

async function unstableFn(): Promise<number> {
    // We simulate a function that can throw unexpected errors
    if (Math.round(Math.random() * 1.5) === 0) {
        throw new Error("Unexpected error occurred");
    }
    return Math.round((Math.random() + 1) * 99);
}
const backoffPolicy: BackoffPolicy = (attempt, _error) => TimeSpan.fromMilliseconds(attempt * 100);
const fn = use(unstableFn, [
    retry({
        maxAttempts: 4,
        // By default a exponential policy is used
        backoffPolicy,
    }),
]);

await fn();
