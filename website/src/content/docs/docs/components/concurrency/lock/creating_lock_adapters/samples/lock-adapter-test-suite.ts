import { MemoryLockAdapter } from "eridu-tech/lock/memory-lock-adapter";
import { lockAdapterTestSuite } from "eridu-tech/lock/test-utilities";
import { beforeEach, describe, expect, test } from "vite-plus/test";

describe("class: MyLockAdapter", () => {
    lockAdapterTestSuite({
        createAdapter: () => new MemoryLockAdapter(),
        test,
        beforeEach,
        expect,
        describe,
    });
});
