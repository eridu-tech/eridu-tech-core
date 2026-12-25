---
title: "DI Integration"
description: "The ProxySemaphoreFactoryResolver class creates an ISemaphoreFactoryResolver whose underlying resolver is resolved from a DI container through its get c..."
sidebar:
    label: "DI integration"
    order: 7
tags:
    - "semaphore"
    - "di"
    - "dependency-injection"
seo:
    title: "Semaphore DI Integration"
    keywords:
        - "Semaphore"
        - "DI"
        - "Dependency injection"
---

The [`ProxySemaphoreFactoryResolver`](/api/semaphore/core/classes/proxysemaphorefactoryresolver/) class creates an [`ISemaphoreFactoryResolver`](/docs/components/concurrency/semaphore/semaphore_factory_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

## Initial configuration

### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

### 2. Register the provider

[`semaphoreFactoryResolverProvider`](/api/semaphore/core/functions/semaphorefactoryresolverprovider/) registers a [`SemaphoreFactoryResolver`](/api/semaphore/core/classes/semaphorefactoryresolver/) in the container and returns a `semaphoreFactoryResolver` token. The provider registers the resolver and initializes it after container initialization.

```ts file=./samples/register-semaphore-factory-resolver-provider.ts

```

### 3. Create the proxy

```ts file=./samples/semaphore-factory-resolver-di-factory.ts

```

## Usage

The examples below are minimal. For full behavior and validation rules, see the [Semaphore usage guide](/docs/components/concurrency/semaphore/semaphore_usage/).

### 1. Using the default adapter

```ts file=./samples/semaphore-factory-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/semaphore-factory-resolver-di-factory-specific-adapter.ts

```

### 3. Using it with the middlewares

Because the proxy implements `ISemaphoreFactoryResolver`, it can be passed straight to the [semaphore middleware factories](/docs/components/concurrency/semaphore/semaphore_middlewares/):

```ts file=./samples/semaphore-factory-resolver-di-factory-with-middleware.ts

```

## Further information

For further information refer to [`semaphore`](/api/semaphore/) API docs.
