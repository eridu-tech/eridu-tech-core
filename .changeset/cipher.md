---
"eridu-tech": minor
---

Add the `cypher` module with string and byte encryption contracts and cipher adapters.

- `eridu-tech/cypher/contracts` exposes `IEncrypter`, `IDecrypter`, `ICipher`, `ICipherSerializer`, `ICipherDeserializer`, `ICipherSerde`, `UnableEncryptError`, `UnableDecryptError`, `CIPHER_ERRORS`, `AllCipherErrors` and `isCipherError`.
- `IEncrypter` and `IDecrypter` overload `encrypt` and `decrypt` for `string` and `Uint8Array` payloads.
- `ICipherSerializer` serializes values to a `string` or `Uint8Array` asynchronously.
- `ICipherDeserializer` deserializes a `string` or `Uint8Array` back to a value asynchronously.
- `ICipherSerde` combines `ICipher`, `ICipherSerializer` and `ICipherDeserializer`, so encryption and serialization can be used together through one contract.
- `eridu-tech/cypher/aes-cipher-adapter` provides `AesCipherAdapter`, an AES-256-CBC authenticated cipher powered by Web Crypto with base64 encoded JSON payloads suitable for cookies. Supports `string`, `base64:` prefixed and `Uint8Array` keys and exposes the key through `getKey()`.
- `eridu-tech/cypher/no-op-cipher-adapter` provides `NoOpCipherAdapter`, a pass-through cipher useful for tests or when encryption is intentionally disabled.
