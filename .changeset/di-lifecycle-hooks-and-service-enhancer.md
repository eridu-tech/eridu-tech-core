---
"eridu-tech": minor
---

Clarify when service lifecycle hooks run and let a registration enhance the resolved service in the DI contracts.

- `ServiceHooks` now says which side of a lifecycle stage a hook runs on: `onInit` is renamed to `onAfterInit` and `onDeInit` to `onBeforeDeInit`. Both keep receiving the resolved singleton instance.
- `ServiceHooks` gains `onBeforeInit` and `onAfterDeInit`. They run before initialization and after deinitialization, when no instance exists yet or anymore, so they receive no service instance.
- `IContainerHooks` uses the same names: the `onInit(deps, listener)` / `onInit(listener)` overloads become `onAfterInit(...)`, and the `onDeInit(...)` overloads become `onBeforeDeInit(...)`. New `onBeforeInit(listener)` and `onAfterDeInit(listener)` hooks cover the outer edges of the container lifecycle.
- New `ServiceEnhancer<TRegisteredType>` contract adds an optional `enhance` callback to `FactoryRegistration` (singleton, transient and scoped), `ValueRegistration` and `AliasRegistration`. The callback is typed to receive the resolved instance and return the instance that replaces it.
- All of these contracts are exported from `eridu-tech/di/contracts`.

## Before and after

### `ServiceHooks`: stage-explicit names

**Before**

```ts
container.registerFactory({
    token: Service,
    factory: () => new Service(),
    deps: {},
    lifetime: LIFETIME.SINGLETON,
    onInit: (service) => service.start(),
    onDeInit: (service) => service.stop(),
});
```

**After**

```ts
container.registerFactory({
    token: Service,
    factory: () => new Service(),
    deps: {},
    lifetime: LIFETIME.SINGLETON,
    onAfterInit: (service) => service.start(),
    onBeforeDeInit: (service) => service.stop(),
});
```

### `IContainerHooks`: the same rename

**Before**

```ts
container.onInit({ log }, async ({ log }) => {
    await log.info("container initialized");
});
container.onDeInit(() => {
    console.log("container deinitialized");
});
```

**After**

```ts
container.onAfterInit({ log }, async ({ log }) => {
    await log.info("container initialized");
});
container.onBeforeDeInit(() => {
    console.log("container deinitialized");
});
```

### `enhance`: wrapping a registered service

**Before**

```ts
// The middleware had to be applied by every consumer of the token
container.registerFactory({
    token: cacheToken,
    factory: () => new MemoryCacheAdapter(),
    deps: {},
    lifetime: LIFETIME.SINGLETON,
});

const cache = withPlugin(
    container.resolveOrFail(cacheToken),
    withCachePrefix("app:"),
);
```

**After**

```ts
// `enhance` is `(instance) => instance`, which is the curried `withPlugin(plugins)`
container.registerFactory({
    token: cacheToken,
    factory: () => new MemoryCacheAdapter(),
    deps: {},
    lifetime: LIFETIME.SINGLETON,
    enhance: withPlugin<ICacheAdapter>(withCachePrefix("app:")),
});
```
