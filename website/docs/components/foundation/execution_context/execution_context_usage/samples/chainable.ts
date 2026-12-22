import { executionContext } from "./execution-context-initial-config.js";
import { contextToken } from "eridu-tech/execution-context/contracts";

type User = { id: string; name: string };
const userToken = contextToken<User>("user");
const requestIdToken = contextToken<string>("requestId");

executionContext.put(userToken, { id: "123", name: "Alice" });
executionContext.put(requestIdToken, "req-456");
