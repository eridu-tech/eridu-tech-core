import { beforeEach, describe, expect, test } from "vite-plus/test";

import { ToSemaphoreAdapter } from "@/semaphore/impl/adapters/to-semaphore-adapter/to-semaphore.adapter.js";
import { semaphoreAdapterTestSuite } from "@/semaphore/impl/test-utilities/_module-exports.js";
import { MemorySharedLockAdapter } from "@/shared-lock/impl/adapters/memory-shared-lock-adapter/_module-exports.js";

describe(
    "class: ToSemaphoreAdapter",
    { tags: ["Memory", "Adapters", "Implementations", "Lock"] },
    () => {
        semaphoreAdapterTestSuite({
            createAdapter: () => new ToSemaphoreAdapter(new MemorySharedLockAdapter()),
            test,
            beforeEach,
            expect,
            describe,
        });
    },
);
