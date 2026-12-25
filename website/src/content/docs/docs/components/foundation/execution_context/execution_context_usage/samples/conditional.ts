import { contextToken } from "eridu-tech/execution-context/contracts";

import { executionContext } from "./execution-context-initial-config.js";

const userToken = contextToken<{ id: string; name: string }>("user");

executionContext.when(true, (ctx) => {
    ctx.put(userToken, { id: "conditional", name: "Bob" });
    return ctx;
});
