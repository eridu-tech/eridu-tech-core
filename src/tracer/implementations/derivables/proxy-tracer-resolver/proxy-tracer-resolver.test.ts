import { beforeEach, describe, expect, test, vi } from "vitest";

import { ProxyTracerResolver } from "@/tracer/implementations/derivables/proxy-tracer-resolver/proxy-tracer-resolver.js";
import { TracerResolver } from "@/tracer/implementations/derivables/tracer-resolver/tracer-resolver.js";
import { OtelTracerTransport } from "@/tracer/implementations/transports/otel-tracer-transport/_module-exports.js";

type Adapters = "adapter1" | "adapter2";

describe(
    "class: ProxyTracerResolver",
    { tags: ["Derivables", "Implementations", "Tracer"] },
    () => {
        let resolver: TracerResolver<Adapters>;
        let proxyTracerResolver: ProxyTracerResolver<Adapters>;

        beforeEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();

            resolver = new TracerResolver<Adapters>({
                adapters: {
                    adapter1: new OtelTracerTransport(),
                    adapter2: new OtelTracerTransport(),
                },
                defaultAdapter: "adapter1",
            });
            resolver.init();

            proxyTracerResolver = new ProxyTracerResolver<Adapters>({
                get: () => {
                    return resolver;
                },
            });
        });

        test("Should delegate every tracer method to the default adapter:", () => {
            const tracer = resolver.use("adapter1");
            const stream = {} as ReadableStream<number>;

            const currentSpy = vi
                .spyOn(tracer, "current", "get")
                .mockReturnValue(null);
            const runSpy = vi.spyOn(tracer, "run").mockReturnValue(42);
            const runStreamSpy = vi
                .spyOn(tracer, "runStream")
                .mockReturnValue(stream);
            const setAttributeSpy = vi
                .spyOn(tracer, "setAttribute")
                .mockImplementation(() => undefined);
            const setAttributesSpy = vi
                .spyOn(tracer, "setAttributes")
                .mockImplementation(() => undefined);
            const addEventSpy = vi
                .spyOn(tracer, "addEvent")
                .mockImplementation(() => undefined);

            expect(proxyTracerResolver.current).toBeNull();
            expect(proxyTracerResolver.run(() => 42, { name: "op" })).toBe(42);
            expect(
                proxyTracerResolver.runStream({} as AsyncIterable<number>),
            ).toBe(stream);
            proxyTracerResolver.setAttribute("key", "value");
            proxyTracerResolver.setAttributes({ key: "value" });
            proxyTracerResolver.addEvent({ name: "event" });

            expect(currentSpy).toHaveBeenCalledOnce();
            expect(runSpy).toHaveBeenCalledOnce();
            expect(runStreamSpy).toHaveBeenCalledOnce();
            expect(setAttributeSpy).toHaveBeenCalledExactlyOnceWith(
                "key",
                "value",
            );
            expect(setAttributesSpy).toHaveBeenCalledExactlyOnceWith({
                key: "value",
            });
            expect(addEventSpy).toHaveBeenCalledExactlyOnceWith({
                name: "event",
            });
        });

        test("Should use the selected adapter:", () => {
            const tracer1 = resolver.use("adapter1");
            const tracer2 = resolver.use("adapter2");
            const setAttribute1Spy = vi
                .spyOn(tracer1, "setAttribute")
                .mockImplementation(() => undefined);
            const setAttribute2Spy = vi
                .spyOn(tracer2, "setAttribute")
                .mockImplementation(() => undefined);

            proxyTracerResolver.use("adapter2").setAttribute("key", "value");

            expect(setAttribute2Spy).toHaveBeenCalledExactlyOnceWith(
                "key",
                "value",
            );
            expect(setAttribute1Spy).not.toHaveBeenCalled();
        });
    },
);
