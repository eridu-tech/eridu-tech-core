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

## Initial configuration

To begin using the `IFileStorageFactory`, You will need to register all required adapters during initialization.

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

## Further information

For further information refer to [`eridu-tech/file-storage`](https://eridu-tech.github.io/eridu-tech-core/modules/file-storage.html) API docs.
