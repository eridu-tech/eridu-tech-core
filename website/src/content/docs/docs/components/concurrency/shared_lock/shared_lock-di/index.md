---
title: "DI Integration"
description: "The ProxySharedLockFactoryResolver class creates an ISharedLockFactoryResolver whose underlying resolver is resolved from a DI container through its get..."
sidebar:
    label: "DI integration"
    order: 7
tags:
    - "sharedlock"
    - "di"
    - "dependency-injection"
seo:
    title: "SharedLock DI Integration"
    keywords:
        - "SharedLock"
        - "DI"
        - "Dependency injection"
---

The [`ProxySharedLockFactoryResolver`](/api/shared-lock/core/classes/proxysharedlockfactoryresolver/) class creates an [`ISharedLockFactoryResolver`](/docs/components/concurrency/shared_lock/shared_lock_factory_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

## Initial configuration

### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

### 2. Register the provider

[`sharedLockFactoryResolverProvider`](/api/shared-lock/core/functions/sharedlockfactoryresolverprovider/) registers a [`SharedLockFactoryResolver`](/api/shared-lock/core/classes/sharedlockfactoryresolver/) in the container and returns a `sharedLockFactoryResolver` token. The provider registers the resolver and initializes it after container initialization.

```ts file=./samples/register-shared-lock-factory-resolver-provider.ts

```

### 3. Create the proxy

```ts file=./samples/shared-lock-factory-resolver-di-factory.ts

```

## Usage

The examples below are minimal. For full behavior and validation rules, see the [SharedLock usage guide](/docs/components/concurrency/shared_lock/shared_lock_usage/).

### 1. Using the default adapter

```ts file=./samples/shared-lock-factory-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/shared-lock-factory-resolver-di-factory-specific-adapter.ts

```

### 3. Using it with the middlewares

Because the proxy implements `ISharedLockFactoryResolver`, it can be passed straight to the [shared-lock middleware factories](/docs/components/concurrency/shared_lock/shared_lock_middlewares/):

```ts file=./samples/shared-lock-factory-resolver-di-factory-with-middleware.ts

```

## Further information

For further information refer to [`shared-lock`](/api/shared-lock/) API docs.
