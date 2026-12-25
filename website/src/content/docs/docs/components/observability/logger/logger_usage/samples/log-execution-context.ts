import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { Log } from "eridu-tech/log";
import { ConsoleLogAdapter } from "eridu-tech/log/console-log-adapter";

export const executionContext = new ExecutionContext({ adapter: new AlsExecutionContextAdapter() });

export const log = new Log({
    adapter: new ConsoleLogAdapter(),
    executionContext,
});

// Run scopes are carried through async boundaries
await executionContext.run(async () => {
    await log.run(
        async () => {
            await Promise.resolve();
            log.run(
                () => {
                    log.info(["querying"]);
                },
                { span: "db.query" },
            );
        },
        { metadata: { requestId: "req-1" } },
    );
});
