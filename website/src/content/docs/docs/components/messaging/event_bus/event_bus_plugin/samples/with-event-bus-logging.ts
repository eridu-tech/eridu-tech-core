import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
import { withEventBusLogging } from "eridu-tech/event-bus/plugins";
import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { Log } from "eridu-tech/log";
import { ConsoleLogAdapter } from "eridu-tech/log/console-log-adapter";
import { withPlugin } from "eridu-tech/middleware";

const executionContext = new ExecutionContext({ adapter: new AlsExecutionContextAdapter() });

const log = new Log({
    adapter: new ConsoleLogAdapter(),
    executionContext,
});

const adapter = new MemoryEventBusAdapter();

// Every adapter call is logged with its arguments and its outcome
const loggedAdapter = withPlugin(adapter, withEventBusLogging(log));
