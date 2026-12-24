import { LogResolver } from "eridu-tech/log";
import { ConsoleLogAdapter } from "eridu-tech/log/console-log-adapter";
import { NoOpLogAdapter } from "eridu-tech/log/no-op-log-adapter";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

const executionContext = new ExecutionContext({ adapter: new AlsExecutionContextAdapter() });

export const logResolver = new LogResolver({
    adapters: {
        console: new ConsoleLogAdapter(),
        "no-op": new NoOpLogAdapter(),
    },
    defaultAdapter: "console",
    executionContext,
});

logResolver.init();
