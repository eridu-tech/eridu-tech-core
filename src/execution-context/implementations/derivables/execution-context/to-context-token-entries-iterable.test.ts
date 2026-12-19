/**
 * @module ExecutionContext
 */

import { describe, expect, test } from "vitest";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { ToContextTokenEntriesIterable } from "@/execution-context/implementations/derivables/execution-context/to-context-token-entries-iterable.js";

import type {
    ContextEntry,
    ContextToken,
} from "@/execution-context/contracts/_module-exports.js";

describe(
    "class: ToContextTokenEntriesIterable",
    {
        tags: ["Memory", "Derivables", "Implementations", "ExecutionContext"],
    },
    () => {
        describe("method: [Symbol.iterator]", () => {
            test("Should yield nothing when the source iterable is empty", () => {
                const iterable = new ToContextTokenEntriesIterable([]);

                expect([...iterable]).toEqual([]);
            });

            test("Should key each entry by the context token id", () => {
                const nameContextToken = contextToken<string>("name");
                const ageContextToken = contextToken<number>("age");
                const iterable = new ToContextTokenEntriesIterable<
                    ContextToken,
                    string | number
                >([
                    [nameContextToken, "Ada"],
                    [ageContextToken, 30],
                ]);

                expect([...iterable]).toEqual([
                    [nameContextToken.contextKey, [nameContextToken, "Ada"]],
                    [ageContextToken.contextKey, [ageContextToken, 30]],
                ]);
            });

            test("Should preserve entry order and context token identity", () => {
                const firstContextToken = contextToken<string>("first");
                const secondContextToken = contextToken<string>("second");
                const iterable = new ToContextTokenEntriesIterable([
                    [secondContextToken, "b"],
                    [firstContextToken, "a"],
                ]);
                const [firstEntry, secondEntry] = [...iterable];

                expect(firstEntry?.[1][0]).toBe(secondContextToken);
                expect(secondEntry?.[1][0]).toBe(firstContextToken);
            });

            test("Should keep falsy values", () => {
                const zeroContextToken = contextToken<number>("zero");
                const emptyContextToken = contextToken<string>("empty");
                const iterable = new ToContextTokenEntriesIterable<
                    ContextToken,
                    number | string
                >([
                    [zeroContextToken, 0],
                    [emptyContextToken, ""],
                ]);

                expect([...iterable]).toEqual([
                    [zeroContextToken.contextKey, [zeroContextToken, 0]],
                    [emptyContextToken.contextKey, [emptyContextToken, ""]],
                ]);
            });

            test("Should yield duplicate entries for the same context token", () => {
                const nameContextToken = contextToken<string>("name");
                const iterable = new ToContextTokenEntriesIterable([
                    [nameContextToken, "first"],
                    [nameContextToken, "second"],
                ]);

                expect([...iterable]).toEqual([
                    [nameContextToken.contextKey, [nameContextToken, "first"]],
                    [nameContextToken.contextKey, [nameContextToken, "second"]],
                ]);
            });

            test("Should not read the source iterable until iterated", () => {
                let reads = 0;
                const nameContextToken = contextToken<string>("name");
                function* source(): IterableIterator<ContextEntry> {
                    reads++;
                    yield [nameContextToken, "Ada"];
                }

                const iterable = new ToContextTokenEntriesIterable(source());
                expect(reads).toBe(0);

                expect([...iterable]).toHaveLength(1);
                expect(reads).toBe(1);
            });
        });
    },
);
