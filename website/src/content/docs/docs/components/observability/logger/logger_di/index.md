---
title: "DI Integration"
description: "The ProxyLogResolver class creates an ILogResolver and ILog whose underlying resolver is resolved from a DI container through a get callback."
sidebar:
    label: "DI integration"
    order: 6
tags:
    - "logger"
    - "di"
    - "dependency-injection"
seo:
    title: "Logger DI Integration"
    keywords:
        - "Logger"
        - "DI"
        - "Dependency injection"
---

The `ProxyLogResolver` class creates an [`ILogResolver`](/docs/components/observability/logger/logger_resolver/) and [`ILog`](/docs/components/observability/logger/logger_usage/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/). It is exported from `eridu-tech/log` alongside `LogResolver` and `logResolverProvider`.

The returned proxy implements `ILogResolver`, which extends `ILog`. `use` selects an adapter alias on the resolved `LogResolver`, and the `ILog` methods such as `info`, `error`, `run` and `putMetadata` delegate to the log of the default adapter.

The proxy is container-agnostic: its settings accept only a `get` callback, and only plain functions are accepted. The resolver is resolved through `get` on every operation, so every `LIFETIME` is supported. Prefer `SINGLETON` or `SCOPED`: a `TRANSIENT` resolver creates new logs per operation, so `run` scopes do not carry across operations.

> [!NOTE]
>
> See the [`ILogResolver`](/api/log/contracts/type-aliases/ilogresolver/), [`ILog`](/api/log/contracts/type-aliases/ilog/), and [`ProxyLogResolverSettings`](/api/log/core/type-aliases/proxylogresolversettings/) API docs for their signatures and the [`ProxyResolverSettings`](/api/utilities/contracts/type-aliases/proxyresolversettings/) type it builds on.

## Initial configuration

#### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

The required execution context is registered with `executionContextProvider` from `eridu-tech/execution-context`.

#### 2. Set up the log adapters

```ts file=./samples/log-adapters.ts

```

Each adapter also has a DI provider; see [configuring adapters](/docs/components/observability/logger/configuring_logger_transports/) for the provider functions and their tokens.

#### 3. Register and initialize the log resolver

`logResolverProvider` resolves the adapters and the execution context from the container, registers a `logResolver` token, and calls `init()` automatically after container initialization. Its settings accept the adapters map, the execution context token, and the optional `defaultAdapter`, `throwWhenAllFail` and `enhance` settings.

> [!NOTE]
>
> See the [`logResolverProvider`](/api/log/core/functions/logresolverprovider/) and [`LogResolverProviderSettings`](/api/log/core/type-aliases/logresolverprovidersettings/) API docs for the function signature and settings.

```ts file=./samples/proxy-log-resolver.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/proxy-log-resolver-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/proxy-log-resolver-specific-adapter.ts

```

## Using it with the middlewares

Because the proxy implements `ILogResolver`, it can be passed straight to the [log middleware factories](/docs/components/observability/logger/logger_middlewares/):

```ts
import { withLogSpanFactory } from "eridu-tech/log/middlewares";

import { log } from "./proxy-log-resolver.js";

const withLogSpan = withLogSpanFactory(log);
```

## Further information

For further information refer to [`eridu-tech/log`](/api/log/core/) API docs.
