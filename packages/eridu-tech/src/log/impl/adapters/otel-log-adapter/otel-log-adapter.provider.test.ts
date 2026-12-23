import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import {
    OtelLogAdapter,
    otelLogAdapterProvider,
} from "@/log/impl/adapters/otel-log-adapter/_module-exports.js";

import type { Logger } from "@opentelemetry/api";

describe("function: otelLogAdapterProvider", { tags: ["Memory", "Implementations", "Log"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve an OpenTelemetry log adapter", async () => {
        const emit = vi.fn<Logger["emit"]>();
        const log = { emit } as unknown as Logger;
        const { otelLogAdapter } = container.registerProvider(otelLogAdapterProvider({ log }));

        await container.init();

        const adapter = container.resolveOrFail(otelLogAdapter);
        adapter.log({
            level: LOG_LEVEL.INFO,
            loggedAt: Date.now(),
            messages: ["hello"],
        });

        expect(adapter).toBeInstanceOf(OtelLogAdapter);
        expect(emit).toHaveBeenCalledTimes(1);

        await container.deInit();
    });
});
