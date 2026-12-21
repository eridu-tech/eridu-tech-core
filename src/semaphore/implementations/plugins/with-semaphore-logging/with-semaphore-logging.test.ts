import { beforeEach, describe, expect, test, vi } from "vitest";

import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { Log } from "@/log/implementations/derivables/_module-exports.js";
import { NoOpLogTransport } from "@/log/implementations/transports/no-op-log-transport/_module-exports.js";
import { withPlugin } from "@/middleware/implementations/with-plugin-factory/_module.js";
import { NoOpSemaphoreAdapter } from "@/semaphore/implementations/adapters/no-op-semaphore-adapter/_module-exports.js";
import { withSemaphoreLogging } from "@/semaphore/implementations/plugins/with-semaphore-logging/with-semaphore-logging.js";

describe(
    "function: withSemaphoreLogging",
    { tags: ["Memory", "Plugins", "Implementations", "Semaphore"] },
    () => {
        const currentDate = new Date();

        beforeEach(() => {
            vi.restoreAllMocks();
        });

        describe("entry metadata", () => {
            test("Should attach the group, the adapter class name, the arguments and the result", async () => {
                class TestAdapter extends NoOpSemaphoreAdapter {}
                const adapter = new TestAdapter();
                const executionContext = new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                });
                const transport = new NoOpLogTransport();
                const logSpy = vi.spyOn(transport, "log");
                const log = new Log({ transport, executionContext });
                const enhanced = withPlugin(adapter, withSemaphoreLogging(log));

                await enhanced.release("myKey", "slotId");

                const entry = logSpy.mock.calls[0]?.[0];
                expect(entry?.messages).toEqual(["release succeeded"]);
                expect(entry?.group).toEqual("[Semaphore]");
                expect(entry?.metadata).toEqual({
                    adapter: "TestAdapter",
                    key: "myKey",
                    slotId: "slotId",
                    hasReleased: true,
                });
            });

            test("Should attach the error without metadata when the call fails", async () => {
                class TestAdapter extends NoOpSemaphoreAdapter {}
                const adapter = new TestAdapter();
                const executionContext = new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                });
                const transport = new NoOpLogTransport();
                const logSpy = vi.spyOn(transport, "log");
                const error = new Error("release failed");
                vi.spyOn(adapter, "release").mockRejectedValueOnce(error);
                const log = new Log({ transport, executionContext });
                const enhanced = withPlugin(adapter, withSemaphoreLogging(log));

                await expect(
                    enhanced.release("myKey", "slotId"),
                ).rejects.toThrow(error);

                const entry = logSpy.mock.calls[0]?.[0];
                expect(entry?.level).toEqual("error");
                expect(entry?.messages).toEqual(["release failed"]);
                expect(entry?.error).toBe(error);
                expect(entry?.metadata).toBeUndefined();
            });
        });

        describe("method: acquire", () => {
            test("Should log a debug entry when the call succeeds", async () => {
                const adapter = new NoOpSemaphoreAdapter();
                const log = new Log({
                    transport: new NoOpLogTransport(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                const debugSpy = vi.spyOn(log, "debug");
                const settings = {
                    key: "myKey",
                    slotId: "slotId",
                    limit: 3,
                    ttl: currentDate,
                };
                const enhanced = withPlugin(adapter, withSemaphoreLogging(log));

                await enhanced.acquire(settings);

                expect(debugSpy).toHaveBeenCalledExactlyOnceWith(
                    ["acquire succeeded"],
                    {
                        group: "[Semaphore]",
                        metadata: {
                            adapter: "NoOpSemaphoreAdapter",
                            ...settings,
                            hasAcquired: true,
                        },
                    },
                );
            });

            test("Should log an error entry and rethrow when the call fails", async () => {
                const adapter = new NoOpSemaphoreAdapter();
                const log = new Log({
                    transport: new NoOpLogTransport(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                const debugSpy = vi.spyOn(log, "debug");
                const errorSpy = vi.spyOn(log, "error");
                const settings = {
                    key: "myKey",
                    slotId: "slotId",
                    limit: 3,
                    ttl: currentDate,
                };
                const error = new Error("acquire failed");
                vi.spyOn(adapter, "acquire").mockRejectedValueOnce(error);
                const enhanced = withPlugin(adapter, withSemaphoreLogging(log));

                await expect(enhanced.acquire(settings)).rejects.toThrow(error);

                expect(debugSpy).not.toHaveBeenCalled();
                expect(errorSpy).toHaveBeenCalledExactlyOnceWith(
                    ["acquire failed"],
                    { error },
                );
            });
        });

        describe("method: forceReleaseAll", () => {
            test("Should log a debug entry when the call succeeds", async () => {
                const adapter = new NoOpSemaphoreAdapter();
                const log = new Log({
                    transport: new NoOpLogTransport(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                const debugSpy = vi.spyOn(log, "debug");
                const enhanced = withPlugin(adapter, withSemaphoreLogging(log));

                await enhanced.forceReleaseAll("myKey");

                expect(debugSpy).toHaveBeenCalledExactlyOnceWith(
                    ["forceReleaseAll succeeded"],
                    {
                        group: "[Semaphore]",
                        metadata: {
                            adapter: "NoOpSemaphoreAdapter",
                            key: "myKey",
                            hasForceReleasedAll: true,
                        },
                    },
                );
            });

            test("Should log an error entry and rethrow when the call fails", async () => {
                const adapter = new NoOpSemaphoreAdapter();
                const log = new Log({
                    transport: new NoOpLogTransport(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                const debugSpy = vi.spyOn(log, "debug");
                const errorSpy = vi.spyOn(log, "error");
                const error = new Error("forceReleaseAll failed");
                vi.spyOn(adapter, "forceReleaseAll").mockRejectedValueOnce(
                    error,
                );
                const enhanced = withPlugin(adapter, withSemaphoreLogging(log));

                await expect(enhanced.forceReleaseAll("myKey")).rejects.toThrow(
                    error,
                );

                expect(debugSpy).not.toHaveBeenCalled();
                expect(errorSpy).toHaveBeenCalledExactlyOnceWith(
                    ["forceReleaseAll failed"],
                    { error },
                );
            });
        });

        describe("method: getState", () => {
            test("Should log a debug entry with the returned state", async () => {
                const adapter = new NoOpSemaphoreAdapter();
                const log = new Log({
                    transport: new NoOpLogTransport(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                const debugSpy = vi.spyOn(log, "debug");
                const enhanced = withPlugin(adapter, withSemaphoreLogging(log));

                await enhanced.getState("myKey");

                expect(debugSpy).toHaveBeenCalledExactlyOnceWith(
                    ["getState succeeded"],
                    {
                        group: "[Semaphore]",
                        metadata: {
                            adapter: "NoOpSemaphoreAdapter",
                            key: "myKey",
                            state: {
                                limit: Infinity,
                                acquiredSlots: new Map(),
                            },
                        },
                    },
                );
            });

            test("Should log an error entry and rethrow when the call fails", async () => {
                const adapter = new NoOpSemaphoreAdapter();
                const log = new Log({
                    transport: new NoOpLogTransport(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                const debugSpy = vi.spyOn(log, "debug");
                const errorSpy = vi.spyOn(log, "error");
                const error = new Error("getState failed");
                vi.spyOn(adapter, "getState").mockRejectedValueOnce(error);
                const enhanced = withPlugin(adapter, withSemaphoreLogging(log));

                await expect(enhanced.getState("myKey")).rejects.toThrow(error);

                expect(debugSpy).not.toHaveBeenCalled();
                expect(errorSpy).toHaveBeenCalledExactlyOnceWith(
                    ["getState failed"],
                    { error },
                );
            });
        });

        describe("method: refresh", () => {
            test("Should log a debug entry when the call succeeds", async () => {
                const adapter = new NoOpSemaphoreAdapter();
                const log = new Log({
                    transport: new NoOpLogTransport(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                const debugSpy = vi.spyOn(log, "debug");
                const enhanced = withPlugin(adapter, withSemaphoreLogging(log));

                await enhanced.refresh("myKey", "slotId", currentDate);

                expect(debugSpy).toHaveBeenCalledExactlyOnceWith(
                    ["refresh succeeded"],
                    {
                        group: "[Semaphore]",
                        metadata: {
                            adapter: "NoOpSemaphoreAdapter",
                            key: "myKey",
                            slotId: "slotId",
                            ttl: currentDate,
                            hasRefreshed: true,
                        },
                    },
                );
            });

            test("Should log an error entry and rethrow when the call fails", async () => {
                const adapter = new NoOpSemaphoreAdapter();
                const log = new Log({
                    transport: new NoOpLogTransport(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                const debugSpy = vi.spyOn(log, "debug");
                const errorSpy = vi.spyOn(log, "error");
                const error = new Error("refresh failed");
                vi.spyOn(adapter, "refresh").mockRejectedValueOnce(error);
                const enhanced = withPlugin(adapter, withSemaphoreLogging(log));

                await expect(
                    enhanced.refresh("myKey", "slotId", currentDate),
                ).rejects.toThrow(error);

                expect(debugSpy).not.toHaveBeenCalled();
                expect(errorSpy).toHaveBeenCalledExactlyOnceWith(
                    ["refresh failed"],
                    { error },
                );
            });
        });

        describe("method: release", () => {
            test("Should log a debug entry when the call succeeds", async () => {
                const adapter = new NoOpSemaphoreAdapter();
                const log = new Log({
                    transport: new NoOpLogTransport(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                const debugSpy = vi.spyOn(log, "debug");
                const enhanced = withPlugin(adapter, withSemaphoreLogging(log));

                await enhanced.release("myKey", "slotId");

                expect(debugSpy).toHaveBeenCalledExactlyOnceWith(
                    ["release succeeded"],
                    {
                        group: "[Semaphore]",
                        metadata: {
                            adapter: "NoOpSemaphoreAdapter",
                            key: "myKey",
                            slotId: "slotId",
                            hasReleased: true,
                        },
                    },
                );
            });

            test("Should log an error entry and rethrow when the call fails", async () => {
                const adapter = new NoOpSemaphoreAdapter();
                const log = new Log({
                    transport: new NoOpLogTransport(),
                    executionContext: new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    }),
                });
                const debugSpy = vi.spyOn(log, "debug");
                const errorSpy = vi.spyOn(log, "error");
                const error = new Error("release failed");
                vi.spyOn(adapter, "release").mockRejectedValueOnce(error);
                const enhanced = withPlugin(adapter, withSemaphoreLogging(log));

                await expect(
                    enhanced.release("myKey", "slotId"),
                ).rejects.toThrow(error);

                expect(debugSpy).not.toHaveBeenCalled();
                expect(errorSpy).toHaveBeenCalledExactlyOnceWith(
                    ["release failed"],
                    { error },
                );
            });
        });
    },
);
