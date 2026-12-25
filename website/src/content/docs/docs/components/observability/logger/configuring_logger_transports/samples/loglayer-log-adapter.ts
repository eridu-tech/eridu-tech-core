import { LogLayerLogAdapter } from "eridu-tech/log/loglayer-log-adapter";
import { LogLayer, ConsoleTransport } from "loglayer";

export const logLayerLogAdapter = new LogLayerLogAdapter({
    log: new LogLayer({
        transport: new ConsoleTransport({ logger: console }),
    }),
});
