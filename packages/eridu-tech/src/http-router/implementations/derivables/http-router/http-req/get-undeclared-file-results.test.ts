import { describe, expect, test } from "vite-plus/test";

import { getUndeclaredFileResults } from "@/http-router/implementations/derivables/http-router/http-req/get-undeclared-file-results.js";
import { HttpFileCollection } from "@/http-router/implementations/derivables/http-router/http-req/http-file-collection.js";
import { HttpFile } from "@/http-router/implementations/derivables/http-router/http-req/http-file.js";

describe(
    "function: getUndeclaredFileResults",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return an empty record when every uploaded field is declared", () => {
            expect(
                getUndeclaredFileResults(
                    { docs: () => null },
                    {
                        docs: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                    },
                ),
            ).toEqual({});
        });

        test("Should return an error message for an undeclared field with uploaded files", () => {
            expect(
                getUndeclaredFileResults(
                    { docs: () => null },
                    {
                        docs: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                        extra: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                    },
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
                        docs: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                        extra: new HttpFileCollection("extra", []),
                    },
                ),
            ).toEqual({});
        });

        test("Should ignore an undefined file collection", () => {
            expect(
                getUndeclaredFileResults(
                    { docs: () => null },
                    {
                        docs: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                        extra: undefined,
                    },
                ),
            ).toEqual({});
        });

        test("Should treat a declared field with an undefined definition as declared", () => {
            expect(
                getUndeclaredFileResults(
                    { docs: undefined },
                    {
                        docs: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                    },
                ),
            ).toEqual({});
        });

        test("Should report every undeclared field", () => {
            expect(
                getUndeclaredFileResults(
                    {},
                    {
                        docs: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                        extra: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                    },
                ),
            ).toEqual({
                docs: 'File field "docs" is not declared.',
                extra: 'File field "extra" is not declared.',
            });
        });
    },
);
