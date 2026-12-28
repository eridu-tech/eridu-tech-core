---
"eridu-tech": minor
---

Add the `encryption` module with string and byte encryption contracts and cipher adapters.

- `eridu-tech/encryption/contracts` exposes `IEncrypter`, `IDecrypter`, `ICipher`, `UnableEncryptError`, `UnableDecryptError`, `CIPHER_ERRORS`, `AllCipherErrors` and `isCipherError`.
- `IEncrypter` and `IDecrypter` overload `encrypt` and `decrypt` for `string` and `Uint8Array` payloads.
- `eridu-tech/encryption/aes-cipher-adapter` provides `AesCipherAdapter`, an AES-256-CBC authenticated cipher powered by Web Crypto with base64 encoded JSON payloads suitable for cookies. Supports `string`, `base64:` prefixed and `Uint8Array` keys and exposes the key through `getKey()`.
- `eridu-tech/encryption/no-op-cipher-adapter` provides `NoOpCipherAdapter`, a pass-through cipher useful for tests or when encryption is intentionally disabled.
