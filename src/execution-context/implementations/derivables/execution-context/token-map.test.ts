/**
 * @module ExecutionContext
 */

import { describe, expect, test } from "vitest";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { TokenMap } from "@/execution-context/implementations/derivables/execution-context/token-map.js";

describe(
    "class: TokenMap",
    {
        tags: ["Memory", "Derivables", "Implementations", "ExecutionContext"],
    },
    () => {
        describe("constructor", () => {
            test("Should be empty when the iterable is empty", () => {
                const map = new TokenMap<string, number>([]);

                expect([...map]).toEqual([]);
            });

            test("Should populate entries from the iterable", () => {
                const nameToken = contextToken<string>("name");
                const ageToken = contextToken<number>("age");
                const map = new TokenMap<unknown, unknown>([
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
                const map = new TokenMap<unknown, unknown>([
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
                const map = new TokenMap<unknown, unknown>([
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
                const map = new TokenMap<unknown, unknown>([[token, "Ada"]]);

                expect([...map]).toEqual([...map]);
            });
        });

        describe("method: set", () => {
            test("Should store a value retrievable with get", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<string, string>([]);

                map.set(token, "Ada");

                expect(map.get(token)).toBe("Ada");
            });

            test("Should overwrite the value of an existing token", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<string, string>([[token, "Ada"]]);

                map.set(token, "Grace");

                expect(map.get(token)).toBe("Grace");
                expect([...map]).toHaveLength(1);
            });

            test("Should treat tokens with the same label as different keys", () => {
                const firstToken = contextToken<string>("name");
                const secondToken = contextToken<string>("name");
                const map = new TokenMap<string, string>([]);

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
                const map = new TokenMap<string, string>([]);

                expect(
                    map.get(contextToken<string>("missing")),
                ).toBeUndefined();
            });

            test("Should keep falsy values", () => {
                const zeroToken = contextToken<number>("zero");
                const emptyToken = contextToken<string>("empty");
                const map = new TokenMap<unknown, unknown>([]);

                map.set(zeroToken, 0);
                map.set(emptyToken, "");

                expect(map.get(zeroToken)).toBe(0);
                expect(map.get(emptyToken)).toBe("");
            });
        });

        describe("method: has", () => {
            test("Should return true for an existing token", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<string, string>([]);
                map.set(token, "Ada");

                expect(map.has(token)).toBe(true);
            });

            test("Should return false for a missing token", () => {
                const map = new TokenMap<string, string>([]);

                expect(map.has(contextToken<string>("missing"))).toBe(false);
            });

            test("Should match only the same token identity", () => {
                const map = new TokenMap<string, string>([]);
                map.set(contextToken<string>("name"), "Ada");

                expect(map.has(contextToken<string>("name"))).toBe(false);
            });
        });

        describe("method: remove", () => {
            test("Should delete the entry", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<string, string>([[token, "Ada"]]);

                map.remove(token);

                expect(map.has(token)).toBe(false);
                expect(map.get(token)).toBeUndefined();
                expect([...map]).toEqual([]);
            });

            test("Should be a no-op for a missing token", () => {
                const token = contextToken<string>("name");
                const map = new TokenMap<string, string>([[token, "Ada"]]);

                map.remove(contextToken<string>("missing"));

                expect([...map]).toEqual([[token, "Ada"]]);
            });
        });
    },
);
