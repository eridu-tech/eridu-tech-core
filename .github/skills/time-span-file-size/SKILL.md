---
name: time-span-file-size
description: Signature conventions for TimeSpan and FileSize in public APIs. Use when adding or changing public methods or functions that accept or return durations or file sizes.
---

# TimeSpan and FileSize Signatures

- When a public method or function accepts a duration, reference the contract type `ITimeSpan` from the time-span contracts entry (`eridu-tech/time-span/contracts`), not the concrete `TimeSpan` class. This keeps the API interoperable with external duration implementations.
- When a public method or function accepts a file size, reference the contract type `IFileSize` from the file-size contracts entry (`eridu-tech/file-size/contracts`), not the concrete `FileSize` class.
- When a public method or function returns a time span, use the concrete `TimeSpan` class as the return type, not `ITimeSpan`, so callers receive the full concrete API.
- File-size return values follow the same pattern using the concrete `FileSize` class.
