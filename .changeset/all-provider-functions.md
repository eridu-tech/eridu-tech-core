---
"eridu-tech": minor
---

Add di container provider functions for all implementations.

The following provider functions are available. Resolver providers and adapter providers are exported from their module entrypoints instead of dedicated subpaths.

### Cache

- `kyselyCacheProvider` — `eridu-tech/cache/kysely-cache-adapter`
- `memoryCacheProvider` — `eridu-tech/cache/memory-cache-adapter`
- `mongodbCacheProvider` — `eridu-tech/cache/mongodb-cache-adapter`
- `noOpCacheProvider` — `eridu-tech/cache/no-op-cache-adapter`
- `redisCacheProvider` — `eridu-tech/cache/redis-cache-adapter`
- `cacheResolverProvider` — `eridu-tech/cache`

### Circuit Breaker

- `kyselyCircuitBreakerProvider` — `eridu-tech/circuit-breaker/kysely-circuit-breaker-adapter`
- `memoryCircuitBreakerProvider` — `eridu-tech/circuit-breaker/memory-circuit-breaker-adapter`
- `mongodbCircuitBreakerProvider` — `eridu-tech/circuit-breaker/mongodb-circuit-breaker-adapter`
- `noOpCircuitBreakerProvider` — `eridu-tech/circuit-breaker/no-op-circuit-breaker-adapter`
- `redisCircuitBreakerProvider` — `eridu-tech/circuit-breaker/redis-circuit-breaker-adapter`
- `circuitBreakerFactoryResolverProvider` — `eridu-tech/circuit-breaker`

### Event Bus

- `memoryEventBusProvider` — `eridu-tech/event-bus/memory-event-bus-adapter`
- `mongodbEventBusProvider` — `eridu-tech/event-bus/mongodb-event-bus-adapter`
- `noOpEventBusProvider` — `eridu-tech/event-bus/no-op-event-bus-adapter`
- `postgresEventBusProvider` — `eridu-tech/event-bus/postgres-event-bus-adapter`
- `redisEventBusProvider` — `eridu-tech/event-bus/redis-event-bus-adapter`
- `eventBusResolverProvider` — `eridu-tech/event-bus`

### Execution Context

- `executionContextProvider` — `eridu-tech/execution-context/execution-context-provider`

### File Storage

- `fsFileStorageProvider` — `eridu-tech/file-storage/fs-file-storage-adapter`
- `ftpFileStorageProvider` — `eridu-tech/file-storage/ftp-file-storage-adapter`
- `memoryFileStorageProvider` — `eridu-tech/file-storage/memory-file-storage-adapter`
- `noOpFileStorageProvider` — `eridu-tech/file-storage/no-op-file-storage-adapter`
- `s3FileStorageProvider` — `eridu-tech/file-storage/s3-file-storage-adapter`
- `sftpFileStorageProvider` — `eridu-tech/file-storage/sftp-file-storage-adapter`
- `signedFileStorageProvider` — `eridu-tech/file-storage/signed-file-storage-adapter`
- `webdavFileStorageProvider` — `eridu-tech/file-storage/webdav-file-storage-adapter`
- `fileStorageResolverProvider` — `eridu-tech/file-storage`

### Http Router

- `httpBundleProvider` — `eridu-tech/http-router`
- `httpReqProvider` — `eridu-tech/http-router`
- `httpRouterProvider` — `eridu-tech/http-router`

### Infra

- `ftpProvider` — `eridu-tech/infra/ftp-provider`
- `mongodbDbProvider` — `eridu-tech/infra/mongodb-db-provider`
- `mongodbProvider` — `eridu-tech/infra/mongodb-provider`
- `postgresClientProvider` — `eridu-tech/infra/postgres-client-provider`
- `postgresKysleyProvider` — `eridu-tech/infra/postgres-kysley-provider`
- `postgresPoolProvider` — `eridu-tech/infra/postgres-pool-provider`
- `redisClusterProvider` — `eridu-tech/infra/redis-cluster-provider`
- `redisProvider` — `eridu-tech/infra/redis-provider`
- `s3Provider` — `eridu-tech/infra/s3-provider`
- `sftpProvider` — `eridu-tech/infra/sftp-provider`
- `sqliteKysleyProvider` — `eridu-tech/infra/sqlite-kysley-provider`
- `sqliteProvider` — `eridu-tech/infra/sqlite-provider`
- `webdavProvider` — `eridu-tech/infra/webdav-provider`

