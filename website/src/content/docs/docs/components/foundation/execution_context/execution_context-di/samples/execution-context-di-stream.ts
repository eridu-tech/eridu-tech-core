import { contextToken } from "eridu-tech/execution-context/contracts";
import { executionContext } from "./execution-context-di.js";

const requestIdToken = contextToken<string>("requestId");

function* rows(): Iterable<string> {
    yield executionContext.getOr(requestIdToken, "none");
}

const stream = executionContext.run(() => {
    executionContext.put(requestIdToken, "req-123");
    return executionContext.runStream(rows());
});

for (const requestId of stream) {
    console.log(requestId); // "req-123"
}
