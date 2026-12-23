import { beforeEach, describe, expect, test } from "vite-plus/test";

import { ToLockAdapter } from "@/lock/impl/adapters/to-lock-adapter/to-lock.adapter.js";
import { lockAdapterTestSuite } from "@/lock/impl/test-utilities/_module-exports.js";
import { MemorySharedLockAdapter } from "@/shared-lock/impl/adapters/memory-shared-lock-adapter/_module-exports.js";

describe(
    "class: ToLockAdapter",
    { tags: ["Memory", "Adapters", "Implementations", "Lock"] },
    () => {
        lockAdapterTestSuite({
            createAdapter: () => new ToLockAdapter(new MemorySharedLockAdapter()),
            test,
            beforeEach,
            expect,
            describe,
        });
    },
);
