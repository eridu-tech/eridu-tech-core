import { Log } from "eridu-tech/log";
import { ConsoleLogAdapter } from "eridu-tech/log/console-log-adapter";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

export const executionContext = new ExecutionContext({ adapter: new AlsExecutionContextAdapter() });

export const log = new Log({
    adapter: new ConsoleLogAdapter(),
    executionContext,
});

log.info(["Application started"]);
