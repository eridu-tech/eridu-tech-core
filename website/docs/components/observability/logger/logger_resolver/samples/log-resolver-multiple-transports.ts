import { LogResolver } from "eridu-tech/log";
import { ConsoleLogTransport } from "eridu-tech/log/console-log-transport";
import { MemoryLogTransport } from "eridu-tech/log/memory-log-transport";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

const memoryTransport = new MemoryLogTransport();
const executionContext = new ExecutionContext({ adapter: new AlsExecutionContextAdapter() });

export const logResolver = new LogResolver({
    transports: {
        console: new ConsoleLogTransport(),
        memory: memoryTransport,
    },
    // One or more aliases: every listed transport receives each entry
    defaultTransport: ["console", "memory"],
    executionContext,
});

logResolver.init();

// Writes to both the console and the memory transport
logResolver.use().info(["Written to every default transport"]);

// A list is also accepted when transports are selected explicitly
logResolver.use(["console", "memory"]).info(["Composed log"]);
