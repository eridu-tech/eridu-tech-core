import { beforeEach, describe, expect, test, vi } from "vitest";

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

describe(
    "function: bindHttpMiddlewareFactory",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        let router: HttpRouter;

        beforeEach(() => {
            router = new HttpRouter({
                router: defaultHttpRouterAdapter(),
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
            });
        });

        test("Should resolve the middleware from the container and run it around the handler", async () => {
            const token = genericToken<HttpMiddleware>("loggingMiddleware");
            const container = new Container({
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
            });
            const middleware: HttpMiddlewareFn = async ({ next }) => {
                const response = await next();
                return response.setHeader("X-Logged", "yes");
            };
            container.registerValue({ token, value: middleware });
            await container.init();

            router.use(bindHttpMiddlewareFactory(container)(token));
            router.endpoint({
                url: "/users",
                method: ["GET"],
                handler: () => HttpRes.text("ok"),
            });

            const response = await router.fetch(
                new Request("https://example.com/users"),
            );

            expect(response.headers.get("x-logged")).toBe("yes");
            expect(await response.text()).toBe("ok");
        });
        test("Should invoke an invocable object middleware", async () => {
            const token = genericToken<HttpMiddleware>("objectMiddleware");
            const container = new Container({
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
            });
            const invoke = vi.fn(({ next }: HttpMiddlewareArgs) => next());
            container.registerValue({ token, value: { invoke } });
            await container.init();

            router.use(bindHttpMiddlewareFactory(container)(token));
            router.endpoint({
                url: "/users",
                method: ["GET"],
                handler: () => HttpRes.text("ok"),
            });

            const response = await router.fetch(
                new Request("https://example.com/users"),
            );

            expect(invoke).toHaveBeenCalledTimes(1);
            expect(await response.text()).toBe("ok");
        });
        test("Should resolve the middleware from the container for every request", async () => {
            const token = genericToken<HttpMiddleware>("transientMiddleware");
            const container = new Container({
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
            });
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

            router.use(bindHttpMiddlewareFactory(container)(token));
            router.endpoint({
                url: "/users",
                method: ["GET"],
                handler: () => HttpRes.text("ok"),
            });

            await router.fetch(new Request("https://example.com/users"));
            await router.fetch(new Request("https://example.com/users"));

            expect(resolveMiddleware).toHaveBeenCalledTimes(2);
        });
        test("Should throw an UnexpectedError when the resolved middleware is not invocable", async () => {
            const token = genericToken<HttpMiddleware>("invalidMiddleware");
            const container = new Container({
                executionContext: new ExecutionContext(
                    new AlsExecutionContextAdapter(),
                ),
            });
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
