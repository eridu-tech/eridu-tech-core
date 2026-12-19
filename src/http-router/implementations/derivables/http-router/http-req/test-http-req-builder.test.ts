/**
 * @module HttpRouter
 */

import { describe, expect, test } from "vitest";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { TestHttpReqBuilder } from "@/http-router/implementations/derivables/http-router/http-req/test-http-req-builder.js";

describe(
    "class: TestHttpReqBuilder",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        describe("method: create", () => {
            test("Should default the method to GET", () => {
                const httpReq = TestHttpReqBuilder.create("/test").build();

                expect(httpReq.method).toBe("GET");
            });
            test("Should use the default hostname", () => {
                const httpReq = TestHttpReqBuilder.create("/test").build();

                expect(httpReq.url).toBe("https://test.local/test");
            });
        });

        describe("method: setMethod", () => {
            test("Should set the HTTP method", () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .setMethod("DELETE")
                    .build();

                expect(httpReq.method).toBe("DELETE");
            });
        });

        describe("method: setHostname", () => {
            test("Should replace the default hostname", () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .setHostname("https://custom.test")
                    .build();

                expect(httpReq.url).toBe("https://custom.test/test");
            });
        });

        describe("method: setParams", () => {
            test("Should set path parameters", () => {
                const httpReq = TestHttpReqBuilder.create("/users/:id")
                    .setParams({ id: "42" })
                    .build();

                expect(httpReq.params()).toEqual({ id: "42" });
            });
            test("Should replace previously set path parameters", () => {
                const httpReq = TestHttpReqBuilder.create("/users/:id")
                    .setParams({ id: "42" })
                    .setParams({ slug: "ada" })
                    .build();

                expect(httpReq.params()).toEqual({ slug: "ada" });
            });
        });

        describe("method: addParams", () => {
            test("Should merge path parameters", () => {
                const httpReq = TestHttpReqBuilder.create("/users/:id/:post")
                    .addParams({ id: "42" })
                    .addParams({ post: "7" })
                    .build();

                expect(httpReq.params()).toEqual({ id: "42", post: "7" });
            });
        });

        describe("method: addParam", () => {
            test("Should add a single path parameter", () => {
                const httpReq = TestHttpReqBuilder.create("/users/:id/:post")
                    .addParam("id", "42")
                    .addParam("post", "7")
                    .build();

                expect(httpReq.params()).toEqual({ id: "42", post: "7" });
            });
        });

        describe("method: removeParams", () => {
            test("Should remove only the given path parameters", () => {
                const httpReq = TestHttpReqBuilder.create("/users/:id/:post")
                    .setParams({ id: "42", post: "7", draft: "true" })
                    .removeParams("id", "post")
                    .build();

                expect(httpReq.params()).toEqual({ draft: "true" });
            });
        });

        describe("method: setSearchParams", () => {
            test("Should append search parameters to the URL", () => {
                const httpReq = TestHttpReqBuilder.create("/search")
                    .setSearchParams({ q: "hello" })
                    .build();

                expect(httpReq.url).toBe("https://test.local/search?q=hello");
                expect(httpReq.searchParams()).toEqual({ q: "hello" });
            });
            test("Should append array values as repeated search parameters", () => {
                const httpReq = TestHttpReqBuilder.create("/search")
                    .setSearchParams({ tags: ["a", "b"] })
                    .build();

                expect(httpReq.searchParams()).toEqual({ tags: ["a", "b"] });
            });
            test("Should replace previously set search parameters", () => {
                const httpReq = TestHttpReqBuilder.create("/search")
                    .setSearchParams({ q: "hello" })
                    .setSearchParams({ page: "2" })
                    .build();

                expect(httpReq.searchParams()).toEqual({ page: "2" });
            });
        });

        describe("method: addSearchParams", () => {
            test("Should merge search parameters", () => {
                const httpReq = TestHttpReqBuilder.create("/search")
                    .addSearchParams({ q: "hello" })
                    .addSearchParams({ page: "2" })
                    .build();

                expect(httpReq.searchParams()).toEqual({
                    q: "hello",
                    page: "2",
                });
            });
        });

        describe("method: addSearchParam", () => {
            test("Should add a single search parameter", () => {
                const httpReq = TestHttpReqBuilder.create("/search")
                    .addSearchParam("q", "hello")
                    .addSearchParam("tags", ["a", "b"])
                    .build();

                expect(httpReq.searchParams()).toEqual({
                    q: "hello",
                    tags: ["a", "b"],
                });
            });
        });

        describe("method: removeSearchParams", () => {
            test("Should remove only the given search parameters", () => {
                const httpReq = TestHttpReqBuilder.create("/search")
                    .setSearchParams({
                        q: "hello",
                        page: "2",
                        sort: "asc",
                    })
                    .removeSearchParams("q", "page")
                    .build();

                expect(httpReq.searchParams()).toEqual({ sort: "asc" });
            });
        });

        describe("method: setHeaders", () => {
            test("Should set request headers", () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .setHeaders({ "x-custom": "myvalue" })
                    .build();

                expect(httpReq.headers()["x-custom"]).toBe("myvalue");
            });
            test("Should replace previously set request headers", () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .setHeaders({ "x-custom": "myvalue" })
                    .setHeaders({ "x-other": "othervalue" })
                    .build();

                const headers = httpReq.headers();
                expect(headers["x-custom"]).toBeUndefined();
                expect(headers["x-other"]).toBe("othervalue");
            });
        });

        describe("method: addHeaders", () => {
            test("Should merge request headers", () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .addHeaders({ "x-custom": "myvalue" })
                    .addHeaders({ "x-other": "othervalue" })
                    .build();

                const headers = httpReq.headers();
                expect(headers["x-custom"]).toBe("myvalue");
                expect(headers["x-other"]).toBe("othervalue");
            });
        });

        describe("method: addHeader", () => {
            test("Should add a single request header", () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .addHeader("x-custom", "myvalue")
                    .build();

                expect(httpReq.headers()["x-custom"]).toBe("myvalue");
            });
        });

        describe("method: removeHeaders", () => {
            test("Should remove only the given request headers", () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .setHeaders({ "x-custom": "myvalue", "x-other": "other" })
                    .removeHeaders("x-custom")
                    .build();

                const headers = httpReq.headers();
                expect(headers["x-custom"]).toBeUndefined();
                expect(headers["x-other"]).toBe("other");
            });
        });

        describe("method: setCookies", () => {
            test("Should set request cookies", () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .setCookies({ session: "abc123" })
                    .build();

                expect(httpReq.cookies()).toEqual({ session: "abc123" });
            });
            test("Should replace previously set request cookies", () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .setCookies({ session: "abc123" })
                    .setCookies({ theme: "dark" })
                    .build();

                expect(httpReq.cookies()).toEqual({ theme: "dark" });
            });
        });

        describe("method: addCookies", () => {
            test("Should merge request cookies", () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .addCookies({ session: "abc123" })
                    .addCookies({ theme: "dark" })
                    .build();

                expect(httpReq.cookies()).toEqual({
                    session: "abc123",
                    theme: "dark",
                });
            });
        });

        describe("method: addCookie", () => {
            test("Should add a single request cookie", () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .addCookie("session", "abc123")
                    .build();

                expect(httpReq.cookies()).toEqual({ session: "abc123" });
            });
        });

        describe("method: removeCookies", () => {
            test("Should remove only the given request cookies", () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .setCookies({ session: "abc123", theme: "dark" })
                    .removeCookies("session")
                    .build();

                expect(httpReq.cookies()).toEqual({ theme: "dark" });
            });
        });

        describe("method: setJson", () => {
            test("Should set a JSON body", async () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .setMethod("POST")
                    .setJson({ key: "value" })
                    .build();

                expect(await httpReq.json()).toEqual({ key: "value" });
                expect(httpReq.webReq.headers.get("content-type")).toBe(
                    "application/json",
                );
            });
        });

        describe("method: setFormUrlEncoded", () => {
            test("Should set a URL-encoded body", async () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .setMethod("POST")
                    .setFormUrlEncoded({ field1: "val1", field2: "val2" })
                    .build();

                const formData = await httpReq.formData();
                expect(formData["field1"]).toBe("val1");
                expect(formData["field2"]).toBe("val2");
                expect(httpReq.webReq.headers.get("content-type")).toBe(
                    "application/x-www-form-urlencoded",
                );
            });
        });

        describe("method: setFormData", () => {
            test("Should set a multipart form data body", () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .setMethod("POST")
                    .setFormData({ description: "my file" })
                    .build();

                expect(httpReq.webReq.headers.get("content-type")).toMatch(
                    /^multipart\/form-data; boundary=/,
                );
            });
        });

        describe("method: setBody", () => {
            test("Should set a custom body", async () => {
                const httpReq = TestHttpReqBuilder.create("/test")
                    .setMethod("POST")
                    .setBody("raw data")
                    .build();

                expect(await httpReq.text()).toBe("raw data");
            });
        });

        describe("method: updateContext", () => {
            test("Should put values into the request context", () => {
                const token = contextToken<string>("name");

                const httpReq = TestHttpReqBuilder.create("/test")
                    .updateContext((context) => {
                        context.put(token, "Ada");
                        return context;
                    })
                    .build();

                expect(httpReq.context.get(token)).toBe("Ada");
            });
            test("Should keep the changes of earlier updateContext calls", () => {
                const nameToken = contextToken<string>("name");
                const ageToken = contextToken<number>("age");

                const httpReq = TestHttpReqBuilder.create("/test")
                    .updateContext((context) => {
                        context.put(nameToken, "Ada");
                        return context;
                    })
                    .updateContext((context) => {
                        context.put(ageToken, 30);
                        return context;
                    })
                    .build();

                expect(httpReq.context.get(nameToken)).toBe("Ada");
                expect(httpReq.context.get(ageToken)).toBe(30);
            });
            test("Should not mutate the context of the builder it was called on", () => {
                const token = contextToken<string>("name");

                const base = TestHttpReqBuilder.create("/test").updateContext(
                    (context) => {
                        context.put(token, "Ada");
                        return context;
                    },
                );
                const extended = base.updateContext((context) => {
                    context.put(token, "Grace");
                    return context;
                });

                expect(base.build().context.get(token)).toBe("Ada");
                expect(extended.build().context.get(token)).toBe("Grace");
            });
            test("Should not mutate the context passed to the update function", () => {
                const token = contextToken<string>("name");
                const contexts: Array<unknown> = [];

                TestHttpReqBuilder.create("/test")
                    .updateContext((context) => {
                        contexts.push(context);
                        context.put(token, "Ada");
                        return context;
                    })
                    .updateContext((context) => {
                        contexts.push(context);
                        return context;
                    });

                expect(contexts).toHaveLength(2);
                expect(contexts[0]).not.toBe(contexts[1]);
            });
        });

        describe("method: build", () => {
            test("Should not mutate the builder it was called on", () => {
                const base = TestHttpReqBuilder.create("/users/:id").addParam(
                    "id",
                    "42",
                );

                const extended = base.addParam("post", "7");

                expect(base.build().params()).toEqual({ id: "42" });
                expect(extended.build().params()).toEqual({
                    id: "42",
                    post: "7",
                });
            });
        });
    },
);
