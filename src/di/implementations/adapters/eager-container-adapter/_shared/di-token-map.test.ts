/**
 * @module DI
 */

import { describe, expect, test } from "vitest";

import { diToken } from "@/di/contracts/_module-exports.js";
import { DiTokenMap } from "@/di/implementations/adapters/eager-container-adapter/_shared/di-token-map.js";
import { UnexpectedError } from "@/utilities/_module-exports.js";

import type { DiToken } from "@/di/contracts/_module-exports.js";

describe(
    "class: DiTokenMap",
    {
        tags: ["Memory", "Adapters", "Di"],
    },
    () => {
        describe("constructor", () => {
            test("Should be empty when the iterable is empty", () => {
                const map = new DiTokenMap<DiToken, number>([]);

                expect([...map]).toEqual([]);
            });

            test("Should populate entries from the iterable", () => {
                const nameToken = diToken<string>("name");
                const ageToken = diToken<number>("age");
                const map = new DiTokenMap<DiToken, unknown>([
                    [nameToken, "Ada"],
                    [ageToken, 30],
                ]);

                expect([...map]).toEqual([
                    [nameToken, "Ada"],
                    [ageToken, 30],
                ]);
            });

            test("Should keep the last value when a token is repeated", () => {
                const token = diToken<string>("name");
                const map = new DiTokenMap<DiToken, unknown>([
                    [token, "first"],
                    [token, "second"],
                ]);

                expect([...map]).toEqual([[token, "second"]]);
            });
        });

        describe("method: [Symbol.iterator]", () => {
            test("Should yield entries in insertion order", () => {
                const firstToken = diToken<string>("first");
                const secondToken = diToken<string>("second");
                const thirdToken = diToken<string>("third");
                const map = new DiTokenMap<DiToken, unknown>([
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
                const token = diToken<string>("name");
                const map = new DiTokenMap<DiToken, unknown>([[token, "Ada"]]);

                expect([...map]).toEqual([...map]);
            });
        });

        describe("method: keys", () => {
            test("Should yield tokens in insertion order", () => {
                const firstToken = diToken<string>("first");
                const secondToken = diToken<string>("second");
                const map = new DiTokenMap<DiToken, unknown>([
                    [firstToken, "a"],
                    [secondToken, "b"],
                ]);

                expect([...map.keys()]).toEqual([firstToken, secondToken]);
            });

            test("Should yield nothing for an empty map", () => {
                const map = new DiTokenMap<DiToken, number>([]);

                expect([...map.keys()]).toEqual([]);
            });

            test("Should start a new iteration each time", () => {
                const token = diToken<string>("name");
                const map = new DiTokenMap<DiToken, unknown>([[token, "Ada"]]);

                expect([...map.keys()]).toEqual([...map.keys()]);
            });
        });

        describe("method: set", () => {
            test("Should store a value retrievable with get", () => {
                const token = diToken<string>("name");
                const map = new DiTokenMap<DiToken, string>([]);

                map.set(token, "Ada");

                expect(map.get(token)).toBe("Ada");
            });

            test("Should overwrite the value of an existing token", () => {
                const token = diToken<string>("name");
                const map = new DiTokenMap<DiToken, string>([[token, "Ada"]]);

                map.set(token, "Grace");

                expect(map.get(token)).toBe("Grace");
                expect([...map]).toHaveLength(1);
            });

            test("Should treat tokens with the same label as different keys", () => {
                const firstToken = diToken<string>("name");
                const secondToken = diToken<string>("name");
                const map = new DiTokenMap<DiToken, string>([]);

                map.set(firstToken, "Ada");
                map.set(secondToken, "Grace");

                expect([...map]).toEqual([
                    [firstToken, "Ada"],
                    [secondToken, "Grace"],
                ]);
            });
        });

        describe("method: addOrFail", () => {
            test("Should add a new entry when the token is not present", () => {
                const token = diToken<string>("name");
                const map = new DiTokenMap<DiToken, string>([]);

                map.addOrFail(token, "Ada");

                expect(map.get(token)).toBe("Ada");
            });

            test("Should throw UnexpectedError when the token already exists", () => {
                const token = diToken<string>("name");
                const map = new DiTokenMap<DiToken, string>([[token, "Ada"]]);

                expect(() => {
                    map.addOrFail(token, "Grace");
                }).toThrow(UnexpectedError);
                expect(map.get(token)).toBe("Ada");
            });

            test("Should allow tokens with the same label as different keys", () => {
                const firstToken = diToken<string>("name");
                const secondToken = diToken<string>("name");
                const map = new DiTokenMap<DiToken, string>([]);

                map.addOrFail(firstToken, "Ada");
                map.addOrFail(secondToken, "Grace");

                expect([...map]).toEqual([
                    [firstToken, "Ada"],
                    [secondToken, "Grace"],
                ]);
            });
        });

        describe("method: get", () => {
            test("Should return undefined for a missing token", () => {
                const map = new DiTokenMap<DiToken, string>([]);

                expect(map.get(diToken<string>("missing"))).toBeUndefined();
            });

            test("Should keep falsy values", () => {
                const zeroToken = diToken<number>("zero");
                const emptyToken = diToken<string>("empty");
                const map = new DiTokenMap<DiToken, unknown>([]);

                map.set(zeroToken, 0);
                map.set(emptyToken, "");

                expect(map.get(zeroToken)).toBe(0);
                expect(map.get(emptyToken)).toBe("");
            });
        });

        describe("method: getOrFail", () => {
            test("Should return the stored value when the token exists", () => {
                const token = diToken<string>("name");
                const map = new DiTokenMap<DiToken, string>([[token, "Ada"]]);

                expect(map.getOrFail(token)).toBe("Ada");
            });

            test("Should keep falsy values", () => {
                const zeroToken = diToken<number>("zero");
                const emptyToken = diToken<string>("empty");
                const map = new DiTokenMap<DiToken, unknown>([
                    [zeroToken, 0],
                    [emptyToken, ""],
                ]);

                expect(map.getOrFail(zeroToken)).toBe(0);
                expect(map.getOrFail(emptyToken)).toBe("");
            });

            test("Should throw UnexpectedError for a missing token", () => {
                const map = new DiTokenMap<DiToken, string>([]);

                expect(() => {
                    map.getOrFail(diToken<string>("missing"));
                }).toThrow(UnexpectedError);
            });
        });

        describe("method: has", () => {
            test("Should return true for an existing token", () => {
                const token = diToken<string>("name");
                const map = new DiTokenMap<DiToken, string>([]);
                map.set(token, "Ada");

                expect(map.has(token)).toBe(true);
            });

            test("Should return false for a missing token", () => {
                const map = new DiTokenMap<DiToken, string>([]);

                expect(map.has(diToken<string>("missing"))).toBe(false);
            });

            test("Should match only the same token identity", () => {
                const map = new DiTokenMap<DiToken, string>([]);
                map.set(diToken<string>("name"), "Ada");

                expect(map.has(diToken<string>("name"))).toBe(false);
            });
        });

        describe("method: remove", () => {
            test("Should delete the entry", () => {
                const token = diToken<string>("name");
                const map = new DiTokenMap<DiToken, string>([[token, "Ada"]]);

                map.remove(token);

                expect(map.has(token)).toBe(false);
                expect(map.get(token)).toBeUndefined();
                expect([...map]).toEqual([]);
            });

            test("Should be a no-op for a missing token", () => {
                const token = diToken<string>("name");
                const map = new DiTokenMap<DiToken, string>([[token, "Ada"]]);

                map.remove(diToken<string>("missing"));

                expect([...map]).toEqual([[token, "Ada"]]);
            });
        });

        describe("method: clear", () => {
            test("Should remove all entries", () => {
                const nameToken = diToken<string>("name");
                const ageToken = diToken<number>("age");
                const map = new DiTokenMap<DiToken, unknown>([
                    [nameToken, "Ada"],
                    [ageToken, 30],
                ]);

                map.clear();

                expect([...map]).toEqual([]);
                expect(map.has(nameToken)).toBe(false);
                expect(map.has(ageToken)).toBe(false);
            });

            test("Should be a no-op for an empty map", () => {
                const map = new DiTokenMap<DiToken, number>([]);

                map.clear();

                expect([...map]).toEqual([]);
            });
        });
    },
);
