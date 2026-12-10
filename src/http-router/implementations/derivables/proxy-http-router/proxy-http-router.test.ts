import { beforeEach, describe, expect, test, vi } from "vitest";

import { LIFETIME, genericToken } from "@/di/contracts/_module-exports.js";
import { Container } from "@/di/implementations/eager/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/execution-context/execution-context.js";
import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import {
    HttpRouter,
    defaultHttpRouterAdapter,
} from "@/http-router/implementations/derivables/http-router/http-router/_module.js";
import { ProxyHttpRouter } from "@/http-router/implementations/derivables/proxy-http-router/proxy-http-router.js";

import type {
    HttpMiddleware,
    IHttpEndpoint,
    IHttpRouter,
} from "@/http-router/contracts/_module-exports.js";

const HTTP_ROUTER = genericToken<IHttpRouter>("HttpRouter");

const MIDDLEWARE: HttpMiddleware = async ({ next }) => {
    return await next();
};

const ENDPOINT: IHttpEndpoint = {
    url: "/hello",
    method: ["GET"],
    handler: () => HttpRes.text("hello"),
};

describe(
    "class: ProxyHttpRouter",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        beforeEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();
        });

        test("Should delegate use to the resolved router", async () => {
            const useSpy = vi.spyOn(HttpRouter.prototype, "use");
            const container = new Container({
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
            });
            container.registerFactory({
                token: HTTP_ROUTER,
                factory: () =>
                    new HttpRouter({
                        router: defaultHttpRouterAdapter(),
                        executionContext: new ExecutionContext(
                            new AlsExecutionContextAdapter(),
                        ),
                    }),
                deps: {},
                lifetime: LIFETIME.SINGLETON,
            });
            const proxy = new ProxyHttpRouter({
                get: () => {
                    return container.resolveOrFail(HTTP_ROUTER);
                },
            });
            await container.init();

            proxy.use(MIDDLEWARE);

            expect(useSpy).toHaveBeenCalledExactlyOnceWith(MIDDLEWARE);
        });
        test("Should delegate endpoint to the resolved router", async () => {
            const endpointSpy = vi.spyOn(HttpRouter.prototype, "endpoint");
            const container = new Container({
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
            });
            container.registerFactory({
                token: HTTP_ROUTER,
                factory: () =>
                    new HttpRouter({
                        router: defaultHttpRouterAdapter(),
                        executionContext: new ExecutionContext(
                            new AlsExecutionContextAdapter(),
                        ),
                    }),
                deps: {},
                lifetime: LIFETIME.SINGLETON,
            });
            const proxy = new ProxyHttpRouter({
                get: () => {
                    return container.resolveOrFail(HTTP_ROUTER);
                },
            });
            await container.init();

            proxy.endpoint(ENDPOINT);

            expect(endpointSpy).toHaveBeenCalledExactlyOnceWith(ENDPOINT);
        });
        test("Should delegate group to the resolved router", async () => {
            const groupSpy = vi.spyOn(HttpRouter.prototype, "group");
            const container = new Container({
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
            });
            container.registerFactory({
                token: HTTP_ROUTER,
                factory: () =>
                    new HttpRouter({
                        router: defaultHttpRouterAdapter(),
                        executionContext: new ExecutionContext(
                            new AlsExecutionContextAdapter(),
                        ),
                    }),
                deps: {},
                lifetime: LIFETIME.SINGLETON,
            });
            const proxy = new ProxyHttpRouter({
                get: () => {
                    return container.resolveOrFail(HTTP_ROUTER);
                },
            });
            await container.init();
            const group = (): void => {};

            proxy.group("/api", group);

            expect(groupSpy).toHaveBeenCalledExactlyOnceWith("/api", group);
        });
        test("Should return the proxy itself from use so chained calls keep resolving", async () => {
            const container = new Container({
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
            });
            container.registerFactory({
                token: HTTP_ROUTER,
                factory: () =>
                    new HttpRouter({
                        router: defaultHttpRouterAdapter(),
                        executionContext: new ExecutionContext(
                            new AlsExecutionContextAdapter(),
                        ),
                    }),
                deps: {},
                lifetime: LIFETIME.SINGLETON,
            });
            const proxy = new ProxyHttpRouter({
                get: () => {
                    return container.resolveOrFail(HTTP_ROUTER);
                },
            });
            await container.init();

            expect(proxy.use(MIDDLEWARE)).toBe(proxy);
        });
        test("Should return the proxy itself from endpoint so chained calls keep resolving", async () => {
            const container = new Container({
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
            });
            container.registerFactory({
                token: HTTP_ROUTER,
                factory: () =>
                    new HttpRouter({
                        router: defaultHttpRouterAdapter(),
                        executionContext: new ExecutionContext(
                            new AlsExecutionContextAdapter(),
                        ),
                    }),
                deps: {},
                lifetime: LIFETIME.SINGLETON,
            });
            const proxy = new ProxyHttpRouter({
                get: () => {
                    return container.resolveOrFail(HTTP_ROUTER);
                },
            });
            await container.init();

            expect(proxy.endpoint(ENDPOINT)).toBe(proxy);
        });
        test("Should return the proxy itself from group so chained calls keep resolving", async () => {
            const container = new Container({
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
            });
            container.registerFactory({
                token: HTTP_ROUTER,
                factory: () =>
                    new HttpRouter({
                        router: defaultHttpRouterAdapter(),
                        executionContext: new ExecutionContext(
                            new AlsExecutionContextAdapter(),
                        ),
                    }),
                deps: {},
                lifetime: LIFETIME.SINGLETON,
            });
            const proxy = new ProxyHttpRouter({
                get: () => {
                    return container.resolveOrFail(HTTP_ROUTER);
                },
            });
            await container.init();

            expect(proxy.group("/api", () => {})).toBe(proxy);
        });
        test("Should forward fetch to the resolved router", async () => {
            const container = new Container({
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
            });
            container.registerFactory({
                token: HTTP_ROUTER,
                factory: () =>
                    new HttpRouter({
                        router: defaultHttpRouterAdapter(),
                        executionContext: new ExecutionContext(
                            new AlsExecutionContextAdapter(),
                        ),
                    }),
                deps: {},
                lifetime: LIFETIME.SINGLETON,
            });
            const proxy = new ProxyHttpRouter({
                get: () => {
                    return container.resolveOrFail(HTTP_ROUTER);
                },
            });
            await container.init();

            proxy.endpoint(ENDPOINT);

            const response = await proxy.fetch(
                new Request("https://example.com/hello"),
            );

            expect(response.status).toBe(200);
            expect(await response.text()).toBe("hello");
        });
    },
);
