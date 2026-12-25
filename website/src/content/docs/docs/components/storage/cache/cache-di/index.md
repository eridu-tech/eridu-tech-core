---
title: "DI Integration"
description: "The ProxyCacheResolver class creates an ICacheResolver whose underlying resolver is resolved from a DI container through its get callback."
sidebar:
    label: "DI integration"
    order: 7
tags:
    - "cache"
    - "di"
    - "dependency-injection"
seo:
    title: "Cache DI Integration"
    keywords:
        - "Cache"
        - "DI"
        - "Dependency injection"
---

The [`ProxyCacheResolver`](/api/cache/core/classes/proxycacheresolver/) class creates an [`ICacheResolver`](/docs/components/storage/cache/cache_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

## Initial configuration

### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

### 2. Register the provider

[`cacheResolverProvider`](/api/cache/core/functions/cacheresolverprovider/) registers a [`CacheResolver`](/api/cache/core/classes/cacheresolver/) in the container and returns a `cacheResolver` token. The provider registers the resolver and initializes it after container initialization.

```ts file=./samples/register-cache-resolver-provider.ts

```

### 3. Create the proxy

```ts file=./samples/cache-resolver-di-factory.ts

```

## Usage

The examples below are minimal. For full behavior and validation rules, see the [Cache usage guide](/docs/components/storage/cache/cache_usage/).

### 1. Using the default adapter

```ts file=./samples/cache-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/cache-resolver-di-factory-specific-adapter.ts

```

### 3. Using it with the middlewares

Because the proxy implements `ICacheResolver`, it can be passed straight to the [cache middleware factories](/docs/components/storage/cache/cache_middlewares/):

```ts file=./samples/cache-resolver-di-factory-with-middleware.ts

```

## Further information

For further information refer to [`cache`](/api/cache/) API docs.
