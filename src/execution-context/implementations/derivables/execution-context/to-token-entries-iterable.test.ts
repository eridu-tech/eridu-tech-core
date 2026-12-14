/**
 * @module ExecutionContext
 */

import { describe, expect, test } from "vitest";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { ToTokenEntriesIterable } from "@/execution-context/implementations/derivables/execution-context/to-token-entries-iterable.js";

import type {
    ContextEntry,
    ContextToken,
} from "@/execution-context/contracts/_module-exports.js";

describe(
    "class: ToTokenEntriesIterable",
    {
        tags: ["Memory", "Derivables", "Implementations", "ExecutionContext"],
    },
    () => {
        describe("method: [Symbol.iterator]", () => {
            test("Should yield nothing when the source iterable is empty", () => {
                const iterable = new ToTokenEntriesIterable([]);

                expect([...iterable]).toEqual([]);
            });

            test("Should key each entry by the token id", () => {
                const nameToken = contextToken<string>("name");
                const ageToken = contextToken<number>("age");
                const iterable = new ToTokenEntriesIterable<
                    ContextToken,
                    string | number
                >([
                    [nameToken, "Ada"],
                    [ageToken, 30],
                ]);

                expect([...iterable]).toEqual([
                    [nameToken.id, [nameToken, "Ada"]],
                    [ageToken.id, [ageToken, 30]],
                ]);
            });

            test("Should preserve entry order and token identity", () => {
                const firstToken = contextToken<string>("first");
                const secondToken = contextToken<string>("second");
                const iterable = new ToTokenEntriesIterable([
                    [secondToken, "b"],
                    [firstToken, "a"],
                ]);
                const [firstEntry, secondEntry] = [...iterable];

                expect(firstEntry?.[1][0]).toBe(secondToken);
                expect(secondEntry?.[1][0]).toBe(firstToken);
            });

            test("Should keep falsy values", () => {
                const zeroToken = contextToken<number>("zero");
                const emptyToken = contextToken<string>("empty");
                const iterable = new ToTokenEntriesIterable<
                    ContextToken,
                    number | string
                >([
                    [zeroToken, 0],
                    [emptyToken, ""],
                ]);

                expect([...iterable]).toEqual([
                    [zeroToken.id, [zeroToken, 0]],
                    [emptyToken.id, [emptyToken, ""]],
                ]);
            });

            test("Should yield duplicate entries for the same token", () => {
                const token = contextToken<string>("name");
                const iterable = new ToTokenEntriesIterable([
                    [token, "first"],
                    [token, "second"],
                ]);

                expect([...iterable]).toEqual([
                    [token.id, [token, "first"]],
                    [token.id, [token, "second"]],
                ]);
            });

            test("Should not read the source iterable until iterated", () => {
                let reads = 0;
                const token = contextToken<string>("name");
                function* source(): IterableIterator<ContextEntry> {
                    reads++;
                    yield [token, "Ada"];
                }

                const iterable = new ToTokenEntriesIterable(source());
                expect(reads).toBe(0);

                expect([...iterable]).toHaveLength(1);
                expect(reads).toBe(1);
            });
        });
    },
);
