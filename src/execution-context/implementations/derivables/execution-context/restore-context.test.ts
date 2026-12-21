import { describe, expect, test } from "vitest";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/als-execution-context-adapter.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/execution-context/execution-context.js";
import { restoreContext } from "@/execution-context/implementations/derivables/execution-context/restore-context.js";
import { makeSerializableFactory } from "@/execution-context/implementations/derivables/make-serializable-factory/make-serializable-factory.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/super-json-serde.js";

describe(
    "function: restoreContext",
    {
        tags: ["Memory", "Derivables", "Implementations", "ExecutionContext"],
    },
    () => {
        test("Should restore serialized entries for the scope and return its result", () => {
            const executionContext = new ExecutionContext({
                adapter: new AlsExecutionContextAdapter(),
            });
            const makeSerializable = makeSerializableFactory(
                new SuperJsonSerde(),
            );
            const nameToken = makeSerializable(contextToken<string>("name"));
            const countToken = makeSerializable(contextToken<number>("count"));

            const result = restoreContext(
                [
                    [nameToken, "Ada"],
                    [countToken, 2],
                ],
                executionContext,
                () => ({
                    name: executionContext.get(nameToken),
                    count: executionContext.get(countToken),
                }),
            );

            expect(result).toEqual({ name: "Ada", count: 2 });
        });

        test("Should not leak restored entries outside the scope", () => {
            const executionContext = new ExecutionContext({
                adapter: new AlsExecutionContextAdapter(),
            });
            const makeSerializable = makeSerializableFactory(
                new SuperJsonSerde(),
            );
            const nameToken = makeSerializable(contextToken<string>("name"));

            restoreContext([[nameToken, "Ada"]], executionContext, () => {
                expect(executionContext.get(nameToken)).toBe("Ada");
            });

            expect(executionContext.get(nameToken)).toBeNull();
        });

        test("Should replace context inherited from the current scope", () => {
            const executionContext = new ExecutionContext({
                adapter: new AlsExecutionContextAdapter(),
            });
            const makeSerializable = makeSerializableFactory(
                new SuperJsonSerde(),
            );
            const serializableToken = makeSerializable(
                contextToken<string>("serializable"),
            );
            const localToken = contextToken<string>("local");

            executionContext.run(() => {
                executionContext.put(localToken, "outer");

                const observed = restoreContext(
                    [[serializableToken, "restored"]],
                    executionContext,
                    () => ({
                        serializable: executionContext.get(serializableToken),
                        local: executionContext.get(localToken),
                    }),
                );

                expect(observed).toEqual({
                    serializable: "restored",
                    local: null,
                });
                expect(executionContext.get(localToken)).toBe("outer");
            });
        });

        test("Should clear inherited context when there are no serialized entries", () => {
            const executionContext = new ExecutionContext({
                adapter: new AlsExecutionContextAdapter(),
            });
            const localToken = contextToken<string>("local");

            executionContext.run(() => {
                executionContext.put(localToken, "outer");

                const observed = restoreContext([], executionContext, () => {
                    return executionContext.get(localToken);
                });

                expect(observed).toBeNull();
                expect(executionContext.get(localToken)).toBe("outer");
            });
        });
    },
);
