---
"eridu-tech": minor
---

Rename the DI proxy token settings to `resolverToken`.

- `ProxyHttpRouterSettings.routerToken` is now `resolverToken`.
- `ProxyExecutionContextSettings.executionContextToken` is now `resolverToken`.
- Both proxies resolve the token on every operation, so register the service as a `SINGLETON` when possible.

```ts
container.registerFactory({
    token: HTTP_ROUTER,
    lifetime: LIFETIME.SINGLETON,
    deps: {},
    factory: () => router,
});

const proxy = new ProxyHttpRouter({
    container,
    resolverToken: HTTP_ROUTER,
});
```
