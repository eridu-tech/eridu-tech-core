/**
 * @module HttpRouter
 */

/* eslint-disable @typescript-eslint/no-deprecated -- ParsedMultipartRequest overrides Request.formData; the Node deprecation about parsing multipart bodies does not apply here. */

import { describe, expect, test, vi } from "vitest";

import { ParsedMultipartFormData } from "@/http-router/implementations/middlewares/with-temp-file-storage/parsed-multipart-form-data.js";
import { ParsedMultipartRequest } from "@/http-router/implementations/middlewares/with-temp-file-storage/parsed-multipart-request.js";
import { LazyBlob } from "@/lazy-file/lazy-blob.js";
import { LazyFile } from "@/lazy-file/lazy-file.js";

describe(
    "class: ParsedMultipartRequest",
    { tags: ["Memory", "Middlewares", "Implementations", "HttpRouter"] },
    () => {
        describe("instance", () => {
            test("Should be an instance of ParsedMultipartRequest", () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [],
                );

                expect(request).toBeInstanceOf(ParsedMultipartRequest);
            });

            test("Should be an instance of Request", () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [],
                );

                expect(request).toBeInstanceOf(Request);
            });

            test("Should not be an instance of FormData", () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [],
                );

                expect(request).not.toBeInstanceOf(FormData);
            });

            test("Should keep the url, method and headers of the original request", () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [],
                );

                expect(request.url).toBe("https://example.com/upload");
                expect(request.method).toBe("POST");
                expect(request.headers.get("content-type")).toBe(
                    "multipart/form-data; boundary=test",
                );
            });

            test("Should accept a request whose body was already consumed", async () => {
                const source = new Request("https://example.com/upload", {
                    method: "POST",
                    body: "already consumed",
                });
                await source.text();

                const request = new ParsedMultipartRequest(source, [
                    ["a", "1"],
                ]);
                const formData = await request.formData();

                expect([...formData.entries()]).toEqual([["a", "1"]]);
            });
        });

        describe("method: formData", () => {
            test("Should resolve to a ParsedMultipartFormData", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [],
                );

                const formData = await request.formData();

                expect(formData).toBeInstanceOf(ParsedMultipartFormData);
                expect(formData).toBeInstanceOf(FormData);
            });

            test("Should be usable through a FormData typed reference", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [["a", "1"]],
                );
                const formData: FormData = await request.formData();

                expect([...formData.entries()]).toEqual([["a", "1"]]);
            });

            test("Should expose the parsed fields in order", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [
                        ["first", "1"],
                        ["second", "2"],
                    ],
                );

                const formData = await request.formData();

                expect([...formData.entries()]).toEqual([
                    ["first", "1"],
                    ["second", "2"],
                ]);
            });

            test("Should keep parsed LazyFile fields", async () => {
                const file = new LazyFile(["content"], "file.txt", {
                    type: "text/plain",
                });
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [["file", file]],
                );

                const formData = await request.formData();

                expect(formData.get("file")).toBe(file);
            });

            test("Should not parse the original request body", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        body: "not multipart",
                    }),
                    [["a", "1"]],
                );

                const formData = await request.formData();

                expect([...formData.entries()]).toEqual([["a", "1"]]);
            });

            test("Should return a new FormData instance on each call", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [["a", "1"]],
                );

                const first = await request.formData();
                const second = await request.formData();

                expect(first).not.toBe(second);
            });

            test("Should share the parsed fields across calls", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [["a", "1"]],
                );

                const first = await request.formData();
                first.append("b", "2");
                const second = await request.formData();

                expect([...second.entries()]).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                ]);
            });

            test("Should append entries in order without replacing duplicates", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [],
                );
                const formData = await request.formData();

                formData.append("a", "1");
                formData.append("b", "2");
                formData.append("a", "3");

                expect([...formData.entries()]).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                    ["a", "3"],
                ]);
            });

            test("Should convert a Blob to a LazyFile with the default name", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [],
                );
                const formData = await request.formData();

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

            test("Should convert a LazyBlob to a LazyFile with the default name", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [],
                );
                const formData = await request.formData();

                formData.append(
                    "file",
                    new LazyBlob(["hello"], { type: "text/plain" }),
                );

                const value = formData.get("file") as LazyFile;
                expect(value).toBeInstanceOf(LazyFile);
                expect(value.name).toBe("blob");
                expect(value.type).toBe("text/plain");
                expect(value.size).toBe(5);
                await expect(value.text()).resolves.toBe("hello");
            });

            test("Should use the provided filename for a Blob", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [],
                );
                const formData = await request.formData();

                formData.append(
                    "file",
                    new Blob(["x"], { type: "text/plain" }),
                    "custom.bin",
                );

                expect((formData.get("file") as File).name).toBe("custom.bin");
            });

            test("Should keep File values as they are", async () => {
                const file = new File(["x"], "original.txt", {
                    type: "text/plain",
                    lastModified: 1000,
                });
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [],
                );
                const formData = await request.formData();

                formData.append("file", file);

                expect(formData.get("file")).toBe(file);
            });

            test("Should keep LazyFile values as they are", async () => {
                const file = new LazyFile(["x"], "original.txt", {
                    type: "text/plain",
                });
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [],
                );
                const formData = await request.formData();

                formData.append("file", file);

                expect(formData.get("file")).toBe(file);
            });

            test("Should convert non-Blob values to strings", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [],
                );
                const formData = await request.formData();

                formData.append("number", 42);
                formData.append("boolean", true);

                expect(formData.get("number")).toBe("42");
                expect(formData.get("boolean")).toBe("true");
            });

            test("Should replace the first entry in place and remove duplicates with set", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [
                        ["a", "1"],
                        ["b", "2"],
                        ["a", "3"],
                    ],
                );
                const formData = await request.formData();

                formData.set("a", "X");

                expect([...formData.entries()]).toEqual([
                    ["a", "X"],
                    ["b", "2"],
                ]);
            });

            test("Should return the first value and null for a missing name with get", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [
                        ["a", "1"],
                        ["a", "2"],
                    ],
                );
                const formData = await request.formData();

                expect(formData.get("a")).toBe("1");
                expect(formData.get("missing")).toBeNull();
            });

            test("Should return all values and an empty array with getAll", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [
                        ["a", "1"],
                        ["b", "2"],
                        ["a", "3"],
                    ],
                );
                const formData = await request.formData();

                expect(formData.getAll("a")).toEqual(["1", "3"]);
                expect(formData.getAll("missing")).toEqual([]);
            });

            test("Should report presence with has", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [["a", "1"]],
                );
                const formData = await request.formData();

                expect(formData.has("a")).toBe(true);
                expect(formData.has("missing")).toBe(false);
            });

            test("Should remove all entries with delete", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [
                        ["a", "1"],
                        ["b", "2"],
                        ["a", "3"],
                    ],
                );
                const formData = await request.formData();

                formData.delete("a");

                expect([...formData.entries()]).toEqual([["b", "2"]]);
            });

            test("Should iterate keys, values and entries in insertion order", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [
                        ["a", "1"],
                        ["b", "2"],
                    ],
                );
                const formData = await request.formData();

                expect([...formData.keys()]).toEqual(["a", "b"]);
                expect([...formData.values()]).toEqual(["1", "2"]);
                expect([...formData.entries()]).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                ]);
                expect([...formData]).toEqual([
                    ["a", "1"],
                    ["b", "2"],
                ]);
            });

            test("Should invoke the forEach callback with value, name and the form data", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [
                        ["a", "1"],
                        ["b", "2"],
                    ],
                );
                const formData = await request.formData();
                const callback = vi.fn();

                formData.forEach(callback);

                expect(callback).toHaveBeenNthCalledWith(1, "1", "a", formData);
                expect(callback).toHaveBeenNthCalledWith(2, "2", "b", formData);
            });

            test("Should use the provided thisArg in forEach", async () => {
                const request = new ParsedMultipartRequest(
                    new Request("https://example.com/upload", {
                        method: "POST",
                        headers: {
                            "content-type":
                                "multipart/form-data; boundary=test",
                        },
                    }),
                    [["a", "1"]],
                );
                const formData = await request.formData();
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
