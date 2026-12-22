import { LogResolver } from "eridu-tech/log";
import { ConsoleLogTransport } from "eridu-tech/log/console-log-transport";
import { NoOpLogTransport } from "eridu-tech/log/no-op-log-transport";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

const executionContext = new ExecutionContext({ adapter: new AlsExecutionContextAdapter() });

export const logResolver = new LogResolver({
    transports: {
        console: new ConsoleLogTransport(),
        "no-op": new NoOpLogTransport(),
    },
    defaultTransport: ["console", "no-op"],
    // With `false` an `UnableToLogError` is thrown as soon as one transport
    // fails. The default (`true`) collects the failures and throws only when
    // every transport fails.
    throwWhenAllFail: false,
    executionContext,
});

logResolver.init();
