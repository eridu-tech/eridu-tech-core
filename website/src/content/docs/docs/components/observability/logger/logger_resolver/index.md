---
title: "LogResolver"
description: "The LogResolver class provides a flexible way to configure and switch between different log adapters at runtime. Every registered alias gets its own L..."
sidebar:
    label: "Resolver classes"
    order: 2
tags:
    - "logger"
    - "resolvers"
seo:
    keywords:
        - "Logger"
        - "Resolvers"
---

The `LogResolver` class provides a flexible way to configure and switch between different log adapters at runtime. Every registered alias gets its own `Log`, and `use()` returns a log that can target a single alias or several aliases at once. `ILogResolver` extends `ILog`, so the resolver itself can also be used directly as a log.

## Initial configuration

Like `Log`, `LogResolver` requires an `executionContext` in its settings. To begin using the `LogResolver`, you will need to register all required adapters during initialization, then call `init()` to create the per-adapter logs before calling `use()`.

```ts file=./samples/log-resolver-initial-config.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`LogResolver`](/api/log/type-aliases/logresolversettings/) class.

`adapters` is a `LogAdapters<TAdapters>` registry mapping each alias to one adapter. Two settings control how multiple adapters behave:

- `defaultAdapter` accepts a single alias or a list of aliases. When a list is configured, `use()` without arguments writes to every listed adapter.
- `throwWhenAllFail` decides whether an adapter failure is surfaced. It defaults to `true`.

## Usage

### 1. Using the default adapter

```ts file=./samples/log-resolver-default-adapter.ts

```

> [!CAUTION]
>
> Note that if you don't set a default adapter, an error will be thrown.

### 2. Specifying an adapter explicitly

```ts file=./samples/log-resolver-specific-adapter.ts

```

> [!CAUTION]
>
> Note that if you specify a non-existent adapter, an error will be thrown.

### 3. Logging to multiple adapters at once

Pass a list of aliases, or configure a list as `defaultAdapter`, to compose several logs into one:

```ts file=./samples/log-resolver-multiple-adapters.ts

```

Every `ILog` method (`debug`, `verbose`, `info`, `warn`, `error`, `fatal` and `putMetadata`) forwards to all selected logs in the order the aliases were given, so an entry is written to every adapter.

`run()` nests the invocables of all selected logs, so the invocable is executed once and every selected adapter records the same execution.

### 4. Handling adapter failures

```ts file=./samples/log-resolver-throw-when-all-fail.ts

```

When multiple adapters are selected, failures are collected instead of aborting the remaining logs:

- `throwWhenAllFail: true` (default): the remaining adapters are still called and an `UnableToLogError` is thrown only when every selected adapter failed. A single broken adapter does not break logging.
- `throwWhenAllFail: false`: an `UnableToLogError` is thrown as soon as at least one adapter fails, after the remaining logs are invoked.

In both modes the collected failure causes are wrapped in an `AggregateError`, available through the `cause` property of the thrown `UnableToLogError`.

## Using the resolver as a log

Because `ILogResolver` extends `ILog`, `LogResolver` implements the `ILog` methods directly and delegates each call to `use()`, so they use the default adapter. `ProxyLogResolver` implements `ILogResolver` as well, so direct calls on the proxy behave the same way.

```ts
import { logResolver } from "./log-resolver-initial-config.js";

// Direct calls delegate to the default adapter
logResolver.info(["Uses the default adapter"]);

logResolver.run(
    () => {
        logResolver.warn(["Inside a scoped run"]);
    },
    { span: "job.run" },
);
```

## Errors

- `DefaultAdapterNotDefinedError` — `use()` is called without arguments and no `defaultAdapter` is configured.
- `UnregisteredAdapterError` — `use()` receives an alias that is not registered in `adapters`.
- `UnableToLogError` — a composed log could not write to its adapters, as described in `throwWhenAllFail`.

## Further information

For further information refer to [`eridu-tech/log`](/api/log/) API docs.
