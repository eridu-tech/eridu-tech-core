import { beforeEach, describe, expect, test, vi } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import { LogLayerLogTransport } from "@/log/implementations/transports/loglayer-log-transport/loglayer-log-transport.js";
import { loglayerLogTransportProvider } from "@/log/implementations/transports/loglayer-log-transport-provider/loglayer-log-transport.provider.js";

import type { LogLayer } from "loglayer";

describe(
    "function: loglayerLogTransportProvider",
    { tags: ["Memory", "Implementations", "Log"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a LogLayer log transport", async () => {
            const raw = vi.fn();
            const log = { raw } as unknown as LogLayer;
            const logToken = container.registerValue({
                label: "log",
                value: log,
            });
            const { loglayerLogTransport } = container.registerProvider(
                loglayerLogTransportProvider({ log: logToken }),
            );

            await container.init();

            const transport = container.resolveOrFail(loglayerLogTransport);
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: Date.now(),
                messages: ["hello"],
            });

            expect(transport).toBeInstanceOf(LogLayerLogTransport);
            expect(raw).toHaveBeenCalledTimes(1);

            await container.deInit();
        });
    },
);
