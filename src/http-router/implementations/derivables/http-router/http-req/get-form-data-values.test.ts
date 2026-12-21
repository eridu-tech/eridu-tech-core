import { describe, expect, test } from "vite-plus/test";

import { getFormDataValues } from "@/http-router/implementations/derivables/http-router/http-req/get-form-data-values.js";

describe(
    "function: getFormDataValues",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return an empty record when there are no fields", () => {
            expect(getFormDataValues(new FormData())).toEqual({});
        });

        test("Should return a single value as an array", () => {
            const formData = new FormData();
            formData.set("name", "Ada");

            expect(getFormDataValues(formData)).toEqual({ name: ["Ada"] });
        });

        test("Should return all values of a repeated field", () => {
            const formData = new FormData();
            formData.append("tag", "a");
            formData.append("tag", "b");

            expect(getFormDataValues(formData)).toEqual({ tag: ["a", "b"] });
        });

        test("Should return strings and files together", () => {
            const formData = new FormData();
            const file = new File(["hello"], "a.txt");
            formData.set("field", "text");
            formData.append("field", file);

            expect(getFormDataValues(formData)).toEqual({
                field: ["text", file],
            });
        });

        test("Should return the same File instance that was added", () => {
            const formData = new FormData();
            const file = new File(["hello"], "a.txt");
            formData.set("doc", file);

            expect(getFormDataValues(formData)["doc"]?.[0]).toBe(file);
        });
    },
);
