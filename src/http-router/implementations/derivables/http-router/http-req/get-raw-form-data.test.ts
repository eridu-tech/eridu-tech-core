import { describe, expect, test } from "vitest";

import { getRawFormData } from "@/http-router/implementations/derivables/http-router/http-req/get-raw-form-data.js";
import { HttpFile } from "@/http-router/implementations/derivables/http-router/http-req/http-file.js";

describe(
    "function: getRawFormData",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return an empty record when there are no fields", () => {
            expect(getRawFormData(new FormData())).toEqual({});
        });

        test("Should return a single text value as a string", () => {
            const formData = new FormData();
            formData.set("name", "Ada");

            expect(getRawFormData(formData)).toEqual({ name: "Ada" });
        });

        test("Should return the repeated text values as an array", () => {
            const formData = new FormData();
            formData.append("tag", "a");
            formData.append("tag", "b");

            expect(getRawFormData(formData)).toEqual({ tag: ["a", "b"] });
        });

        test("Should wrap a single uploaded file in an HttpFile", () => {
            const formData = new FormData();
            formData.set("doc", new File(["hello"], "hello.txt"));

            const rawFormData = getRawFormData(formData);

            expect(rawFormData["doc"]).toBeInstanceOf(HttpFile);
            expect((rawFormData["doc"] as HttpFile).name).toBe("hello.txt");
        });

        test("Should return text and file values together as an array", () => {
            const formData = new FormData();
            formData.set("field", "text");
            formData.append("field", new File(["hello"], "hello.txt"));

            const rawFormData = getRawFormData(formData);

            expect(rawFormData["field"]).toEqual([
                "text",
                expect.any(HttpFile),
            ]);
        });

        test("Should collect every field", () => {
            const formData = new FormData();
            formData.set("name", "Ada");
            formData.set("doc", new File(["hello"], "hello.txt"));

            expect(Object.keys(getRawFormData(formData))).toEqual([
                "name",
                "doc",
            ]);
        });
    },
);
