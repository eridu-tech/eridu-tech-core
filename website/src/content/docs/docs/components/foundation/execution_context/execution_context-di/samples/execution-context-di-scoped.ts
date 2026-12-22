import { ProxyExecutionContext } from "eridu-tech/execution-context";
import { contextToken } from "eridu-tech/execution-context/contracts";
import { container, executionContext as executionContextToken } from "./container.js";

type User = { id: string; name: string };

const userToken = contextToken<User>("user");

const executionContext = new ProxyExecutionContext({
    get: () => {
        return container.resolveOrFail(executionContextToken);
    },
});

await container.init();

executionContext.run(() => {
    executionContext.put(userToken, { id: "123", name: "Alice" });
});
