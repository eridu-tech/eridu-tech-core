import { container, executionContext as executionContextToken } from "./container.js";
import { REQUEST_ID } from "./request-id.js";

class RequestService {
    constructor(private requestId: string) {
        /* ... */
    }
}

export const requestServiceToken = container.registerFactory({
    label: "RequestService",
    deps: { executionContext: executionContextToken },
    factory: ({ executionContext }) => {
        // Read a contextual value propagated through the resolution chain
        const requestId = executionContext.get(REQUEST_ID) ?? "unknown";
        return new RequestService(requestId);
    },
});
