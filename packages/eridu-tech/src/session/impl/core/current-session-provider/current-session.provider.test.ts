import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test";

import { memoryCacheProvider } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import {
    NotFoundExecutionContextError,
    contextToken,
} from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/_module-exports.js";
import { executionContextProvider } from "@/execution-context/impl/core/_module-exports.js";
import {
    HttpRes,
    ProxyHttpRouter,
    defaultHttpRouterAdapter,
    httpReqProvider,
    httpRouterProvider,
} from "@/http-router/impl/core/_module-exports.js";
import { sessionToken } from "@/session/contracts/_module-exports.js";
import { cacheSessionProvider } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { currentSessionProvider } from "@/session/impl/core/current-session-provider/current-session.provider.js";
import { ProxyCurrentSession } from "@/session/impl/core/proxy-current-session/_module.js";
import { ProxySessionResolver } from "@/session/impl/core/proxy-session-resolver/_module.js";
import { CookieSessionIdAccessor } from "@/session/impl/core/session-id-accessors/_module.js";
import { sessionResolverProvider } from "@/session/impl/core/session-resolver-provider/_module.js";
import { withSessionFactory } from "@/session/impl/middlewares/with-session-factory/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

import type { DiToken } from "@/di/contracts/_module-exports.js";
import type { IHttpRouter } from "@/http-router/contracts/_module-exports.js";
import type { ICurrentSession, SessionData } from "@/session/contracts/_module-exports.js";

describe(
    "function: currentSessionProvider",
    { tags: ["Memory", "Core", "Impl", "Session"] },
    () => {
        const CURRENT_SESSION = contextToken<ICurrentSession>("currentSession");
        const USER_ID = sessionToken<string>("userId");

        let container: Container;
        let httpRouter: IHttpRouter;
        let currentSession: ICurrentSession;
        let currentSessionToken: DiToken<ICurrentSession>;
        let withSession: ReturnType<typeof withSessionFactory>;

        beforeEach(async () => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            const { executionContext: executionContextToken } = container.registerProvider(
                executionContextProvider({
                    adapter: new AlsExecutionContextAdapter(),
                }),
            );
            const { httpRouter: httpRouterToken } = container.registerProvider(
                httpRouterProvider({
                    router: defaultHttpRouterAdapter(),
                    executionContext: executionContextToken,
                }),
            );
            const { httpReq: httpReqToken } = container.registerProvider(
                httpReqProvider({
                    executionContext: executionContextToken,
                    httpRouter: httpRouterToken,
                }),
            );
            const { memoryCache } =
                container.registerProvider(memoryCacheProvider<SessionData | string>());
            const { cacheSession } = container.registerProvider(
                cacheSessionProvider({
                    adapter: memoryCache,
                }),
            );
            const { sessionResolver: sessionResolverToken } = container.registerProvider(
                sessionResolverProvider({
                    adapters: {
                        memory: cacheSession,
                    },
                    defaultAdapter: "memory",
                }),
            );
            const { currentSession: registeredCurrentSessionToken } = container.registerProvider(
                currentSessionProvider({
                    httpReq: httpReqToken,
                    currentSessionToken: CURRENT_SESSION,
                }),
            );
            currentSessionToken = registeredCurrentSessionToken;

            await container.init();

            httpRouter = new ProxyHttpRouter({
                get: () => {
                    return container.resolveOrFail(httpRouterToken);
                },
            });
            currentSession = new ProxyCurrentSession({
                get: () => {
                    return container.resolveOrFail(currentSessionToken);
                },
            });
            withSession = withSessionFactory({
                session: new ProxySessionResolver({
                    get: () => {
                        return container.resolveOrFail(sessionResolverToken);
                    },
                }),
                currentSessionToken: CURRENT_SESSION,
            });
        });
        afterEach(async () => {
            await container.deInit();
        });

        test("Should register and resolve a ProxyCurrentSession", () => {
            expect(container.resolveOrFail(currentSessionToken)).toBeInstanceOf(
                ProxyCurrentSession,
            );
        });
        test("Should resolve the session the session middleware exposes on the route", async () => {
            httpRouter.group("/web", () => {
                httpRouter.use(
                    withSession({
                        sessionIdAccessor: new CookieSessionIdAccessor(),
                        createSessionId: () => "session-id",
                        ttl: TimeSpan.fromMinutes(5),
                    }),
                );
                httpRouter.endpoint({
                    url: "/profile",
                    method: ["GET"],
                    handler: () => {
                        currentSession.put(USER_ID, "user-1");
                        return HttpRes.json({
                            id: currentSession.id,
                            userId: currentSession.get(USER_ID),
                        });
                    },
                });
            });

            const response = await httpRouter.fetch(
                new Request("https://example.com/web/profile", {
                    headers: {
                        Cookie: "sessionId=session-id",
                    },
                }),
            );

            expect(await response.json()).toEqual({
                id: "session-id",
                userId: "user-1",
            });
        });
        test("Should throw NotFoundExecutionContextError on a route without the session middleware", async () => {
            httpRouter.group("/api", () => {
                httpRouter.endpoint({
                    url: "/orders",
                    method: ["GET"],
                    handler: () => {
                        try {
                            return HttpRes.json({ id: currentSession.id });
                        } catch (error: unknown) {
                            return HttpRes.json({
                                isNotFoundExecutionContextError:
                                    error instanceof NotFoundExecutionContextError,
                            });
                        }
                    },
                });
            });

            const response = await httpRouter.fetch(new Request("https://example.com/api/orders"));

            expect(await response.json()).toEqual({
                isNotFoundExecutionContextError: true,
            });
        });
        test("Should throw NotFoundExecutionContextError outside an active request", () => {
            expect(() => {
                return currentSession.id;
            }).toThrow(NotFoundExecutionContextError);
        });
    },
);
