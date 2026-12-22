import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import { HttpReq, HttpRes } from "@/http-router/implementations/derivables/_module-exports.js";
import { bindHttpMiddlewareFactory } from "@/http-router/implementations/derivables/di/bind-http-middleware-factory/bind-http-middleware-factory.js";
import {
    HttpRouter,
    defaultHttpRouterAdapter,
} from "@/http-router/implementations/derivables/http-router/http-router/_module.js";
import { UnexpectedError } from "@/utilities/_module-exports.js";

import type {
    HttpMiddleware,
    HttpMiddlewareArgs,
    HttpMiddlewareFn,
    HttpNextFn,
    IHttpRes,
} from "@/http-router/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/_module-exports.js";

describe(
    "function: bindHttpMiddlewareFactory",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        let router: HttpRouter;

        beforeEach(() => {
            router = new HttpRouter({
                router: defaultHttpRouterAdapter(),
                executionContext: new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                }),
            });
        });

        test("Should resolve the middleware from the container and run it around the handler", async () => {
            const container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            const middleware: HttpMiddlewareFn = async ({ next }) => {
                const response = await next();
                return response.setHeader("X-Logged", "yes");
            };
            const token = container.registerValue({
                label: "httpMiddlewareFn",
                value: middleware,
            });
            await container.init();

            router.use(bindHttpMiddlewareFactory(container)(token));
            router.endpoint({
                url: "/users",
                method: ["GET"],
                handler: () => HttpRes.text("ok"),
            });

            const response = await router.fetch(new Request("https://example.com/users"));

            expect(response.headers.get("x-logged")).toBe("yes");
            expect(await response.text()).toBe("ok");
        });
        test("Should invoke an invocable object middleware", async () => {
            const container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            const invoke = vi.fn<({ next }: HttpMiddlewareArgs) => Promisable<IHttpRes>>(
                ({ next }: HttpMiddlewareArgs) => next(),
            );
            const token = container.registerValue({
                label: "httpMiddlewareFnObject",
                value: { invoke },
            });
            await container.init();

            router.use(bindHttpMiddlewareFactory(container)(token));
            router.endpoint({
                url: "/users",
                method: ["GET"],
                handler: () => HttpRes.text("ok"),
            });

            const response = await router.fetch(new Request("https://example.com/users"));

            expect(invoke).toHaveBeenCalledTimes(1);
            expect(await response.text()).toBe("ok");
        });
        test("Should resolve the middleware from the container for every request", async () => {
            const container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            const middleware: HttpMiddlewareFn = async ({ next }) => {
                const response = await next();
                return response.setHeader("X-Resolved", "yes");
            };
            const token = container.registerValue({
                label: "httpMiddlewareFn",
                value: middleware,
            });
            await container.init();

            const resolveOrFailSpy = vi.spyOn(container, "resolveOrFail");

            router.use(bindHttpMiddlewareFactory(container)(token));
            router.endpoint({
                url: "/users",
                method: ["GET"],
                handler: () => HttpRes.text("ok"),
            });

            const firstResponse = await router.fetch(new Request("https://example.com/users"));
            const secondResponse = await router.fetch(new Request("https://example.com/users"));

            expect(resolveOrFailSpy).toHaveBeenCalledTimes(2);
            expect(resolveOrFailSpy).toHaveBeenNthCalledWith(1, token);
            expect(resolveOrFailSpy).toHaveBeenNthCalledWith(2, token);
            expect(firstResponse.headers.get("x-resolved")).toBe("yes");
            expect(secondResponse.headers.get("x-resolved")).toBe("yes");
        });
        test("Should invoke the registered middleware for every request", async () => {
            const container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            const middleware = vi.fn<({ next }: HttpMiddlewareArgs) => Promisable<IHttpRes>>(
                ({ next }: HttpMiddlewareArgs) => next(),
            );
            const token = container.registerValue({
                label: "httpMiddlewareFn",
                value: middleware,
            });
            await container.init();

            router.use(bindHttpMiddlewareFactory(container)(token));
            router.endpoint({
                url: "/users",
                method: ["GET"],
                handler: () => HttpRes.text("ok"),
            });

            await router.fetch(new Request("https://example.com/users"));
            await router.fetch(new Request("https://example.com/users"));

            expect(middleware).toHaveBeenCalledTimes(2);
        });
        test("Should throw an UnexpectedError when the resolved middleware is not invocable", async () => {
            const container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            const token = container.registerValue({
                label: "httpMiddleware",
                value: { notInvocable: true } as unknown as HttpMiddleware,
            });
            await container.init();

            const bound = bindHttpMiddlewareFactory(container)(token);

            await expect(
                bound({
                    req: HttpReq.test("/test").setMethod("get").build(),
                    next: vi.fn<HttpNextFn>(),
                }),
            ).rejects.toThrow(UnexpectedError);
        });
    },
);
