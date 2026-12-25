---
title: "Creating FileStorage adapters"
description: "In order to create an adapter you need to implement the IFileStorageAdapter contract."
sidebar:
    label: "Creating adapters"
    order: 4
tags:
    - "filestorage"
    - "creating-adapters"
seo:
    keywords:
        - "FileStorage"
        - "Creating adapters"
---

## Implementing your custom IFileStorageAdapter

In order to create an adapter you need to implement the [`IFileStorageAdapter`](/api/file-storage/contracts/type-aliases/ifilestorageadapter/) contract.

## Implementing your custom ISignedFileStorageAdapter

We provide an additional contract [`ISignedFileStorageAdapter`](/api/file-storage/contracts/type-aliases/isignedfilestorageadapter/) for building custom FileStorage adapters with support for creating signed download and upload urls.

## Implementing your custom IFileStorage class

In some cases, you may need to implement a custom [`FileStorage`](/api/file-storage/core/classes/filestorage/) class to optimize performance for your specific technology stack. You can then directly implement the [`IFileStorage`](/api/file-storage/contracts/type-aliases/ifilestorage/) contract, which combines [`IFileStorageBase`](/api/file-storage/contracts/type-aliases/ifilestoragebase/) (the flat key-based `IReadableFileStorage` and `IWritableFileStorage` operations) with [`IFileFactory`](/api/file-storage/contracts/type-aliases/ifilefactory/) for creating `IFile` handles. All of these contracts are exported from `eridu-tech/file-storage/contracts`.

## Further information

For further information refer to [`eridu-tech/file-storage`](/api/file-storage/core/) API docs.
