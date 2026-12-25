---
title: "Codec"
description: "The eridu-tech/codec component provides seamless way to encode/decode data."
sidebar:
    order: 8
tags:
    - "utilities"
seo:
    keywords:
        - "Utilities"
---

The `eridu-tech/codec` component provides seamless way to encode/decode data.

## Usage

```ts file=./samples/usage.ts

```

## Separating encoding and decoding

The following contracts are exported from `eridu-tech/codec/contracts`:

- [`IEncoder`](/api/codec/contracts/type-aliases/iencoder/) - Allows only for encoding.

- [`IDecoder`](/api/codec/contracts/type-aliases/idecoder/) - Allows only for decoding.

- [`ICodec`](/api/codec/contracts/type-aliases/icodec/) - Allows for both encoding and decoding.

> [!NOTE]
>
> See the linked API docs for the contract type signatures and method signatures.

## Existing Codec:s

The library includes two codec adapters:

- `Base64CodecAdapter` - Import from `eridu-tech/codec/base-64-codec-adapter` (used in the usage example above).
- `Base64UrlCodecAdapter` - Import from `eridu-tech/codec/base-64-url-codec-adapter`.

```ts file=./samples/base-64-url-codec.ts

```

## Further information

For further information refer to [`eridu-tech/codec`](/api/codec/contracts/) API docs.
