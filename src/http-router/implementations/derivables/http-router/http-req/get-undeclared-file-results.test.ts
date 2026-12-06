import { describe, expect, test } from "vitest";

import { getUndeclaredFileResults } from "@/http-router/implementations/derivables/http-router/http-req/get-undeclared-file-results.js";
import { HttpFileCollection } from "@/http-router/implementations/derivables/http-router/http-req/http-file-collection.js";
import { HttpFile } from "@/http-router/implementations/derivables/http-router/http-req/http-file.js";

describe(
    "function: getUndeclaredFileResults",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createCollection(field = "docs"): HttpFileCollection {
            return new HttpFileCollection(field, [
                new HttpFile(new File(["hello"], "hello.txt")),
            ]);
        }

        function createEmptyCollection(field = "extra"): HttpFileCollection {
            return new HttpFileCollection(field, []);
        }

        test("Should return an empty record when every uploaded field is declared", () => {
            expect(
                getUndeclaredFileResults(
                    { docs: () => null },
                    { docs: createCollection() },
                ),
            ).toEqual({});
        });

        test("Should return an error message for an undeclared field with uploaded files", () => {
            expect(
                getUndeclaredFileResults(
                    { docs: () => null },
                    { docs: createCollection(), extra: createCollection() },
                ),
            ).toEqual({
                extra: 'File field "extra" is not declared.',
            });
        });

        test("Should ignore an undeclared field without uploaded files", () => {
            expect(
                getUndeclaredFileResults(
                    { docs: () => null },
                    {
                        docs: createCollection(),
                        extra: createEmptyCollection(),
                    },
                ),
            ).toEqual({});
        });

        test("Should ignore an undefined file collection", () => {
            expect(
                getUndeclaredFileResults(
                    { docs: () => null },
                    { docs: createCollection(), extra: undefined },
                ),
            ).toEqual({});
        });

        test("Should treat a declared field with an undefined definition as declared", () => {
            expect(
                getUndeclaredFileResults(
                    { docs: undefined },
                    { docs: createCollection() },
                ),
            ).toEqual({});
        });

        test("Should report every undeclared field", () => {
            expect(
                getUndeclaredFileResults(
                    {},
                    { docs: createCollection(), extra: createCollection() },
                ),
            ).toEqual({
                docs: 'File field "docs" is not declared.',
                extra: 'File field "extra" is not declared.',
            });
        });
    },
);
