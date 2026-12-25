import { ProxyExecutionContext } from "eridu-tech/execution-context";

import { container, executionContext as executionContextToken } from "./container.js";

export const executionContext = new ProxyExecutionContext({
    get: () => {
        return container.resolveOrFail(executionContextToken);
    },
});

await container.init();
