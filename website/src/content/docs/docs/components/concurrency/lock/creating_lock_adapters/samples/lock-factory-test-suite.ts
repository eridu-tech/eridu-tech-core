import { LockFactory } from "eridu-tech/lock";
import { MemoryLockAdapter } from "eridu-tech/lock/memory-lock-adapter";
import { lockFactoryTestSuite } from "eridu-tech/lock/test-utilities";
import { SuperJsonSerde } from "eridu-tech/serde/super-json-serde";
import { beforeEach, describe, expect, test } from "vite-plus/test";

describe("class: MyLockFactory", () => {
    lockFactoryTestSuite({
        createLockFactory: () => ({
            lockFactory: new LockFactory({
                adapter: new MemoryLockAdapter(),
            }),
            serde: new SuperJsonSerde(),
        }),
        test,
        beforeEach,
        expect,
        describe,
    });
});
