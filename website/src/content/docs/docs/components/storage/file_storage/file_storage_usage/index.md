---
title: "FileStorage usage"
description: "The eridu-tech/file-storage component provides a way for managing files independent of underlying platform or storage."
sidebar:
    label: "Usage"
    order: 1
tags:
    - "filestorage"
    - "usage"
seo:
    keywords:
        - "FileStorage"
        - "Usage"
---

The `eridu-tech/file-storage` component provides a way for managing files independent of underlying platform or storage.

## Initial configuration

To begin using the `FileStorage` class, you'll need to create and configure an instance:

```ts file=./samples/file-storage-initial-config.ts

```

> [!NOTE]
>
> Here is a complete list of settings for the [`FileStorage`](/api/file-storage/type-aliases/filestoragesettingsbase/) class.

## FileStorage basics

### Creating a file object

```ts file=./samples/file-storage-create-file.ts

```

> [!NOTE]
>
> Note the file object represents a reference to a file and doesnt create the real underlying file.

### Flat key-based API

Next to the `IFile` handle API, `IFileStorage` exposes the same operations directly by key. `create(key)` still creates an `IFile` handle, while every other `IFileStorage` method takes a key:

- **Read** — `getText`, `getTextOrFail`, `getBytes`, `getBytesOrFail`, `getArrayBuffer`, `getArrayBufferOrFail`, `getReadableStream`, `getReadableStreamOrFail`, `getMetadata`, `getMetadataOrFail`, `exists`, `missing`, `getPublicUrl` and `getSignedDownloadUrl(key, settings?)`. The non-`OrFail` content and metadata variants return `null` when the key is missing; the `OrFail` variants throw `KeyNotFoundFileError`.
- **Write** — `put(key, content)`, `putStream(key, stream)`, `copy(source, destination)`, `copyOrFail`, `move`, `moveOrFail`, `getSignedUploadUrl(key, settings?)`, `clear` and `removeMany(files)`. `clear()` removes every file, and `removeMany()` accepts a single key or an array of keys (`OneOrMore<string>`).

`put`, `putStream` and the URL methods apply the same storage-level defaults as their `IFile` counterparts and throw the same `UnableTo*FileError` errors, so both APIs behave identically: writes default the content type to `application/octet-stream` and forward the configured content disposition, content encoding, cache control and content language.

```ts file=./samples/file-storage-flat-api.ts

```

> [!NOTE]
>
> `removeMany()` takes only keys. Pass `file.key` when you have an `IFile` value. `getSignedDownloadUrl` accepts `FileDownloadUrlSettings` and `getSignedUploadUrl` accepts `FileUploadUrlSettings`, both exported from `eridu-tech/file-storage/contracts`.

### Writing buffered files

You can put a file. It upserts, so an existing file is overwritten:

```ts file=./samples/file-storage-put.ts

```

> [!NOTE]
>
> Note you can pass the following types to the `put` method:
>
> - `Buffer`
> - `ArrayBuffer`
> - `SharedArrayBuffer`
> - `string`
> - `Uint8Array`
> - `Int8Array`
> - `Uint16Array`
> - `Int16Array`
> - `Uint32Array`
> - `Int32Array`
> - `BigUint64Array`
> - `BigInt64Array`
> - `Float32Array`
> - `Float64Array`
> - `DataView`
>
> But usually you would use `Uint8Array` because it represents data as bytes.

You can pass additional optional metadata information to the `put` method:

```ts file=./samples/file-storage-put-with-metadata.ts

```

### Writing streamed files

You can put a file stream. It upserts, so an existing file is overwritten:

```ts file=./samples/file-storage-put-stream.ts

```

> [!NOTE]
>
> Note you can pass the following types to the `putStream` method:
>
> - `AsyncIteralbe<Buffer>`
> - `AsyncIteralbe<ArrayBuffer>`
> - `AsyncIteralbe<SharedArrayBuffer>`
> - `AsyncIteralbe<string>`
> - `AsyncIteralbe<Uint8Array>`
> - `AsyncIteralbe<Int8Array>`
> - `AsyncIteralbe<Uint16Array>`
> - `AsyncIteralbe<Int16Array>`
> - `AsyncIteralbe<Uint32Array>`
> - `AsyncIteralbe<Int32Array>`
> - `AsyncIteralbe<BigUint64Array>`
> - `AsyncIteralbe<BigInt64Array>`
> - `AsyncIteralbe<Float32Array>`
> - `AsyncIteralbe<Float64Array>`
> - `AsyncIteralbe<DataView>`
>
> But usually you would use `AsyncIterable<Uint8Array>` because it represents stream as bytes.

You can pass additional optional metadata information to `putStream`:

```ts file=./samples/file-storage-put-stream-with-metadata.ts

```

You can also pass the file-size of the stream which used for optimizations by some adapters:

```ts file=./samples/file-storage-put-stream-with-file-size.ts

```

> [!NOTE]
>
> It is best practice to pass file-size whenever possible because of the optimizations.

### Retrieving files

The file can be read as utf8 text:

```ts file=./samples/file-storage-get-text.ts

```

The file can be read as `Uint8Array`:

```ts file=./samples/file-storage-get-bytes.ts

```

The file can be read as web `ArrayBuffer`:

```ts file=./samples/file-storage-get-array-buffer.ts

```

The file can be read as web stream:

