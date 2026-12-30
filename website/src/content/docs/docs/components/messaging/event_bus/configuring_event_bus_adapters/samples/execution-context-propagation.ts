import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
import { ExecutionContext, makeSerializableFactory } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { contextToken } from "eridu-tech/execution-context/contracts";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";

// For Redis, PostgreSQL, and MongoDB, pass this same serde to the adapter.
const serde = new SuperJsonSerdeAdapter();
const makeSerializable = makeSerializableFactory(serde);

// Register the token with the same label on every server that reads the event.
export const requestIdToken = makeSerializable(contextToken<string>("request-id"));

const executionContext = new ExecutionContext({
    adapter: new AlsExecutionContextAdapter(),
});

export const eventBusAdapter = new MemoryEventBusAdapter({
    executionContext,
});

await executionContext.run(() => {
    executionContext.put(requestIdToken, "request-1");
    return eventBusAdapter.dispatch("user.created", { userId: "123" });
});
