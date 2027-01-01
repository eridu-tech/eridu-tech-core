---
"eridu-tech": minor
---

Add `ProxyHttpRes`, an `IHttpRes` proxy that resolves the underlying response through a callback.

- `ProxyHttpRes` implements `IHttpRes` and delegates to the response returned by `get`, so the response is resolved on each operation.
- Setter methods return the proxy, keeping fluent chains resolved through `get`.
- `ProxyHttpResSettings` is `ProxyResolverSettings<IHttpRes>`; any resolver works, such as a container or an execution context.
- `httpResProvider` registers a `ProxyHttpRes` token that is bound to the response returned by the route chain in the execution context.
- Import them from `eridu-tech/http-router`.

```ts
import { httpResProvider } from "eridu-tech/http-router";

const { httpRes } = container.registerProvider(
    httpResProvider({
        executionContext,
        httpRouter,
    }),
);
```
