import { container, executionContext as executionContextToken } from "./container.js";
import { REQUEST_ID } from "./request-id.js";
import { RequestHandler } from "./request-handler.js";

const requestHandlerToken = container.registerFactory({
    label: "RequestHandler",
    deps: { executionContext: executionContextToken },
    factory: ({ executionContext }) => new RequestHandler(executionContext, REQUEST_ID),
});

await container.init();

const executionContext = container.resolveOrFail(executionContextToken);

executionContext.run(() => {
    // Set the per-request value in the execution context
    executionContext.put(REQUEST_ID, crypto.randomUUID());

    // The service reads the value from the execution context when handling the request
    const handler = container.resolveOrFail(requestHandlerToken);
    handler.handle();
});
