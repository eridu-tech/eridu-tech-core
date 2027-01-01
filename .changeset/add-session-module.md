---
"eridu-tech": minor
---

Add the `session` module with session storage contracts, core services, a cache adapter, and middleware.

- `eridu-tech/session/contracts` exposes `ISession`, `ISessionAdapter`, `ISessionResolver`, `ISessionIdAccessor`, `ICurrentSession`, `SessionData`, `SessionEntry`, `sessionToken`, `SessionToken`, `SessionTokenSettings`, and session error classes.
- `eridu-tech/session` provides `Session`, `SessionResolver`, `sessionResolverProvider`, `currentSessionProvider`, `ProxyCurrentSession`, `ProxySessionResolver`, and the session id accessors.
- `currentSessionProvider` registers a `ProxyCurrentSession` that reads the session from the active request context, so services can resolve `ICurrentSession` from the container. Pass the same `currentSessionToken` that the session middleware uses.
- `sessionResolverProvider` accepts session adapter tokens and cache adapter tokens. A cache adapter is wrapped in a `CacheSessionAdapter`.
- `SessionSettings` accepts an optional `cipher`. When configured, the whole session object is encrypted before persistence and decrypted when loaded.
- `ISessionAdapter` supports storing either `SessionData` objects or string payloads.
- `eridu-tech/session/cache-session-adapter` provides `CacheSessionAdapter` and `cacheSessionProvider`, backed by any cache adapter.
- `eridu-tech/session/middlewares` provides `withSessionFactory`, which exposes the current session during a request and persists changes after the response.
- `eridu-tech/session/middlewares` provides `withCookieSessionFactory`, which stores the whole session in a cookie, optionally encrypting it with an `ICipher`.
- `eridu-tech/session/test-utilities` provides `sessionTestSuite` and `sessionAdapterTestSuite`.

```ts
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";
import { contextToken } from "eridu-tech/execution-context/contracts";
import { CookieSessionIdAccessor, SessionResolver } from "eridu-tech/session";
import { CacheSessionAdapter } from "eridu-tech/session/cache-session-adapter";
import { sessionToken } from "eridu-tech/session/contracts";
import { withSessionFactory } from "eridu-tech/session/middlewares";
import { TimeSpan } from "eridu-tech/time-span";

import type { ICurrentSession } from "eridu-tech/session/contracts";

const currentSession = contextToken<ICurrentSession>("currentSession");
const userId = sessionToken<string>("userId");
const visitCount = sessionToken<number>("visitCount");

const sessionResolver = new SessionResolver({
    adapters: {
        memory: new CacheSessionAdapter({
            adapter: new MemoryCacheAdapter(),
        }),
    },
    defaultAdapter: "memory",
});
sessionResolver.init();

const withSession = withSessionFactory({
    session: sessionResolver,
    currentSessionToken: currentSession,
});

router.use(
    withSession({
        sessionIdAccessor: new CookieSessionIdAccessor(),
        ttl: TimeSpan.fromMinutes(120),
    }),
);

router.endpoint({
    url: "/login",
    method: ["POST"],
    handler: async ({ req }) => {
        const session = req.context.getOrFail(currentSession);

        await session.regenerate();
        session.put(userId, "user-123");

        return HttpRes.text("ok");
    },
});

router.endpoint({
    url: "/profile",
    method: ["GET"],
    handler: ({ req }) => {
        const session = req.context.getOrFail(currentSession);

        session.when(session.exists(userId), (currentSession) => {
            currentSession.putIncrement(visitCount);
            return currentSession;
        });

        return HttpRes.json({
            id: session.id,
            userId: session.get(userId),
            visits: session.get(visitCount),
        });
    },
});
```

```ts
import { AesCipherAdapter } from "eridu-tech/cipher/aes-cipher-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { withCookieSessionFactory } from "eridu-tech/session/middlewares";

router.use(
    withCookieSessionFactory({
        cipher: new AesCipherAdapter({
            key: "0123456789abcdef0123456789abcdef",
        }),
        serde: new SuperJsonSerdeAdapter(),
        currentSessionToken: currentSession,
        cookieName: "session",
        ttl: TimeSpan.fromMinutes(120),
    }),
);
```
