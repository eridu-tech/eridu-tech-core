/**
 * @module HttpRouter
 */

import { describe, expect, test, vi } from "vitest";

import { ParsedMultipartFormData } from "@/http-router/implementations/middlewares/with-temp-file-storage/parsed-multipart-form-data.js";
import { LazyBlob } from "@/lazy-file/lazy-blob.js";
import { LazyFile } from "@/lazy-file/lazy-file.js";

import type { MultipartKeyValue } from "@/http-router/implementations/middlewares/with-temp-file-storage/collect-multipart-fields.js";

function createFields(
    ...entries: Array<MultipartKeyValue>
): Array<MultipartKeyValue> {
    return entries;
}

describe(
    "class: ParsedMultipartFormData",
    { tags: ["Memory", "Middlewares", "Implementations", "HttpRouter"] },
    () => {
        describe("FormData instance", () => {
            test("Should be an instance of ParsedMultipartFormData", () => {
                const formData = new ParsedMultipartFormData([]);

                expect(formData).toBeInstanceOf(ParsedMultipartFormData);
            });

            test("Should be an instance of FormData", () => {
                const formData = new ParsedMultipartFormData([]);

                expect(formData).toBeInstanceOf(FormData);
            });

            test("Should have FormData in its prototype chain", () => {
                const formData = new ParsedMultipartFormData([]);

                // eslint-disable-next-line no-prototype-builtins
                expect(FormData.prototype.isPrototypeOf(formData)).toBe(true);
            });

            test("Should report the FormData tag", () => {
                const formData = new ParsedMultipartFormData([]);

                expect(formData[Symbol.toStringTag]).toBe("FormData");
            });

            test("Should be usable through a FormData typed reference", () => {
                const formData: FormData = new ParsedMultipartFormData(
                    createFields(["a", "1"]),
                );

                expect([...formData.entries()]).toEqual([["a", "1"]]);
            });
        });

        describe("constructor", () => {
            test("Should expose the parsed fields in order", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["first", "1"], ["second", "2"]),
                );

                expect([...formData.entries()]).toEqual([
                    ["first", "1"],
                    ["second", "2"],
                ]);
            });

            test("Should keep parsed file fields", () => {
                const file = new LazyFile(["content"], "file.txt", {
                    type: "text/plain",
                });
                const formData = new ParsedMultipartFormData(
                    createFields(["file", file]),
                );

                expect(formData.get("file")).toBe(file);
            });

            test("Should mutate the provided fields array", () => {
                const fields = createFields(["a", "1"]);
                const formData = new ParsedMultipartFormData(fields);

                formData.append("b", "2");

                expect(fields).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                ]);
            });
        });

        describe("method: append", () => {
            test("Should append entries in order without replacing duplicates", () => {
                const formData = new ParsedMultipartFormData([]);

                formData.append("a", "1");
                formData.append("b", "2");
                formData.append("a", "3");

                expect([...formData.entries()]).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                    ["a", "3"],
                ]);
            });

            test("Should convert a Blob to a File with the default name", async () => {
                const formData = new ParsedMultipartFormData([]);

                formData.append(
                    "file",
                    new Blob(["hello"], { type: "text/plain" }),
                );

                const value = formData.get("file") as LazyFile;
                expect(value).toBeInstanceOf(LazyFile);
                expect(value).toBeInstanceOf(File);
                expect(value.name).toBe("blob");
                expect(value.type).toBe("text/plain");
                expect(value.size).toBe(5);
                await expect(value.text()).resolves.toBe("hello");
            });

            test("Should use the provided filename for a Blob", () => {
                const formData = new ParsedMultipartFormData([]);

                formData.append(
                    "file",
                    new Blob(["x"], { type: "text/plain" }),
                    "custom.bin",
                );

                expect((formData.get("file") as File).name).toBe("custom.bin");
            });

            test("Should keep File values as they are", () => {
                const file = new File(["x"], "original.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const formData = new ParsedMultipartFormData([]);

                formData.append("file", file);

                expect(formData.get("file")).toBe(file);
            });

            test("Should convert non-Blob values to strings", () => {
                const formData = new ParsedMultipartFormData([]);

                formData.append("number", 42);
                formData.append("boolean", true);

                expect(formData.get("number")).toBe("42");
                expect(formData.get("boolean")).toBe("true");
            });
        });

        describe("method: set", () => {
            test("Should append when the name does not exist", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"]),
                );

                formData.set("b", "2");

                expect([...formData.entries()]).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                ]);
            });

            test("Should replace the first entry in place and remove duplicates", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"], ["a", "3"]),
                );

                formData.set("a", "X");

                expect([...formData.entries()]).toEqual([
                    ["a", "X"],
                    ["b", "2"],
                ]);
            });

            test("Should convert a Blob like append does", () => {
                const formData = new ParsedMultipartFormData([]);

                formData.set(
                    "file",
                    new Blob(["hello"], { type: "text/plain" }),
                    "hello.txt",
                );

                const value = formData.get("file") as LazyFile;
                expect(value).toBeInstanceOf(LazyFile);
                expect(value.name).toBe("hello.txt");
                expect(value.size).toBe(5);
            });
        });

        describe("method: get", () => {
            test("Should return the first value for a name", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["a", "2"]),
                );

                expect(formData.get("a")).toBe("1");
            });

            test("Should return null when the name does not exist", () => {
                const formData = new ParsedMultipartFormData([]);

                expect(formData.get("missing")).toBeNull();
            });
        });

        describe("method: getAll", () => {
            test("Should return all values for a name in order", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"], ["a", "3"]),
                );

                expect(formData.getAll("a")).toEqual(["1", "3"]);
            });

            test("Should return an empty array when the name does not exist", () => {
                const formData = new ParsedMultipartFormData([]);

                expect(formData.getAll("missing")).toEqual([]);
            });
        });

        describe("method: has", () => {
            test("Should return true when the name exists", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"]),
                );

                expect(formData.has("a")).toBe(true);
            });

            test("Should return false when the name does not exist", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"]),
                );

                expect(formData.has("missing")).toBe(false);
            });
        });

        describe("method: delete", () => {
            test("Should remove all entries with the name", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"], ["a", "3"]),
                );

                formData.delete("a");

                expect([...formData.entries()]).toEqual([["b", "2"]]);
            });

            test("Should keep the entries when the name does not exist", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"]),
                );

                formData.delete("missing");

                expect([...formData.entries()]).toEqual([["a", "1"]]);
            });
        });

        describe("iterators", () => {
            test("Should iterate keys in insertion order", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"]),
                );

                expect([...formData.keys()]).toEqual(["a", "b"]);
            });

            test("Should iterate values in insertion order", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"]),
                );

                expect([...formData.values()]).toEqual(["1", "2"]);
            });

            test("Should iterate entries in insertion order", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"]),
                );

                expect([...formData.entries()]).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                ]);
            });

            test("Should return file values from the entries and values iterators", () => {
                const file = new LazyFile(["content"], "file.txt", {
                    type: "text/plain",
                });
                const formData = new ParsedMultipartFormData(
                    createFields(["file", file]),
                );

                const entries = [...formData.entries()];
                const values = [...formData.values()];

                expect(entries[0]?.[1]).toBe(file);
                expect(values[0]).toBe(file);
            });

            test("Should alias Symbol.iterator to entries", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"]),
                );

                expect([...formData]).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                ]);
            });
        });

        describe("method: forEach", () => {
            test("Should invoke the callback with value, name and the form data", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"]),
                );
                const callback = vi.fn();

                formData.forEach(callback);

                expect(callback).toHaveBeenNthCalledWith(1, "1", "a", formData);
                expect(callback).toHaveBeenNthCalledWith(2, "2", "b", formData);
            });

            test("Should use the provided thisArg", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"]),
                );
                const context = { marker: true };
                const contexts: Array<unknown> = [];

                formData.forEach(function (this: unknown) {
                    contexts.push(this);
                }, context);

                expect(contexts).toEqual([context]);
            });
        });
    },
);

