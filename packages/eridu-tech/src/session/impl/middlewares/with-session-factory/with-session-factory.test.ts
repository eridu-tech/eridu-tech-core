import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { MemoryCacheAdapter } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/impl/core/_module-exports.js";
import {
    HttpRes,
    HttpRouter,
    defaultHttpRouterAdapter,
} from "@/http-router/impl/core/http-router/_module.js";
import { sessionToken } from "@/session/contracts/_module-exports.js";
import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import {
    BearerTokenSessionIdAccessor,
    CookieSessionIdAccessor,
    CustomHeaderSessionIdAccessor,
} from "@/session/impl/core/session-id-accessors/_module.js";
import { SessionResolver } from "@/session/impl/core/session-resolver/_module.js";
import { withSessionFactory } from "@/session/impl/middlewares/with-session-factory/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type { ContextToken } from "@/execution-context/contracts/_module-exports.js";
import type { HttpHandlerFn, HttpMiddlewareFn } from "@/http-router/contracts/_module-exports.js";
import type { ICurrentSession } from "@/session/contracts/_module-exports.js";

describe(
    "function: withSessionFactory",
    { tags: ["Memory", "Middlewares", "Impl", "Session"] },
    () => {
        let CURRENT_SESSION: ContextToken<ICurrentSession>;
        const USER_ID = sessionToken<string>("userId");
        const COUNT = sessionToken<number>("count");
        const TTL = TimeSpan.fromMinutes(5);
        const URL = "https://example.com/session";
        const UUID_PATTERN =
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

        let adapter: CacheSessionAdapter;
        let session: SessionResolver<"memory" | "secondary">;
        let router: HttpRouter;
        let withSession: ReturnType<
            typeof withSessionFactory<"memory" | "secondary">
        >["middleware"];
        let middleware: HttpMiddlewareFn;

        beforeEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();

            adapter = new CacheSessionAdapter({
                adapter: new MemoryCacheAdapter(),
            });
            session = new SessionResolver<"memory" | "secondary">({
                adapters: {
                    memory: adapter,
                },
                defaultAdapter: "memory",
            });
            session.init();
            router = new HttpRouter({
                router: defaultHttpRouterAdapter(),
                executionContext: new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                }),
            });
            const factory = withSessionFactory({ session });
            withSession = factory.middleware;
            CURRENT_SESSION = factory.sessionToken;
        });

        describe("Cookie accessor", () => {
            beforeEach(() => {
                middleware = withSession({
                    sessionIdAccessor: new CookieSessionIdAccessor(),
                    createSessionId: () => "generated-id",
                    ttl: TTL,
                });
            });

            test("Should expose the session during the request and persist its values", async () => {
                const useSpy = vi.spyOn(session, "use");
                const putSpy = vi.spyOn(adapter, "put");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        currentSession.put(USER_ID, "1");
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                const response = await router.fetch(
                    new Request(URL, { headers: { Cookie: "sessionId=session-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("generated-id");
                expect(response.headers.get("set-cookie")).toContain(`sessionId=${body.id}`);
                expect(useSpy).toHaveBeenCalledExactlyOnceWith(undefined);
                expect(putSpy).toHaveBeenCalledWith(
                    "generated-id",
                    { userId: "1" },
                    expect.anything(),
                );
            });

            test("Should load existing session values before running the request", async () => {
                const getSpy = vi.spyOn(adapter, "get");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        const previous = currentSession.getOr<number>(COUNT, 0);
                        currentSession.put(COUNT, previous + 1);
                        return HttpRes.json({ previous });
                    },
                });

                const first = await router.fetch(new Request(URL));
                const second = await router.fetch(
                    new Request(URL, { headers: { Cookie: "sessionId=generated-id" } }),
                );

                expect(await first.json()).toEqual({ previous: 0 });
                expect(await second.json()).toEqual({ previous: 1 });
                expect(getSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
            });

            test("Should persist under the new id after regenerate", async () => {
                const removeSpy = vi.spyOn(adapter, "remove");
                middleware = withSession({
                    sessionIdAccessor: new CookieSessionIdAccessor(),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("rotated-id"),
                    ttl: TTL,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/prime",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        await currentSession.regenerate();
                        currentSession.put(USER_ID, "2");
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                await router.fetch(new Request("https://example.com/prime"));
                const response = await router.fetch(
                    new Request(URL, { headers: { Cookie: "sessionId=generated-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("rotated-id");
                expect(response.headers.get("set-cookie")).toContain(`sessionId=${body.id}`);
                expect(removeSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
                await expect(session.get("generated-id")).resolves.toBeNull();
                await expect(session.get(body.id)).resolves.toEqual({ userId: "2" });
            });

            test("Should persist under the new id after invalidate", async () => {
                const removeSpy = vi.spyOn(adapter, "remove");
                middleware = withSession({
                    sessionIdAccessor: new CookieSessionIdAccessor(),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("rotated-id"),
                    ttl: TTL,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/prime",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        await currentSession.invalidate();
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                await router.fetch(new Request("https://example.com/prime"));
                const response = await router.fetch(
                    new Request(URL, { headers: { Cookie: "sessionId=generated-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("rotated-id");
                expect(response.headers.get("set-cookie")).toContain(`sessionId=${body.id}`);
                expect(removeSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
                await expect(session.get("generated-id")).resolves.toBeNull();
                await expect(session.get(body.id)).resolves.toEqual({});
            });

            test("Should not persist session values when the request fails", async () => {
                const putSpy = vi.spyOn(adapter, "put");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: vi.fn<HttpHandlerFn>(({ req }) => {
                        req.context.getOrFail(CURRENT_SESSION).put(USER_ID, "1");
                        throw new Error("handler failure");
                    }),
                });

                const response = await router.fetch(
                    new Request(URL, {
                        headers: {
                            Cookie: "sessionId=session-id",
                        },
                    }),
                );

                expect(response.status).toBe(500);
                expect(putSpy).not.toHaveBeenCalled();
            });

            test("Should keep the previous session removed when the request fails after regenerate", async () => {
                middleware = withSession({
                    sessionIdAccessor: new CookieSessionIdAccessor(),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("rotated-id"),
                    ttl: TTL,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/prime",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        await req.context.getOrFail(CURRENT_SESSION).regenerate();
                        throw new Error("handler failure");
                    },
                });

                await router.fetch(new Request("https://example.com/prime"));
                const removeSpy = vi.spyOn(adapter, "remove");
                const putSpy = vi.spyOn(adapter, "put");
                const response = await router.fetch(
                    new Request(URL, { headers: { Cookie: "sessionId=generated-id" } }),
                );

                expect(response.status).toBe(500);
                expect(response.headers.get("set-cookie")).toBeNull();
                expect(removeSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
                expect(putSpy).not.toHaveBeenCalled();
            });

            test("Should keep the previous session removed when the request fails after invalidate", async () => {
                middleware = withSession({
                    sessionIdAccessor: new CookieSessionIdAccessor(),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("rotated-id"),
                    ttl: TTL,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/prime",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        await req.context.getOrFail(CURRENT_SESSION).invalidate();
                        throw new Error("handler failure");
                    },
                });

                await router.fetch(new Request("https://example.com/prime"));
                const removeSpy = vi.spyOn(adapter, "remove");
                const putSpy = vi.spyOn(adapter, "put");
                const response = await router.fetch(
                    new Request(URL, { headers: { Cookie: "sessionId=generated-id" } }),
                );

                expect(response.status).toBe(500);
                expect(response.headers.get("set-cookie")).toBeNull();
                expect(removeSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
                expect(putSpy).not.toHaveBeenCalled();
            });

            test("Should use UUID v4 when the accessor has no id", async () => {
                middleware = withSession({
                    sessionIdAccessor: new CookieSessionIdAccessor(),
                });
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            id: req.context.getOrFail(CURRENT_SESSION).id,
                        }),
                });

                const response = await router.fetch(new Request(URL));
                const body = (await response.json()) as { id: string };

                expect(body.id).toMatch(UUID_PATTERN);
                expect(response.headers.get("set-cookie")).toContain(`sessionId=${body.id}`);
            });

            test("Should create a new session id when the accessor returns null", async () => {
                const putSpy = vi.spyOn(adapter, "put");
                middleware = withSession({
                    sessionIdAccessor: new CookieSessionIdAccessor({ cookieName: "missing" }),
                    createSessionId: () => "generated-id",
                    ttl: TTL,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            id: req.context.getOrFail(CURRENT_SESSION).id,
                        }),
                });

                const response = await router.fetch(new Request(URL));

                expect(response.headers.get("set-cookie")).toContain("missing=generated-id");
                expect(putSpy).toHaveBeenCalledWith("generated-id", {}, expect.anything());
            });

            test("Should use the selected adapter", async () => {
                const memoryAdapter = new CacheSessionAdapter({
                    adapter: new MemoryCacheAdapter(),
                });
                const secondaryAdapter = new CacheSessionAdapter({
                    adapter: new MemoryCacheAdapter(),
                });
                session = new SessionResolver<"memory" | "secondary">({
                    adapters: {
                        memory: memoryAdapter,
                        secondary: secondaryAdapter,
                    },
                    defaultAdapter: "memory",
                });
                session.init();
                const resolverFactory = withSessionFactory({ session });
                const withSessionWithResolver = resolverFactory.middleware;
                CURRENT_SESSION = resolverFactory.sessionToken;
                middleware = withSessionWithResolver.use("secondary")({
                    sessionIdAccessor: new CookieSessionIdAccessor(),
                    createSessionId: () => "generated-id",
                    ttl: TTL,
                });
                const memoryPutSpy = vi.spyOn(memoryAdapter, "put");
                const secondaryPutSpy = vi.spyOn(secondaryAdapter, "put");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: vi.fn<HttpHandlerFn>(({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        currentSession.put(USER_ID, "1");
                        return HttpRes.json({ id: currentSession.id });
                    }),
                });

                await router.fetch(
                    new Request(URL, {
                        headers: {
                            Cookie: "sessionId=session-id",
                        },
                    }),
                );

                expect(secondaryPutSpy).toHaveBeenCalledWith(
                    "generated-id",
                    { userId: "1" },
                    expect.anything(),
                );
                expect(memoryPutSpy).not.toHaveBeenCalled();
            });
            test("Should include the session id in the response when no session exists", async () => {
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ id: req.context.getOrFail(CURRENT_SESSION).id }),
                });

                const response = await router.fetch(new Request(URL));
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("generated-id");
                expect(response.headers.get("set-cookie")).toContain(`sessionId=${body.id}`);
            });

            test("Should include the session id in the response when the session has been regenerated", async () => {
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        await currentSession.regenerate();
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                const response = await router.fetch(
                    new Request(URL, { headers: { Cookie: "sessionId=session-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("generated-id");
                expect(response.headers.get("set-cookie")).toContain(`sessionId=${body.id}`);
            });

            test("Should include the session id in the response when the session has been invalidated", async () => {
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        await currentSession.invalidate();
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                const response = await router.fetch(
                    new Request(URL, { headers: { Cookie: "sessionId=session-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("generated-id");
                expect(response.headers.get("set-cookie")).toContain(`sessionId=${body.id}`);
            });

            test("Should include the session id in the response when the session has expired", async () => {
                middleware = withSession({
                    sessionIdAccessor: new CookieSessionIdAccessor(),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("replacement-id"),
                    ttl: TimeSpan.fromMilliseconds(0),
                });
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ id: req.context.getOrFail(CURRENT_SESSION).id }),
                });

                const first = await router.fetch(new Request(URL));
                expect(await first.json()).toEqual({ id: "generated-id" });
                const response = await router.fetch(
                    new Request(URL, { headers: { Cookie: "sessionId=generated-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("replacement-id");
                expect(response.headers.get("set-cookie")).toContain(`sessionId=${body.id}`);
            });
        });

        describe("Authorization header accessor", () => {
            beforeEach(() => {
                middleware = withSession({
                    sessionIdAccessor: new BearerTokenSessionIdAccessor(),
                    createSessionId: () => "generated-id",
                    ttl: TTL,
                });
            });

            test("Should expose the session during the request and persist its values", async () => {
                const useSpy = vi.spyOn(session, "use");
                const putSpy = vi.spyOn(adapter, "put");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        currentSession.put(USER_ID, "1");
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                const response = await router.fetch(
                    new Request(URL, { headers: { Authorization: "Bearer session-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("generated-id");
                expect(response.headers.get("authorization")).toBe(`Bearer ${body.id}`);
                expect(useSpy).toHaveBeenCalledExactlyOnceWith(undefined);
                expect(putSpy).toHaveBeenCalledWith(
                    "generated-id",
                    { userId: "1" },
                    expect.anything(),
                );
            });

            test("Should load existing session values before running the request", async () => {
                const getSpy = vi.spyOn(adapter, "get");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        const previous = currentSession.getOr<number>(COUNT, 0);
                        currentSession.put(COUNT, previous + 1);
                        return HttpRes.json({ previous });
                    },
                });

                const first = await router.fetch(new Request(URL));
                const second = await router.fetch(
                    new Request(URL, { headers: { Authorization: "Bearer generated-id" } }),
                );

                expect(await first.json()).toEqual({ previous: 0 });
                expect(await second.json()).toEqual({ previous: 1 });
                expect(getSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
            });

            test("Should persist under the new id after regenerate", async () => {
                const removeSpy = vi.spyOn(adapter, "remove");
                middleware = withSession({
                    sessionIdAccessor: new BearerTokenSessionIdAccessor(),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("rotated-id"),
                    ttl: TTL,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/prime",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        await currentSession.regenerate();
                        currentSession.put(USER_ID, "2");
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                await router.fetch(new Request("https://example.com/prime"));
                const response = await router.fetch(
                    new Request(URL, { headers: { Authorization: "Bearer generated-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("rotated-id");
                expect(response.headers.get("authorization")).toBe(`Bearer ${body.id}`);
                expect(removeSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
                await expect(session.get("generated-id")).resolves.toBeNull();
                await expect(session.get(body.id)).resolves.toEqual({ userId: "2" });
            });

            test("Should persist under the new id after invalidate", async () => {
                const removeSpy = vi.spyOn(adapter, "remove");
                middleware = withSession({
                    sessionIdAccessor: new BearerTokenSessionIdAccessor(),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("rotated-id"),
                    ttl: TTL,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/prime",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        await currentSession.invalidate();
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                await router.fetch(new Request("https://example.com/prime"));
                const response = await router.fetch(
                    new Request(URL, { headers: { Authorization: "Bearer generated-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("rotated-id");
                expect(response.headers.get("authorization")).toBe(`Bearer ${body.id}`);
                expect(removeSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
                await expect(session.get("generated-id")).resolves.toBeNull();
                await expect(session.get(body.id)).resolves.toEqual({});
            });

            test("Should not persist session values when the request fails", async () => {
                const putSpy = vi.spyOn(adapter, "put");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: vi.fn<HttpHandlerFn>(({ req }) => {
                        req.context.getOrFail(CURRENT_SESSION).put(USER_ID, "1");
                        throw new Error("handler failure");
                    }),
                });

                const response = await router.fetch(
                    new Request(URL, {
                        headers: {
                            Authorization: "Bearer session-id",
                        },
                    }),
                );

                expect(response.status).toBe(500);
                expect(putSpy).not.toHaveBeenCalled();
            });

            test("Should keep the previous session removed when the request fails after regenerate", async () => {
                middleware = withSession({
                    sessionIdAccessor: new BearerTokenSessionIdAccessor(),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("rotated-id"),
                    ttl: TTL,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/prime",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        await req.context.getOrFail(CURRENT_SESSION).regenerate();
                        throw new Error("handler failure");
                    },
                });

                await router.fetch(new Request("https://example.com/prime"));
                const removeSpy = vi.spyOn(adapter, "remove");
                const putSpy = vi.spyOn(adapter, "put");
                const response = await router.fetch(
                    new Request(URL, { headers: { Authorization: "Bearer generated-id" } }),
                );

                expect(response.status).toBe(500);
                expect(response.headers.get("authorization")).toBeNull();
                expect(removeSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
                expect(putSpy).not.toHaveBeenCalled();
            });

            test("Should keep the previous session removed when the request fails after invalidate", async () => {
                middleware = withSession({
                    sessionIdAccessor: new BearerTokenSessionIdAccessor(),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("rotated-id"),
                    ttl: TTL,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/prime",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        await req.context.getOrFail(CURRENT_SESSION).invalidate();
                        throw new Error("handler failure");
                    },
                });

                await router.fetch(new Request("https://example.com/prime"));
                const removeSpy = vi.spyOn(adapter, "remove");
                const putSpy = vi.spyOn(adapter, "put");
                const response = await router.fetch(
                    new Request(URL, { headers: { Authorization: "Bearer generated-id" } }),
                );

                expect(response.status).toBe(500);
                expect(response.headers.get("authorization")).toBeNull();
                expect(removeSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
                expect(putSpy).not.toHaveBeenCalled();
            });

            test("Should use UUID v4 when the header is missing", async () => {
                middleware = withSession({
                    sessionIdAccessor: new BearerTokenSessionIdAccessor(),
                });
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            id: req.context.getOrFail(CURRENT_SESSION).id,
                        }),
                });

                const response = await router.fetch(new Request(URL));
                const body = (await response.json()) as { id: string };

                expect(body.id).toMatch(UUID_PATTERN);
                expect(response.headers.get("authorization")).toBe(`Bearer ${body.id}`);
            });

            test("Should write a generated bearer token when the header is missing", async () => {
                const putSpy = vi.spyOn(adapter, "put");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            id: req.context.getOrFail(CURRENT_SESSION).id,
                        }),
                });

                const response = await router.fetch(new Request(URL));

                expect(await response.json()).toEqual({ id: "generated-id" });
                expect(response.headers.get("authorization")).toBe("Bearer generated-id");
                expect(putSpy).toHaveBeenCalledWith("generated-id", {}, expect.anything());
            });

            test("Should generate a new session id when the header is not a bearer token", async () => {
                const putSpy = vi.spyOn(adapter, "put");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            id: req.context.getOrFail(CURRENT_SESSION).id,
                        }),
                });

                const response = await router.fetch(
                    new Request(URL, {
                        headers: {
                            Authorization: "Basic credentials",
                        },
                    }),
                );

                expect(await response.json()).toEqual({ id: "generated-id" });
                expect(response.headers.get("authorization")).toBe("Bearer generated-id");
                expect(putSpy).toHaveBeenCalledWith("generated-id", {}, expect.anything());
            });

            test("Should use the selected adapter", async () => {
                const memoryAdapter = new CacheSessionAdapter({
                    adapter: new MemoryCacheAdapter(),
                });
                const secondaryAdapter = new CacheSessionAdapter({
                    adapter: new MemoryCacheAdapter(),
                });
                session = new SessionResolver<"memory" | "secondary">({
                    adapters: {
                        memory: memoryAdapter,
                        secondary: secondaryAdapter,
                    },
                    defaultAdapter: "memory",
                });
                session.init();
                const resolverFactory = withSessionFactory({ session });
                const withSessionWithResolver = resolverFactory.middleware;
                CURRENT_SESSION = resolverFactory.sessionToken;
                middleware = withSessionWithResolver.use("secondary")({
                    sessionIdAccessor: new BearerTokenSessionIdAccessor(),
                    createSessionId: () => "generated-id",
                    ttl: TTL,
                });
                const memoryPutSpy = vi.spyOn(memoryAdapter, "put");
                const secondaryPutSpy = vi.spyOn(secondaryAdapter, "put");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: vi.fn<HttpHandlerFn>(({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        currentSession.put(USER_ID, "1");
                        return HttpRes.json({ id: currentSession.id });
                    }),
                });

                await router.fetch(
                    new Request(URL, {
                        headers: {
                            Authorization: "Bearer session-id",
                        },
                    }),
                );

                expect(secondaryPutSpy).toHaveBeenCalledWith(
                    "generated-id",
                    { userId: "1" },
                    expect.anything(),
                );
                expect(memoryPutSpy).not.toHaveBeenCalled();
            });
            test("Should include the session id in the response when no session exists", async () => {
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ id: req.context.getOrFail(CURRENT_SESSION).id }),
                });

                const response = await router.fetch(new Request(URL));
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("generated-id");
                expect(response.headers.get("authorization")).toBe(`Bearer ${body.id}`);
            });

            test("Should include the session id in the response when the session has been regenerated", async () => {
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        await currentSession.regenerate();
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                const response = await router.fetch(
                    new Request(URL, { headers: { Authorization: "Bearer session-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("generated-id");
                expect(response.headers.get("authorization")).toBe(`Bearer ${body.id}`);
            });

            test("Should include the session id in the response when the session has been invalidated", async () => {
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        await currentSession.invalidate();
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                const response = await router.fetch(
                    new Request(URL, { headers: { Authorization: "Bearer session-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("generated-id");
                expect(response.headers.get("authorization")).toBe(`Bearer ${body.id}`);
            });

            test("Should include the session id in the response when the session has expired", async () => {
                middleware = withSession({
                    sessionIdAccessor: new BearerTokenSessionIdAccessor(),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("replacement-id"),
                    ttl: TimeSpan.fromMilliseconds(0),
                });
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ id: req.context.getOrFail(CURRENT_SESSION).id }),
                });

                const first = await router.fetch(new Request(URL));
                expect(await first.json()).toEqual({ id: "generated-id" });
                const response = await router.fetch(
                    new Request(URL, { headers: { Authorization: "Bearer generated-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("replacement-id");
                expect(response.headers.get("authorization")).toBe(`Bearer ${body.id}`);
            });
        });

        describe("Custom headers accessor", () => {
            beforeEach(() => {
                middleware = withSession({
                    sessionIdAccessor: new CustomHeaderSessionIdAccessor({
                        headerName: "X-Session-Id",
                    }),
                    createSessionId: () => "generated-id",
                    ttl: TTL,
                });
            });

            test("Should expose the session during the request and persist its values", async () => {
                const useSpy = vi.spyOn(session, "use");
                const putSpy = vi.spyOn(adapter, "put");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        currentSession.put(USER_ID, "1");
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                const response = await router.fetch(
                    new Request(URL, { headers: { "X-Session-Id": "session-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("generated-id");
                expect(response.headers.get("x-session-id")).toBe(body.id);
                expect(useSpy).toHaveBeenCalledExactlyOnceWith(undefined);
                expect(putSpy).toHaveBeenCalledWith(
                    "generated-id",
                    { userId: "1" },
                    expect.anything(),
                );
            });

            test("Should load existing session values before running the request", async () => {
                const getSpy = vi.spyOn(adapter, "get");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        const previous = currentSession.getOr<number>(COUNT, 0);
                        currentSession.put(COUNT, previous + 1);
                        return HttpRes.json({ previous });
                    },
                });

                const first = await router.fetch(new Request(URL));
                const second = await router.fetch(
                    new Request(URL, { headers: { "X-Session-Id": "generated-id" } }),
                );

                expect(await first.json()).toEqual({ previous: 0 });
                expect(await second.json()).toEqual({ previous: 1 });
                expect(getSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
            });

            test("Should persist under the new id after regenerate", async () => {
                const removeSpy = vi.spyOn(adapter, "remove");
                middleware = withSession({
                    sessionIdAccessor: new CustomHeaderSessionIdAccessor({
                        headerName: "X-Session-Id",
                    }),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("rotated-id"),
                    ttl: TTL,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/prime",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        await currentSession.regenerate();
                        currentSession.put(USER_ID, "2");
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                await router.fetch(new Request("https://example.com/prime"));
                const response = await router.fetch(
                    new Request(URL, { headers: { "X-Session-Id": "generated-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("rotated-id");
                expect(response.headers.get("x-session-id")).toBe(body.id);
                expect(removeSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
                await expect(session.get("generated-id")).resolves.toBeNull();
                await expect(session.get(body.id)).resolves.toEqual({ userId: "2" });
            });

            test("Should persist under the new id after invalidate", async () => {
                const removeSpy = vi.spyOn(adapter, "remove");
                middleware = withSession({
                    sessionIdAccessor: new CustomHeaderSessionIdAccessor({
                        headerName: "X-Session-Id",
                    }),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("rotated-id"),
                    ttl: TTL,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/prime",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        await currentSession.invalidate();
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                await router.fetch(new Request("https://example.com/prime"));
                const response = await router.fetch(
                    new Request(URL, { headers: { "X-Session-Id": "generated-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("rotated-id");
                expect(response.headers.get("x-session-id")).toBe(body.id);
                expect(removeSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
                await expect(session.get("generated-id")).resolves.toBeNull();
                await expect(session.get(body.id)).resolves.toEqual({});
            });

            test("Should not persist session values when the request fails", async () => {
                const putSpy = vi.spyOn(adapter, "put");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: vi.fn<HttpHandlerFn>(({ req }) => {
                        req.context.getOrFail(CURRENT_SESSION).put(USER_ID, "1");
                        throw new Error("handler failure");
                    }),
                });

                const response = await router.fetch(
                    new Request(URL, {
                        headers: {
                            "X-Session-Id": "session-id",
                        },
                    }),
                );

                expect(response.status).toBe(500);
                expect(putSpy).not.toHaveBeenCalled();
            });

            test("Should keep the previous session removed when the request fails after regenerate", async () => {
                middleware = withSession({
                    sessionIdAccessor: new CustomHeaderSessionIdAccessor({
                        headerName: "X-Session-Id",
                    }),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("rotated-id"),
                    ttl: TTL,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/prime",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        await req.context.getOrFail(CURRENT_SESSION).regenerate();
                        throw new Error("handler failure");
                    },
                });

                await router.fetch(new Request("https://example.com/prime"));
                const removeSpy = vi.spyOn(adapter, "remove");
                const putSpy = vi.spyOn(adapter, "put");
                const response = await router.fetch(
                    new Request(URL, { headers: { "X-Session-Id": "generated-id" } }),
                );

                expect(response.status).toBe(500);
                expect(response.headers.get("x-session-id")).toBeNull();
                expect(removeSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
                expect(putSpy).not.toHaveBeenCalled();
            });

            test("Should keep the previous session removed when the request fails after invalidate", async () => {
                middleware = withSession({
                    sessionIdAccessor: new CustomHeaderSessionIdAccessor({
                        headerName: "X-Session-Id",
                    }),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("rotated-id"),
                    ttl: TTL,
                });
                router.use(middleware);
                router.endpoint({
                    url: "/prime",
                    method: ["GET"],
                    handler: () => HttpRes.text("ok"),
                });
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        await req.context.getOrFail(CURRENT_SESSION).invalidate();
                        throw new Error("handler failure");
                    },
                });

                await router.fetch(new Request("https://example.com/prime"));
                const removeSpy = vi.spyOn(adapter, "remove");
                const putSpy = vi.spyOn(adapter, "put");
                const response = await router.fetch(
                    new Request(URL, { headers: { "X-Session-Id": "generated-id" } }),
                );

                expect(response.status).toBe(500);
                expect(response.headers.get("x-session-id")).toBeNull();
                expect(removeSpy).toHaveBeenCalledExactlyOnceWith("generated-id");
                expect(putSpy).not.toHaveBeenCalled();
            });

            test("Should use UUID v4 when the header is missing", async () => {
                middleware = withSession({
                    sessionIdAccessor: new CustomHeaderSessionIdAccessor({
                        headerName: "X-Session-Id",
                    }),
                });
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            id: req.context.getOrFail(CURRENT_SESSION).id,
                        }),
                });

                const response = await router.fetch(new Request(URL));
                const body = (await response.json()) as { id: string };

                expect(body.id).toMatch(UUID_PATTERN);
                expect(response.headers.get("x-session-id")).toBe(body.id);
            });

            test("Should write a generated session id to the custom response header when missing", async () => {
                const putSpy = vi.spyOn(adapter, "put");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({
                            id: req.context.getOrFail(CURRENT_SESSION).id,
                        }),
                });

                const response = await router.fetch(new Request(URL));

                expect(await response.json()).toEqual({ id: "generated-id" });
                expect(response.headers.get("x-session-id")).toBe("generated-id");
                expect(putSpy).toHaveBeenCalledWith("generated-id", {}, expect.anything());
            });

            test("Should use the selected adapter", async () => {
                const memoryAdapter = new CacheSessionAdapter({
                    adapter: new MemoryCacheAdapter(),
                });
                const secondaryAdapter = new CacheSessionAdapter({
                    adapter: new MemoryCacheAdapter(),
                });
                session = new SessionResolver<"memory" | "secondary">({
                    adapters: {
                        memory: memoryAdapter,
                        secondary: secondaryAdapter,
                    },
                    defaultAdapter: "memory",
                });
                session.init();
                const resolverFactory = withSessionFactory({ session });
                const withSessionWithResolver = resolverFactory.middleware;
                CURRENT_SESSION = resolverFactory.sessionToken;
                middleware = withSessionWithResolver.use("secondary")({
                    sessionIdAccessor: new CustomHeaderSessionIdAccessor({
                        headerName: "X-Session-Id",
                    }),
                    createSessionId: () => "generated-id",
                    ttl: TTL,
                });
                const memoryPutSpy = vi.spyOn(memoryAdapter, "put");
                const secondaryPutSpy = vi.spyOn(secondaryAdapter, "put");
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: vi.fn<HttpHandlerFn>(({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        currentSession.put(USER_ID, "1");
                        return HttpRes.json({ id: currentSession.id });
                    }),
                });

                await router.fetch(
                    new Request(URL, {
                        headers: {
                            "X-Session-Id": "session-id",
                        },
                    }),
                );

                expect(secondaryPutSpy).toHaveBeenCalledWith(
                    "generated-id",
                    { userId: "1" },
                    expect.anything(),
                );
                expect(memoryPutSpy).not.toHaveBeenCalled();
            });
            test("Should include the session id in the response when no session exists", async () => {
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ id: req.context.getOrFail(CURRENT_SESSION).id }),
                });

                const response = await router.fetch(new Request(URL));
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("generated-id");
                expect(response.headers.get("x-session-id")).toBe(body.id);
            });

            test("Should include the session id in the response when the session has been regenerated", async () => {
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        await currentSession.regenerate();
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                const response = await router.fetch(
                    new Request(URL, { headers: { "X-Session-Id": "session-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("generated-id");
                expect(response.headers.get("x-session-id")).toBe(body.id);
            });

            test("Should include the session id in the response when the session has been invalidated", async () => {
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: async ({ req }) => {
                        const currentSession = req.context.getOrFail(CURRENT_SESSION);
                        await currentSession.invalidate();
                        return HttpRes.json({ id: currentSession.id });
                    },
                });

                const response = await router.fetch(
                    new Request(URL, { headers: { "X-Session-Id": "session-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("generated-id");
                expect(response.headers.get("x-session-id")).toBe(body.id);
            });

            test("Should include the session id in the response when the session has expired", async () => {
                middleware = withSession({
                    sessionIdAccessor: new CustomHeaderSessionIdAccessor({
                        headerName: "X-Session-Id",
                    }),
                    createSessionId: vi
                        .fn<() => string>()
                        .mockReturnValueOnce("generated-id")
                        .mockReturnValueOnce("replacement-id"),
                    ttl: TimeSpan.fromMilliseconds(0),
                });
                router.use(middleware);
                router.endpoint({
                    url: "/session",
                    method: ["GET"],
                    handler: ({ req }) =>
                        HttpRes.json({ id: req.context.getOrFail(CURRENT_SESSION).id }),
                });

                const first = await router.fetch(new Request(URL));
                expect(await first.json()).toEqual({ id: "generated-id" });
                const response = await router.fetch(
                    new Request(URL, { headers: { "X-Session-Id": "generated-id" } }),
                );
                const body = (await response.json()) as { id: string };

                expect(body.id).toBe("replacement-id");
                expect(response.headers.get("x-session-id")).toBe(body.id);
            });
        });
    },
);