```ts file=./samples/file-storage-get-readable-stream.ts

```

> [!NOTE]
>
> Note all this methods return null if the file doesnt exists.

### Checking file existence

You can check if the file exists:

```ts file=./samples/file-storage-exists.ts

```

You can check if the file doesnt exists:

```ts file=./samples/file-storage-missing.ts

```

### Removing files

You can remove a file:

```ts file=./samples/file-storage-remove.ts

```

You can remove multiple files:

```ts file=./samples/file-storage-remove-many.ts

```

### Retrieving file metadata

You can retrieve the file metadata. Null is returned if the file doesnt exists:

```ts file=./samples/file-storage-get-metadata.ts

```

The `getMetadata` returns [FileMetadata](/api/file-storage/contracts/type-aliases/filemetadata/) type.

## Patterns

### Additional methods

These variants are equivalent to the standard methods but throw an error if the file does not exist.

- `getTextOrFail`
- `getBytesOrFail`
- `getArrayBufferOrFail`
- `getReadableStreamOrFail`
- `getMetadataOrFail`

The same `OrFail` variants are available directly on `IFileStorage` and take a key.

### Copying files

You can copy a file. True is returned if the source exists, and the destination is overwritten:

```ts file=./samples/file-storage-copy.ts

```

Use `copyOrFail` method to perform the same operations as the `copy` method but it throws an error if the source file is missing.

### Moving files

You can move a file. True is returned if the source exists, and the destination is overwritten:

```ts file=./samples/file-storage-move.ts

```

Use `moveOrFail` method to perform the same operations as the `move` method but it throws an error if the source file is missing.

### Signed urls and public urls.

Create signed urls to allow clients to upload files directly to FileStorage.

Upload url methods:

- getSignedUploadUrl: Returns the signed upload url string.

```ts file=./samples/file-storage-get-signed-upload-url.ts

```

Create signed urls to allow clients to download files directly from FileStorage.

Download url methods:

- getSignedDownloadUrl: Returns the signed download url string, and throws an error if the file does not exist.

```ts file=./samples/file-storage-get-signed-download-url.ts

```

Use these methods to retrieve a permanent link to a file that is publicly accessible within your storage provider.

- `getPublicUrl`: Returns the public url as a string, and throws an error if the file does not exist or public access is not supported.

```ts file=./samples/file-storage-get-public-url.ts

```

### File instance variables

The `File` class exposes the key instance variable which is the filename:

```ts file=./samples/file-storage-instance-variables.ts

```

### Serialization and deserialization of file

File obejcts can be serialized, allowing them to be transmitted over the network to another server and later deserialized for reuse.

> [!NOTE]
>
> Note only file name will be saved when serialized and not it' content.
> Which makes it efficient to send file over the network.

In order to serialize or deserialize a file object you need pass an object that implements [`ISerderRegister`](/docs/components/foundation/serde/) contract like the [`Serde`](/docs/components/foundation/serde/) class to `FileStorage`.

Manually serializing and deserializing the file object:

```ts file=./samples/file-storage-manual-serialization.ts

```

> [!CAUTION]
>
> When serializing or deserializing a file, you must use the same `Serde` instances that were provided to the `FilStorage`. This is required because the `FilStorage` injects custom serialization logic for `IFile` instance into `Serde` instances.

> [!NOTE]
>
> Note you only need manuall serialization and deserialization when integrating with external libraries.

As long you pass the same `Serde` instances with all other components you dont need to serialize and deserialize the file object manually.

```ts file=./samples/file-storage-event-bus-serialization.ts

```

### Separating file creation from manipulation

The storage and file contracts are split into focused pieces, all exported from `eridu-tech/file-storage/contracts`:

- [`IReadableFile`](/api/file-storage/contracts/type-aliases/ireadablefile/) - Read-only view of a file handle, exposing its `key` and read methods.

- [`IWritableFile`](/api/file-storage/contracts/type-aliases/iwritablefile/) - Write-only view of a file handle, exposing `put`, `putStream`, `remove`, `copy`, `move` and `getSignedUploadUrl`.

- [`IFile`](/api/file-storage/contracts/type-aliases/ifile/) - Intersection of `IReadableFile` and `IWritableFile`, allowing both reading and manipulating the file.

- [`IFileFactory`](/api/file-storage/contracts/type-aliases/ifilefactory/) - Creates `IFile` handles with `create(key)`.

- [`IReadableFileStorage`](/api/file-storage/contracts/type-aliases/ireadablefilestorage/) - Key-based read methods on the storage itself.

- [`IWritableFileStorage`](/api/file-storage/contracts/type-aliases/iwritablefilestorage/) - Key-based write methods on the storage itself.

- [`IFileStorageBase`](/api/file-storage/contracts/type-aliases/ifilestoragebase/) - Intersection of `IReadableFileStorage` and `IWritableFileStorage`.

- [`IFileStorage`](/api/file-storage/contracts/type-aliases/ifilestorage/) - `IFileStorageBase & IFileFactory`, exposing both the flat key-based operations and `create(key)`.

`IFile` is a thin key-bound view over the flat `IFileStorageBase` implementation, so the handle and flat APIs cannot drift apart. Serde round-tripping through `FileSerdeTransformer` is unchanged.

## Further information

For further information refer to [`eridu-tech/file-storage`](/api/file-storage/) API docs.
