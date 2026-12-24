---
title: "Log middlewares"
description: "To begin using the log middlewares, you'll need to create and configure a LogResolver instance:"
sidebar:
    label: "Middlewares"
    order: 5
tags:
    - "logger"
    - "middlewares"
    - "aop"
seo:
    keywords:
        - "Logger"
        - "Middlewares"
        - "AOP"
---

## Initial configuration

To begin using the log middlewares, you'll need to create and configure a `LogResolver` instance:

```ts file=./samples/log-resolver.ts

```

Every factory accepts an `ILogResolver`. Calling the returned factory uses the resolver's default transport, while `use(transportName)` returns the same middleware bound to the selected transport.

## withLogSpanFactory middleware {#with_log_span_factory_middleware}

The log span middleware intercepts function calls and runs them inside a span named after the middleware label, via the selected log's `run` with a `span` setting. Every entry logged while the wrapped function runs carries the elapsed time of that span and of every enclosing span.

### Usage

```ts file=./samples/with-log-span-factory.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`withLogSpanFactory`](https://eridu-tech.github.io/eridu-tech-core/functions/Log.withLogSpanFactory.html) function.

## withSyncLogSpanFactory middleware {#with_sync_log_span_factory_middleware}

Synchronous variant of [`withLogSpanFactory`](#with_log_span_factory_middleware) for functions that return their value directly.

### Usage

```ts file=./samples/with-sync-log-span-factory.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`withSyncLogSpanFactory`](https://eridu-tech.github.io/eridu-tech-core/functions/Log.withSyncLogSpanFactory.html) function.

## withLoggingFactory middleware {#with_logging_factory_middleware}

The logging middleware intercepts function calls and logs the class name (when configured), the function name, its arguments and its return value at the `verbose` level. Failures are reported at the `error` level, or `fatal` when `useFatalLevel` is enabled, and then rethrown untouched.

### Usage

```ts file=./samples/with-logging-factory.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`withLoggingFactory`](https://eridu-tech.github.io/eridu-tech-core/functions/Log.withLoggingFactory.html) function.

### Settings

| Option          | Type      | Default | Description                                                |
| --------------- | --------- | ------- | ---------------------------------------------------------- |
| `className`     | `string`  |         | Logged as `"class:"` before the function name when defined |
| `useFatalLevel` | `boolean` | `false` | Logs failures at the `fatal` level instead of `error`      |

## withSyncLoggingFactory middleware {#with_sync_logging_factory_middleware}

Synchronous variant of [`withLoggingFactory`](#with_logging_factory_middleware) for functions that return their value directly.

### Usage

```ts file=./samples/with-sync-logging-factory.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`withSyncLoggingFactory`](https://eridu-tech.github.io/eridu-tech-core/functions/Log.withSyncLoggingFactory.html) function.

## withMetadataFactory middleware {#with_metadata_factory_middleware}

The metadata middleware scopes `filePath`, `class` and `function` metadata to the wrapped function. The metadata is attached through the selected log's `run` metadata setting, so it is visible only to entries logged while the wrapped function runs.

### Usage

```ts file=./samples/with-metadata-factory.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`withMetadataFactory`](https://eridu-tech.github.io/eridu-tech-core/functions/Log.withMetadataFactory.html) function.

### Settings

| Option               | Type                                                                    | Default                                | Description                                                                            |
| -------------------- | ----------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------- |
| `className`          | `string`                                                                |                                        | Logged as the `class` metadata entry                                                   |
| `getCurrentFilePath` | `Invocable<[], string \| null>`                                         | `() => fileURLToPath(import.meta.url)` | Resolves the path logged as the `filePath` metadata entry                              |
| `metadata`           | `Invocable<[args: MetadataSettings], Partial<Record<string, unknown>>>` | `() => ({})`                           | Returns extra entries to merge into the metadata; the built-in entries take precedence |

## withSyncMetadataFactory middleware {#with_sync_metadata_factory_middleware}

Synchronous variant of [`withMetadataFactory`](#with_metadata_factory_middleware) for functions that return their value directly.

### Usage

```ts file=./samples/with-sync-metadata-factory.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`withSyncMetadataFactory`](https://eridu-tech.github.io/eridu-tech-core/functions/Log.withSyncMetadataFactory.html) function.

## Further information

For further information refer to [`eridu-tech/log`](https://eridu-tech.github.io/eridu-tech-core/modules/Logger.html) API docs.
