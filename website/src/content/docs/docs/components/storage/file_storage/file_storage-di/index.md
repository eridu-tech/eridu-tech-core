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

The `get` setting must be a plain function. The proxy is container-agnostic and calls `get` whenever a storage operation runs, so creating the proxy does not touch the container; operations fail until `get` can resolve the resolver. `ProxyFileStorageResolver` and `fileStorageResolverProvider` are exported from `eridu-tech/file-storage`.

> [!NOTE]
>
> See the [`ProxyFileStorageResolverSettings`](/api/file-storage/core/type-aliases/proxyfilestorageresolversettings/) API docs for the settings type signature and the [`ProxyResolverSettings`](/api/utilities/contracts/type-aliases/proxyresolversettings/) type it builds on.

The proxy implements `IFileStorageResolver`, which extends `IFileStorage`. `use` selects an adapter on the resolved `FileStorageResolver`. `create` and the flat key-based methods (`getText`, `getBytes`, `put`, `putStream`, `copy`, `move`, `clear`, `removeMany`, the URL methods and the rest) delegate through the resolver to its default adapter.

> [!NOTE]
>
> See the [`IFileStorageResolver`](/api/file-storage/contracts/type-aliases/ifilestorageresolver/) and [`IFileStorage`](/api/file-storage/contracts/type-aliases/ifilestorage/) API docs for the complete method signatures.

The proxy can be created before `container.init()` as long as `get` resolves the resolver by the time a storage operation runs; calling an operation before the container can resolve it fails.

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

## Provider functions

Every file-storage implementation exposes a DI provider function from its module entrypoint:

- `fsFileStorageProvider` — `eridu-tech/file-storage/fs-file-storage-adapter`; registers the `fsFileStorage` token.
- `ftpFileStorageProvider` — `eridu-tech/file-storage/ftp-file-storage-adapter`; requires a `pool` DI token and registers the `ftpFileStorage` token.
- `memoryFileStorageProvider` — `eridu-tech/file-storage/memory-file-storage-adapter`; accepts an optional `map` and registers the `memoryFileStorage` token, clearing stored files when the container deinitializes.
- `noOpFileStorageProvider` — `eridu-tech/file-storage/no-op-file-storage-adapter`; registers the `noOpFileStorage` token.
- `s3FileStorageProvider` — `eridu-tech/file-storage/s3-file-storage-adapter`; requires a `client` DI token and registers the `s3FileStorage` token.
- `sftpFileStorageProvider` — `eridu-tech/file-storage/sftp-file-storage-adapter`; requires a `pool` DI token and registers the `sftpFileStorage` token.
- `signedFileStorageProvider` — `eridu-tech/file-storage/signed-file-storage-adapter`; requires an `adapter` DI token plus `urlAdapter` and registers the `signedFileStorage` token.
- `webdavFileStorageProvider` — `eridu-tech/file-storage/webdav-file-storage-adapter`; requires a `client` DI token and registers the `webdavFileStorage` token.
- `fileStorageResolverProvider` — `eridu-tech/file-storage`; registers the `fileStorageResolver` token. Its `adapters` setting maps adapter aliases to DI tokens, `defaultAdapter` optionally selects one, and the resolver is initialized automatically after `container.init()`.

The adapter providers accept the `enhance` setting where the adapter supports plugins. `fileStorageResolverProvider` expects its adapter tokens to resolve to [`ISignedFileStorageAdapter`](/api/file-storage/contracts/type-aliases/isignedfilestorageadapter/) values, so `signedFileStorageProvider` is typically used to wrap a file-storage adapter provider before registering it as a resolver adapter:

```ts file=./samples/file-storage-providers.ts

```

## Usage

### 1. Using the default adapter

```ts file=./samples/file-storage-resolver-di-factory-default-adapter.ts

```

### 2. Specifying an adapter explicitly

```ts file=./samples/file-storage-resolver-di-factory-specific-adapter.ts

```

## Further information

For further information refer to [`eridu-tech/file-storage`](/api/file-storage/core/) API docs.
