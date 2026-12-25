---
title: "Configuring Log adapters"
description: "Writes entries to the JavaScript console. Each level maps to its console counterpart, error and fatal both use console.error, and verbose uses console.t..."
sidebar:
    label: "Configuring adapters"
    order: 3
tags:
    - "logger"
    - "configuring-adapters"
    - "console"
    - "loglayer"
    - "noop"
seo:
    keywords:
        - "Logger"
        - "Configuring adapters"
        - "Console"
        - "LogLayer"
        - "NoOp"
---

## ConsoleLogAdapter

Writes entries to the JavaScript console. Each level maps to its console counterpart, `error` and `fatal` both use `console.error`, and `verbose` uses `console.trace`. `loggedAt` is rendered as a `Date` and spans in milliseconds. The remaining fields (`level`, `group`, `messages`, `metadata` and `error`) are forwarded unchanged.

```ts file=./samples/console-log-adapter.ts

```

## NoOpLogAdapter

Drops every entry. Useful when logging is switched off or in tests.

```ts file=./samples/no-op-log-adapter.ts

```

> [!NOTE]
>
> `NoOpLogAdapter` lets you test your app without emitting any output, ideal for unit, integration and E2E tests.

## MemoryLogAdapter

Stores every entry in memory so tests can assert on them. `entries` returns the stored entries in order, and `clear()` removes them.

```ts file=./samples/memory-log-adapter.ts

```

> [!NOTE]
>
> Use `MemoryLogAdapter` to inspect the entries a `Log` produced without writing to a real backend.

## LogLayerLogAdapter

To utilize the `LogLayerLogAdapter`, install the [`"loglayer"`](https://www.npmjs.com/package/loglayer) package and supply a configured `LogLayer` instance.

Each entry is forwarded through `LogLayer.raw`, mapping the log's `verbose` level to LogLayer's `trace` level. A `group` is applied as a LogLayer prefix (`[group]`), and `error` is forwarded when present. Logged metadata is nested under `attributes`, so it cannot collide with the adapter's own fields; `loggedAt` is rendered as a `Date` and spans in milliseconds, both added when available. `loggedAt` can be omitted with `includeLoggedAt: false`. Logged values are passed through untouched, leaving serialization to LogLayer.

```ts file=./samples/loglayer-log-adapter.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`LogLayerLogAdapter`](/api/log/loglayer-log-adapter/type-aliases/loglayerlogadaptersettings/) class.

## OtelLogAdapter

To utilize the `OtelLogAdapter`, install the optional [`"@opentelemetry/api"`](https://www.npmjs.com/package/@opentelemetry/api) peer dependency and pass a configured OTel `Log`; by default the adapter uses `logs.getLogger("eridu-tech")`.

Each entry is emitted through the OTel `Log` with the matching severity number (`verbose` maps to `TRACE`) and the level name as `severityText`. Logged values become the record `body`, and `group`, `metadata`, `error` and spans in milliseconds are attached as attributes.

```ts file=./samples/otel-log-adapter.ts

```

## DI providers

Each adapter is also exported as a DI container provider from its module entrypoint:

- `consoleLogAdapterProvider` — from `eridu-tech/log/console-log-adapter`; registers a `ConsoleLogAdapter` under the `consoleLogAdapter` token.
- `loglayerLogAdapterProvider` — from `eridu-tech/log/loglayer-log-adapter`; registers a `LogLayerLogAdapter` under the `loglayerLogAdapter` token. `log` is a DI token resolved from the container, and the remaining settings (such as `includeLoggedAt`) are forwarded.
- `memoryLogAdapterProvider` — from `eridu-tech/log/memory-log-adapter`; registers a `MemoryLogAdapter` under the `memoryLogAdapter` token and clears its stored entries when the container is deinitialized.
- `noOpLogAdapterProvider` — from `eridu-tech/log/no-op-log-adapter`; registers a `NoOpLogAdapter` under the `noOpLogAdapter` token.
- `otelLogAdapterProvider` — from `eridu-tech/log/otel-log-adapter`; registers an `OtelLogAdapter` under the `otelLogAdapter` token and accepts the same settings as the adapter.

Each provider except `noOpLogAdapterProvider` accepts the DI `enhance` setting.

## Creating your own adapter

See [creating adapters](/docs/components/observability/logger/creating_logger_adapters/) for implementing `ILogAdapter` and registering a custom adapter.

## Further information

For further information refer to [`eridu-tech/log`](/api/log/core/) API docs.
