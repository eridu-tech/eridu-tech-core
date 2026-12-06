import { describe, expect, test } from "vitest";

import { resolveParams } from "@/http-router/implementations/derivables/http-router/http-router/resolve-params.js";

describe(
    "function: resolveParams",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should map param indexes to the params stash", () => {
            expect(
                resolveParams({ id: 0, name: 2 }, ["3", "x", "Ada"]),
            ).toEqual({
                id: "3",
                name: "Ada",
            });
        });

        test("Should return the params as-is when they are not indexes", () => {
            expect(resolveParams({ id: "3" }, ["3"])).toEqual({ id: "3" });
        });

        test("Should return the index map as-is when there is no stash", () => {
            expect(resolveParams({ id: 0 }, undefined)).toEqual({ id: 0 });
        });

        test("Should return an empty record when there are no params", () => {
            expect(resolveParams({}, undefined)).toEqual({});
        });
    },
);
