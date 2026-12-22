import type { ContextToken, IExecutionContext } from "eridu-tech/execution-context/contracts";

export class RequestHandler {
    constructor(
        private readonly executionContext: IExecutionContext,
        private readonly requestIdToken: ContextToken<string>,
    ) {
        /* ... */
    }

    handle(): void {
        console.log(
            `Handling request: ${this.executionContext.get(this.requestIdToken) ?? "unknown"}`,
        );
    }
}
