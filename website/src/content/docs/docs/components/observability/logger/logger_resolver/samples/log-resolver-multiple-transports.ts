import { LogResolver } from "eridu-tech/log";
import { ConsoleLogAdapter } from "eridu-tech/log/console-log-adapter";
import { MemoryLogAdapter } from "eridu-tech/log/memory-log-adapter";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

const memoryAdapter = new MemoryLogAdapter();
const executionContext = new ExecutionContext({ adapter: new AlsExecutionContextAdapter() });

export const logResolver = new LogResolver({
    adapters: {
        console: new ConsoleLogAdapter(),
        memory: memoryAdapter,
    },
    // One or more aliases: every listed transport receives each entry
    defaultAdapter: ["console", "memory"],
    executionContext,
});

logResolver.init();

// Writes to both the console and the memory transport
logResolver.use().info(["Written to every default transport"]);

// A list is also accepted when transports are selected explicitly
logResolver.use(["console", "memory"]).info(["Composed log"]);
