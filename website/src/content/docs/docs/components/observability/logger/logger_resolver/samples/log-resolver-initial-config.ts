import { LogResolver } from "eridu-tech/log";
import { ConsoleLogAdapter } from "eridu-tech/log/console-log-adapter";
import { NoOpLogAdapter } from "eridu-tech/log/no-op-log-adapter";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

const executionContext = new ExecutionContext({ adapter: new AlsExecutionContextAdapter() });

export const logResolver = new LogResolver({
    adapters: {
        // Each alias maps to one adapter
        console: new ConsoleLogAdapter(),
        "no-op": new NoOpLogAdapter(),
    },
    // You can set an optional default adapter, or a list of adapters
    defaultAdapter: "console",
    executionContext,
});

logResolver.init();
