import { describe, test, expect, vi } from "vite-plus/test";

import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/als-execution-context-adapter.js";
import type { InvocableFn } from "@/utilities/_module-exports.js";

describe(
    "class: AlsExecutionContextAdapter",
    { tags: ["Memory", "Adapters", "Implementations", "ExecutionContext"] },
    () => {
        describe("method: get", () => {
            test("Should return null when no context is set", () => {
                const adapter = new AlsExecutionContextAdapter<string>();
                expect(adapter.get()).toBeNull();
            });
            test("Should return the context value during run()", () => {
                const adapter = new AlsExecutionContextAdapter<string>();
                const contextValue = "test-context";

                const observed = adapter.run(contextValue, () => adapter.get());

                expect(observed).toBe(contextValue);
            });
            test("Should return null after run() completes", () => {
                const adapter = new AlsExecutionContextAdapter<string>();
                adapter.run("test-context", () => {
                    // Context is available inside
                });
                // Context should be cleared after run completes
                expect(adapter.get()).toBeNull();
            });
        });
        describe("method: run", () => {
            test("Should execute the provided function", () => {
                const adapter = new AlsExecutionContextAdapter<string>();
                const fn = vi.fn<InvocableFn<[], void>>();

                adapter.run("context", fn);

                expect(fn).toHaveBeenCalledOnce();
            });
            test("Should return the function's return value", () => {
                const adapter = new AlsExecutionContextAdapter<string>();
                const expectedValue = 42;

                const result = adapter.run("context", () => {
                    return expectedValue;
                });

                expect(result).toBe(expectedValue);
            });
            test("Should work with different value types", () => {
                const numberAdapter = new AlsExecutionContextAdapter<number>();
                const observedNumber = numberAdapter.run(123, () => numberAdapter.get());

                const objectAdapter = new AlsExecutionContextAdapter<{
                    key: string;
                }>();
                const obj = { key: "value" };
                const observedObject = objectAdapter.run(obj, () => objectAdapter.get());

                expect(observedNumber).toBe(123);
                expect(observedObject).toBe(obj);
            });
            test("Should work with nested calls maintain separate contexts", () => {
                const adapter = new AlsExecutionContextAdapter<string>();
                const observations: Array<string | null> = [];

                adapter.run("outer", () => {
                    observations.push(adapter.get());

                    adapter.run("inner", () => {
                        observations.push(adapter.get());
                    });

                    // After inner context completes, outer context is restored
                    observations.push(adapter.get());
                });

                // After all contexts complete, should be null
                observations.push(adapter.get());

                expect(observations).toEqual(["outer", "inner", "outer", null]);
            });
            test("Should maintain separate storage when independent adapter instances are used", () => {
                const adapter1 = new AlsExecutionContextAdapter<string>();
                const adapter2 = new AlsExecutionContextAdapter<string>();
                const observations: Array<{
                    adapter1: string | null;
                    adapter2: string | null;
                }> = [];

                adapter1.run("adapter1-context", () => {
                    adapter2.run("adapter2-context", () => {
                        observations.push({
                            adapter1: adapter1.get(),
                            adapter2: adapter2.get(),
                        });
                    });
                });

                expect(observations).toEqual([
                    {
                        adapter1: "adapter1-context",
                        adapter2: "adapter2-context",
                    },
                ]);
            });
            test("Should modify and use context", () => {
                const adapter = new AlsExecutionContextAdapter<{
                    count: number;
                }>();
                const context = { count: 0 };
                const resolved: Array<unknown> = [];

                const result = adapter.run(context, () => {
                    const current = adapter.get();
                    resolved.push(current);
                    if (current) {
                        current.count += 1;
                        return current.count;
                    }
                    return 0;
                });

                expect(resolved).toEqual([context]);
                expect(result).toBe(1);
                expect(context.count).toBe(1);
            });
        });
    },
);
