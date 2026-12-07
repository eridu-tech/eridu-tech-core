import { describe, expect, test } from "vitest";

import { buildMultipartFormDataTestBody } from "@/http-router/implementations/derivables/http-router/http-req/build-multipart-form-data-test-body.js";

import type { TestReqMultipartFormDataBody } from "@/http-router/implementations/derivables/http-router/http-req/build-test-body.js";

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

        function createBody(
            data: Record<
                string,
                string | ArrayBuffer | Array<string | ArrayBuffer> | undefined
            >,
        ): TestReqMultipartFormDataBody {
            return { type: "multipart/form-data", data };
        }

        test("Should set the content type to null", () => {
            const headers = new Headers();

            headers.set("Content-Type", "application/json");

            buildMultipartFormDataTestBody(headers, createBody({}));

            expect(headers.get("content-type")).toBeNull();
        });

        test("Should add text fields", () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({ name: "Ada" }),
            );

            expect(formData.get("name")).toBe("Ada");
        });

        test("Should not convert string values to files", () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({ name: "Ada" }),
            );

            expect(formData.get("name")).not.toBeInstanceOf(File);
        });

        test("Should skip undefined text fields", () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({ name: undefined, title: "Dr" }),
            );

            expect(formData.has("name")).toBe(false);
            expect(formData.get("title")).toBe("Dr");
        });

        test("Should add a single file under the field name", async () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({ avatar: createArrayBuffer("content") }),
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
                    docs: [
                        createArrayBuffer("first"),
                        createArrayBuffer("second"),
                    ],
                }),
            );

            const files = formData.getAll("docs");
            expect(files).toHaveLength(2);
            expect(await (files[0] as File).text()).toBe("first");
            expect(await (files[1] as File).text()).toBe("second");
        });

        test("Should append multiple text values under the field name", () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({ tags: ["a", "b"] }),
            );

            expect(formData.getAll("tags")).toEqual(["a", "b"]);
        });

        test("Should keep strings and array buffers apart in the same array", async () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({ mixed: ["label", createArrayBuffer("content")] }),
            );

            const values = formData.getAll("mixed");
            expect(values).toHaveLength(2);
            expect(values[0]).toBe("label");
            expect(values[1]).toBeInstanceOf(File);
            expect(await (values[1] as File).text()).toBe("content");
        });

        test("Should skip undefined file fields", () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({
                    avatar: undefined,
                    cover: createArrayBuffer("content"),
                }),
            );

            expect(formData.has("avatar")).toBe(false);
            expect(formData.has("cover")).toBe(true);
        });

        test("Should add fields and files together", () => {
            const formData = buildMultipartFormDataTestBody(
                new Headers(),
                createBody({
                    description: "my file",
                    avatar: createArrayBuffer("content"),
                }),
            );

            expect(formData.get("description")).toBe("my file");
            expect(formData.get("avatar")).toBeInstanceOf(File);
        });
    },
);