describe(
    "class: ParsedMultipartFormData with LazyBlob and LazyFile values",
    { tags: ["Memory", "Middlewares", "Implementations", "HttpRouter"] },
    () => {
        describe("constructor", () => {
            test("Should expose the parsed fields in order", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["first", "1"], ["second", "2"]),
                );

                expect([...formData.entries()]).toEqual([
                    ["first", "1"],
                    ["second", "2"],
                ]);
            });

            test("Should keep parsed LazyFile fields", () => {
                const file = new LazyFile(["content"], "file.txt", {
                    type: "text/plain",
                });
                const formData = new ParsedMultipartFormData(
                    createFields(["file", file]),
                );

                expect(formData.get("file")).toBe(file);
            });

            test("Should mutate the provided fields array", () => {
                const fields = createFields(["a", "1"]);
                const formData = new ParsedMultipartFormData(fields);

                formData.append("b", "2");

                expect(fields).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                ]);
            });
        });

        describe("method: append", () => {
            test("Should append entries in order without replacing duplicates", () => {
                const formData = new ParsedMultipartFormData([]);

                formData.append("a", "1");
                formData.append("b", "2");
                formData.append("a", "3");

                expect([...formData.entries()]).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                    ["a", "3"],
                ]);
            });

            test("Should convert a LazyBlob to a LazyFile with the default name", async () => {
                const formData = new ParsedMultipartFormData([]);

                formData.append(
                    "file",
                    new LazyBlob(["hello"], { type: "text/plain" }),
                );

                const value = formData.get("file") as LazyFile;
                expect(value).toBeInstanceOf(LazyFile);
                expect(value).toBeInstanceOf(File);
                expect(value.name).toBe("blob");
                expect(value.type).toBe("text/plain");
                expect(value.size).toBe(5);
                await expect(value.text()).resolves.toBe("hello");
            });

            test("Should use the provided filename for a LazyBlob", () => {
                const formData = new ParsedMultipartFormData([]);

                formData.append(
                    "file",
                    new LazyBlob(["x"], { type: "text/plain" }),
                    "custom.bin",
                );

                expect((formData.get("file") as File).name).toBe("custom.bin");
            });

            test("Should keep LazyFile values as they are", () => {
                const file = new LazyFile(["x"], "original.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const formData = new ParsedMultipartFormData([]);

                formData.append("file", file);

                expect(formData.get("file")).toBe(file);
            });

            test("Should convert non-Blob values to strings", () => {
                const formData = new ParsedMultipartFormData([]);

                formData.append("number", 42);
                formData.append("boolean", true);

                expect(formData.get("number")).toBe("42");
                expect(formData.get("boolean")).toBe("true");
            });
        });

        describe("method: set", () => {
            test("Should append when the name does not exist", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"]),
                );

                formData.set("b", "2");

                expect([...formData.entries()]).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                ]);
            });

            test("Should replace the first entry in place and remove duplicates", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"], ["a", "3"]),
                );

                formData.set("a", "X");

                expect([...formData.entries()]).toEqual([
                    ["a", "X"],
                    ["b", "2"],
                ]);
            });

            test("Should convert a LazyBlob like append does", () => {
                const formData = new ParsedMultipartFormData([]);

                formData.set(
                    "file",
                    new LazyBlob(["hello"], { type: "text/plain" }),
                    "hello.txt",
                );

                const value = formData.get("file") as LazyFile;
                expect(value).toBeInstanceOf(LazyFile);
                expect(value.name).toBe("hello.txt");
                expect(value.size).toBe(5);
            });
        });

        describe("method: get", () => {
            test("Should return the first value for a name", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["a", "2"]),
                );

                expect(formData.get("a")).toBe("1");
            });

            test("Should return null when the name does not exist", () => {
                const formData = new ParsedMultipartFormData([]);

                expect(formData.get("missing")).toBeNull();
            });
        });

        describe("method: getAll", () => {
            test("Should return all values for a name in order", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"], ["a", "3"]),
                );

                expect(formData.getAll("a")).toEqual(["1", "3"]);
            });

            test("Should return an empty array when the name does not exist", () => {
                const formData = new ParsedMultipartFormData([]);

                expect(formData.getAll("missing")).toEqual([]);
            });
        });

        describe("method: has", () => {
            test("Should return true when the name exists", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"]),
                );

                expect(formData.has("a")).toBe(true);
            });

            test("Should return false when the name does not exist", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"]),
                );

                expect(formData.has("missing")).toBe(false);
            });
        });

        describe("method: delete", () => {
            test("Should remove all entries with the name", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"], ["a", "3"]),
                );

                formData.delete("a");

                expect([...formData.entries()]).toEqual([["b", "2"]]);
            });

            test("Should keep the entries when the name does not exist", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"]),
                );

                formData.delete("missing");

                expect([...formData.entries()]).toEqual([["a", "1"]]);
            });
        });

        describe("iterators", () => {
            test("Should iterate keys in insertion order", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"]),
                );

                expect([...formData.keys()]).toEqual(["a", "b"]);
            });

            test("Should iterate values in insertion order", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"]),
                );

                expect([...formData.values()]).toEqual(["1", "2"]);
            });

            test("Should iterate entries in insertion order", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"]),
                );

                expect([...formData.entries()]).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                ]);
            });

            test("Should return LazyFile values from the entries and values iterators", () => {
                const file = new LazyFile(["content"], "file.txt", {
                    type: "text/plain",
                });
                const formData = new ParsedMultipartFormData(
                    createFields(["file", file]),
                );

                const entries = [...formData.entries()];
                const values = [...formData.values()];

                expect(entries[0]?.[1]).toBe(file);
                expect(values[0]).toBe(file);
            });

            test("Should alias Symbol.iterator to entries", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"]),
                );

                expect([...formData]).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                ]);
            });
        });

        describe("method: forEach", () => {
            test("Should invoke the callback with value, name and the form data", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"], ["b", "2"]),
                );
                const callback = vi.fn();

                formData.forEach(callback);

                expect(callback).toHaveBeenNthCalledWith(1, "1", "a", formData);
                expect(callback).toHaveBeenNthCalledWith(2, "2", "b", formData);
            });

            test("Should use the provided thisArg", () => {
                const formData = new ParsedMultipartFormData(
                    createFields(["a", "1"]),
                );
                const context = { marker: true };
                const contexts: Array<unknown> = [];

                formData.forEach(function (this: unknown) {
                    contexts.push(this);
                }, context);

                expect(contexts).toEqual([context]);
            });
        });
    },
);
