import { EventBus } from "eridu-tech/event-bus";
import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
import { eventBusTestSuite } from "eridu-tech/event-bus/test-utilities";
import { describe, test, beforeEach, expect } from "vite-plus/test";

describe("class: EventBus", () => {
    eventBusTestSuite({
        createEventBus: () =>
            new EventBus({
                adapter: new MemoryEventBusAdapter(),
            }),
        test,
        beforeEach,
        expect,
        describe,
    });
});
