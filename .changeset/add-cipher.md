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

```ts
import { CipherSerde } from "eridu-tech/cipher";
import { AesCipherAdapter } from "eridu-tech/cipher/aes-cipher-adapter";
import { NoOpCipherAdapter } from "eridu-tech/cipher/no-op-cipher-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";

const aesCipher = new AesCipherAdapter({
    key: "0123456789abcdef0123456789abcdef",
});
const noOpCipher = new NoOpCipherAdapter();

const cipherSerde = new CipherSerde<string>({
    cipher: aesCipher,
    serde: new SuperJsonSerdeAdapter(),
});

const encrypted = await cipherSerde.serialize({ userId: "Ada" });
const value = await cipherSerde.deserialize<{ userId: string }>(encrypted);
```
