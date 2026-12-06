import { describe, expect, test } from "vitest";

import { buildMultipartFormDataTestBody } from "@/http-router/implementations/derivables/http-router/http-req/build-multipart-form-data-test-body.js";

describe(
    "function: buildMultipartFormDataTestBody",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        function createArrayBuffer(content: string): ArrayBuffer {
            const bytes = new TextEncoder().encode(content);
            const buffer = new ArrayBuffer(bytes.length);
            new Uint8Array(buffer).set(bytes);
            return buffer;
        }

        function createBody(data: {
            fields?: Record<string, string | undefined>;
            files?: Record<
                string,
                ArrayBuffer | Array<ArrayBuffer> | undefined
            >;
        }): Parameters<typeof buildMultipartFormDataTestBody>[1] {
            return { type: "multipart/form-data", data };
        }

        test("Should set the multipart content type", () => {
            const headers = new Headers();

            buildMultipartFormDataTestBody(headers, createBody({}));

            expect(headers.get("content-type")).toBe("multipart/form-data");
        });

        test("Should add text fields", () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({ fields: { name: "Ada" } }),
            );

            expect(formData.get("name")).toBe("Ada");
        });

        test("Should skip undefined text fields", () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({ fields: { name: undefined, title: "Dr" } }),
            );

            expect(formData.has("name")).toBe(false);
            expect(formData.get("title")).toBe("Dr");
        });

        test("Should add a single file under the field name", async () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({ files: { avatar: createArrayBuffer("content") } }),
            );

            const file = formData.get("avatar");
            expect(file).toBeInstanceOf(File);
            expect((file as File).name).toBe("avatar");
            expect(await (file as File).text()).toBe("content");
        });

        test("Should append multiple files under the field name", async () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({
                    files: {
                        docs: [
                            createArrayBuffer("first"),
                            createArrayBuffer("second"),
                        ],
                    },
                }),
            );

            const files = formData.getAll("docs");
            expect(files).toHaveLength(2);
            expect(await (files[0] as File).text()).toBe("first");
            expect(await (files[1] as File).text()).toBe("second");
        });

        test("Should skip undefined file fields", () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({
                    files: {
                        avatar: undefined,
                        cover: createArrayBuffer("content"),
                    },
                }),
            );

            expect(formData.has("avatar")).toBe(false);
            expect(formData.has("cover")).toBe(true);
        });

        test("Should add fields and files together", () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({
                    fields: { description: "my file" },
                    files: { avatar: createArrayBuffer("content") },
                }),
            );

            expect(formData.get("description")).toBe("my file");
            expect(formData.get("avatar")).toBeInstanceOf(File);
        });
    },
);
