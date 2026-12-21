import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import {
    contextToken,
    NotFoundExecutionContextError,
} from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/als-execution-context-adapter.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/execution-context/execution-context.js";
import { ProxyExecutionContext } from "@/execution-context/implementations/derivables/proxy-execution-context/proxy-execution-context.js";

import type { DiToken } from "@/di/contracts/_module-exports.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";

describe(
    "class: ProxyExecutionContext",
    {
        tags: ["Memory", "Derivables", "Implementations", "ExecutionContext"],
    },
    () => {
        let container: Container;
        let executionContext: ProxyExecutionContext;
        let executionContextToken: DiToken<IExecutionContext>;

        beforeEach(async () => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            executionContextToken = container.registerFactory({
                label: "executionContext",
                factory: () => {
                    return new ExecutionContext({
                        adapter: new AlsExecutionContextAdapter(),
                    });
                },
                deps: {},
            });
            executionContext = new ProxyExecutionContext({
                get: () => {
                    return container.resolveOrFail(executionContextToken);
                },
            });

            await container.init();
        });

        test("Should delegate run and return its value:", () => {
            const result = executionContext.run(() => {
                return "result";
            });

            expect(result).toBe("result");
        });
        test("Should delegate runStream:", () => {
            const token = contextToken<number>("counter");

            const result = executionContext.run(() => {
                executionContext.put(token, 1);

                return [
                    ...executionContext.runStream(
                        (function* () {
                            yield executionContext.get(token);
                        })(),
                    ),
                ];
            });

            expect(result).toEqual([1]);
        });
        test("Should delegate reads and writes:", () => {
            const token = contextToken<string>("token");

            const result = executionContext.run(() => {
                executionContext.put(token, "value");
                return executionContext.get(token);
            });

            expect(result).toBe("value");
        });
        test("Should apply chained mutations to the same context:", () => {
            const name = contextToken<string>("name");
            const age = contextToken<number>("age");

            const result = executionContext.run(() => {
                executionContext.put(name, "John");
                executionContext.put(age, 30);
                return [executionContext.get(name), executionContext.get(age)];
            });

            expect(result).toStrictEqual(["John", 30]);
        });
        test("Should delegate every mutation method:", () => {
            const count = contextToken<number>("count");
            const items = contextToken<Array<number>>("items");

            const result = executionContext.run(() => {
                executionContext.put(count, 0);
                executionContext.putIncrement(count);
                executionContext.putIncrement(count, { nbr: 5 });
                executionContext.putDecrement(count, { nbr: 2 });
                executionContext.updateIncrement(count);
                executionContext.updateDecrement(count);
                executionContext.add(count, 100);
                executionContext.update(count, 10);
                executionContext.putPush(items, 1);
                executionContext.putPush(items, 2, 3);
                executionContext.updatePush(items, 4);

                const values = {
                    count: executionContext.get(count),
                    items: executionContext.get(items),
                };

                executionContext.remove(items);

                return {
                    values,
                    itemsAfterRemove: executionContext.get(items),
                };
            });

            expect(result).toStrictEqual({
                values: {
                    count: 10,
                    items: [1, 2, 3, 4],
                },
                itemsAfterRemove: null,
            });
        });
        test("Should delegate read checks and default values:", () => {
            const items = contextToken<Array<number>>("items");
            const missingToken = contextToken<string>("missingToken");

            const result = executionContext.run(() => {
                executionContext.putPush(items, 1, 2, 3);

                return {
                    contains: executionContext.contains(items, 2),
                    exists: executionContext.exists(items),
                    missing: executionContext.missing(missingToken),
                    getOr: executionContext.getOr(missingToken, "fallback"),
                };
            });

            expect(result).toStrictEqual({
                contains: true,
                exists: true,
                missing: true,
                getOr: "fallback",
            });
        });
        test("Should delegate getOrFail:", () => {
            const errors: Array<unknown> = [];

            executionContext.run(() => {
                try {
                    executionContext.getOrFail(
                        contextToken<string>("missingToken"),
                    );
                } catch (reason: unknown) {
                    errors.push(reason);
                }
            });

            expect(errors).toHaveLength(1);
            expect(errors[0]).toBeInstanceOf(NotFoundExecutionContextError);
        });
        test("Should delegate when:", () => {
            const token = contextToken<number>("token");

            const result = executionContext.run(() => {
                executionContext.put(token, 1);
                executionContext.when(true, (context) => {
                    context.put(token, 5);
                    return context;
                });
                return executionContext.get(token);
            });

            expect(result).toBe(5);
        });
    },
);
