---
"eridu-tech": minor
---

Add `ProxyHttpReq`, an `IHttpReq` proxy that resolves the underlying request through a callback.

- `ProxyHttpReq` implements `IHttpReq` and forwards every property, method, and async iteration to the request returned by `get`, so the request is resolved on each access.
- `ProxyHttpReqSettings` is `ProxyResolverSettings<IHttpReq>`; any resolver works, such as a container or an execution context.
- Import it from `eridu-tech/http-router`.

```ts
import { contextToken } from "eridu-tech/execution-context/contracts";
import { ProxyHttpReq } from "eridu-tech/http-router";

import type { IHttpReq } from "eridu-tech/http-router/contracts";

// Stored in the request-scoped execution context, e.g. by a middleware.
const HTTP_REQ = contextToken<IHttpReq>("HTTP_REQ");

const req = new ProxyHttpReq({
    get: () => executionContext.getOrFail(HTTP_REQ),
});

// Resolved from the execution context on every access.
console.log(req.method);
```
