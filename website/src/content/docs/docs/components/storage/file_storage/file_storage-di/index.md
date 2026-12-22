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

The `ProxyFileStorageResolver` class creates an [`IFileStorageResolver`](/docs/components/storage/file_storage/file_storage_resolver/) whose underlying resolver is resolved from a [DI container](/docs/components/foundation/di/) through its `get` callback.

The returned proxy implements both `IFileStorageResolver` and `IFileStorage`:

- `use(adapterName)` selects an adapter on the resolved `FileStorageResolver`.
- `create(key)` creates a file through the resolver's default adapter; `clear()` and `removeMany()` delegate as well.

The proxy is wired to the container during `container.init()`. Create it **before** calling `init()`; calling `use()` or `create()` before the container is initialized throws an error.

## Initial configuration

Set up the memory and filesystem file-storage adapters, create the container, then register the `FileStorageResolver` and wrap it with `ProxyFileStorageResolver`:

#### 1. Set up the memory file-storage adapter

```ts file=./samples/memory-file-storage-adapter.ts

```

#### 2. Set up the filesystem file-storage adapter

```ts file=./samples/fs-file-storage-adapter.ts

```

#### 3. Create the dependency injection container

```ts file=./samples/container.ts

```

#### 4. Register and initialize the file-storage resolver

```ts file=./samples/file-storage-resolver-di-factory.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/file-storage-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/file-storage-resolver-di-factory-specific-adapter.ts

```

## Further information

For further information refer to [`eridu-tech/file-storage`](https://eridu-tech.github.io/eridu-tech-core/modules/FileStorage.html) API docs.
