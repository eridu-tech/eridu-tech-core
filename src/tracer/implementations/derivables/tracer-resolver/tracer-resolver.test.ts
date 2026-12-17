import { beforeEach, describe, expect, test, vi } from "vitest";

import {
    Tracer,
    TracerResolver,
} from "@/tracer/implementations/derivables/_module-exports.js";
import { OtelTracerTransport } from "@/tracer/implementations/transports/otel-tracer-transport/_module-exports.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/_module-exports.js";

describe(
    "class: TracerResolver",
    { tags: ["Derivables", "Implementations", "Tracer"] },
    () => {
        type Adapters = "adapter1" | "adapter2" | "adapter3";
        const adapter1 = new OtelTracerTransport();
        const adapter2 = new OtelTracerTransport();
        const resolver = new TracerResolver<Adapters>({
            adapters: {
                adapter1,
                adapter2,
            },
            defaultAdapter: "adapter1",
        });
        resolver.init();

        beforeEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();
        });

        describe("Method: use", () => {
            test("Should throw DefaultAdapterNotDefinedError when called without arguments and no default adapter is configured", () => {
                const resolverWithoutDefaultAdapter =
                    new TracerResolver<Adapters>({
                        adapters: {
                            adapter1,
                            adapter2,
                        },
                    });

                expect(() => {
                    resolverWithoutDefaultAdapter.use();
                }).toThrow(DefaultAdapterNotDefinedError);
            });

            test("Should throw UnregisteredAdapterError when called with an adapter name that is not registered", () => {
                expect(() => {
                    resolver.use("adapter3");
                }).toThrow(UnregisteredAdapterError);
            });

            test("Should return the tracer of the registered adapter when called with its name", () => {
                expect(resolver.use("adapter1")).toBeInstanceOf(Tracer);
                expect(resolver.use("adapter2")).not.toBe(
                    resolver.use("adapter1"),
                );
            });

            test("Should return the default adapter when called without arguments", () => {
                expect(resolver.use()).toBe(resolver.use("adapter1"));
            });
        });

        describe("Direct tracer methods", () => {
            test("Should call the default adapter", () => {
                const runSpy = vi
                    .spyOn(resolver.use("adapter1"), "run")
                    .mockReturnValue("value");

                expect(resolver.run(() => "value", { name: "op" })).toBe(
                    "value",
                );
                expect(runSpy).toHaveBeenCalledOnce();
            });

            test("Should delegate current, runStream, and span methods", () => {
                const tracer = resolver.use("adapter1");
                const stream = {} as ReadableStream<number>;
                const current = null;

                const currentSpy = vi
                    .spyOn(tracer, "current", "get")
                    .mockReturnValue(current);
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

                expect(resolver.current).toBe(current);
                expect(resolver.runStream({} as AsyncIterable<number>)).toBe(
                    stream,
                );
                resolver.setAttribute("key", "value");
                resolver.setAttributes({ key: "value" });
                resolver.addEvent({ name: "event" });

                expect(currentSpy).toHaveBeenCalledOnce();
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
        });
    },
);
