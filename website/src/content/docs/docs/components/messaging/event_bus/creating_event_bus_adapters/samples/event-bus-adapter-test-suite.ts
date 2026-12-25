import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
import { eventBusAdapterTestSuite } from "eridu-tech/event-bus/test-utilities";
import { describe, test, beforeEach, expect } from "vite-plus/test";

describe("class: MyEventBusAdapter", () => {
    eventBusAdapterTestSuite({
        createAdapter: () => new MemoryEventBusAdapter(),
        test,
        beforeEach,
        expect,
        describe,
    });
});
