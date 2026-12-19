/**
 * @module ExecutionContext
 */

import { describe, expect, test } from "vitest";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { ContextTokenMap } from "@/execution-context/implementations/derivables/execution-context/context-token-map.js";

describe(
    "class: ContextTokenMap",
    {
        tags: ["Memory", "Derivables", "Implementations", "ExecutionContext"],
    },
    () => {
        describe("constructor", () => {
            test("Should be empty when the iterable is empty", () => {
                const map = new ContextTokenMap<number>([]);

                expect([...map]).toEqual([]);
            });

            test("Should populate entries from the iterable", () => {
                const nameContextToken = contextToken<string>("name");
                const ageContextToken = contextToken<number>("age");
                const map = new ContextTokenMap<unknown>([
                    [nameContextToken, "Ada"],
                    [ageContextToken, 30],
                ]);

                expect([...map]).toEqual([
                    [nameContextToken, "Ada"],
                    [ageContextToken, 30],
                ]);
            });

            test("Should keep the last value when a context token is repeated", () => {
                const nameContextToken = contextToken<string>("name");
                const map = new ContextTokenMap<unknown>([
                    [nameContextToken, "first"],
                    [nameContextToken, "second"],
                ]);

                expect([...map]).toEqual([[nameContextToken, "second"]]);
            });
        });

        describe("method: [Symbol.iterator]", () => {
            test("Should yield entries in insertion order", () => {
                const firstContextToken = contextToken<string>("first");
                const secondContextToken = contextToken<string>("second");
                const thirdContextToken = contextToken<string>("third");
                const map = new ContextTokenMap<unknown>([
                    [thirdContextToken, "c"],
                    [firstContextToken, "a"],
                ]);
                map.set(secondContextToken, "b");

                expect([...map]).toEqual([
                    [thirdContextToken, "c"],
                    [firstContextToken, "a"],
                    [secondContextToken, "b"],
                ]);
            });

            test("Should start a new iteration each time", () => {
                const nameContextToken = contextToken<string>("name");
                const map = new ContextTokenMap<unknown>([
                    [nameContextToken, "Ada"],
                ]);

                expect([...map]).toEqual([...map]);
            });
        });

        describe("method: keys", () => {
            test("Should yield context tokens in insertion order", () => {
                const firstContextToken = contextToken<string>("first");
                const secondContextToken = contextToken<string>("second");
                const map = new ContextTokenMap<unknown>([
                    [firstContextToken, "a"],
                    [secondContextToken, "b"],
                ]);

                expect([...map.keys()]).toEqual([
                    firstContextToken,
                    secondContextToken,
                ]);
            });

            test("Should yield nothing for an empty map", () => {
                const map = new ContextTokenMap<number>([]);

                expect([...map.keys()]).toEqual([]);
            });

            test("Should start a new iteration each time", () => {
                const nameContextToken = contextToken<string>("name");
                const map = new ContextTokenMap<unknown>([
                    [nameContextToken, "Ada"],
                ]);

                expect([...map.keys()]).toEqual([...map.keys()]);
            });
        });

        describe("method: values", () => {
            test("Should yield values in insertion order", () => {
                const firstContextToken = contextToken<string>("first");
                const secondContextToken = contextToken<string>("second");
                const map = new ContextTokenMap<unknown>([
                    [firstContextToken, "a"],
                    [secondContextToken, "b"],
                ]);

                expect([...map.values()]).toEqual(["a", "b"]);
            });

            test("Should keep falsy values", () => {
                const zeroContextToken = contextToken<number>("zero");
                const emptyContextToken = contextToken<string>("empty");
                const map = new ContextTokenMap<unknown>([
                    [zeroContextToken, 0],
                    [emptyContextToken, ""],
                ]);

                expect([...map.values()]).toEqual([0, ""]);
            });

            test("Should yield nothing for an empty map", () => {
                const map = new ContextTokenMap<number>([]);

                expect([...map.values()]).toEqual([]);
            });

            test("Should start a new iteration each time", () => {
                const nameContextToken = contextToken<string>("name");
                const map = new ContextTokenMap<unknown>([
                    [nameContextToken, "Ada"],
                ]);

                expect([...map.values()]).toEqual([...map.values()]);
            });
        });

        describe("method: set", () => {
            test("Should store a value retrievable with get", () => {
                const nameContextToken = contextToken<string>("name");
                const map = new ContextTokenMap<string>([]);

                map.set(nameContextToken, "Ada");

                expect(map.get(nameContextToken)).toBe("Ada");
            });

            test("Should overwrite the value of an existing context token", () => {
                const nameContextToken = contextToken<string>("name");
                const map = new ContextTokenMap<string>([
                    [nameContextToken, "Ada"],
                ]);

                map.set(nameContextToken, "Grace");

                expect(map.get(nameContextToken)).toBe("Grace");
                expect([...map]).toHaveLength(1);
            });

            test("Should treat context tokens with the same label as different keys", () => {
                const firstContextToken = contextToken<string>("name");
                const secondContextToken = contextToken<string>("name");
                const map = new ContextTokenMap<string>([]);

                map.set(firstContextToken, "Ada");
                map.set(secondContextToken, "Grace");

                expect([...map]).toEqual([
                    [firstContextToken, "Ada"],
                    [secondContextToken, "Grace"],
                ]);
            });
        });

        describe("method: get", () => {
            test("Should return undefined for a missing context token", () => {
                const map = new ContextTokenMap<string>([]);

                expect(
                    map.get(contextToken<string>("missing")),
                ).toBeUndefined();
            });

            test("Should keep falsy values", () => {
                const zeroContextToken = contextToken<number>("zero");
                const emptyContextToken = contextToken<string>("empty");
                const map = new ContextTokenMap<unknown>([]);

                map.set(zeroContextToken, 0);
                map.set(emptyContextToken, "");

                expect(map.get(zeroContextToken)).toBe(0);
                expect(map.get(emptyContextToken)).toBe("");
            });
        });

        describe("method: has", () => {
            test("Should return true for an existing context token", () => {
                const nameContextToken = contextToken<string>("name");
                const map = new ContextTokenMap<string>([]);
                map.set(nameContextToken, "Ada");

                expect(map.has(nameContextToken)).toBe(true);
            });

            test("Should return false for a missing context token", () => {
                const map = new ContextTokenMap<string>([]);

                expect(map.has(contextToken<string>("missing"))).toBe(false);
            });

            test("Should match only the same context token identity", () => {
                const map = new ContextTokenMap<string>([]);
                map.set(contextToken<string>("name"), "Ada");

                expect(map.has(contextToken<string>("name"))).toBe(false);
            });
        });

        describe("method: remove", () => {
            test("Should delete the entry", () => {
                const nameContextToken = contextToken<string>("name");
                const map = new ContextTokenMap<string>([
                    [nameContextToken, "Ada"],
                ]);

                map.remove(nameContextToken);

                expect(map.has(nameContextToken)).toBe(false);
                expect(map.get(nameContextToken)).toBeUndefined();
                expect([...map]).toEqual([]);
            });

            test("Should be a no-op for a missing context token", () => {
                const nameContextToken = contextToken<string>("name");
                const map = new ContextTokenMap<string>([
                    [nameContextToken, "Ada"],
                ]);

                map.remove(contextToken<string>("missing"));

                expect([...map]).toEqual([[nameContextToken, "Ada"]]);
            });
        });

        describe("method: clear", () => {
            test("Should remove all entries", () => {
                const nameContextToken = contextToken<string>("name");
                const ageContextToken = contextToken<number>("age");
                const map = new ContextTokenMap<unknown>([
                    [nameContextToken, "Ada"],
                    [ageContextToken, 30],
                ]);

                map.clear();

                expect([...map]).toEqual([]);
                expect(map.has(nameContextToken)).toBe(false);
                expect(map.has(ageContextToken)).toBe(false);
            });

            test("Should be a no-op for an empty map", () => {
                const map = new ContextTokenMap<number>([]);

                map.clear();

                expect([...map]).toEqual([]);
            });
        });
    },
);
