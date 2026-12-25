import { MemorySemaphoreAdapter } from "eridu-tech/semaphore/memory-semaphore-adapter";
import { semaphoreAdapterTestSuite } from "eridu-tech/semaphore/test-utilities";
import { beforeEach, describe, expect, test } from "vite-plus/test";

describe("class: MySemaphoreAdapter", () => {
    semaphoreAdapterTestSuite({
        createAdapter: () => new MemorySemaphoreAdapter(),
        test,
        beforeEach,
        expect,
        describe,
    });
});
