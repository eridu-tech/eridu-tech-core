import { contextToken } from "eridu-tech/execution-context/contracts";
import { ProxyHttpReq } from "eridu-tech/http-router";

import type { IHttpReq } from "eridu-tech/http-router/contracts";

declare const executionContext: {
    getOrFail<TValue>(token: unknown): TValue;
};

// Stored in the request-scoped execution context, for example by middleware.
const HTTP_REQ = contextToken<IHttpReq>("HTTP_REQ");

const req = new ProxyHttpReq({
    get: () => executionContext.getOrFail(HTTP_REQ),
});

// Resolved from the execution context on every access.
console.log(req.method);
