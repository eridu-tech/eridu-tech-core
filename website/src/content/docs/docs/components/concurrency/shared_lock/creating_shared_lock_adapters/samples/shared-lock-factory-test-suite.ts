import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { SharedLockFactory } from "eridu-tech/shared-lock";
import { MemorySharedLockAdapter } from "eridu-tech/shared-lock/memory-shared-lock-adapter";
import { sharedLockFactoryTestSuite } from "eridu-tech/shared-lock/test-utilities";
import { beforeEach, describe, expect, test } from "vite-plus/test";

describe("class: SharedLockFactory", () => {
    sharedLockFactoryTestSuite({
        createSharedLockFactory: () => ({
            sharedLockFactory: new SharedLockFactory({
                adapter: new MemorySharedLockAdapter(),
            }),
            serde: new SuperJsonSerdeAdapter(),
        }),
        test,
        beforeEach,
        expect,
        describe,
    });
});