### Lock

- `kyselyLockProvider` — `eridu-tech/lock/kysely-lock-adapter`
- `memoryLockProvider` — `eridu-tech/lock/memory-lock-adapter`
- `mongodbLockProvider` — `eridu-tech/lock/mongodb-lock-adapter`
- `noOpLockProvider` — `eridu-tech/lock/no-op-lock-adapter`
- `redisLockProvider` — `eridu-tech/lock/redis-lock-adapter`
- `toLockProvider` — `eridu-tech/lock/to-lock-adapter`
- `lockFactoryResolverProvider` — `eridu-tech/lock`

### Log

- `logResolverProvider` — `eridu-tech/log`
- `consoleLogTransportProvider` — `eridu-tech/log/console-log-transport-provider`
- `loglayerLogTransportProvider` — `eridu-tech/log/loglayer-log-transport-provider`
- `memoryLogTransportProvider` — `eridu-tech/log/memory-log-transport-provider`
- `noOpLogTransportProvider` — `eridu-tech/log/no-op-log-transport-provider`
- `otelLogTransportProvider` — `eridu-tech/log/otel-log-transport-provider`

### Rate Limiter

- `kyselyRateLimiterProvider` — `eridu-tech/rate-limiter/kysely-rate-limiter-adapter`
- `memoryRateLimiterProvider` — `eridu-tech/rate-limiter/memory-rate-limiter-adapter`
- `mongodbRateLimiterProvider` — `eridu-tech/rate-limiter/mongodb-rate-limiter-adapter`
- `noOpRateLimiterProvider` — `eridu-tech/rate-limiter/no-op-rate-limiter-adapter`
- `redisRateLimiterProvider` — `eridu-tech/rate-limiter/redis-rate-limiter-adapter`
- `rateLimiterFactoryResolverProvider` — `eridu-tech/rate-limiter`

### Semaphore

- `kyselySemaphoreProvider` — `eridu-tech/semaphore/kysely-semaphore-adapter`
- `memorySemaphoreProvider` — `eridu-tech/semaphore/memory-semaphore-adapter`
- `mongodbSemaphoreProvider` — `eridu-tech/semaphore/mongodb-semaphore-adapter`
- `noOpSemaphoreProvider` — `eridu-tech/semaphore/no-op-semaphore-adapter`
- `redisSemaphoreProvider` — `eridu-tech/semaphore/redis-semaphore-adapter`
- `toSemaphoreProvider` — `eridu-tech/semaphore/to-semaphore-adapter`
- `semaphoreFactoryResolverProvider` — `eridu-tech/semaphore`

### Serde

- `noOpSerdeProvider` — `eridu-tech/serde/no-op-serde`
- `superJsonSerdeProvider` — `eridu-tech/serde/super-json-serde`

### Shared Lock

- `kyselySharedLockProvider` — `eridu-tech/shared-lock/kysely-shared-lock-adapter`
- `memorySharedLockProvider` — `eridu-tech/shared-lock/memory-shared-lock-adapter`
- `mongodbSharedLockProvider` — `eridu-tech/shared-lock/mongodb-shared-lock-adapter`
- `noOpSharedLockProvider` — `eridu-tech/shared-lock/no-op-shared-lock-adapter`
- `redisSharedLockProvider` — `eridu-tech/shared-lock/redis-shared-lock-adapter`
- `sharedLockFactoryResolverProvider` — `eridu-tech/shared-lock`

### Transaction Context

- `kyselyTransactionProvider` — `eridu-tech/transaction-context/kysely-transaction-adapter`
- `mongodbTransactionBundleProvider` — `eridu-tech/transaction-context/mongodb-transaction-bundle-provider`
- `mongodbTransactionProvider` — `eridu-tech/transaction-context/mongodb-transaction-adapter`
- `noOpTransactionProvider` — `eridu-tech/transaction-context/no-op-transaction-adapter`
- `postgresTransactionBundleProvider` — `eridu-tech/transaction-context/postgres-transaction-bundle-provider`
- `sqliteTransactionBundleProvider` — `eridu-tech/transaction-context/sqlite-transaction-bundle-provider`
- `transactionContextResolverProvider` — `eridu-tech/transaction-context`
