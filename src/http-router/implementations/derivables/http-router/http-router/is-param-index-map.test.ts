import { describe, expect, test } from "vite-plus/test";

import { isParamIndexMap } from "@/http-router/implementations/derivables/http-router/http-router/is-param-index-map.js";

describe(
    "function: isParamIndexMap",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return true when the values are numbers", () => {
            expect(isParamIndexMap({ id: 1 })).toBe(true);
        });

        test("Should return false when the values are strings", () => {
            expect(isParamIndexMap({ id: "1" })).toBe(false);
        });

        test("Should return false for an empty map", () => {
            expect(isParamIndexMap({})).toBe(false);
        });
    },
);
