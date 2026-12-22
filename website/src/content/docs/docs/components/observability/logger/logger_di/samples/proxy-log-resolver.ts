import { ProxyLogResolver, logResolverProvider } from "eridu-tech/log";
import { container, executionContext } from "./container.js";
import { consoleLogTransport, noOpLogTransport } from "./log-transports.js";

type Transports = "console" | "no-op";

const console = container.registerValue({
    label: "consoleLogTransport",
    value: consoleLogTransport,
});

const noOp = container.registerValue({
    label: "noOpLogTransport",
    value: noOpLogTransport,
});

export const { logResolver: logResolverToken } = container.registerProvider(
    logResolverProvider<Transports>({
        transports: {
            console,
            "no-op": noOp,
        },
        defaultTransport: "console",
        executionContext,
    }),
);

export const log = new ProxyLogResolver<Transports>({
    get: () => {
        return container.resolveOrFail(logResolverToken);
    },
});

await container.init();
