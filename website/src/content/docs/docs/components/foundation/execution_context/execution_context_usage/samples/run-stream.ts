import { contextToken } from "eridu-tech/execution-context/contracts";

import { executionContext } from "./execution-context-initial-config.js";

const requestIdToken = contextToken<string>("requestId");
const stepToken = contextToken<number>("step");

function* steps(): Iterable<string> {
    // The iterable's own code sees the captured context.
    executionContext.put(stepToken, 1);
    yield `step ${String(executionContext.get(stepToken))} of ${String(executionContext.get(requestIdToken))}`;

    executionContext.update(stepToken, 2);
    yield `step ${String(executionContext.get(stepToken))} of ${String(executionContext.get(requestIdToken))}`;
}

const stream = executionContext.run(() => {
    executionContext.put(requestIdToken, "req-456");
    return executionContext.runStream(steps());
});

for (const line of stream) {
    console.log(line);
    // The loop body keeps its own context, so the stream's step is not visible.
    console.log("step in consumer:", executionContext.get(stepToken)); // null
}
