import { describe, expect, test, vi } from "vitest";

import { LIFETIME, genericToken } from "@/di/contracts/_module-exports.js";
import { Container } from "@/di/implementations/eager/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/implementations/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/implementations/derivables/_module-exports.js";
import {
    HttpReq,
    HttpRes,
} from "@/http-router/implementations/derivables/_module-exports.js";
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
} from "@/http-router/contracts/_module-exports.js";

function createContainer(): Container {
    return new Container({
        executionContext: new ExecutionContext(
            new AlsExecutionContextAdapter(),
        ),
    });
}

function createRouter(middleware: HttpMiddleware): HttpRouter {
    const router = new HttpRouter({
        router: defaultHttpRouterAdapter(),
        executionContext: new ExecutionContext(
            new AlsExecutionContextAdapter(),
        ),
    });
    router.use(middleware);
    router.endpoint({
        url: "/users",
        method: ["GET"],
        handler: () => HttpRes.text("ok"),
    });
    return router;
}

function fetchPath(router: HttpRouter, path: string): Promise<Response> {
    return router.fetch(new Request(`https://example.com${path}`));
}

describe(
    "function: bindHttpMiddlewareFactory",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should resolve the middleware from the container and run it around the handler", async () => {
            const token = genericToken<HttpMiddleware>("loggingMiddleware");
            const container = createContainer();
            const middleware: HttpMiddlewareFn = async ({ next }) => {
                const response = await next();
                return response.setHeader("X-Logged", "yes");
            };
            container.registerValue({ token, value: middleware });
            await container.init();

            const router = createRouter(
                bindHttpMiddlewareFactory(container)(token),
            );

            const response = await fetchPath(router, "/users");

            expect(response.headers.get("x-logged")).toBe("yes");
            expect(await response.text()).toBe("ok");
        });
        test("Should invoke an invocable object middleware", async () => {
            const token = genericToken<HttpMiddleware>("objectMiddleware");
            const container = createContainer();
            const invoke = vi.fn(({ next }: HttpMiddlewareArgs) => next());
            container.registerValue({ token, value: { invoke } });
            await container.init();

            const router = createRouter(
                bindHttpMiddlewareFactory(container)(token),
            );

            const response = await fetchPath(router, "/users");

            expect(invoke).toHaveBeenCalledTimes(1);
            expect(await response.text()).toBe("ok");
        });
        test("Should resolve the middleware from the container for every request", async () => {
            const token = genericToken<HttpMiddleware>("transientMiddleware");
            const container = createContainer();
            const resolveMiddleware = vi.fn<() => HttpMiddlewareFn>(() => {
                return ({ next }: HttpMiddlewareArgs) => next();
            });
            container.registerFactory({
                token,
                lifetime: LIFETIME.TRANSIENT,
                deps: {},
                factory: resolveMiddleware,
            });
            await container.init();

            const router = createRouter(
                bindHttpMiddlewareFactory(container)(token),
            );

            await fetchPath(router, "/users");
            await fetchPath(router, "/users");

            expect(resolveMiddleware).toHaveBeenCalledTimes(2);
        });
        test("Should throw an UnexpectedError when the resolved middleware is not invocable", async () => {
            const token = genericToken<HttpMiddleware>("invalidMiddleware");
            const container = createContainer();
            container.registerValue({
                token,
                value: { notInvocable: true } as unknown as HttpMiddleware,
            });
            await container.init();

            const bound = bindHttpMiddlewareFactory(container)(token);

            await expect(
                bound({
                    req: HttpReq.test("/test").setMethod("get").build(),
                    next: vi.fn(),
                }),
            ).rejects.toThrow(UnexpectedError);
        });
    },
);
