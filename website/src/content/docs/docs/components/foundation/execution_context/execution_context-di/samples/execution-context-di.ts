import { ProxyExecutionContext } from "eridu-tech/execution-context";

import { container } from "./container.js";
import { executionContext as executionContextToken } from "./register-execution-context-provider.js";

export const executionContext = new ProxyExecutionContext({
    get: () => {
        return container.resolveOrFail(executionContextToken);
    },
});

await container.init();
