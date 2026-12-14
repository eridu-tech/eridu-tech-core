import { beforeEach, describe, expect, test, vi } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { LOG_LEVEL } from "@/log/contracts/_module-exports.js";
import { OtelLogTransport } from "@/log/implementations/transports/otel-log-transport/otel-log-transport.js";
import { otelLogTransportProvider } from "@/log/implementations/transports/otel-log-transport-provider/otel-log-transport.provider.js";

import type { Logger } from "@opentelemetry/api";

describe(
    "function: otelLogTransportProvider",
    { tags: ["Memory", "Implementations", "Log"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve an OpenTelemetry log transport", async () => {
            const emit = vi.fn();
            const log = { emit } as unknown as Logger;
            const { otelLogTransport } = container.registerProvider(
                otelLogTransportProvider({ log }),
            );

            await container.init();

            const transport = container.resolveOrFail(otelLogTransport);
            transport.log({
                level: LOG_LEVEL.INFO,
                loggedAt: Date.now(),
                messages: ["hello"],
            });

            expect(transport).toBeInstanceOf(OtelLogTransport);
            expect(emit).toHaveBeenCalledTimes(1);

            await container.deInit();
        });
    },
);
