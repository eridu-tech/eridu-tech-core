import { container, executionContext as executionContextToken } from "./container.js";
import { REQUEST_ID } from "./request-id.js";

import type { IExecutionContext } from "eridu-tech/execution-context/contracts";

class RequestService {
    constructor(private readonly executionContext: IExecutionContext) {}

    getRequestId(): string {
        // Read the per-request value when the service is used
        return this.executionContext.get(REQUEST_ID) ?? "unknown";
    }
}

export const requestServiceToken = container.registerFactory({
    label: "RequestService",
    deps: { executionContext: executionContextToken },
    factory: ({ executionContext }) => new RequestService(executionContext),
});
