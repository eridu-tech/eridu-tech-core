// Generated from the migrated documentation hierarchy.
export const docsSidebar = ["docs/getting_started", "docs/guides", "docs/llm"];

export const componentsSidebar = [
    {
        label: "Foundation",
        items: [
            {
                label: "ExecutionContext",
                items: [
                    "docs/components/foundation/execution_context/execution_context_usage",
                    "docs/components/foundation/execution_context/execution_context-di",
                ],
            },
            {
                label: "TransactionContext",
                items: [
                    "docs/components/foundation/transaction_context/transaction_context_usage",
                    "docs/components/foundation/transaction_context/configuring_transaction_context_adapters",
                    "docs/components/foundation/transaction_context/creating_transaction_context_adapters",
                    "docs/components/foundation/transaction_context/transaction_context_middlewares",
                    "docs/components/foundation/transaction_context/transaction_context_resolver",
                    "docs/components/foundation/transaction_context/transaction_context-di",
                ],
            },
            "docs/components/foundation/middleware",
            "docs/components/foundation/serde",
            "docs/components/foundation/config_accessor",
            "docs/components/foundation/env_accessor",
            "docs/components/foundation/di",
        ],
    },
    {
        label: "Web",
        items: [
            {
                label: "HttpRouter",
                items: [
                    "docs/components/web/http_router/http_router_usage",
                    "docs/components/web/http_router/configuring_http_router_adapters",
                    "docs/components/web/http_router/creating_http_router_adapters",
                    "docs/components/web/http_router/http_router-di",
                    "docs/components/web/http_router/middlewares",
                    {
                        label: "Frameworks and runtimes",
                        items: [
                            {
                                label: "Frameworks",
                                items: [
                                    "docs/components/web/http_router/frameworks_and_runtimes/frameworks/nextjs_app_router",
                                    "docs/components/web/http_router/frameworks_and_runtimes/frameworks/nextjs_pages_router",
                                    "docs/components/web/http_router/frameworks_and_runtimes/frameworks/nuxt",
                                    "docs/components/web/http_router/frameworks_and_runtimes/frameworks/analogjs",
                                    "docs/components/web/http_router/frameworks_and_runtimes/frameworks/sveltekit",
                                    "docs/components/web/http_router/frameworks_and_runtimes/frameworks/solidstart",
                                    "docs/components/web/http_router/frameworks_and_runtimes/frameworks/tanstack_start",
                                ],
                            },
                            {
                                label: "Javascript runtimes",
                                items: [
                                    "docs/components/web/http_router/frameworks_and_runtimes/javascript_runtimes/nodejs",
                                ],
                            },
                        ],
                    },
                ],
            },
        ],
    },
    {
        label: "Storage",
        items: [
            {
                label: "Cache",
                items: [
                    "docs/components/storage/cache/cache_usage",
                    "docs/components/storage/cache/cache_resolver",
                    "docs/components/storage/cache/configuring_cache_adapters",
                    "docs/components/storage/cache/creating_cache_adapters",
                    "docs/components/storage/cache/cache_middlewares",
                    "docs/components/storage/cache/cache_plugin",
                    "docs/components/storage/cache/cache-di",
                ],
            },
            {
                label: "FileStorage",
                items: [
                    "docs/components/storage/file_storage/file_storage_usage",
                    "docs/components/storage/file_storage/file_storage_resolver",
                    "docs/components/storage/file_storage/configuring_file_storage_adapters",
                    "docs/components/storage/file_storage/creating_file_storage_adapters",
                    "docs/components/storage/file_storage/file_storage_plugin",
                    "docs/components/storage/file_storage/file_storage-di",
                    "docs/components/storage/file_storage/file_storage_middlewares",
                ],
            },
        ],
    },
    {
        label: "Messaging",
        items: [
            {
                label: "EventBus",
                items: [
                    "docs/components/messaging/event_bus/event_bus_usage",
                    "docs/components/messaging/event_bus/event_bus_resolver",
                    "docs/components/messaging/event_bus/configuring_event_bus_adapters",
                    "docs/components/messaging/event_bus/creating_event_bus_adapters",
                    "docs/components/messaging/event_bus/event_bus_middlewares",
                    "docs/components/messaging/event_bus/event_bus_plugin",
                    "docs/components/messaging/event_bus/event_bus-di",
                ],
            },
        ],
    },
    {
        label: "Reliability",
        items: [
            {
                label: "CircuitBreaker",
                items: [
                    "docs/components/reliability/circuit_breaker/circuit_breaker_usage",
                    "docs/components/reliability/circuit_breaker/circuit_breaker_factory_resolver",
                    "docs/components/reliability/circuit_breaker/configuring_circuit_breaker_adapters",
                    "docs/components/reliability/circuit_breaker/configuring_circuit_breaker_policies",
                    "docs/components/reliability/circuit_breaker/creating_circuit_breaker_adapters",
                    "docs/components/reliability/circuit_breaker/circuit_breaker_middlewares",
                    "docs/components/reliability/circuit_breaker/circuit_breaker_plugin",
                    "docs/components/reliability/circuit_breaker/circuit_breaker-di",
                ],
            },
            {
                label: "RateLimiter",
                items: [
                    "docs/components/reliability/rate-limiter/rate_limiter_usage",
                    "docs/components/reliability/rate-limiter/rate_limiter_factory_resolver",
                    "docs/components/reliability/rate-limiter/configuring_rate_limiter_adapters",
                    "docs/components/reliability/rate-limiter/configuring_rate_limiter_policies",
                    "docs/components/reliability/rate-limiter/creating_rate_limiter_adapters",
                    "docs/components/reliability/rate-limiter/rate_limiter_middlewares",
                    "docs/components/reliability/rate-limiter/rate_limiter_plugin",
                    "docs/components/reliability/rate-limiter/rate-limiter-di",
                ],
            },
            "docs/components/reliability/resilience",
        ],
    },
    {
        label: "Concurrency",
        items: [
            {
                label: "Lock",
                items: [
                    "docs/components/concurrency/lock/lock_usage",
                    "docs/components/concurrency/lock/lock_factory_resolver",
                    "docs/components/concurrency/lock/configuring_lock_adapters",
                    "docs/components/concurrency/lock/creating_lock_adapters",
                    "docs/components/concurrency/lock/lock_middlewares",
                    "docs/components/concurrency/lock/lock_plugin",
                    "docs/components/concurrency/lock/lock-di",
                ],
            },
            {
                label: "SharedLock",
                items: [
                    "docs/components/concurrency/shared_lock/shared_lock_usage",
                    "docs/components/concurrency/shared_lock/shared_lock_factory_resolver",
                    "docs/components/concurrency/shared_lock/configuring_shared_lock_adapters",
                    "docs/components/concurrency/shared_lock/creating_shared_lock_adapters",
                    "docs/components/concurrency/shared_lock/shared_lock_middlewares",
                    "docs/components/concurrency/shared_lock/shared_lock_plugin",
                    "docs/components/concurrency/shared_lock/shared_lock-di",
                ],
            },
            {
                label: "Semaphore",
                items: [
                    "docs/components/concurrency/semaphore/semaphore_usage",
                    "docs/components/concurrency/semaphore/semaphore_factory_resolver",
                    "docs/components/concurrency/semaphore/configuring_semaphore_adapters",
                    "docs/components/concurrency/semaphore/creating_semaphore_adapters",
                    "docs/components/concurrency/semaphore/semaphore_middlewares",
                    "docs/components/concurrency/semaphore/semaphore_plugin",
                    "docs/components/concurrency/semaphore/semaphore-di",
                ],
            },
        ],
    },
    {
        label: "Observability",
        items: [
            {
                label: "Logger",
                items: [
                    "docs/components/observability/logger/logger_usage",
                    "docs/components/observability/logger/logger_resolver",
                    "docs/components/observability/logger/configuring_logger_transports",
                    "docs/components/observability/logger/creating_logger_adapters",
                    "docs/components/observability/logger/logger_middlewares",
                    "docs/components/observability/logger/logger_di",
                ],
            },
        ],
    },
    {
        label: "Utilities",
        items: [
            "docs/components/utilities/collection",
            "docs/components/utilities/time_span",
            "docs/components/utilities/file_size",
            "docs/components/utilities/backoff_policies",
            "docs/components/utilities/error_policy_type",
            "docs/components/utilities/invocable",
            "docs/components/utilities/generic_pool",
            "docs/components/utilities/codec",
            "docs/components/utilities/secret",
            "docs/components/utilities/lazy_file",
        ],
    },
];
