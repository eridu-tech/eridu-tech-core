---
title: "LazyFile"
description: "The eridu-tech/lazy-file component provides LazyBlob and LazyFile, lazy implementations of the platform Blob and File classes. Their content is read onl..."
sidebar:
    order: 10
tags:
    - "utilities"
seo:
    keywords:
        - "Utilities"
---

The `eridu-tech/lazy-file` component provides `LazyBlob` and `LazyFile`, lazy implementations of the platform `Blob` and `File` classes. Their content is read only when it is consumed, which makes them suitable for content that is produced asynchronously, streamed from another source, or too large to buffer up front.

Both classes extend the native classes, so they can be used anywhere a `Blob` or a `File` is expected, including `FormData`, request and response bodies, and `instanceof` checks.

## Creating a LazyBlob

`LazyBlob` accepts the same parts as the native `Blob` constructor, such as strings, other `Blob`s, `ArrayBuffer`s, and array buffer views:

```ts file=./samples/creating-from-strings.ts

```

```ts file=./samples/creating-from-blob-parts.ts

```

The second argument is the usual `BlobPropertyBag`:

```ts file=./samples/creating-with-options.ts

```

## Providing lazy content

Instead of a list of parts, both `LazyBlob` and `LazyFile` accept a lazy content object with `byteLength` and `stream` properties. `byteLength` is the total number of bytes the stream will yield, backing `size` and used by `slice()`. `stream` yields the bytes.

> [!NOTE]
>
> See the [`LazyFileContent`](/api/lazy-file/core/type-aliases/lazyfilecontent/) API docs for the content type signature and field types.

```ts file=./samples/lazy-content.ts

```

Nothing is read until the content is consumed through `bytes()`, `arrayBuffer()`, `text()`, `stream()`, or a slice of the blob/file. The lazy content shape is exported as `LazyFileContent`, and the accepted content union is exported as `LazyableFileContent`, both from `eridu-tech/lazy-file`.

> [!WARNING]
>
> The `stream` is iterated every time the content is read. Pass a re-iterable source, such as an object whose `[Symbol.asyncIterator]()` returns a new iterator, or create a fresh lazy content object for each read. Passing a generator instance directly makes the content single-read.

## Creating a LazyFile

`LazyFile` adds `name` and `lastModified` on top of the `Blob` API:

```ts file=./samples/creating-a-lazy-file.ts

```

It also accepts lazy content:

```ts file=./samples/creating-a-lazy-file-from-lazy-content.ts

```

## Reading content

`LazyBlob` and `LazyFile` expose the same reading members as the native classes, so `size`, `type`, `bytes()`, `arrayBuffer()`, `text()` and `stream()` work as expected. `LazyFile` adds `name` and `lastModified`.

> [!NOTE]
>
> See the [`LazyBlob`](/api/lazy-file/core/classes/lazyblob/) and [`LazyFile`](/api/lazy-file/core/classes/lazyfile/) API docs for the method and property signatures.

```ts file=./samples/reading-bytes.ts

```

```ts file=./samples/reading-stream.ts

```

## Slicing

`slice(start, end, contentType)` follows the [`Blob.slice()`](https://developer.mozilla.org/en-US/docs/Web/API/Blob/slice) rules: negative indexes count from the end, indexes are clamped to the content size, `end` is exclusive, and ranges where `start >= end` produce an empty blob. The returned blob reads its content lazily as well.

```ts file=./samples/slicing.ts

```

`LazyFile#slice()` returns a `LazyBlob`, just like `File#slice()` returns a `Blob`:

```ts file=./samples/slicing-a-lazy-file.ts

```

## Blob and File compatibility

The classes extend the platform classes, so `instanceof` keeps working:

```ts file=./samples/instanceof.ts

```

## Further information

For further information refer to [`eridu-tech/lazy-file`](/api/lazy-file/core/) API docs.
