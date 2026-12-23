import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import {
    ConsoleLogAdapter,
    consoleLogAdapterProvider,
} from "@/log/impl/adapters/console-log-adapter/_module-exports.js";

describe(
    "function: consoleLogAdapterProvider",
    { tags: ["Memory", "Implementations", "Log"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve a console log adapter", async () => {
            const { consoleLogAdapter } = container.registerProvider(consoleLogAdapterProvider());

            await container.init();

            const adapter = container.resolveOrFail(consoleLogAdapter);
            const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
            adapter.log({
                level: LOG_LEVEL.INFO,
                loggedAt: Date.now(),
                messages: ["hello"],
            });

            expect(adapter).toBeInstanceOf(ConsoleLogAdapter);
            expect(infoSpy).toHaveBeenCalledTimes(1);

            infoSpy.mockRestore();
            await container.deInit();
        });
    },
);
