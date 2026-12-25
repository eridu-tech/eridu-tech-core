import { MemorySharedLockAdapter } from "eridu-tech/shared-lock/memory-shared-lock-adapter";
import { sharedLockAdapterTestSuite } from "eridu-tech/shared-lock/test-utilities";
import { beforeEach, describe, expect, test } from "vite-plus/test";

describe("class: MySharedLockAdapter", () => {
    sharedLockAdapterTestSuite({
        createAdapter: () => new MemorySharedLockAdapter(),
        test,
        beforeEach,
        expect,
        describe,
    });
});
