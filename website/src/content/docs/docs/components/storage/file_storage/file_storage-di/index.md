---
title: "DI Integration"
description: "The ProxyFileStorageResolver class creates an IFileStorageResolver whose underlying resolver is resolved from a DI container through its get callback."
sidebar:
    label: "DI integration"
    order: 6
tags:
    - "filestorage"
    - "di"
    - "dependency-injection"
seo:
    title: "FileStorage DI Integration"
    keywords:
        - "FileStorage"
        - "DI"
        - "Dependency injection"
---

The [`ProxyFileStorageResolver`](/api/file-storage/core/classes/proxyfilestorageresolver/) class creates an [`IFileStorageResolver`](/docs/components/storage/file_storage/file_storage_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

## Initial configuration

### 1. Create the dependency injection container

```ts file=./samples/container.ts

```

### 2. Register the provider

[`fileStorageResolverProvider`](/api/file-storage/core/functions/filestorageresolverprovider/) registers a [`FileStorageResolver`](/api/file-storage/core/classes/filestorageresolver/) in the container and returns a `fileStorageResolver` token. The provider registers the resolver and initializes it after container initialization.

```ts file=./samples/register-file-storage-resolver-provider.ts

```

### 3. Create the proxy

```ts file=./samples/file-storage-resolver-di-factory.ts

```

## Usage

The examples below are minimal. For full behavior and validation rules, see the [FileStorage usage guide](/docs/components/storage/file_storage/file_storage_usage/).

### 1. Using the default adapter

```ts file=./samples/file-storage-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/file-storage-resolver-di-factory-specific-adapter.ts

```

## Further information

For further information refer to [`file-storage`](/api/file-storage/) API docs.
