import { TimeSpan } from "eridu-tech/time-span";

import type { BackoffPolicy, DynamicBackoffPolicy } from "eridu-tech/backoff-policies/contracts";

type CustomBackoffSettings = {
    delay: TimeSpan;
};

const settings: DynamicBackoffPolicy<CustomBackoffSettings> = (error: unknown) =>
    error instanceof Error ? { delay: TimeSpan.fromSeconds(1) } : undefined;

const policy: BackoffPolicy = () => TimeSpan.fromMilliseconds(100);
