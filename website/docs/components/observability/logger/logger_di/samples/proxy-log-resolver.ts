import { LogResolver, ProxyLogResolver } from "eridu-tech/log";
import { container } from "./container.js";
import { consoleLogTransport, noOpLogTransport } from "./log-transports.js";

type Transports = "console" | "no-op";

const logResolver = new LogResolver<Transports>({
    transports: {
        console: consoleLogTransport,
        "no-op": noOpLogTransport,
    },
    defaultTransport: "console",
});

logResolver.init();

container.registerValue({
    token: LogResolver,
    value: logResolver,
});

export const log = new ProxyLogResolver<Transports>({
    get: () => {
        return container.resolveOrFail(LogResolver);
    },
});

await container.init();
