---
"eridu-tech": minor
---

`Log` now requires an execution context, and log transports have been renamed to log adapters.

## Required execution context

- `LogSettings.executionContext` is no longer optional — pass the context that scopes `span`, `scopedMetadata`, and the group name. Use `AlsExecutionContextAdapter` in Node.js.
- The hidden no-op fallback is gone, so logging can no longer silently drop spans and scoped metadata because no context was supplied.

## Transport → adapter naming

- Subpaths and implementations renamed:
    - `eridu-tech/log/console-log-adapter` (was `console-log-transport`) — `ConsoleLogTransport` → `ConsoleLogAdapter`
    - `eridu-tech/log/loglayer-log-adapter` — `LogLayerLogTransport` → `LogLayerLogAdapter`
    - `eridu-tech/log/memory-log-adapter` — `MemoryLogTransport` → `MemoryLogAdapter`
    - `eridu-tech/log/no-op-log-adapter` — `NoOpLogTransport` → `NoOpLogAdapter`
    - `eridu-tech/log/otel-log-adapter` — `OtelLogTransport` → `OtelLogAdapter`
- `ILogTransport` → `ILogAdapter`
- `LogSettings.transport` → `LogSettings.adapter`
- `LogTransports` → `LogAdapters`
- `LogResolverSettings.transports` → `LogResolverSettings.adapters`
- `LogResolverSettings.defaultTransport` → `LogResolverSettings.defaultAdapter`
- `LogTransportTokens` → `LogAdapterTokens`
- Provider functions, settings, exports, and tokens renamed to the adapter convention, for example `consoleLogTransportProvider` → `consoleLogAdapterProvider`.

```ts
const log = new Log({
    adapter: new ConsoleLogAdapter(),
    executionContext: new ExecutionContext(new AlsExecutionContextAdapter()),
});

log.run(
    () => {
        log.info(["saved"]); // the entry carries the span and metadata below
    },
    { span: "repository.save", metadata: { userId: "1" } },
);
```
