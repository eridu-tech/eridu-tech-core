---
title: "Secret"
description: 'The eridu-tech/secret component wraps sensitive values in an ISecret. Its string representation is always "[redacted]", while get() provides explicit ac...'
sidebar:
    order: 9
tags:
    - "utilities"
seo:
    keywords:
        - "Utilities"
        - "Secret"
---

The `eridu-tech/secret` component wraps sensitive values in an `ISecret`. Its
string representation is always `"[redacted]"`, while `get()` provides
explicit access to the wrapped value.

## Wrapping a value

```ts file=./samples/wrapping-secret.ts

```

> [!WARNING]
>
> Redaction applies to string conversion only. `get()` returns the original
> value, so handle it carefully. A secret is not encryption or an access-control
> boundary.

## Serialization

Register `SecretSerdeTransformer` with your serde instance before serializing
secrets:

```ts file=./samples/serde-serialization.ts

```

The transformer preserves the secret wrapper when deserializing. Its serialized
form contains the original value, so serialized output must also be treated as
sensitive; the transformer does not encrypt it.

## `ISecret` contract

`ISecret` wraps a value, with a redacted string representation and explicit access to the wrapped value.

> [!NOTE]
>
> See the [`ISecret`](/api/secret/contracts/type-aliases/isecret/) API docs for the contract type signature and method signatures.

## Further information

For further information, refer to
[`eridu-tech/secret`](/api/secret/core/)
API docs.
