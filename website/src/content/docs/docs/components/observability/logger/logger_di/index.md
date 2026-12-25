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

The [`ProxyLogResolver`](/api/log/core/classes/proxylogresolver/) class creates an [`ILogResolver`](/docs/components/observability/logger/logger_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

## Initial configuration

### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

### 2. Register the provider

[`logResolverProvider`](/api/log/core/functions/logresolverprovider/) registers a [`LogResolver`](/api/log/core/classes/logresolver/) in the container and returns a `logResolver` token. The provider registers the resolver and initializes it after container initialization.

```ts file=./samples/register-log-resolver-provider.ts

```

### 3. Create the proxy

```ts file=./samples/proxy-log-resolver.ts

```

## Usage

The examples below are minimal. For full behavior and validation rules, see the [Logger usage guide](/docs/components/observability/logger/logger_usage/).

### 1. Using the default adapter

```ts file=./samples/proxy-log-resolver-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/proxy-log-resolver-specific-adapter.ts

```

### 3. Using it with the middlewares

Because the proxy implements `ILogResolver`, it can be passed straight to the [log middleware factories](/docs/components/observability/logger/logger_middlewares/):

```ts
import { withLogSpanFactory } from "eridu-tech/log/middlewares";

import { log } from "./proxy-log-resolver.js";

const withLogSpan = withLogSpanFactory(log);
```

## Further information

For further information refer to [`log`](/api/log/) API docs.
