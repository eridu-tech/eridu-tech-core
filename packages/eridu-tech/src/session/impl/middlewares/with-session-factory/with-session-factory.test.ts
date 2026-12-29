import { beforeEach, describe, expect, test } from "vite-plus/test";

import { MemoryCacheAdapter } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { HttpReq, HttpRes } from "@/http-router/impl/core/_module-exports.js";
import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { CurrentSession } from "@/session/impl/core/current-session/_module.js";
import {
    BearerTokenSessionIdAccessor,
    CookieSessionIdAccessor,
    CustomHeaderSessionIdAccessor,
} from "@/session/impl/core/session-id-accessors/_module.js";
import { SessionResolver } from "@/session/impl/core/session-resolver/_module.js";
import { withSessionFactory } from "@/session/impl/middlewares/with-session-factory/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type {
    HttpMiddlewareFn,
    HttpNextFn,
    IHttpReq,
    IHttpRes,
} from "@/http-router/contracts/_module-exports.js";
import type { ICurrentSession } from "@/session/contracts/_module-exports.js";

describe(
    "function: withSessionFactory",
    { tags: ["Memory", "Middlewares", "Impl", "Session"] },
    () => {
        const CURRENT_SESSION = contextToken<ICurrentSession>("CURRENT_SESSION");
        const TTL = TimeSpan.fromMinutes(5);

        let store: SessionResolver<"memory">;
        let middleware: HttpMiddlewareFn;
        let withSession: ReturnType<typeof withSessionFactory>;
        let req: IHttpReq;
        let next: HttpNextFn;
        let response: IHttpRes;

        beforeEach(() => {
            store = new SessionResolver({
                adapters: {
                    memory: new CacheSessionAdapter({
                        adapter: new MemoryCacheAdapter(),
                    }),
                },
                defaultAdapter: "memory",
            });
            store.init();
            req = HttpReq.test("/").addCookie("sessionId", "session-id").build();
            response = HttpRes.text("ok");
            next = () => Promise.resolve(response);
            withSession = withSessionFactory({
                session: store,
                currentSessionToken: CURRENT_SESSION,
            });
            middleware = withSession({
                sessionIdAccessor: new CookieSessionIdAccessor(),
                createSessionId: () => "generated-id",
                ttl: TTL,
            });
        });

        test("Should expose the current session during the request and persist its values", async () => {
            let seenSession: unknown = null;
            let seenSessionId: string | null = null;
            next = () => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                seenSession = currentSession;
                seenSessionId = currentSession.id;
                currentSession.put("userId", "1");
                return Promise.resolve(response);
            };

            await expect(middleware({ req, next })).resolves.toBe(response);

            expect(seenSession).toBeInstanceOf(CurrentSession);
            expect(seenSessionId).toBe("session-id");
            expect(response.getHeader("set-cookie")).toBeNull();
            await expect(store.get("session-id")).resolves.toEqual({ userId: "1" });
        });

        test("Should load existing session values before running the request", async () => {
            await store.put("session-id", { userId: "1" }, TTL);
            next = () => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                expect(currentSession.get("userId")).toBe("1");
                currentSession.put("userId", "2");
                return Promise.resolve(response);
            };

            await middleware({ req, next });

            await expect(store.get("session-id")).resolves.toEqual({ userId: "2" });
        });

        test("Should persist under the new id after regenerate", async () => {
            await store.put("session-id", { userId: "1" }, TTL);
            let newId = "session-id";
            next = async () => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                await currentSession.regenerate();
                newId = currentSession.id;
                currentSession.put("userId", "2");
                return response;
            };

            const res = await middleware({ req, next });

            expect(newId).not.toBe("session-id");
            expect(res.getHeader("set-cookie")).toContain(`sessionId=${newId}`);
            await expect(store.get("session-id")).resolves.toBeNull();
            await expect(store.get(newId)).resolves.toEqual({ userId: "2" });
        });

        test("Should persist under the new id after invalidate", async () => {
            await store.put("session-id", { userId: "1" }, TTL);
            let newId = "session-id";
            next = async () => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                await currentSession.invalidate();
                newId = currentSession.id;
                return response;
            };

            const res = await middleware({ req, next });

            expect(newId).not.toBe("session-id");
            expect(res.getHeader("set-cookie")).toContain(`sessionId=${newId}`);
            await expect(store.get("session-id")).resolves.toBeNull();
            await expect(store.get(newId)).resolves.toEqual({});
        });

        test("Should not persist session values when the request fails", async () => {
            next = () => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                currentSession.put("userId", "1");
                throw new Error("handler failure");
            };

            await expect(middleware({ req, next })).rejects.toThrow("handler failure");

            await expect(store.get("session-id")).resolves.toBeNull();
        });

        test("Should keep the previous session removed when the request fails after regenerate", async () => {
            await store.put("session-id", { userId: "1" }, TTL);
            let newId = "session-id";
            next = async () => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                await currentSession.regenerate();
                newId = currentSession.id;
                throw new Error("handler failure");
            };

            await expect(middleware({ req, next })).rejects.toThrow("handler failure");

            expect(newId).not.toBe("session-id");
            expect(response.getHeader("set-cookie")).toBeNull();
            await expect(store.get("session-id")).resolves.toBeNull();
            await expect(store.get(newId)).resolves.toBeNull();
        });

        test("Should keep the previous session removed when the request fails after invalidate", async () => {
            await store.put("session-id", { userId: "1" }, TTL);
            let newId = "session-id";
            next = async () => {
                const currentSession = req.context.getOrFail(CURRENT_SESSION);
                await currentSession.invalidate();
                newId = currentSession.id;
                throw new Error("handler failure");
            };

            await expect(middleware({ req, next })).rejects.toThrow("handler failure");

            expect(newId).not.toBe("session-id");
            expect(response.getHeader("set-cookie")).toBeNull();
            await expect(store.get("session-id")).resolves.toBeNull();
            await expect(store.get(newId)).resolves.toBeNull();
        });

        test("Should use UUID v4 and default ttl when the accessor has no id", async () => {
            req = HttpReq.test("/").build();
            middleware = withSession({
                sessionIdAccessor: new CookieSessionIdAccessor(),
            });
            let seenId = "";
            next = () => {
                seenId = req.context.getOrFail(CURRENT_SESSION).id;
                return Promise.resolve(response);
            };

            await middleware({ req, next });

            expect(seenId).toMatch(
                /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
            );
            expect(response.getHeader("set-cookie")).toContain(`sessionId=${seenId}`);
            await expect(store.get(seenId)).resolves.toEqual({});
        });

        test("Should use a custom header accessor", async () => {
            req = HttpReq.test("/").addHeader("X-Session-Id", "header-session-id").build();
            middleware = withSession({
                sessionIdAccessor: new CustomHeaderSessionIdAccessor({
                    headerName: "X-Session-Id",
                }),
                createSessionId: () => "generated-id",
                ttl: TTL,
            });
            next = () => {
                req.context.getOrFail(CURRENT_SESSION).put("userId", "1");
                return Promise.resolve(response);
            };

            await middleware({ req, next });

            expect(response.getHeader("x-session-id")).toBeNull();
            await expect(store.get("header-session-id")).resolves.toEqual({ userId: "1" });
        });

        test("Should use a bearer token accessor", async () => {
            req = HttpReq.test("/").addHeader("Authorization", "Bearer bearer-session-id").build();
            middleware = withSession({
                sessionIdAccessor: new BearerTokenSessionIdAccessor(),
                createSessionId: () => "generated-id",
                ttl: TTL,
            });
            next = () => {
                req.context.getOrFail(CURRENT_SESSION).put("userId", "1");
                return Promise.resolve(response);
            };

            await middleware({ req, next });

            expect(response.getHeader("authorization")).toBeNull();
            await expect(store.get("bearer-session-id")).resolves.toEqual({ userId: "1" });
        });

        test("Should create a new session id when the accessor returns null", async () => {
            req = HttpReq.test("/").build();
            middleware = withSession({
                sessionIdAccessor: new CookieSessionIdAccessor({ cookieName: "missing" }),
                createSessionId: () => "generated-id",
                ttl: TTL,
            });

            await middleware({ req, next });

            expect(response.getHeader("set-cookie")).toContain("missing=generated-id");
            await expect(store.get("generated-id")).resolves.toEqual({});
        });

        test("Should write a generated bearer token when the request has no session id", async () => {
            req = HttpReq.test("/").build();
            middleware = withSession({
                sessionIdAccessor: new BearerTokenSessionIdAccessor(),
                createSessionId: () => "generated-id",
                ttl: TTL,
            });

            await middleware({ req, next });

            expect(response.getHeader("authorization")).toBe("Bearer generated-id");
            await expect(store.get("generated-id")).resolves.toEqual({});
        });

        test("Should use the selected adapter", async () => {
            const sessionResolver = new SessionResolver<"memory" | "secondary">({
                adapters: {
                    memory: new CacheSessionAdapter({
                        adapter: new MemoryCacheAdapter(),
                    }),
                    secondary: new CacheSessionAdapter({
                        adapter: new MemoryCacheAdapter(),
                    }),
                },
                defaultAdapter: "memory",
            });
            sessionResolver.init();
            const withSessionWithResolver = withSessionFactory({
                session: sessionResolver,
                currentSessionToken: CURRENT_SESSION,
            });
            middleware = withSessionWithResolver.use("secondary")({
                sessionIdAccessor: new CookieSessionIdAccessor(),
                createSessionId: () => "generated-id",
                ttl: TTL,
            });
            next = () => {
                req.context.getOrFail(CURRENT_SESSION).put("userId", "1");
                return Promise.resolve(response);
            };

            await middleware({ req, next });

            await expect(sessionResolver.use("secondary").get("session-id")).resolves.toEqual({
                userId: "1",
            });
            await expect(sessionResolver.use("memory").get("session-id")).resolves.toBeNull();
        });
    },
);
