import { genericToken, LIFETIME } from "eridu-tech/di/contracts";
import {
    ExecutionContext,
    ProxyExecutionContext,
} from "eridu-tech/execution-context";
import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
import { container } from "./container.js";

import type { IExecutionContext } from "eridu-tech/execution-context/contracts";

const executionContextToken =
    genericToken<IExecutionContext>("executionContext");

container.registerFactory({
    token: executionContextToken,
    factory: () => new ExecutionContext(new AlsExecutionContextAdapter()),
    deps: {},
    lifetime: LIFETIME.SINGLETON,
});

export const executionContext = new ProxyExecutionContext({
    get: () => {
        return container.resolveOrFail(executionContextToken);
    },
});

await container.init();
