import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import {
    MemoryLogAdapter,
    memoryLogAdapterProvider,
} from "@/log/impl/adapters/memory-log-adapter/_module-exports.js";

describe(
    "function: memoryLogAdapterProvider",
    { tags: ["Memory", "Implementations", "Log"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a memory log adapter", async () => {
            const { memoryLogAdapter } = container.registerProvider(memoryLogAdapterProvider());

            await container.init();

            const adapter = container.resolveOrFail(memoryLogAdapter);
            adapter.log({
                level: LOG_LEVEL.INFO,
                loggedAt: Date.now(),
                messages: ["hello"],
            });

            expect(adapter).toBeInstanceOf(MemoryLogAdapter);
            expect(adapter.entries).toHaveLength(1);

            await container.deInit();

            expect(adapter.entries).toHaveLength(0);
        });
    },
);
