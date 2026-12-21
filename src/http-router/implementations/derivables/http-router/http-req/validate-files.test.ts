import { describe, expect, test } from "vite-plus/test";

import { ValidationFileHttpError } from "@/http-router/contracts/_module-exports.js";
import { HttpFileCollection } from "@/http-router/implementations/derivables/http-router/http-req/http-file-collection.js";
import { HttpFile } from "@/http-router/implementations/derivables/http-router/http-req/http-file.js";
import { validateFiles } from "@/http-router/implementations/derivables/http-router/http-req/validate-files.js";

describe(
    "function: validateFiles",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should not throw when every field passes", () => {
            const validate = (): void => {
                validateFiles(
                    { docs: () => null },
                    {
                        docs: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                    },
                );
            };

            expect(validate).not.toThrow();
        });

        test("Should throw when an undeclared field has uploaded files", () => {
            const validate = (): void => {
                validateFiles(
                    { docs: () => null },
                    {
                        docs: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                        extra: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                    },
                );
            };

            expect(validate).toThrow(ValidationFileHttpError);
            expect(validate).toThrow(
                expect.objectContaining({
                    results: { extra: 'File field "extra" is not declared.' },
                }),
            );
        });

        test("Should not throw when an undeclared field has no uploaded files", () => {
            const validate = (): void => {
                validateFiles(
                    { docs: () => null },
                    {
                        docs: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                        extra: new HttpFileCollection("extra", []),
                    },
                );
            };

            expect(validate).not.toThrow();
        });

        test("Should collect failing and undeclared fields together", () => {
            const validate = (): void => {
                validateFiles(
                    { docs: () => "Invalid docs" },
                    {
                        docs: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                        extra: new HttpFileCollection("docs", [
                            new HttpFile(new File(["hello"], "hello.txt")),
                        ]),
                    },
                );
            };

            expect(validate).toThrow(
                expect.objectContaining({
                    results: {
                        docs: "Invalid docs",
                        extra: 'File field "extra" is not declared.',
                    },
                }),
            );
        });

        test("Should pass null when the field has no uploaded files", () => {
            const collections: Array<unknown> = [];
            const validate = (): void => {
                validateFiles(
                    {
                        docs: (collection) => {
                            collections.push(collection);
                            return null;
                        },
                    },
                    {},
                );
            };

            validate();

            expect(collections).toEqual([null]);
        });

        test("Should skip an undefined definition", () => {
            const validate = (): void => {
                validateFiles({ docs: undefined }, {});
            };

            expect(validate).not.toThrow();
        });

        test("Should throw ValidationFileHttpError when a field fails", () => {
            const validate = (): void => {
                validateFiles({ docs: () => "Invalid file" }, {});
            };

            expect(validate).toThrow(ValidationFileHttpError);
            expect(validate).toThrow(
                expect.objectContaining({
                    results: { docs: "Invalid file" },
                }),
            );
        });

        test("Should collect every failing field", () => {
            const validate = (): void => {
                validateFiles(
                    {
                        docs: () => "Invalid docs",
                        avatar: () => "Invalid avatar",
                    },
                    {},
                );
            };

            expect(validate).toThrow(
                expect.objectContaining({
                    results: {
                        docs: "Invalid docs",
                        avatar: "Invalid avatar",
                    },
                }),
            );
        });
    },
);
