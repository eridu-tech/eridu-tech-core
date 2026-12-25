---
title: "FileSize"
description: "The eridu-tech/file-size component provides an easy way for defining, manipulating, and comparing file size. Furthermore, it is designed for easy integr..."
sidebar:
    order: 3
tags:
    - "utilities"
seo:
    keywords:
        - "Utilities"
---

The `eridu-tech/file-size` component provides an easy way for defining, manipulating, and comparing file size. Furthermore, it is designed for easy integration with external file-size libraries.

### Creating a FileSize

Creating `FileSize` from bytes:

```ts file=./samples/creating-from-bytes.ts

```

Creating `FileSize` from kilo bytes:

```ts file=./samples/creating-from-kilo-bytes.ts

```

Creating `FileSize` from mega bytes:

```ts file=./samples/creating-from-mega-bytes.ts

```

Creating `FileSize` from giga bytes:

```ts file=./samples/creating-from-giga-bytes.ts

```

Creating `FileSize` from tera bytes:

```ts file=./samples/creating-from-tera-bytes.ts

```

Creating `FileSize` from peta bytes:

```ts file=./samples/creating-from-peta-bytes.ts

```

Creating a `FileSize` from another `IFileSize` implementation with `FileSize.fromFileSize(fileSize)`:

```ts file=./samples/creating-from-file-size.ts

```

### Arithmetic

You can add to a `FileSize` with `addBytes`, `addKiloBytes`, `addMegaBytes`, `addGigaBytes`, `addTeraBytes`, `addPetaBytes`, or `addFileSize`:

```ts file=./samples/arithmetic-add.ts

```

You can subtract from a `FileSize` with `subtractBytes`, `subtractKiloBytes`, `subtractMegaBytes`, `subtractGigaBytes`, `subtractTeraBytes`, `subtractPetaBytes`, or `subtractFileSize`:

```ts file=./samples/arithmetic-subtract.ts

```

You can multiply and divide a `FileSize` with `multiply(factor)` and `divide(divisor)`:

```ts file=./samples/arithmetic-scale.ts

```

> [!NOTE]
>
> Every arithmetic method returns a new `FileSize`. `multiply` and `divide` round the result to whole bytes. Results are never negative: sizes that would go below zero are clamped to `0`, matching the constructor.

### Comparing FileSize:s

Equals:

```ts file=./samples/comparing-equal.ts

```

Greater than:

```ts file=./samples/comparing-gt.ts

```

Greater than or equals:

```ts file=./samples/comparing-gte.ts

```

Less than:

```ts file=./samples/comparing-lt.ts

```

Less than or equals:

```ts file=./samples/comparing-lte.ts

```

### Converting a FileSize

You can get amount of bytes contained in the `FileSize`:

```ts file=./samples/converting-to-bytes.ts

```

You can get amount of kilo bytes contained in the `FileSize`:

```ts file=./samples/converting-to-kilo-bytes.ts

```

You can get amount of giga bytes contained in the `FileSize`:

```ts file=./samples/converting-to-giga-bytes.ts

```

You can get amount of tera bytes contained in the `FileSize`:

```ts file=./samples/converting-to-tera-bytes.ts

```

You can get amount of peta bytes contained in the `FileSize`:

```ts file=./samples/converting-to-peta-bytes.ts

```

### Serialization and deserialization of FileSize

The `FileSize` class supports serialization and deserialization, allowing you to easily convert instances to and from serialized formats. However, registration is required first:

```ts file=./samples/serde-serialization.ts

```

## FileSize contract

The `IFileSize` contract provides a standardized way to express a file-size as bytes.

Key components like `FileStorage`, rely on this contract, ensuring they are not tightly coupled to a specific file-size implementation.

This decoupling is crucial for interoperability, allowing seamless integration with external file-size libraries.
To integrate a new library, its file-size objects must simply implement the `IFileSize` contract.

> [!NOTE]
>
> Note `FileSize` class implements `IFileSize` contract.

The `IFileSize` contract requires file-size objects to express their size in bytes through the `TO_BYTES` method.

> [!NOTE]
>
> See the [`IFileSize`](/api/file-size/contracts/type-aliases/ifilesize/) API docs for the contract type signature and method signature.

### Narrowing IFileSize with `isFileSize`

Use the `isFileSize` guard to narrow an unknown value to `IFileSize` without an `instanceof` check. It returns `true` for a `FileSize` instance or any object that implements `IFileSize` with a `TO_BYTES` method. The guard is exported from `eridu-tech/file-size`.

```ts file=./samples/type-guard-is-file-size.ts

```

## Further information

For further information refer to [`eridu-tech/file-size`](/api/file-size/core/) API docs.
