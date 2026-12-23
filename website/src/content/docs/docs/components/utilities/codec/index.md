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

The library includes 4 additional contracts:

- `IEncoder` - Allows only for encoding.

- `IDecoder` - Allows only for decoding.

- `ICodec` - Allows for both encoding and decoding.

## Existing Codec:s

Currently the library only included `Base64CodecAdapter` class.

## Further information

For further information refer to [`eridu-tech/codec`](https://eridu-tech.github.io/eridu-tech-core/modules/Codec.html) API docs.
