---
"eridu-tech": minor
---

Add the `cipher` module with string and byte encryption contracts and cipher adapters.

- `eridu-tech/cipher/contracts` exposes `IEncrypter`, `IDecrypter`, `ICipher`, `ICipherSerializer`, `ICipherDeserializer`, `ICipherSerde`, `UnableEncryptError`, `UnableDecryptError`, `CIPHER_ERRORS`, `AllCipherErrors` and `isCipherError`.
- `IEncrypter` and `IDecrypter` overload `encrypt` and `decrypt` for `string` and `Uint8Array` payloads.
- `ICipherSerializer<TSerialized>` serializes values asynchronously to `TSerialized`, where `TSerialized` is `string` or `Uint8Array`.
- `ICipherDeserializer<TSerialized>` deserializes a `TSerialized` payload asynchronously.
- `ICipherSerde<TSerialized>` combines `ICipherSerializer` and `ICipherDeserializer` for use with encryption.
- `eridu-tech/cipher` provides `CipherSerde<TSerialized>`, which combines a cipher and a serde into an `ICipherSerde` that encrypts on `serialize` and decrypts on `deserialize`.
- `eridu-tech/cipher/aes-cipher-adapter` provides `AesCipherAdapter`, an AES-256-CBC authenticated cipher powered by Web Crypto with base64 encoded JSON payloads suitable for cookies. Supports `string`, `base64:` prefixed and `Uint8Array` keys and exposes the key through `getKey()`.
- `eridu-tech/cipher/no-op-cipher-adapter` provides `NoOpCipherAdapter`, a pass-through cipher useful for tests or when encryption is intentionally disabled.
