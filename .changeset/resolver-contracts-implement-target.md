---
"eridu-tech": minor
---

Make resolver contracts extend the resolved target contract and update resolver classes to implement those methods directly.

### Resolver contracts

The following resolver contracts now intersect the target contract with `use()`, so a resolver can be used directly as the resolved cache/factory/log/file storage:

- `ICacheResolver` extends `ICache`
- `ICircuitBreakerFactoryResolver` extends `ICircuitBreakerFactory`
- `IFileStorageResolver` extends `IFileStorage`
- `ILockFactoryResolver` extends `ILockFactory`
- `ILogResolver` extends `ILog`
- `IRateLimiterFactoryResolver` extends `IRateLimiterFactory`
- `ISemaphoreFactoryResolver` extends `ISemaphoreFactory`
- `ISharedLockFactoryResolver` extends `ISharedLockFactory`

### Resolver classes

The following resolver classes now implement the target contract methods by delegating to `use()`, so direct calls use the default adapter:

- `CacheResolver` implements the `ICache` methods; `ProxyCacheResolver` implements only `ICacheResolver`
- `CircuitBreakerFactoryResolver` adds `create()`; `ProxyCircuitBreakerFactoryResolver` implements only `ICircuitBreakerFactoryResolver`
- `FileStorageResolver` implements the `IFileStorage` methods; `ProxyFileStorageResolver` implements only `IFileStorageResolver`
- `LockFactoryResolver` adds `create()`; `ProxyLockFactoryResolver` implements only `ILockFactoryResolver`
- `LogResolver` implements the `ILog` methods; `ProxyLogResolver` implements only `ILogResolver`
- `RateLimiterFactoryResolver` adds `create()`; `ProxyRateLimiterFactoryResolver` implements only `IRateLimiterFactoryResolver`
- `SemaphoreFactoryResolver` adds `create()`; `ProxySemaphoreFactoryResolver` implements only `ISemaphoreFactoryResolver` and its `create()` delegates to `use().create()`
- `SharedLockFactoryResolver` adds `create()`; `ProxySharedLockFactoryResolver` implements only `ISharedLockFactoryResolver`
