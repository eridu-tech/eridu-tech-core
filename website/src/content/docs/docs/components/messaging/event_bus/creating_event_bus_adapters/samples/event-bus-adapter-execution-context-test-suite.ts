import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
import { eventBusAdapterExecutionContextTestSuite } from "eridu-tech/event-bus/test-utilities";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { SuperJsonSerde } from "eridu-tech/serde/super-json-serde";
import { describe, test, beforeEach, expect } from "vite-plus/test";

describe("class: MyEventBusAdapter", () => {
    const executionContext = new ExecutionContext({
        adapter: new AlsExecutionContextAdapter(),
    });
    const serde = new SuperJsonSerde();

    eventBusAdapterExecutionContextTestSuite({
        executionContext,
        serde,
        createAdapter: () => new MemoryEventBusAdapter({ executionContext }),
        test,
        beforeEach,
        expect,
        describe,
    });
});
