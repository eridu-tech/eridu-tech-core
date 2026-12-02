---
"eridu-tech": minor
---

Give the DI lifecycle hooks stage-explicit names and let a registration enhance the instance it produces.

- `ServiceHooks`: `onInit` is renamed to `onAfterInit` and `onDeInit` to `onBeforeDeInit`. Both still receive the resolved singleton instance.
- `IContainerHooks`: the `onInit(deps, listener)` / `onInit(listener)` overloads become `onAfterInit(...)`, and the `onDeInit(...)` overloads become `onBeforeDeInit(...)`. Registering a container hook after `init()`, or inside `run()`, still throws `InvalidMethodCallDiError`.
- `ServiceEnhancer` adds an optional `enhance` callback to factory (all lifetimes), value and alias registrations. It receives the instance the registration produces and returns the instance that replaces it.
- `enhance` is synchronous and runs each time an instance is produced: once for a singleton, once per scope, and on every transient resolution. An alias enhances only its own resolution.
- Hooks and injected dependencies see the enhanced instance.
- The generic parameters of `ServiceFactory`, `FactoryRegistrationBase`, `FactoryRegistrationSingleton`, `FactoryRegistrationNoneSingleton`, `FactoryRegistration`, `registerFactory` and `overrideFactory` now list the service type before the dependency record, e.g. `ServiceFactory<TType, TDeps>`.
- The eager `Container` implements the renames and `enhance`; everything is exported from `eridu-tech/di/contracts`.

## Before and after

**Before**

```ts
container.registerFactory({
    token: Cache,
    factory: () => new MemoryCacheAdapter(),
    deps: {},
    lifetime: LIFETIME.SINGLETON,
    onInit: (cache) => cache.warmUp(),
    onDeInit: (cache) => cache.clear(),
});

const cache = withPlugin(
    container.resolveOrFail(Cache),
    withCachePrefix("app:"),
);
```

**After**

```ts
container.registerFactory({
    token: Cache,
    factory: () => new MemoryCacheAdapter(),
    deps: {},
    lifetime: LIFETIME.SINGLETON,
    onAfterInit: (cache) => cache.warmUp(),
    onBeforeDeInit: (cache) => cache.clear(),
    // Applied by the container; consumers get the enhanced instance
    enhance: withPlugin<ICacheAdapter>(withCachePrefix("app:")),
});
```

## Enhancing a registration

`enhance` receives the instance the registration produces and returns the instance that replaces it. The curried `withPlugin(plugins)` fits that shape, so it can be passed directly, as in the factory registration above, and it works the same on value and alias registrations:

```ts
container.registerValue({
    token: CONFIG,
    value: rawConfig,
    enhance: withPlugin(withConfigDefaults()),
});
```

If the service is a function, use the curried `use(middlewares)` instead. It returns the same `(instance) => instance` shape:

```ts
container.registerFactory({
    token: LOAD_USER,
    factory: () => {
        return (id: string) => {
            return userRepository.find(id);
        };
    },
    deps: { userRepository: UserRepository },
    lifetime: LIFETIME.SINGLETON,
    enhance: use(withLogging),
});
```

Both `withPlugin` and `use` accept one plugin or middleware, or an array of them.
