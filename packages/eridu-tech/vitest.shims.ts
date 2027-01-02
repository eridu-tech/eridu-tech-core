import "vite-plus/test";

/**
 * @internal
 */
type Infra =
    | "Postgres"
    | "Mongodb"
    | "Redis"
    | "FS"
    | "FTP"
    | "SFTP"
    | "WebDAV"
    | "S3"
    | "Memory"
    | "Utilities"
    | "Contracts"
    | "Adapters"
    | "Core"
    | "Flaky"
    | "Middlewares"
    | "Plugins"
    | "Impl"
    | "BackoffPolicies"
    | "Cache"
    | "CircuitBreaker"
    | "Codec"
    | "Collection"
    | "ConfigAccessor"
    | "Di"
    | "EnvAccessor"
    | "EventBus"
    | "ExecutionContext"
    | "FileSize"
    | "FileStorage"
    | "GenericPool"
    | "HttpRouter"
    | "LazyFile"
    | "Lock"
    | "Log"
    | "Middleware"
    | "RateLimiter"
    | "Resilience"
    | "Secret"
    | "Semaphore"
    | "Serde"
    | "SharedLock"
    | "TestUtilities"
    | "TimeSpan"
    | "TransactionContext"
    | "Session"
    | "Cipher"
    | "Ott";

declare module "vitest" {
    /**
     * @internal
     */
    interface TestTags {
        tags: Infra;
    }
}
