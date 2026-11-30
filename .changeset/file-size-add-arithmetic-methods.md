---
"eridu-tech": minor
---

Add arithmetic helpers to `FileSize` so sizes can be combined without converting to bytes by hand.

- `FileSize.fromFileSize(fileSize)` creates a `FileSize` from any `IFileSize` implementation.
- `addBytes`, `addKiloBytes`, `addMegaBytes`, `addGigaBytes`, `addTeraBytes`, `addPetaBytes` and `addFileSize` increase the size and return a new `FileSize`.
- `subtractBytes`, `subtractKiloBytes`, `subtractMegaBytes`, `subtractGigaBytes`, `subtractTeraBytes`, `subtractPetaBytes` and `subtractFileSize` decrease the size and return a new `FileSize`.
- `multiply(factor)` and `divide(divisor)` scale the size and round the result to whole bytes.
- Results are never negative: sizes that would go below zero are clamped to `0`, matching the existing constructor behavior.

`FileSize` is exported from `eridu-tech/file-size`.
