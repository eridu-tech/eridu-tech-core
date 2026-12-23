import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/impl/core/_module-exports.js";
import { UnableToLogError } from "@/log/contracts/_module-exports.js";
import { LogResolver } from "@/log/impl/core/_module-exports.js";
import { NoOpLogAdapter } from "@/log/impl/adapters/no-op-log-adapter/_module-exports.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/impl/core/_module-exports.js";

describe("class: LogResolver", { tags: ["Derivables", "Implementations", "Log"] }, () => {
    type Adapters = "adapter1" | "adapter2" | "adapter3";
    const adapter1 = new NoOpLogAdapter();
    const adapter2 = new NoOpLogAdapter();
    const resolver = new LogResolver<Adapters>({
        executionContext: new ExecutionContext({
            adapter: new AlsExecutionContextAdapter(),
        }),
        adapters: {
            adapter1,
            adapter2,
        },
        defaultAdapter: "adapter1",
    });
    resolver.init();

    const multiAdapterResolver = new LogResolver<Adapters>({
        executionContext: new ExecutionContext({
            adapter: new AlsExecutionContextAdapter(),
        }),
        adapters: {
            adapter1,
            adapter2,
        },
        defaultAdapter: ["adapter1", "adapter2"],
    });
    multiAdapterResolver.init();

    const throwWhenAnyFailsResolver = new LogResolver<Adapters>({
        executionContext: new ExecutionContext({
            adapter: new AlsExecutionContextAdapter(),
        }),
        adapters: {
            adapter1,
            adapter2,
        },
        defaultAdapter: ["adapter1", "adapter2"],
        throwWhenAllFail: false,
    });
    throwWhenAnyFailsResolver.init();

    beforeEach(() => {
        vi.restoreAllMocks();
        vi.clearAllMocks();
    });

    describe("Method: use", () => {
        test("Should throw DefaultAdapterNotDefinedError when called without arguments and no default adapter is configured", () => {
            const resolverWithoutDefaultAdapter = new LogResolver<Adapters>({
                executionContext: new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                }),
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

        test("Should return a log of the registered adapter when called with its name", () => {
            const log = resolver.use("adapter1");

            expect(() => {
                log.info(["hello"]);
            }).not.toThrow();
            expect(log.run(() => "value")).toBe("value");
        });

        test("Should call the default adapter when called without arguments", () => {
            const adapter1Spy = vi.spyOn(adapter1, "log");
            const adapter2Spy = vi.spyOn(adapter2, "log");

            resolver.use().info(["hello"]);

            expect(adapter1Spy).toHaveBeenCalledOnce();
            expect(adapter2Spy).not.toHaveBeenCalled();
        });

        test("Should call the explicitly selected adapter when called with its name", () => {
            const adapter1Spy = vi.spyOn(adapter1, "log");
            const adapter2Spy = vi.spyOn(adapter2, "log");

            resolver.use("adapter2").info(["hello"]);

            expect(adapter2Spy).toHaveBeenCalledOnce();
            expect(adapter1Spy).not.toHaveBeenCalled();
        });

        describe("Multiple adapters:", () => {
            test("Should call every selected adapter when called with a list of names", () => {
                const adapter1Spy = vi.spyOn(adapter1, "log");
                const adapter2Spy = vi.spyOn(adapter2, "log");

                resolver.use(["adapter1", "adapter2"]).info(["hello"]);

                expect(adapter1Spy).toHaveBeenCalledOnce();
                expect(adapter2Spy).toHaveBeenCalledOnce();
                const [firstEntry] = adapter1Spy.mock.calls[0] ?? [];
                const [secondEntry] = adapter2Spy.mock.calls[0] ?? [];
                expect(firstEntry?.messages).toStrictEqual(secondEntry?.messages);
            });

            test("Should call every adapter of the default list when called without arguments", () => {
                const adapter1Spy = vi.spyOn(adapter1, "log");
                const adapter2Spy = vi.spyOn(adapter2, "log");

                multiAdapterResolver.use().info(["hello"]);

                expect(adapter1Spy).toHaveBeenCalledOnce();
                expect(adapter2Spy).toHaveBeenCalledOnce();
            });

            test("Should throw UnregisteredAdapterError when one of the given names is not registered", () => {
                expect(() => {
                    resolver.use(["adapter1", "adapter3"]);
                }).toThrow(UnregisteredAdapterError);
            });

            test("Should call the adapters in the order the names were given", () => {
                const adapter1Spy = vi.spyOn(adapter1, "log");
                const adapter2Spy = vi.spyOn(adapter2, "log");

                resolver.use(["adapter2", "adapter1"]).info(["hello"]);

                const adapter2Order = adapter2Spy.mock.invocationCallOrder[0] as number;
                const adapter1Order = adapter1Spy.mock.invocationCallOrder[0] as number;
                expect(adapter2Order).toBeLessThan(adapter1Order);
            });

            test("Should not throw when only some adapters fail and throwWhenAllFail is true", () => {
                vi.spyOn(adapter1, "log").mockImplementation(() => {
                    throw new Error("first");
                });
                const adapter2Spy = vi.spyOn(adapter2, "log");

                expect(() => {
                    multiAdapterResolver.use().info(["hello"]);
                }).not.toThrow();
                expect(adapter2Spy).toHaveBeenCalledOnce();
            });

            test("Should throw every failure when all adapters fail and throwWhenAllFail is true", () => {
                const firstError = new Error("first");
                const secondError = new Error("second");
                vi.spyOn(adapter1, "log").mockImplementation(() => {
                    throw firstError;
                });
                vi.spyOn(adapter2, "log").mockImplementation(() => {
                    throw secondError;
                });

                let thrown: unknown;
                try {
                    multiAdapterResolver.use().info(["hello"]);
                } catch (error: unknown) {
                    thrown = error;
                }

                expect(thrown).toBeInstanceOf(UnableToLogError);
                const aggregate = (thrown as UnableToLogError).cause;
                expect(aggregate).toBeInstanceOf(AggregateError);
                expect((aggregate as AggregateError).errors).toStrictEqual([
                    firstError,
                    secondError,
                ]);
            });

            test("Should throw as soon as one adapter fails and throwWhenAllFail is false", () => {
                const firstError = new Error("first");
                vi.spyOn(adapter1, "log").mockImplementation(() => {
                    throw firstError;
                });
                const adapter2Spy = vi.spyOn(adapter2, "log");

                let thrown: unknown;
                try {
                    throwWhenAnyFailsResolver.use().info(["hello"]);
                } catch (error: unknown) {
                    thrown = error;
                }

                expect(thrown).toBeInstanceOf(UnableToLogError);
                const aggregate = (thrown as UnableToLogError).cause;
                expect(aggregate).toBeInstanceOf(AggregateError);
                expect((aggregate as AggregateError).errors).toStrictEqual([firstError]);
                expect(adapter2Spy).toHaveBeenCalledOnce();
            });
        });
    });

    describe("Direct log methods", () => {
        test("Should call the default adapter", () => {
            const adapter1Spy = vi.spyOn(adapter1, "log");
            const adapter2Spy = vi.spyOn(adapter2, "log");

            resolver.info(["hello"]);

            expect(adapter1Spy).toHaveBeenCalledOnce();
            expect(adapter2Spy).not.toHaveBeenCalled();
        });

        test("Should delegate run and return its value", () => {
            expect(resolver.run(() => "value")).toBe("value");
        });
    });
});
