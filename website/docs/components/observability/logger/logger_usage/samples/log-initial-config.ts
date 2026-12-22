import { Log } from "eridu-tech/log";
import { ConsoleLogTransport } from "eridu-tech/log/console-log-transport";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

export const executionContext = new ExecutionContext({ adapter: new AlsExecutionContextAdapter() });

export const log = new Log({
    transport: new ConsoleLogTransport(),
    executionContext,
});

log.info(["Application started"]);
