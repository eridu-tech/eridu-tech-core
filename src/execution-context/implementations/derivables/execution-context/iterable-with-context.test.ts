/**
 * @module ExecutionContext
 */

import { describe, expect, test } from "vitest";

import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/als-execution-context-adapter.js";
import { Context } from "@/execution-context/implementations/derivables/execution-context/context.js";
import { IterableWithContext } from "@/execution-context/implementations/derivables/execution-context/iterable-with-context.js";

import type { IContext } from "@/execution-context/contracts/_module-exports.js";

describe(
    "class: IterableWithContext",
    {
        tags: ["Memory", "Derivables", "Implementations", "ExecutionContext"],
    },
    () => {
        test("Should yield all values of the source iterable", () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const iterable = new IterableWithContext(
                [1, 2, 3],
                new Context(),
                storage,
            );

            expect([...iterable]).toEqual([1, 2, 3]);
        });

        test("Should create a new iterator each time it is iterated", () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const iterable = new IterableWithContext(
                [1, 2],
                new Context(),
                storage,
            );

            expect([...iterable]).toEqual([...iterable]);
        });

        test("Should make the context active while advancing the source iterator", () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const context = new Context();
            const seen: Array<IContext | null> = [];
            const source: Iterable<number> = {
                [Symbol.iterator]() {
                    return {
                        next() {
                            seen.push(storage.get());
                            return { done: false as const, value: 1 };
                        },
                    };
                },
            };
            const iterable = new IterableWithContext(source, context, storage);

            iterable[Symbol.iterator]().next();

            expect(seen).toEqual([context]);
        });

        test("Should make the context active while calling return", () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const context = new Context();
            const seen: Array<IContext | null> = [];
            const source: Iterable<number> = {
                [Symbol.iterator]() {
                    return {
                        next() {
                            return { done: false as const, value: 1 };
                        },
                        return() {
                            seen.push(storage.get());
                            return { done: true as const, value: undefined };
                        },
                    };
                },
            };
            const iterable = new IterableWithContext(source, context, storage);

            iterable[Symbol.iterator]().return?.();

            expect(seen).toEqual([context]);
        });

        test("Should make the context active while calling throw", () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const context = new Context();
            const seen: Array<IContext | null> = [];
            const source: Iterable<number> = {
                [Symbol.iterator]() {
                    return {
                        next() {
                            return { done: false as const, value: 1 };
                        },
                        throw() {
                            seen.push(storage.get());
                            return { done: true as const, value: undefined };
                        },
                    };
                },
            };
            const iterable = new IterableWithContext(source, context, storage);

            iterable[Symbol.iterator]().throw?.(new Error("boom"));

            expect(seen).toEqual([context]);
        });

        test("Should restore the previous context after advancing", () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const outerContext = new Context();
            const context = new Context();
            const iterable = new IterableWithContext([1], context, storage);

            storage.run(outerContext, () => {
                iterable[Symbol.iterator]().next();
                expect(storage.get()).toBe(outerContext);
            });
        });

        test("Should forward values sent into next", () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const received: Array<unknown> = [];
            const source: Iterable<number> = {
                [Symbol.iterator]() {
                    return {
                        next(value?: unknown) {
                            received.push(value);
                            return { done: false as const, value: 1 };
                        },
                    };
                },
            };
            const iterator = new IterableWithContext(
                source,
                new Context(),
                storage,
            )[Symbol.iterator]();

            iterator.next();
            iterator.next("sent");

            expect(received).toEqual([undefined, "sent"]);
        });

        test("Should omit return when the source iterator has none", () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const iterator = new IterableWithContext(
                [1],
                new Context(),
                storage,
            )[Symbol.iterator]();

            expect("return" in iterator).toBe(false);
        });

        test("Should omit throw when the source iterator has none", () => {
            const storage = new AlsExecutionContextAdapter<IContext>();
            const iterator = new IterableWithContext(
                [1],
                new Context(),
                storage,
            )[Symbol.iterator]();

            expect("throw" in iterator).toBe(false);
        });
    },
);
