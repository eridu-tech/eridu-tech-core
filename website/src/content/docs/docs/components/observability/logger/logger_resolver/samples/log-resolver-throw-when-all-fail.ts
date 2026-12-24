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
    defaultAdapter: ["console", "no-op"],
    // With `false` an `UnableToLogError` is thrown as soon as one transport
    // fails. The default (`true`) collects the failures and throws only when
    // every transport fails.
    throwWhenAllFail: false,
    executionContext,
});

logResolver.init();
