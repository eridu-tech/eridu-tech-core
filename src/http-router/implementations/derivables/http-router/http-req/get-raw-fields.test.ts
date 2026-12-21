import { describe, expect, test } from "vite-plus/test";

import { getRawFields } from "@/http-router/implementations/derivables/http-router/http-req/get-raw-fields.js";

describe(
    "function: getRawFields",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return an empty record when there are no fields", () => {
            expect(getRawFields(new FormData())).toEqual({});
        });

        test("Should return a single value as a string", () => {
            const formData = new FormData();
            formData.set("name", "Ada");

            expect(getRawFields(formData)).toEqual({ name: "Ada" });
        });

        test("Should return the repeated values as an array", () => {
            const formData = new FormData();
            formData.append("tag", "a");
            formData.append("tag", "b");

            expect(getRawFields(formData)).toEqual({ tag: ["a", "b"] });
        });

        test("Should drop an uploaded file", () => {
            const formData = new FormData();
            formData.set("doc", new File(["hello"], "hello.txt"));

            expect(getRawFields(formData)).toEqual({ doc: [] });
        });

        test("Should keep only the text values of a mixed field", () => {
            const formData = new FormData();
            formData.set("field", "text");
            formData.append("field", new File(["hello"], "hello.txt"));

            expect(getRawFields(formData)).toEqual({ field: "text" });
        });
    },
);
