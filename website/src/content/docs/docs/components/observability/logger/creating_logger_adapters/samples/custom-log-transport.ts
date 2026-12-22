import { ExecutionContext } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { Log } from "eridu-tech/log";
import type { ILogTransport, LogData } from "eridu-tech/log/contracts";

export class InMemoryLogTransport implements ILogTransport {
    readonly entries: Array<LogData> = [];

    log(data: LogData): void {
        this.entries.push(data);
    }
}

const executionContext = new ExecutionContext({ adapter: new AlsExecutionContextAdapter() });

export const log = new Log({
    transport: new InMemoryLogTransport(),
    executionContext,
});
