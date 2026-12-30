import { SemaphoreFactory } from "eridu-tech/semaphore";
import { MemorySemaphoreAdapter } from "eridu-tech/semaphore/memory-semaphore-adapter";
import { semaphoreFactoryTestSuite } from "eridu-tech/semaphore/test-utilities";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { beforeEach, describe, expect, test } from "vite-plus/test";

describe("class: MySemaphoreFactory", () => {
    semaphoreFactoryTestSuite({
        createSemaphoreFactory: () => ({
            semaphoreFactory: new SemaphoreFactory({
                adapter: new MemorySemaphoreAdapter(),
            }),
            serde: new SuperJsonSerdeAdapter(),
        }),
        test,
        beforeEach,
        expect,
        describe,
    });
});
