import { LogLayer, ConsoleTransport } from "loglayer";
import { LogLayerLogAdapter } from "eridu-tech/log/loglayer-log-adapter";

export const logLayerLogAdapter = new LogLayerLogAdapter({
    log: new LogLayer({
        transport: new ConsoleTransport({ logger: console }),
    }),
    // Opt out of attaching the entry timestamp to the metadata
    includeLoggedAt: false,
});
