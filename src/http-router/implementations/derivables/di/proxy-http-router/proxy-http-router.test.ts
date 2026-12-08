import { beforeEach, describe, expect, test, vi } from "vitest";

import { LIFETIME, genericToken } from "@/di/contracts/_module-exports.js";
import { Container } from "@/di/implementations/eager/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { ProxyHttpRouter } from "@/http-router/implementations/derivables/di/proxy-http-router/proxy-http-router.js";
import { HttpRes } from "@/http-router/implementations/derivables/http-router/http-res/_module.js";
import {
    HttpRouter,
    defaultHttpRouterAdapter,
} from "@/http-router/implementations/derivables/http-router/http-router/_module.js";

import type { Mock } from "vitest";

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
        let proxy: IHttpRouter;
        let container: Container;
        let useSpy: Mock<HttpRouter["use"]>;
        let endpointSpy: Mock<HttpRouter["endpoint"]>;
        let groupSpy: Mock<HttpRouter["group"]>;

        function spyOnRouter(): void {
            useSpy = vi.spyOn(HttpRouter.prototype, "use");
            endpointSpy = vi.spyOn(HttpRouter.prototype, "endpoint");
            groupSpy = vi.spyOn(HttpRouter.prototype, "group");
        }

        describe("LIFETIME.SINGLETON:", () => {
            beforeEach(async () => {
                vi.restoreAllMocks();
                vi.clearAllMocks();

                container = new Container({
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
                proxy = new ProxyHttpRouter({
                    container,
                    routerToken: HTTP_ROUTER,
                });

                await container.init();
                spyOnRouter();
            });

            test("Should delegate use to the resolved router", () => {
                proxy.use(MIDDLEWARE);

                expect(useSpy).toHaveBeenCalledExactlyOnceWith(MIDDLEWARE);
            });
            test("Should delegate endpoint to the resolved router", () => {
                proxy.endpoint(ENDPOINT);

                expect(endpointSpy).toHaveBeenCalledExactlyOnceWith(ENDPOINT);
            });
            test("Should delegate group to the resolved router", () => {
                const group = (): void => {};

                proxy.group("/api", group);

                expect(groupSpy).toHaveBeenCalledExactlyOnceWith("/api", group);
            });
            test("Should forward fetch to the resolved router", async () => {
                proxy.endpoint(ENDPOINT);

                const response = await proxy.fetch(
                    new Request("https://example.com/hello"),
                );

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("hello");
            });
        });

        describe("LIFETIME.TRANSIENT:", () => {
            beforeEach(async () => {
                vi.restoreAllMocks();
                vi.clearAllMocks();

                container = new Container({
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
                    lifetime: LIFETIME.TRANSIENT,
                });
                proxy = new ProxyHttpRouter({
                    container,
                    routerToken: HTTP_ROUTER,
                });

                await container.init();
                spyOnRouter();
            });

            test("Should delegate use to the resolved router", () => {
                proxy.use(MIDDLEWARE);

                expect(useSpy).toHaveBeenCalledExactlyOnceWith(MIDDLEWARE);
            });
            test("Should delegate endpoint to the resolved router", () => {
                proxy.endpoint(ENDPOINT);

                expect(endpointSpy).toHaveBeenCalledExactlyOnceWith(ENDPOINT);
            });
            test("Should delegate group to the resolved router", () => {
                const group = (): void => {};

                proxy.group("/api", group);

                expect(groupSpy).toHaveBeenCalledExactlyOnceWith("/api", group);
            });
            test("Should not share routes between operations because every resolution creates a new router", async () => {
                proxy.endpoint(ENDPOINT);

                const response = await proxy.fetch(
                    new Request("https://example.com/hello"),
                );

                expect(response.status).toBe(404);
            });
        });

        describe("LIFETIME.SCOPED:", () => {
            beforeEach(async () => {
                vi.restoreAllMocks();
                vi.clearAllMocks();

                container = new Container({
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
                    lifetime: LIFETIME.SCOPED,
                });
                proxy = new ProxyHttpRouter({
                    container,
                    routerToken: HTTP_ROUTER,
                });

                await container.init();
                spyOnRouter();
            });

            test("Should delegate use to the resolved router", async () => {
                await container.run({
                    scope: () => {
                        proxy.use(MIDDLEWARE);
                    },
                });

                expect(useSpy).toHaveBeenCalledExactlyOnceWith(MIDDLEWARE);
            });
            test("Should delegate endpoint to the resolved router", async () => {
                await container.run({
                    scope: () => {
                        proxy.endpoint(ENDPOINT);
                    },
                });

                expect(endpointSpy).toHaveBeenCalledExactlyOnceWith(ENDPOINT);
            });
            test("Should delegate group to the resolved router", async () => {
                const group = (): void => {};

                await container.run({
                    scope: () => {
                        proxy.group("/api", group);
                    },
                });

                expect(groupSpy).toHaveBeenCalledExactlyOnceWith("/api", group);
            });
            test("Should forward fetch to the router resolved in the same scope", async () => {
                const response = await container.run({
                    scope: async () => {
                        proxy.endpoint(ENDPOINT);
                        return await proxy.fetch(
                            new Request("https://example.com/hello"),
                        );
                    },
                });

                expect(response.status).toBe(200);
                expect(await response.text()).toBe("hello");
            });
        });
    },
);
