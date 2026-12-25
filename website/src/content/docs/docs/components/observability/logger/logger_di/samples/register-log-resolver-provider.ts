import { executionContextProvider } from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { logResolverProvider } from "eridu-tech/log";
import { ConsoleLogAdapter } from "eridu-tech/log/console-log-adapter";
import { NoOpLogAdapter } from "eridu-tech/log/no-op-log-adapter";

import { container } from "./container.js";

const consoleLogAdapter = new ConsoleLogAdapter();
const noOpLogAdapter = new NoOpLogAdapter();

export type Adapters = "console" | "no-op";

const { executionContext } = container.registerProvider(
    executionContextProvider({
        adapter: new AlsExecutionContextAdapter(),
    }),
);

const console = container.registerValue({
    label: "consoleLogAdapter",
    value: consoleLogAdapter,
});

const noOp = container.registerValue({
    label: "noOpLogAdapter",
    value: noOpLogAdapter,
});

export const { logResolver: logResolverToken } = container.registerProvider(
    logResolverProvider<Adapters>({
        adapters: {
            console,
            "no-op": noOp,
        },
        defaultAdapter: "console",
        executionContext,
    }),
);
