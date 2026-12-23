import { describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/derivables/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/impl/derivables/_module-exports.js";
import { HttpRes } from "@/http-router/impl/derivables/_module-exports.js";
import { bindHttpFactory } from "@/http-router/impl/derivables/di/bind-http-factory/bind-http-factory.js";
import {
    HttpRouter,
    defaultHttpRouterAdapter,
} from "@/http-router/impl/derivables/http-router/http-router/_module.js";

import type { HttpHandlerFn } from "@/http-router/contracts/_module-exports.js";

describe(
    "function: bindHttpFactory",
    { tags: ["Memory", "Derivables", "Implementations", "HttpRouter"] },
    () => {
        test("Should resolve the controller from the container and invoke the bound method", async () => {
            const container = new Container({
                adapter: new EagerContainerAdapter(),
            });

            class UsersController {
                getUser: HttpHandlerFn = () => {
                    return HttpRes.text("Hi from UsersController");
                };
            }
            const token = container.registerValue({
                label: "usersController",
                value: new UsersController(),
            });

            await container.init();

            const router = new HttpRouter({
                router: defaultHttpRouterAdapter(),
                executionContext: new ExecutionContext({
                    adapter: new AlsExecutionContextAdapter(),
                }),
            });
            router.endpoint({
                method: ["GET"],
                url: "/users/:id",
                handler: bindHttpFactory(container)(token, "getUser"),
            });

            const response = await router.fetch(new Request("https://example.com/users/42"));

            expect(response.status).toBe(200);
            expect(await response.text()).toBe("Hi from UsersController");
        });
    },
);
