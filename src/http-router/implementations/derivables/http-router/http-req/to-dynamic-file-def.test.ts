import { describe, expect, test } from "vitest";

import { FileSize } from "@/file-size/implementations/_module-exports.js";
import { HttpFileCollection } from "@/http-router/implementations/derivables/http-router/http-req/http-file-collection.js";
import { HttpFile } from "@/http-router/implementations/derivables/http-router/http-req/http-file.js";
import { toDynamicFileDef } from "@/http-router/implementations/derivables/http-router/http-req/to-dynamic-file-def.js";
import { callInvocable } from "@/utilities/_module-exports.js";

describe(
    "function: toDynamicFileDef",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should return null when an optional field has no uploaded files", () => {
            const def = toDynamicFileDef({ optional: true });

            expect(callInvocable(def, null)).toBeNull();
        });

        test("Should return an error message when a required field has no uploaded files", () => {
            const def = toDynamicFileDef({});

            expect(callInvocable(def, null)).toBe(
                "A required file is missing.",
            );
        });

        test("Should return an error message when fewer files than the minimum are uploaded", () => {
            const def = toDynamicFileDef({ min: 2 });

            expect(
                callInvocable(
                    def,
                    new HttpFileCollection("docs", [
                        new HttpFile(
                            new File(["hello"], "a", { type: "text/plain" }),
                        ),
                    ]),
                ),
            ).toBe("Expected at least 2 file(s), but received 1.");
        });

        test("Should use a minimum of zero when the field is optional", () => {
            const def = toDynamicFileDef({ optional: true });

            expect(
                callInvocable(def, new HttpFileCollection("docs", [])),
            ).toBeNull();
        });

        test("Should return an error message when more files than the maximum are uploaded", () => {
            const def = toDynamicFileDef({});

            expect(
                callInvocable(
                    def,
                    new HttpFileCollection("docs", [
                        new HttpFile(
                            new File(["hello"], "a", { type: "text/plain" }),
                        ),
                        new HttpFile(
                            new File(["hello"], "b", { type: "text/plain" }),
                        ),
                    ]),
                ),
            ).toBe("Expected at most 1 file(s), but received 2.");
        });

        test("Should return null when every file passes the definition", () => {
            const def = toDynamicFileDef({
                contentType: "text/plain",
                name: /^[a-z]+$/,
            });

            expect(
                callInvocable(
                    def,
                    new HttpFileCollection("docs", [
                        new HttpFile(
                            new File(["hello"], "docs", { type: "text/plain" }),
                        ),
                    ]),
                ),
            ).toBeNull();
        });

        test("Should not validate the file name when no pattern is given", () => {
            const def = toDynamicFileDef({});

            expect(
                callInvocable(
                    def,
                    new HttpFileCollection("docs", [
                        new HttpFile(
                            new File(["hello"], "bad name.txt", {
                                type: "text/plain",
                            }),
                        ),
                    ]),
                ),
            ).toBeNull();
        });

        test("Should reject a file name that does not match the given pattern", () => {
            const def = toDynamicFileDef({ name: /\.png$/ });

            expect(
                callInvocable(
                    def,
                    new HttpFileCollection("docs", [
                        new HttpFile(
                            new File(["hello"], "photo.jpg", {
                                type: "text/plain",
                            }),
                        ),
                    ]),
                ),
            ).toBe('Value "photo.jpg" does not match the pattern /\\.png$/.');
        });

        test("Should reject a file content type that does not match", () => {
            const def = toDynamicFileDef({ contentType: "image/png" });

            expect(
                callInvocable(
                    def,
                    new HttpFileCollection("docs", [
                        new HttpFile(
                            new File(["hello"], "photo", {
                                type: "image/jpeg",
                            }),
                        ),
                    ]),
                ),
            ).toBe('Expected "image/png" but received "image/jpeg".');
        });

        test("Should reject a file larger than the maximum file size", () => {
            const def = toDynamicFileDef({
                maxFileSize: FileSize.fromBytes(1),
            });

            expect(
                callInvocable(
                    def,
                    new HttpFileCollection("docs", [
                        new HttpFile(
                            new File(["hello"], "docs", { type: "text/plain" }),
                        ),
                    ]),
                ),
            ).toBe('File "docs" exceeds the maximum allowed size.');
        });

        test("Should return the first failure when there are multiple files", () => {
            const def = toDynamicFileDef({ name: /\.png$/, max: 2 });

            expect(
                callInvocable(
                    def,
                    new HttpFileCollection("docs", [
                        new HttpFile(
                            new File(["hello"], "a.png", {
                                type: "text/plain",
                            }),
                        ),
                        new HttpFile(
                            new File(["hello"], "b.jpg", {
                                type: "text/plain",
                            }),
                        ),
                    ]),
                ),
            ).toBe('Value "b.jpg" does not match the pattern /\\.png$/.');
        });
    },
);
