import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import {
    NoOpLogAdapter,
    noOpLogAdapterProvider,
} from "@/log/impl/adapters/no-op-log-adapter/_module-exports.js";

describe("function: noOpLogAdapterProvider", { tags: ["Memory", "Implementations", "Log"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve a no-op log adapter", async () => {
        const { noOpLogAdapter } = container.registerProvider(noOpLogAdapterProvider());

        await container.init();

        const adapter = container.resolveOrFail(noOpLogAdapter);
        adapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: Date.now(),
            messages: ["hello"],
        });

        expect(adapter).toBeInstanceOf(NoOpLogAdapter);

        await container.deInit();
    });
});
