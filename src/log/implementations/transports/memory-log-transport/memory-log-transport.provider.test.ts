import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import {
    MemoryLogTransport,
    memoryLogTransportProvider,
} from "@/log/implementations/transports/memory-log-transport/_module-exports.js";

describe(
    "function: memoryLogTransportProvider",
    { tags: ["Memory", "Implementations", "Log"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a memory log transport", async () => {
            const { memoryLogTransport } = container.registerProvider(
                memoryLogTransportProvider(),
            );

            await container.init();

            const transport = container.resolveOrFail(memoryLogTransport);
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: Date.now(),
                messages: ["hello"],
            });

            expect(transport).toBeInstanceOf(MemoryLogTransport);
            expect(transport.entries).toHaveLength(1);

            await container.deInit();

            expect(transport.entries).toHaveLength(0);
        });
    },
);
