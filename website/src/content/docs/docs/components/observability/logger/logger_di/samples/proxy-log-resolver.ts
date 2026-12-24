import { ProxyLogResolver, logResolverProvider } from "eridu-tech/log";
import { container, executionContext } from "./container.js";
import { consoleLogAdapter, noOpLogAdapter } from "./log-transports.js";

type Adapters = "console" | "no-op";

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

export const log = new ProxyLogResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(logResolverToken);
    },
});

await container.init();
