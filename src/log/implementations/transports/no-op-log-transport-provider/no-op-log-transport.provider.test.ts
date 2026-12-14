import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import { NoOpLogTransport } from "@/log/implementations/transports/no-op-log-transport/no-op-log-transport.js";
import { noOpLogTransportProvider } from "@/log/implementations/transports/no-op-log-transport-provider/no-op-log-transport.provider.js";

describe(
    "function: noOpLogTransportProvider",
    { tags: ["Memory", "Implementations", "Log"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a no-op log transport", async () => {
            const { noOpLogTransport } = container.registerProvider(
                noOpLogTransportProvider(),
            );

            await container.init();

            const transport = container.resolveOrFail(noOpLogTransport);
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: Date.now(),
                messages: ["hello"],
            });

            expect(transport).toBeInstanceOf(NoOpLogTransport);

            await container.deInit();
        });
    },
);
