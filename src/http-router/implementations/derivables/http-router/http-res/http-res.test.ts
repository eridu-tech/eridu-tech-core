/**
 * @module HttpRouter
 */

import { describe, expect, test, vi } from "vitest";

import { FileSize } from "@/file-size/implementations/_module-exports.js";
import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import { encode } from "@/test-utilities/functions/_module.js";
import { TimeSpan } from "@/time-span/implementations/_module-exports.js";

describe(
    "class: HttpRes",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        describe("static method: create", () => {
            test("Should create an HttpRes with empty defaults", () => {
                const res = HttpRes.create();
                const webRes = res.buildWebRes();
                expect(webRes.status).toBe(200);
                expect(webRes.statusText).toBe("");
            });

            test("Should return a new instance on each call", () => {
                expect(HttpRes.create()).not.toBe(HttpRes.create());
            });

            test("Should support a ReadableStream body", () => {
                const stream = new ReadableStream({
                    start(controller) {
                        controller.enqueue(encode("hello"));
                        controller.close();
                    },
                });

                const res = HttpRes.create().setBody(stream);

                expect(res.buildWebRes()).toBeInstanceOf(Response);
            });
        });

        describe("method: setHeader", () => {
            test("Should set an arbitrary header and return the instance for chaining", () => {
                const res = HttpRes.create();
                const result = res.setHeader("X-Custom", "myvalue");
                expect(result).toBe(res);
                expect(res.getHeader("X-Custom")).toBe("myvalue");
            });

            test("Should overwrite an existing header with the same key", () => {
                const res = HttpRes.create();
                const setSpy = vi.spyOn(res, "setHeader");
                res.setHeader("X-Custom", "first");
                res.setHeader("X-Custom", "second");

                expect(setSpy).toHaveBeenCalledTimes(2);
                expect(res.getHeader("X-Custom")).toBe("second");
            });
        });

        describe("method: appendHeader", () => {
            test("Should append a value to an existing header", () => {
                const res = HttpRes.create();
                res.setHeader("Vary", "Accept-Encoding");
                res.appendHeader("Vary", "Origin");
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Vary")).toContain("Accept-Encoding");
                expect(webRes.headers.get("Vary")).toContain("Origin");
            });

            test("Should return the instance for chaining", () => {
                const res = HttpRes.create();
                const result = res.appendHeader("X-Foo", "bar");
                expect(result).toBe(res);
            });
        });

        describe("method: getHeader", () => {
            test("Should return the header value when it exists", () => {
                const res = HttpRes.create();
                res.setHeader("X-Custom", "myvalue");
                expect(res.getHeader("X-Custom")).toBe("myvalue");
            });

            test("Should return null when the header does not exist", () => {
                const res = HttpRes.create();
                expect(res.getHeader("X-Nonexistent")).toBeNull();
            });
        });

        describe("method: setStatus", () => {
            test("Should set the HTTP status code as a number", () => {
                const res = HttpRes.create();
                res.setStatus(404);
                expect(res.buildWebRes().status).toBe(404);
            });

            test("Should set the HTTP status code as a string", () => {
                const res = HttpRes.create();
                res.setStatus("404");
                expect(res.buildWebRes().status).toBe(404);
            });

            test("Should return the instance for chaining", () => {
                const res = HttpRes.create();
                const result = res.setStatus(200);
                expect(result).toBe(res);
            });
        });

        describe("method: setStatusText", () => {
            test("Should set the status text", () => {
                const res = HttpRes.create();
                res.setStatusText("Not Found");
                expect(res.buildWebRes().statusText).toBe("Not Found");
            });

            test("Should return the instance for chaining", () => {
                const res = HttpRes.create();
                const result = res.setStatusText("OK");
                expect(result).toBe(res);
            });
        });

        describe("method: setBody", () => {
            test("Should set a string body", async () => {
                const res = HttpRes.create();
                res.setBody("hello world");
                const webRes = res.buildWebRes();
                expect(await webRes.text()).toBe("hello world");
            });

            test("Should set an ArrayBuffer body", async () => {
                const res = HttpRes.create();
                const buffer = encode("binary").buffer;
                res.setBody(buffer);
                const webRes = res.buildWebRes();
                expect(await webRes.text()).toBe("binary");
            });

            test("Should set a Uint8Array body", async () => {
                const res = HttpRes.create();
                const bytes = encode("uint8");
                res.setBody(bytes);
                const webRes = res.buildWebRes();
                expect(await webRes.text()).toBe("uint8");
            });

            test("Should return the instance for chaining", () => {
                const res = HttpRes.create();
                const result = res.setBody("test");
                expect(result).toBe(res);
            });
        });

        describe("method: setContentType", () => {
            test("Should set the Content-Type header", () => {
                const res = HttpRes.create();
                res.setContentType("application/json");
                expect(res.getHeader("Content-Type")).toBe("application/json");
            });

            test("Should return the instance for chaining", () => {
                const res = HttpRes.create();
                const result = res.setContentType("text/html");
                expect(result).toBe(res);
            });
        });

        describe("method: setContentLength", () => {
            test("Should set the Content-Length header from a number", () => {
                const res = HttpRes.create();
                res.setContentLength(42);
                expect(res.getHeader("Content-Length")).toBe("42");
            });

            test("Should set the Content-Length header from a FileSize", () => {
                const res = HttpRes.create();
                res.setContentLength(FileSize.fromKiloBytes(1));
                expect(res.getHeader("Content-Length")).toBe("1000");
            });

            test("Should return the instance for chaining", () => {
                const res = HttpRes.create();
                const result = res.setContentLength(100);
                expect(result).toBe(res);
            });
        });

        describe("method: setContentEncoding", () => {
            test("Should set the Content-Encoding header", () => {
                const res = HttpRes.create();
                res.setContentEncoding("gzip");
                expect(res.getHeader("Content-Encoding")).toBe("gzip");
            });
        });

        describe("method: setContentLanguage", () => {
            test("Should set the Content-Language header", () => {
                const res = HttpRes.create();
                res.setContentLanguage("en-US");
                expect(res.getHeader("Content-Language")).toBe("en-US");
            });
        });

        describe("method: setContentDisposition", () => {
            test("Should set the Content-Disposition header", () => {
                const res = HttpRes.create();
                res.setContentDisposition("attachment");
                expect(res.getHeader("Content-Disposition")).toBe("attachment");
            });
        });

        describe("method: setContentRange", () => {
            test("Should set the Content-Range header", () => {
                const res = HttpRes.create();
                res.setContentRange("bytes 0-499/1000");
                expect(res.getHeader("Content-Range")).toBe("bytes 0-499/1000");
            });
        });

        describe("method: setCacheControl", () => {
            test("Should set the Cache-Control header", () => {
                const res = HttpRes.create();
                res.setCacheControl("no-cache");
                expect(res.getHeader("Cache-Control")).toBe("no-cache");
            });
        });

        describe("method: setETag", () => {
            test("Should set the ETag header", () => {
                const res = HttpRes.create();
                res.setETag('"abc123"');
                expect(res.getHeader("ETag")).toBe('"abc123"');
            });
        });

        describe("method: setLocation", () => {
            test("Should set the Location header", () => {
                const res = HttpRes.create();
                res.setLocation("/new-url");
                expect(res.getHeader("Location")).toBe("/new-url");
            });

            test("Should return the instance for chaining", () => {
                const res = HttpRes.create();
                const result = res.setLocation("/home");
                expect(result).toBe(res);
            });
        });

        describe("method: putCookie", () => {
            test("Should add a Set-Cookie header with the cookie name and value", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123");

                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain(
                    "session=abc123",
                );
            });

            test("Should include SameSite=Lax by default", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123");
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain(
                    "SameSite=Lax",
                );
            });

            test("Should accept cookie settings like httpOnly", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123", { httpOnly: true });
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain("HttpOnly");
            });

            test("Should accept cookie settings like secure", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123", { secure: true });
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain("Secure");
            });

            test("Should accept Max-Age as a number", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123", { maxAge: 3600 });
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain(
                    "Max-Age=3600",
                );
            });

            test("Should accept Max-Age as a TimeSpan", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123", {
                    maxAge: TimeSpan.fromHours(1),
                });
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain(
                    "Max-Age=3600",
                );
            });

            test("Should accept expires as a Date", () => {
                const res = HttpRes.create();
                const futureDate = new Date(Date.now() + 3600000);
                res.putCookie("session", "abc123", { expires: futureDate });
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain("Expires=");
            });

            test("Should accept expires as a TimeSpan", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123", {
                    expires: TimeSpan.fromHours(1),
                });
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain("Expires=");
            });

            test("Should apply the __Secure- prefix when prefix is 'secure'", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123", { prefix: "secure" });
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain(
                    "__Secure-session=abc123",
                );
            });

            test("Should apply the __Host- prefix when prefix is 'host'", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123", { prefix: "host" });
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain(
                    "__Host-session=abc123",
                );
            });

            test("Should include Path when specified", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123", { path: "/api" });
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain("Path=/api");
            });

            test("Should include Domain when specified", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123", {
                    domain: "example.com",
                });
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain(
                    "Domain=example.com",
                );
            });

            test("Should include Priority when specified", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123", { priority: "High" });
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain(
                    "Priority=High",
                );
            });

            test("Should include Partitioned when specified", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123", { partitioned: true });
                const webRes = res.buildWebRes();
                expect(webRes.headers.get("Set-Cookie")).toContain(
                    "Partitioned",
                );
            });

            test("Should update an existing cookie with the same name", () => {
                const res = HttpRes.create();
                res.putCookie("session", "old");
                res.putCookie("session", "new");
                const webRes = res.buildWebRes();
                const setCookie = webRes.headers.get("Set-Cookie");
                expect(setCookie).not.toContain("old");
                expect(setCookie).toContain("new");
            });

            test("Should throw TypeError when cookie name is not a string", () => {
                const res = HttpRes.create();
                expect(() =>
                    res.putCookie(null as unknown as string, "value"),
                ).toThrow(TypeError);
            });

            test("Should return the instance for chaining", () => {
                const res = HttpRes.create();
                const result = res.putCookie("a", "b");
                expect(result).toBe(res);
            });
        });

        describe("method: removeCookie", () => {
            test("Should add a Set-Cookie header with Max-Age=0", () => {
                const res = HttpRes.create();
                res.removeCookie("session");
                const webRes = res.buildWebRes();
                const cookie = webRes.headers.get("Set-Cookie");
                expect(cookie).toContain("session=");
                expect(cookie).toContain("Max-Age=0");
            });

            test("Should update an existing cookie to expire it", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123");
                res.removeCookie("session");
                const webRes = res.buildWebRes();
                const cookie = webRes.headers.get("Set-Cookie");
                expect(cookie).toContain("Max-Age=0");
                expect(cookie).not.toContain("abc123");
            });

            test("Should throw TypeError when cookie name is not a string", () => {
                const res = HttpRes.create();
                expect(() => res.removeCookie(42 as unknown as string)).toThrow(
                    TypeError,
                );
            });

            test("Should return the instance for chaining", () => {
                const res = HttpRes.create();
                const result = res.removeCookie("a");
                expect(result).toBe(res);
            });
        });

        describe("method: hasCookies", () => {
            test("Should return false when no Set-Cookie headers are set", () => {
                const res = HttpRes.create();
                expect(res.hasCookies()).toBe(false);
            });

            test("Should return true when at least one Set-Cookie header exists", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123");
                expect(res.hasCookies()).toBe(true);
            });

            test("Should return true when checking for an existing cookie by name", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123");
                expect(res.hasCookies("session")).toBe(true);
            });

            test("Should return false when checking for a non-existent cookie by name", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc123");
                expect(res.hasCookies("nonexistent")).toBe(false);
            });

            test("Should return false when no cookie matches the given name", () => {
                const res = HttpRes.create();
                res.putCookie("token", "xyz");
                expect(res.hasCookies("session")).toBe(false);
            });

            test("Should throw TypeError when name is not a string", () => {
                const res = HttpRes.create();
                expect(() => res.hasCookies(123 as unknown as string)).toThrow(
                    TypeError,
                );
            });
        });

        describe("method: withoutCookies", () => {
            test("Should remove all Set-Cookie headers when called without a name", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc");
                res.putCookie("token", "xyz");
                res.withoutCookies();
                expect(res.hasCookies()).toBe(false);
            });

            test("Should remove only the named Set-Cookie header", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc");
                res.putCookie("token", "xyz");
                res.withoutCookies("session");
                expect(res.hasCookies("session")).toBe(false);
                expect(res.hasCookies("token")).toBe(true);
            });

            test("Should be a no-op when the named cookie does not exist", () => {
                const res = HttpRes.create();
                res.putCookie("session", "abc");
                res.withoutCookies("unknown");
                expect(res.hasCookies("session")).toBe(true);
            });

            test("Should throw TypeError when name is not a string", () => {
                const res = HttpRes.create();
                expect(() =>
                    res.withoutCookies(999 as unknown as string),
                ).toThrow(TypeError);
            });

            test("Should return the instance for chaining", () => {
                const res = HttpRes.create();
                const result = res.withoutCookies();
                expect(result).toBe(res);
            });
        });

        describe("method: buildWebRes", () => {
            test("Should return a Response with status 200 by default", () => {
                const res = HttpRes.create();
                const webRes = res.buildWebRes();
                expect(webRes.status).toBe(200);
            });

            test("Should return a Response with the configured status", () => {
                const res = HttpRes.create();
                res.setStatus(404);
                expect(res.buildWebRes().status).toBe(404);
            });

            test("Should return a Response with configured headers", () => {
                const res = HttpRes.create();
                res.setHeader("X-Custom", "value");
                expect(res.buildWebRes().headers.get("X-Custom")).toBe("value");
            });

            test("Should return a Response with a string body", async () => {
                const res = HttpRes.create();
                res.setBody("test body");
                const webRes = res.buildWebRes();
                expect(await webRes.text()).toBe("test body");
            });

            test("Should return a Response without a body when none is set", () => {
                const res = HttpRes.create();
                const webRes = res.buildWebRes();
                expect(webRes.body).toBeNull();
            });
        });

        describe("chaining", () => {
            test("Should support fluent method chaining", () => {
                const res = HttpRes.create();
                const result = res
                    .setStatus(201)
                    .setHeader("X-A", "1")
                    .setContentType("application/json")
                    .setBody("{}");

                expect(result).toBe(res);
                const webRes = res.buildWebRes();
                expect(webRes.status).toBe(201);
                expect(webRes.headers.get("X-A")).toBe("1");
                expect(webRes.headers.get("Content-Type")).toBe(
                    "application/json",
                );
            });
        });

        describe("static method: text", () => {
            test("Should return a response with text/plain content type", () => {
                const res = HttpRes.text("hello");
                expect(res.getHeader("Content-Type")).toBe("text/plain");
                expect(res.buildWebRes()).toBeInstanceOf(Response);
            });

            test("Should set the body to the provided content", async () => {
                const res = HttpRes.text("hello world");
                await expect(res.buildWebRes().text()).resolves.toBe(
                    "hello world",
                );
            });
        });

        describe("static method: html", () => {
            test("Should return a response with text/html content type", () => {
                const res = HttpRes.html("<p>Hello</p>");
                expect(res.getHeader("Content-Type")).toBe("text/html");
            });

            test("Should set the body to the provided HTML", async () => {
                const res = HttpRes.html("<h1>Title</h1>");
                await expect(res.buildWebRes().text()).resolves.toBe(
                    "<h1>Title</h1>",
                );
            });
        });

        describe("static method: json", () => {
            test("Should return a response with application/json content type", () => {
                const res = HttpRes.json({ key: "value" });
                expect(res.getHeader("Content-Type")).toBe("application/json");
            });

            test("Should serialize the data as JSON", async () => {
                const res = HttpRes.json({ a: 1, b: "two" });
                const parsed: unknown = JSON.parse(
                    await res.buildWebRes().text(),
                );
                expect(parsed).toEqual({ a: 1, b: "two" });
            });

            test("Should handle arrays as JSON", async () => {
                const res = HttpRes.json([1, 2, 3]);
                const parsed: unknown = JSON.parse(
                    await res.buildWebRes().text(),
                );
                expect(parsed).toEqual([1, 2, 3]);
            });

            test("Should handle null as JSON", async () => {
                const res = HttpRes.json(null);
                await expect(res.buildWebRes().text()).resolves.toBe("null");
            });
        });

        describe("static method: notFound", () => {
            test("Should return a response with status 404", () => {
                const res = HttpRes.notFound();
                expect(res.buildWebRes().status).toBe(404);
            });

            test("Should return an HTML content type", () => {
                const res = HttpRes.notFound();
                expect(res.getHeader("Content-Type")).toBe("text/html");
            });
        });

        describe("static method: redirect", () => {
            test("Should return a response with status 302", () => {
                const res = HttpRes.redirect("/new-location");
                expect(res.buildWebRes().status).toBe(302);
            });

            test("Should set the Location header", () => {
                const res = HttpRes.redirect("/new-location");
                expect(res.getHeader("Location")).toBe("/new-location");
            });
        });

        describe("static method: permanentRedirect", () => {
            test("Should return a response with status 301", () => {
                const res = HttpRes.permanentRedirect("/new-permanent");
                expect(res.buildWebRes().status).toBe(301);
            });

            test("Should set the Location header", () => {
                const res = HttpRes.permanentRedirect("/new-permanent");
                expect(res.getHeader("Location")).toBe("/new-permanent");
            });
        });

        describe("static method: fromWebRes", () => {
            test("Should copy the status, status text, and headers", () => {
                const webRes = new Response("body", {
                    status: 201,
                    statusText: "Created",
                    headers: { "X-Custom": "value" },
                });

                const built = HttpRes.fromWebRes(webRes).buildWebRes();

                expect(built.status).toBe(201);
                expect(built.statusText).toBe("Created");
                expect(built.headers.get("X-Custom")).toBe("value");
            });

            test("Should copy the body", async () => {
                const webRes = new Response("body");

                const built = HttpRes.fromWebRes(webRes).buildWebRes();

                await expect(built.text()).resolves.toBe("body");
            });

            test("Should leave the body empty when the source has no body", () => {
                const webRes = new Response(null, { status: 204 });

                const built = HttpRes.fromWebRes(webRes).buildWebRes();

                expect(built.body).toBeNull();
            });

            test("Should not mutate the source Response", () => {
                const webRes = new Response("body", { status: 201 });

                HttpRes.fromWebRes(webRes).setStatus(500);

                expect(webRes.status).toBe(201);
            });

            test("Should set multiple cookies", () => {
                const webRes = new Response("body");

                const res = HttpRes.fromWebRes(webRes);
                res.putCookie("session", "abc123");
                res.putCookie("theme", "dark");

                const testRes = res.buildWebRes();
                const cookies = testRes.headers.getSetCookie();
                console.log(testRes.headers.get("Set-Cookie"));

                expect(cookies).toHaveLength(2);
                expect(cookies[0]).toContain("session=abc123");
                expect(cookies[1]).toContain("theme=dark");
            });
        });
    },
);
