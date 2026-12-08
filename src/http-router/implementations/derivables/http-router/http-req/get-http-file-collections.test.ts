import { describe, expect, test } from "vitest";

import { IndexOutOfBoundFileHttpError } from "@/http-router/contracts/_module-exports.js";
import { getHttpFileCollections } from "@/http-router/implementations/derivables/http-router/http-req/get-http-file-collections.js";
import { HttpFile } from "@/http-router/implementations/derivables/http-router/http-req/http-file.js";

describe(
    "function: getHttpFileCollections",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return an empty record when there are no fields", () => {
            expect(getHttpFileCollections(new FormData())).toEqual({});
        });

        test("Should create a collection per field", () => {
            const formData = new FormData();
            formData.set(
                "avatar",
                new File(["content"], "avatar.png", { type: "image/png" }),
            );
            formData.set(
                "docs",
                new File(["content"], "a.txt", { type: "text/plain" }),
            );
            formData.append(
                "docs",
                new File(["content"], "b.txt", { type: "text/plain" }),
            );

            const collections = getHttpFileCollections(formData);

            expect(collections["avatar"]?.size()).toBe(1);
            expect(collections["docs"]?.size()).toBe(2);
        });

        test("Should wrap uploaded files in HttpFile instances", () => {
            const formData = new FormData();
            formData.set(
                "doc",
                new File(["content"], "hello.txt", { type: "text/plain" }),
            );

            const file = getHttpFileCollections(formData)["doc"]?.first();

            expect(file).toBeInstanceOf(HttpFile);
            expect(file?.name).toBe("hello.txt");
            expect(file?.contentType).toBe("text/plain");
        });

        test("Should preserve the upload order of files", () => {
            const formData = new FormData();
            formData.append(
                "docs",
                new File(["content"], "a.txt", { type: "text/plain" }),
            );
            formData.append(
                "docs",
                new File(["content"], "b.txt", { type: "text/plain" }),
            );

            const collection = getHttpFileCollections(formData)["docs"];

            expect([...(collection ?? [])].map((file) => file.name)).toEqual([
                "a.txt",
                "b.txt",
            ]);
        });

        test("Should create an empty collection for a text field", () => {
            const formData = new FormData();
            formData.set("name", "Ada");

            expect(getHttpFileCollections(formData)["name"]?.isEmpty()).toBe(
                true,
            );
        });

        test("Should use the field name in the collection error messages", () => {
            const formData = new FormData();
            formData.set("name", "Ada");

            const collection = getHttpFileCollections(formData)["name"];

            expect(() => collection?.firstOrFail()).toThrow(
                IndexOutOfBoundFileHttpError,
            );
            expect(() => collection?.firstOrFail()).toThrow(
                'No file exists at index 0 for field "name".',
            );
        });
    },
);
