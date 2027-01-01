---
"eridu-tech": minor
---

Add the `session` module with session storage contracts, core services, a cache adapter, and middleware.

- `eridu-tech/session/contracts` exposes `ISession`, `ISessionAdapter`, `ISessionResolver`, `ISessionIdAccessor`, `ICurrentSession`, `SessionData`, `SessionEntry`, `sessionToken`, `SessionToken`, `SessionTokenSettings`, and session error classes.
- `eridu-tech/session` provides `Session`, `SessionResolver`, `CurrentSession`, `ProxyCurrentSession`, `ProxySessionResolver`, and the session id accessors.
- `SessionSettings` accepts an optional `cipher`. When configured, the whole session object is encrypted before persistence and decrypted when loaded.
- `ISessionAdapter` supports storing either `SessionData` objects or string payloads.
- `eridu-tech/session/cache-session-adapter` provides `CacheSessionAdapter`, backed by any cache adapter.
- `eridu-tech/session/middlewares` provides `withSessionFactory`, which exposes the current session during a request and persists changes after the response.
- `eridu-tech/session/middlewares` provides `withCookieSessionFactory`, which stores the whole session in a cookie, optionally encrypting it with an `ICipher`.
- `eridu-tech/session/test-utilities` provides `sessionTestSuite` and `sessionAdapterTestSuite`.
