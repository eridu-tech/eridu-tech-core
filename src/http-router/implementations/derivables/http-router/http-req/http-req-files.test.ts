import { describe, expect, test } from "vitest";

import { NotFoundFileHttpError } from "@/http-router/contracts/_module-exports.js";
import { HttpFileCollection } from "@/http-router/implementations/derivables/http-router/http-req/http-file-collection.js";
import { HttpFile } from "@/http-router/implementations/derivables/http-router/http-req/http-file.js";
import { HttpReqFiles } from "@/http-router/implementations/derivables/http-router/http-req/http-req-files.js";

describe(
    "class: HttpReqFiles",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        describe("method: get", () => {
            test("Should return the file collection of the field", () => {
                const collection = new HttpFileCollection("docs", [
                    new HttpFile(new File(["hello"], "hello.txt")),
                ]);
                const files = new HttpReqFiles({ docs: collection });

                expect(files.get("docs")).toBe(collection);
            });

            test("Should return null when the field does not exist", () => {
                const files = new HttpReqFiles({});

                expect(files.get("docs")).toBeNull();
            });
        });

        describe("method: getOrFail", () => {
            test("Should return the file collection of the field", () => {
                const collection = new HttpFileCollection("docs", [
                    new HttpFile(new File(["hello"], "hello.txt")),
                ]);
                const files = new HttpReqFiles({ docs: collection });

                expect(files.getOrFail("docs")).toBe(collection);
            });

            test("Should throw NotFoundFileHttpError when the field does not exist", () => {
                const files = new HttpReqFiles({});

                expect(() => files.getOrFail("docs")).toThrow(
                    NotFoundFileHttpError,
                );
            });

            test("Should include the field name in the error", () => {
                const files = new HttpReqFiles({});

                expect(() => files.getOrFail("docs")).toThrow(
                    expect.objectContaining({
                        fieldName: "docs",
                        message: 'File field "docs" is not found.',
                    }),
                );
            });
        });

        describe("method: has", () => {
            test("Should return true when the field exists", () => {
                const files = new HttpReqFiles({
                    docs: new HttpFileCollection("docs", [
                        new HttpFile(new File(["hello"], "hello.txt")),
                    ]),
                });

                expect(files.has("docs")).toBe(true);
            });

            test("Should return false when the field does not exist", () => {
                const files = new HttpReqFiles({});

                expect(files.has("docs")).toBe(false);
            });
        });

        describe("Symbol.iterator", () => {
            test("Should yield every field and its collection", () => {
                const docs = new HttpFileCollection("docs", [
                    new HttpFile(new File(["hello"], "hello.txt")),
                ]);
                const avatar = new HttpFileCollection("avatar", [
                    new HttpFile(new File(["hello"], "hello.txt")),
                ]);
                const files = new HttpReqFiles({ docs, avatar });

                expect([...files]).toEqual([
                    ["docs", docs],
                    ["avatar", avatar],
                ]);
            });

            test("Should yield nothing when there are no fields", () => {
                const files = new HttpReqFiles({});

                expect([...files]).toEqual([]);
            });
        });
    },
);
