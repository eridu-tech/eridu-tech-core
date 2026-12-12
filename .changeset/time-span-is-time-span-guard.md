---
"eridu-tech": minor
---

Add the `isTimeSpan` guard for narrowing `ITimeSpan` values.

- `isTimeSpan(value)` returns `true` for a `TimeSpan` instance or any object that implements `ITimeSpan` with a `TO_MILLISECONDS` method, so values can be narrowed without an `instanceof` check.
- The guard lives in its own module and is exported from `eridu-tech/time-span`.
