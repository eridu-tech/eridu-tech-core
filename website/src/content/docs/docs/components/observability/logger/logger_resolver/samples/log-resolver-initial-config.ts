import { LogResolver } from "eridu-tech/log";
import { ConsoleLogAdapter } from "eridu-tech/log/console-log-adapter";
import { NoOpLogAdapter } from "eridu-tech/log/no-op-log-adapter";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

const executionContext = new ExecutionContext({ adapter: new AlsExecutionContextAdapter() });

export const logResolver = new LogResolver({
    adapters: {
        // Each alias maps to one transport
        console: new ConsoleLogAdapter(),
        "no-op": new NoOpLogAdapter(),
    },
    // You can set an optional default transport, or a list of transports
    defaultAdapter: "console",
    executionContext,
});

logResolver.init();
