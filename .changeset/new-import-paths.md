---
"eridu-tech": minor
---

New module import paths are available.

- Utilities are now split into two entry points:
    - `eridu-tech/utilities` — implementation exports from `impl/core`
    - `eridu-tech/utilities/contracts` — contracts and types
- `eridu-tech/backoff-policies/contracts` is now exported.
- Codec adapters now use the `-adapter` suffix:
    - `eridu-tech/codec/base-64-codec-adapter` (was `eridu-tech/codec/base-64-codec`)
    - `eridu-tech/codec/base-64-url-codec-adapter` (was `eridu-tech/codec/base-64-url-codec`)
    - Classes renamed: `Base64Codec` to `Base64CodecAdapter`, `Base64UrlCodec` to `Base64UrlCodecAdapter`
