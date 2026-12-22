import { contextToken } from "eridu-tech/execution-context/contracts";
import { executionContext } from "./execution-context-di.js";

type User = { id: string; name: string };

const userToken = contextToken<User>("user");

executionContext.run(() => {
    executionContext.when(true, (context) => {
        context.put(userToken, { id: "123", name: "Alice" });
        return context;
    });
});
