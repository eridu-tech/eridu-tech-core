/**
 * @module ExecutionContext
 */

import { describe, expect, test } from "vitest";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { TokenMap } from "@/execution-context/implementations/derivables/execution-context/token-map.js";

import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";

describe(
    "class: TokenMap",
    {
        tags: ["Memory", "Derivables", "Implementations", "ExecutionContext"],
    },
    () => {
        describe("constructor", () => {
            test("Should be empty when the iterable is empty", () => {
                const map = new TokenMap<ContextToken, number>([]);

                expect([...map]).toEqual([]);
            });

            test("Should populate entries from the iterable", () => {
                const nameToken = contextToken<string>("name");
                const ageToken = contextToken<number>("age");
                const map = new TokenMap<ContextToken, unknown>([
                    [nameToken, "Ada"],
                    [ageToken, 30],
                ]);

                expect([...map]).toEqual([
                    [nameToken, "Ada"],
                    [ageToken, 30],
                ]);
            });

            test("Should keep the last value when a token is repeated", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<ContextToken, unknown>([
                    [token, "first"],
                    [token, "second"],
                ]);

                expect([...map]).toEqual([[token, "second"]]);
            });
        });

        describe("method: [Symbol.iterator]", () => {
            test("Should yield entries in insertion order", () => {
                const firstToken = contextToken<string>("first");
                const secondToken = contextToken<string>("second");
                const thirdToken = contextToken<string>("third");
                const map = new TokenMap<ContextToken, unknown>([
                    [thirdToken, "c"],
                    [firstToken, "a"],
                ]);
                map.set(secondToken, "b");

                expect([...map]).toEqual([
                    [thirdToken, "c"],
                    [firstToken, "a"],
                    [secondToken, "b"],
                ]);
            });

            test("Should start a new iteration each time", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<ContextToken, unknown>([
                    [token, "Ada"],
                ]);

                expect([...map]).toEqual([...map]);
            });
        });

        describe("method: keys", () => {
            test("Should yield tokens in insertion order", () => {
                const firstToken = contextToken<string>("first");
                const secondToken = contextToken<string>("second");
                const map = new TokenMap<ContextToken, unknown>([
                    [firstToken, "a"],
                    [secondToken, "b"],
                ]);

                expect([...map.keys()]).toEqual([firstToken, secondToken]);
            });

            test("Should yield nothing for an empty map", () => {
                const map = new TokenMap<ContextToken, number>([]);

                expect([...map.keys()]).toEqual([]);
            });

            test("Should start a new iteration each time", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<ContextToken, unknown>([
                    [token, "Ada"],
                ]);

                expect([...map.keys()]).toEqual([...map.keys()]);
            });
        });

        describe("method: values", () => {
            test("Should yield values in insertion order", () => {
                const firstToken = contextToken<string>("first");
                const secondToken = contextToken<string>("second");
                const map = new TokenMap<ContextToken, unknown>([
                    [firstToken, "a"],
                    [secondToken, "b"],
                ]);

                expect([...map.values()]).toEqual(["a", "b"]);
            });

            test("Should keep falsy values", () => {
                const zeroToken = contextToken<number>("zero");
                const emptyToken = contextToken<string>("empty");
                const map = new TokenMap<ContextToken, unknown>([
                    [zeroToken, 0],
                    [emptyToken, ""],
                ]);

                expect([...map.values()]).toEqual([0, ""]);
            });

            test("Should yield nothing for an empty map", () => {
                const map = new TokenMap<ContextToken, number>([]);

                expect([...map.values()]).toEqual([]);
            });

            test("Should start a new iteration each time", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<ContextToken, unknown>([
                    [token, "Ada"],
                ]);

                expect([...map.values()]).toEqual([...map.values()]);
            });
        });

        describe("method: set", () => {
            test("Should store a value retrievable with get", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<ContextToken, string>([]);

                map.set(token, "Ada");

                expect(map.get(token)).toBe("Ada");
            });

            test("Should overwrite the value of an existing token", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<ContextToken, string>([
                    [token, "Ada"],
                ]);

                map.set(token, "Grace");

                expect(map.get(token)).toBe("Grace");
                expect([...map]).toHaveLength(1);
            });

            test("Should treat tokens with the same label as different keys", () => {
                const firstToken = contextToken<string>("name");
                const secondToken = contextToken<string>("name");
                const map = new TokenMap<ContextToken, string>([]);

                map.set(firstToken, "Ada");
                map.set(secondToken, "Grace");

                expect([...map]).toEqual([
                    [firstToken, "Ada"],
                    [secondToken, "Grace"],
                ]);
            });
        });

        describe("method: get", () => {
            test("Should return undefined for a missing token", () => {
                const map = new TokenMap<ContextToken, string>([]);

                expect(
                    map.get(contextToken<string>("missing")),
                ).toBeUndefined();
            });

            test("Should keep falsy values", () => {
                const zeroToken = contextToken<number>("zero");
                const emptyToken = contextToken<string>("empty");
                const map = new TokenMap<ContextToken, unknown>([]);

                map.set(zeroToken, 0);
                map.set(emptyToken, "");

                expect(map.get(zeroToken)).toBe(0);
                expect(map.get(emptyToken)).toBe("");
            });
        });

        describe("method: has", () => {
            test("Should return true for an existing token", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<ContextToken, string>([]);
                map.set(token, "Ada");

                expect(map.has(token)).toBe(true);
            });

            test("Should return false for a missing token", () => {
                const map = new TokenMap<ContextToken, string>([]);

                expect(map.has(contextToken<string>("missing"))).toBe(false);
            });

            test("Should match only the same token identity", () => {
                const map = new TokenMap<ContextToken, string>([]);
                map.set(contextToken<string>("name"), "Ada");

                expect(map.has(contextToken<string>("name"))).toBe(false);
            });
        });

        describe("method: remove", () => {
            test("Should delete the entry", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<ContextToken, string>([
                    [token, "Ada"],
                ]);

                map.remove(token);

                expect(map.has(token)).toBe(false);
                expect(map.get(token)).toBeUndefined();
                expect([...map]).toEqual([]);
            });

            test("Should be a no-op for a missing token", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<ContextToken, string>([
                    [token, "Ada"],
                ]);

                map.remove(contextToken<string>("missing"));

                expect([...map]).toEqual([[token, "Ada"]]);
            });
        });

        describe("method: clear", () => {
            test("Should remove all entries", () => {
                const nameToken = contextToken<string>("name");
                const ageToken = contextToken<number>("age");
                const map = new TokenMap<ContextToken, unknown>([
                    [nameToken, "Ada"],
                    [ageToken, 30],
                ]);

                map.clear();

                expect([...map]).toEqual([]);
                expect(map.has(nameToken)).toBe(false);
                expect(map.has(ageToken)).toBe(false);
            });

            test("Should be a no-op for an empty map", () => {
                const map = new TokenMap<ContextToken, number>([]);

                map.clear();

                expect([...map]).toEqual([]);
            });
        });
    },
);
