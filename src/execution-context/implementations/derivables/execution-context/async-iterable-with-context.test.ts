/**
 * @module ExecutionContext
 */

import { describe, expect, test } from "vitest";

import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/als-execution-context-adapter.js";
import { AsyncIterableWithContext } from "@/execution-context/implementations/derivables/execution-context/async-iterable-with-context.js";
import { Context } from "@/execution-context/implementations/derivables/execution-context/context.js";

import type { IContext } from "@/execution-context/contracts/_module-exports.js";

function toAsyncIterable(values: Array<number>): AsyncIterable<number> {
    return {
        [Symbol.asyncIterator]() {
            const iterator = values[Symbol.iterator]();
            return {
                next() {
                    return Promise.resolve(iterator.next());
                },
            };
        },
    };
}

describe(
    "class: AsyncIterableWithContext",
    {
        tags: ["Memory", "Derivables", "Implementations", "ExecutionContext"],
    },
    () => {
        test("Should yield all values of the source iterable", async () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const iterable = new AsyncIterableWithContext(
                toAsyncIterable([1, 2, 3]),
                new Context(),
                storage,
            );
            const values: Array<number> = [];

            for await (const value of iterable) {
                values.push(value);
            }

            expect(values).toEqual([1, 2, 3]);
        });

        test("Should create a new iterator each time it is iterated", async () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const iterable = new AsyncIterableWithContext(
                toAsyncIterable([1]),
                new Context(),
                storage,
            );

            await expect(
                iterable[Symbol.asyncIterator]().next(),
            ).resolves.toEqual({ done: false, value: 1 });
            await expect(
                iterable[Symbol.asyncIterator]().next(),
            ).resolves.toEqual({ done: false, value: 1 });
        });

        test("Should make the context active while advancing the source iterator", async () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const context = new Context();
            const seen: Array<IContext | null> = [];
            const source: AsyncIterable<number> = {
                [Symbol.asyncIterator]() {
                    return {
                        async next() {
                            await Promise.resolve();
                            seen.push(storage.get());
                            return { done: false as const, value: 1 };
                        },
                    };
                },
            };
            const iterable = new AsyncIterableWithContext(
                source,
                context,
                storage,
            );

            await iterable[Symbol.asyncIterator]().next();

            expect(seen).toEqual([context]);
        });

        test("Should make the context active while calling return", async () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const context = new Context();
            const seen: Array<IContext | null> = [];
            const source: AsyncIterable<number> = {
                [Symbol.asyncIterator]() {
                    return {
                        next() {
                            return Promise.resolve({
                                done: false as const,
                                value: 1,
                            });
                        },
                        async return() {
                            await Promise.resolve();
                            seen.push(storage.get());
                            return { done: true as const, value: undefined };
                        },
                    };
                },
            };
            const iterable = new AsyncIterableWithContext(
                source,
                context,
                storage,
            );

            await iterable[Symbol.asyncIterator]().return?.();

            expect(seen).toEqual([context]);
        });

        test("Should make the context active while calling throw", async () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const context = new Context();
            const seen: Array<IContext | null> = [];
            const source: AsyncIterable<number> = {
                [Symbol.asyncIterator]() {
                    return {
                        next() {
                            return Promise.resolve({
                                done: false as const,
                                value: 1,
                            });
                        },
                        async throw() {
                            await Promise.resolve();
                            seen.push(storage.get());
                            return { done: true as const, value: undefined };
                        },
                    };
                },
            };
            const iterable = new AsyncIterableWithContext(
                source,
                context,
                storage,
            );

            await iterable[Symbol.asyncIterator]().throw?.(new Error("boom"));

            expect(seen).toEqual([context]);
        });

        test("Should restore the previous context after advancing", async () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const outerContext = new Context();
            const iterable = new AsyncIterableWithContext(
                toAsyncIterable([1]),
                new Context(),
                storage,
            );

            await storage.run(outerContext, async () => {
                await iterable[Symbol.asyncIterator]().next();
                expect(storage.get()).toBe(outerContext);
            });
        });

        test("Should forward values sent into next", async () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const received: Array<unknown> = [];
            const source: AsyncIterable<number> = {
                [Symbol.asyncIterator]() {
                    return {
                        next(value?: unknown) {
                            received.push(value);
                            return Promise.resolve({
                                done: false as const,
                                value: 1,
                            });
                        },
                    };
                },
            };
            const iterator = new AsyncIterableWithContext(
                source,
                new Context(),
                storage,
            )[Symbol.asyncIterator]();

            await iterator.next();
            await iterator.next("sent");

            expect(received).toEqual([undefined, "sent"]);
        });

        test("Should omit return when the source iterator has none", () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const source: AsyncIterable<number> = {
                [Symbol.asyncIterator]() {
                    return {
                        next() {
                            return Promise.resolve({
                                done: false as const,
                                value: 1,
                            });
                        },
                    };
                },
            };
            const iterator = new AsyncIterableWithContext(
                source,
                new Context(),
                storage,
            )[Symbol.asyncIterator]();

            expect("return" in iterator).toBe(false);
        });

        test("Should omit throw when the source iterator has none", () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const source: AsyncIterable<number> = {
                [Symbol.asyncIterator]() {
                    return {
                        next() {
                            return Promise.resolve({
                                done: false as const,
                                value: 1,
                            });
                        },
                    };
                },
            };
            const iterator = new AsyncIterableWithContext(
                source,
                new Context(),
                storage,
            )[Symbol.asyncIterator]();

            expect("throw" in iterator).toBe(false);
        });
    },
);
