import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpExecutionContextAdapter } from "@/execution-context/implementations/adapters/no-op-execution-context-adapter/_module-exports.js";
import { executionContextProvider } from "@/execution-context/implementations/derivables/_module-exports.js";
import {
    HttpRes,
    HttpRouter,
    defaultHttpRouterAdapter,
    httpRouterProvider,
} from "@/http-router/implementations/derivables/_module-exports.js";

import type { IContext } from "@/execution-context/contracts/_module-exports.js";

describe(
    "function: httpRouterProvider",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve an HttpRouter", async () => {
            const { executionContext } = container.registerProvider(
                executionContextProvider({
                    adapter: new NoOpExecutionContextAdapter<IContext>(),
                }),
            );
            const { httpRouter } = container.registerProvider(
                httpRouterProvider({
                    router: defaultHttpRouterAdapter(),
                    executionContext,
                }),
            );

            await container.init();

            const router = container.resolveOrFail(httpRouter);
            expect(router).toBeInstanceOf(HttpRouter);

            router.endpoint({
                url: "/ping",
                method: ["GET"],
                handler: () => HttpRes.text("pong"),
            });
            const response = await router.fetch(
                new Request("https://example.com/ping"),
            );

            expect(await response.text()).toBe("pong");
        });
    },
);
