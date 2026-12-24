import { withRateLimiterLogging } from "eridu-tech/rate-limiter/plugins";
import { MemoryRateLimiterAdapter } from "eridu-tech/rate-limiter/memory-rate-limiter-adapter";
import { Log } from "eridu-tech/log";
import { ConsoleLogAdapter } from "eridu-tech/log/console-log-adapter";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { withPlugin } from "eridu-tech/middleware";

const executionContext = new ExecutionContext({ adapter: new AlsExecutionContextAdapter() });

const log = new Log({
    adapter: new ConsoleLogAdapter(),
    executionContext,
});

const adapter = new MemoryRateLimiterAdapter();

// Every adapter call is logged with its arguments and its outcome
const loggedAdapter = withPlugin(adapter, withRateLimiterLogging(log));
