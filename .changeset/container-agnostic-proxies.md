---
"eridu-tech": minor
---

Make the DI proxy classes container-agnostic and expose the moved proxies from the main component entrypoints.

- Every proxy settings type now receives a `get` callback instead of `container` and `resolverToken`.
- `get` is typed as `InvocableFn<[], TResolver>`, so only plain functions are accepted.
- Added the reusable `ProxyResolverSettings<TResolver>`, `ProxyOnAfterInit<TResolver>`, and `ProxyOnAfterInitSettings<TResolver>` types to `eridu-tech/utilities`; the proxy settings types now build on them.
- The lock, semaphore, and shared-lock proxies still accept the optional `defaultTtl` and `createLockId`/`createSlotId` settings.
- The event-bus proxy now takes `get` and `onAfterInit` callbacks; register listeners before `container.init()`.
- The proxy entrypoints moved from the `/di` subpaths to the main component entrypoints; see "Changed import paths" and "Changed classes" below.
- `bindHttpFactory` and `bindHttpMiddlewareFactory` are now also re-exported from `eridu-tech/http-router`; the `eridu-tech/http-router/di` entrypoint still works and is now published from `_module.ts` (renamed from `di/_module-exports.ts`).
- Updated the documentation samples to use the new `get` settings.

### Changed import paths

- `eridu-tech/cache/di` → `eridu-tech/cache`
- `eridu-tech/circuit-breaker/di` → `eridu-tech/circuit-breaker`
- `eridu-tech/event-bus/di` → `eridu-tech/event-bus`
- `eridu-tech/execution-context/di` → `eridu-tech/execution-context`
- `eridu-tech/file-storage/di` → `eridu-tech/file-storage`
- `eridu-tech/http-router/di` → `eridu-tech/http-router` (the proxy only; `eridu-tech/http-router/di` is kept for `bindHttpFactory` and `bindHttpMiddlewareFactory`, which are now also re-exported from `eridu-tech/http-router`)
- `eridu-tech/lock/di` → `eridu-tech/lock`
- `eridu-tech/log/di` → `eridu-tech/log`
- `eridu-tech/rate-limiter/di` → `eridu-tech/rate-limiter`
- `eridu-tech/semaphore/di` → `eridu-tech/semaphore`
- `eridu-tech/shared-lock/di` → `eridu-tech/shared-lock`
- `eridu-tech/transaction-context/di` → `eridu-tech/transaction-context`

### Changed classes

All classes below moved from `eridu-tech/<component>/di` to `eridu-tech/<component>` and their settings types now accept `get` instead of `container` and `resolverToken`. Classes marked `@internal` are excluded because they are not part of the public API.

- `eridu-tech/cache`: `ProxyCacheResolver`
- `eridu-tech/circuit-breaker`: `ProxyCircuitBreakerFactoryResolver`
- `eridu-tech/event-bus`: `ProxyEventBusResolver`
- `eridu-tech/execution-context`: `ProxyExecutionContext`
- `eridu-tech/file-storage`: `ProxyFileStorageResolver`
- `eridu-tech/http-router`: `ProxyHttpRouter`
- `eridu-tech/lock`: `ProxyLockFactoryResolver`
- `eridu-tech/log`: `ProxyLogResolver`
- `eridu-tech/rate-limiter`: `ProxyRateLimiterFactoryResolver`
- `eridu-tech/semaphore`: `ProxySemaphoreFactoryResolver`
- `eridu-tech/shared-lock`: `ProxySharedLockFactoryResolver`
- `eridu-tech/transaction-context`: `ProxyTransactionContextResolver`

### `ProxyLockFactoryResolver` (lock proxy)

Before:

```ts
import { LockFactoryResolver } from "eridu-tech/lock";
import { ProxyLockFactoryResolver } from "eridu-tech/lock/di";

const lockFactory = new ProxyLockFactoryResolver({
    container,
    resolverToken: LockFactoryResolver,
});
```

After:

```ts
import { LockFactoryResolver, ProxyLockFactoryResolver } from "eridu-tech/lock";

const lockFactory = new ProxyLockFactoryResolver({
    get: () => container.resolveOrFail(LockFactoryResolver),
});
```

### `ProxyEventBusResolver`

Before:

```ts
import { ProxyEventBusResolver } from "eridu-tech/event-bus/di";

const eventBus = new ProxyEventBusResolver({
    container,
    resolverToken,
});
```

After:

```ts
import { ProxyEventBusResolver } from "eridu-tech/event-bus";

const eventBus = new ProxyEventBusResolver({
    get: () => container.resolveOrFail(resolverToken),
    onAfterInit: (listener) => {
        container.onAfterInit({ resolver: resolverToken }, async () => {
            await listener();
        });
    },
});
```
