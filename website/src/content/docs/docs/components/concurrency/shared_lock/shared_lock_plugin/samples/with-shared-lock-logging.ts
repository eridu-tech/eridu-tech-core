import { withSharedLockLogging } from "eridu-tech/shared-lock/plugins";
import { MemorySharedLockAdapter } from "eridu-tech/shared-lock/memory-shared-lock-adapter";
import { Log } from "eridu-tech/log";
import { ConsoleLogTransport } from "eridu-tech/log/console-log-transport";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { withPlugin } from "eridu-tech/middleware";

const executionContext = new ExecutionContext({ adapter: new AlsExecutionContextAdapter() });

const log = new Log({
    transport: new ConsoleLogTransport(),
    executionContext,
});

const adapter = new MemorySharedLockAdapter();

// Every adapter call is logged with its arguments and its outcome
const loggedAdapter = withPlugin(adapter, withSharedLockLogging(log));
