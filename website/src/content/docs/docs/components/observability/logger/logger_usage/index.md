---
title: "Log usage"
description: "The eridu-tech/log component provides leveled logging with run-scoped groups, metadata, and spans, independent of the underlying logging backend."
sidebar:
    label: "Usage"
    order: 1
tags:
    - "logger"
    - "usage"
    - "runs"
    - "spans"
    - "metadata"
seo:
    keywords:
        - "Logger"
        - "Usage"
        - "Runs"
        - "Spans"
        - "Metadata"
        - "Adapters"
---

The `eridu-tech/log` component provides leveled logging with run-scoped groups, metadata, and spans, independent of the underlying logging backend.

## Initial configuration

To begin using the `Log` class, you'll need to create and configure an instance. The `executionContext` setting is required, and `adapter` receives the `ILogAdapter` that outputs the entries:

```ts file=./samples/log-initial-config.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`Log`](/api/log/core/type-aliases/logsettings/) class.

## Logging levels

The log offers the `debug`, `verbose`, `info`, `warn`, `error` and `fatal` levels. `verbose` sits between `debug` and `info` in severity, for detailed progress information that is still meant for humans. Every level takes the values to log as an array.

If the configured adapter fails to log an entry, the level throws `UnableToLogError` with the original error preserved as the `cause`.

```ts file=./samples/log-levels.ts

```

## Grouping and extra info

Each level accepts an optional extra-info object next to the messages. `group` labels the entry, `metadata` attaches values to that entry only without opening a scope, and the failure levels (`warn`, `error`, `fatal`) also accept `error`.

> [!NOTE]
>
> See the [`LogExtraInfo`](/api/log/contracts/type-aliases/logextrainfo/) and [`FailureLogExtraInfo`](/api/log/contracts/type-aliases/failurelogextrainfo/) API docs for their type signatures and fields.

```ts file=./samples/log-extra-info.ts

```

## Adapters

An adapter is the backend that receives the entries. A `Log` writes to a single adapter; use [the resolver](/docs/components/observability/logger/logger_resolver/) to switch adapters by name at runtime.

See [configuring adapters](/docs/components/observability/logger/configuring_logger_transports/) for the available adapters.

## Scoped runs

`run` executes an invocation inside a logging scope and returns its result. When the settings set `group` or `metadata`, entries logged inside the scope carry them; `span` measures the elapsed time of the scope. The scope ends when the invocation returns, so log from inside to capture it.

```ts file=./samples/log-run.ts

```

Scopes nest: an entry carries the elapsed time of every open span.

## Metadata

Pass `metadata` to `run` to attach values to every entry logged while the invocation runs. Nested scopes merge their metadata, and the outer metadata is restored when the invocation returns.

`putMetadata` merges values into the current scope without opening a new one, and is not restored afterwards.

```ts file=./samples/log-metadata.ts

```

## Execution context

`LogSettings.executionContext` is required: run scopes, spans and scoped metadata are read and written through this context. Use `AlsExecutionContextAdapter` in Node.js so they propagate across async boundaries. There is no implicit no-op fallback, so logging cannot silently drop spans and scoped metadata.

```ts file=./samples/log-execution-context.ts

```

The same `executionContext` requirement applies to `LogResolver` and `logResolverProvider`, where `logResolverProvider` receives it as a DI token.

## Further information

For further information refer to [`eridu-tech/log`](/api/log/core/) API docs.
