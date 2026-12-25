import { contextToken } from "eridu-tech/execution-context/contracts";

import { executionContext } from "./execution-context-initial-config.js";

type User = { id: string; name: string };
const userToken = contextToken<User>("user");
const requestIdToken = contextToken<string>("requestId");
const tagsToken = contextToken<Array<string>>("tags");
const attemptsToken = contextToken<number>("attempts");

executionContext.run(() => {
    executionContext.put(userToken, { id: "123", name: "Alice" });
    executionContext.add(requestIdToken, "req-456");
    executionContext.putIncrement(attemptsToken);
    executionContext.updateIncrement(attemptsToken, { nbr: 2, max: 5 });
    executionContext.putPush(tagsToken, "api", "read");
    executionContext.updatePush(tagsToken, "authenticated");

    console.log(executionContext.get(attemptsToken)); // 3
    console.log(executionContext.get(tagsToken)); // ["api", "read", "authenticated"]

    executionContext.remove(userToken);
});
