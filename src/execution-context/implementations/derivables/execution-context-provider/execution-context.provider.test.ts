import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { NoOpExecutionContextAdapter } from "@/execution-context/implementations/adapters/no-op-execution-context-adapter/_module-exports.js";
import {
    ExecutionContext,
    executionContextProvider,
} from "@/execution-context/implementations/derivables/_module-exports.js";

import type { IContext } from "@/execution-context/contracts/_module-exports.js";

describe(
    "function: executionContextProvider",
    { tags: ["Memory", "Derivables", "ExecutionContext"] },
    () => {
        let container: Container;

        beforeEach(() => {
            container = new Container({
                adapter: new EagerContainerAdapter(),
            });
        });

        test("Should register and resolve an execution context", async () => {
            const token = contextToken<string>("userId");
            const { executionContext } = container.registerProvider(
                executionContextProvider({
                    adapter: new NoOpExecutionContextAdapter<IContext>(),
                }),
            );

            await container.init();

            const context = container.resolveOrFail(executionContext);

            expect(context).toBeInstanceOf(ExecutionContext);
            expect(context.get(token)).toBeNull();
        });
    },
);
