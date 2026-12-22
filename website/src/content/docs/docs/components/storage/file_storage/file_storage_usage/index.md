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
> Here is a complete list of settings for the [`FileStorage`](https://eridu-tech.github.io/eridu-tech-core/types/file-storage.FileStorage.html) class.

## FileStorage basics

### Creating a file object

```ts file=./samples/file-storage-create-file.ts

```

> [!NOTE]
>
> Note the file object represents a reference to a file and doesnt create the real underlying file.

### Flat key-based API

Next to the `IFile` handle API, `IFileStorage` exposes the same operations directly by key:

- **Read** — `getText`, `getTextOrFail`, `getBytes`, `getBytesOrFail`, `getArrayBuffer`, `getArrayBufferOrFail`, `getReadableStream`, `getReadableStreamOrFail`, `getMetadata`, `getMetadataOrFail`, `exists`, `missing`, `getPublicUrl` and `getSignedDownloadUrl(key, settings)`. The non-`OrFail` variants return `null` when the key is missing; the `OrFail` variants throw `KeyNotFoundFileError`.
- **Write** — `put(key, content)`, `putStream(key, stream)`, `copy(source, destination)`, `copyOrFail`, `move`, `moveOrFail`, `getSignedUploadUrl(key, settings)`, `clear` and `removeMany(keys)`.

Both APIs apply the same storage-level defaults and throw the same errors, so they behave identically:

```ts file=./samples/file-storage-flat-api.ts

```

> [!NOTE]
>
> `removeMany()` takes only keys. Pass `file.key` when you have an `IFile` value.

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

The `getMetadata` returns [FileMetadata](https://eridu-tech.github.io/eridu-tech-core/types/file-storage.FileMetadata.html) type.

## Patterns

### Additional methods

These variants are equivalent to the standard methods but throw an error if the file does not exist.

- `getTextOrFail`
- `getBytesOrFail`
- `getArrayBufferOrFail`
- `getReadableStreamOrFail`
- `getMetadataOrFail`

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

The library includes 3 additional contracts:

- [`IReadableFile`](https://eridu-tech.github.io/eridu-tech-core/types/file-storage.IReadableFile.html) - Allows only for reading a file.

- [`IFile`](https://eridu-tech.github.io/eridu-tech-core/types/file-storage.IFile.html) - Allows for both reading and manipulating the file.

- [`IFileFactory`](https://eridu-tech.github.io/eridu-tech-core/types/file-storage.IFileFactory.html) - Allows only for creation of file.

- [`IFileStorage`](https://eridu-tech.github.io/eridu-tech-core/types/file-storage.IFileStorage.html) - Allows for creation and removal of files.

## Further information

For further information refer to [`eridu-tech/file-storage`](https://eridu-tech.github.io/eridu-tech-core/modules/file-storage.html) API docs.
