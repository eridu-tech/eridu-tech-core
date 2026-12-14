import { beforeEach, describe, expect, test, vi } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import { ConsoleLogTransport } from "@/log/implementations/transports/console-log-transport/console-log-transport.js";
import { consoleLogTransportProvider } from "@/log/implementations/transports/console-log-transport-provider/console-log-transport.provider.js";

describe(
    "function: consoleLogTransportProvider",
    { tags: ["Memory", "Implementations", "Log"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a console log transport", async () => {
            const { consoleLogTransport } = container.registerProvider(
                consoleLogTransportProvider(),
            );

            await container.init();

            const transport = container.resolveOrFail(consoleLogTransport);
            const infoSpy = vi
                .spyOn(console, "info")
                .mockImplementation(() => undefined);
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: Date.now(),
                messages: ["hello"],
            });

            expect(transport).toBeInstanceOf(ConsoleLogTransport);
            expect(infoSpy).toHaveBeenCalledTimes(1);

            infoSpy.mockRestore();
            await container.deInit();
        });
    },
);
