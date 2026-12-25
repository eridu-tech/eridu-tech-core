---
title: "FileStorageResolver"
description: "The FileStorageResolver class provides a flexible way to configure and switch between different FileStorage adapters at runtime."
sidebar:
    label: "Resolver classes"
    order: 2
tags:
    - "filestorage"
    - "resolvers"
seo:
    keywords:
        - "FileStorage"
        - "Resolvers"
---

The `FileStorageResolver` class provides a flexible way to configure and switch between different FileStorage adapters at runtime.

`IFileStorageResolver` extends [`IFileStorage`](/api/file-storage/contracts/type-aliases/ifilestorage/), so the resolver can also be used directly as a file storage. `FileStorageResolver` implements the `IFileStorage` methods by delegating each call to `use()`, which selects the default adapter unless an adapter name is provided.

## Initial configuration

To begin using the `FileStorageResolver`, you will need to register all required adapters during initialization.

```ts file=./samples/file-storage-resolver-initial-config.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/file-storage-resolver-default-adapter.ts

```

> [!CAUTION]
>
> Note that if you dont set a default adapter, an error will be thrown.

### 2. Specifying an adapter explicitly

```ts file=./samples/file-storage-resolver-specific-adapter.ts

```

> [!CAUTION]
>
> Note that if you specify a non-existent adapter, an error will be thrown.

### 3. Calling file storage methods directly

Because `IFileStorageResolver` extends `IFileStorage`, direct calls such as `create`, `put`, `putStream`, `getTextOrFail`, `getBytes`, `copy`, `move`, `clear`, `removeMany` and the URL methods delegate to `use()`, so they use the default adapter:

```ts file=./samples/file-storage-resolver-direct-file-storage-methods.ts

```

`ProxyFileStorageResolver` implements `IFileStorageResolver` as well, resolving the underlying resolver through its `get` callback on each operation.

## Further information

For further information refer to [`eridu-tech/file-storage`](/api/file-storage/core/) API docs.
