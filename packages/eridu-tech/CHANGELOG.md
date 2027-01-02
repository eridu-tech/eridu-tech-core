# @daiso-tech/core

## 0.76.0

### Minor Changes

- 0c072b5: Add `removeByPrefix` to the lock, semaphore, shared-lock, rate-limiter and circuit-breaker adapter contracts, and `clear` to their factory contracts.

  - `ILockAdapter`, `ISemaphoreAdapter`, `ISharedLockAdapter`, `IRateLimiterAdapter` and `ICircuitBreakerAdapter` now require `removeByPrefix(prefix: string): Promise<void>`. It removes every entry whose key starts with the literal `prefix`; an empty prefix removes every entry.
  - `ILockFactory`, `ISemaphoreFactory`, `ISharedLockFactory`, `IRateLimiterFactory` and `ICircuitBreakerFactory` now require `clear(): Promise<void>`, which removes every entry managed by the factory's adapter.
  - Memory, MongoDB, Redis, Kysely, no-op and wrapper adapters implement `removeByPrefix`. Redis adapters reuse `removeRedisKeysByPrefix` and respect `useShardingKey`.
  - Factories, resolvers, proxy factories and the adapter error wrappers forward the new methods, and the prefix plugins apply their configured prefix to `removeByPrefix` calls.
  - The shared adapter and factory test suites were updated to cover the new methods.

- 5d8b62e: Add the `cipher` module with string and byte encryption contracts and cipher adapters.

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

- 4673353: Add HTTP file storage endpoints and a DI provider for storage adapters that cannot create signed upload or download URLs.

  - `fileStorageEndpoints` registers signed `PUT /upload/:payload` and `GET /download/:payload` routes, plus a public `GET /public/:key` route, under a configured prefix. Signed payloads are base64url encoded and verified with an HMAC signature.
  - `fileStorageEndpointsProvider` registers those endpoints on the configured router after container initialization. It accepts the router and file storage adapter as DI tokens, a prefix, and a signing secret.
  - `IFileUrlSigner` is exported from `eridu-tech/http-router/contracts` for custom signer implementations.

- fd35dbb: Add `runStream` to the generic pool so a stream can borrow a client for its whole lifetime.

  - `IGenericPoolBase.runStream(stream, client)` binds an `AsyncIterable` to an already acquired client and returns a `ReadableStream` of the same values. The client is released exactly once when the stream ends: after it is drained, when the consumer cancels or stops early, and when the iterable throws. The release is awaited after the wrapped stream has closed, so the client is never handed back midway through teardown.
  - `runStream` is synchronous and does not acquire a client, so the caller passes one obtained with `acquireOrFail`.
  - A stream that is never read does not release its client. Call `release` in your own `finally` block when you bind a stream and never consume it.
  - `QueuePool` releases the client through its stream lifecycle wrapper, and `NoOpPool` returns `ReadableStream.from(stream)`.
  - `runStream` is part of `IGenericPoolBase` exported from `eridu-tech/generic-pool/contracts`.

  ```ts
  const client = await pool.acquireOrFail();

  // The client is released once when the stream ends.
  const stream = pool.runStream(rows(client), client);

  for await (const row of stream) {
    console.log(row);
  }
  ```

- 8aa3579: Add the `eridu-tech/lazy-file` entry point with lazy `Blob` and `File` implementations.

  - `LazyBlob` and `LazyFile` extend the platform `Blob`/`File`, so `instanceof Blob` and `instanceof File` checks keep working.
  - Content can be provided as `BlobPart[]` or as an already-lazy `{ stream, byteLength }` source; it is read only when the blob/file is consumed.
  - The full `Blob`/`File` read API is implemented: `size`, `type`, `arrayBuffer()`, `bytes()`, `slice()`, `stream()` and `text()`, with `LazyFile` also exposing `name` and `lastModified`.
  - `slice()` follows the `Blob.slice()` `start`/`end` rules: negative indexes count from the end, indexes are clamped to the content size, and ranges where `start >= end` produce an empty blob.

  ```ts
  async function* chunks(): AsyncIterable<Uint8Array> {
    yield new TextEncoder().encode("Hello ");
    yield new TextEncoder().encode("world!");
  }

  const file = new LazyFile(
    { stream: chunks(), byteLength: 12 },
    "greeting.txt",
    {
      type: "text/plain",
    }
  );

  file instanceof File; // true
  file.size; // 12
  await file.text(); // "Hello world!" — the source is read only now
  ```

- b9ad045: Add `runStream` to the lock so a stream can run while the lock is held for its whole lifetime.

  - `ILock.runStream(stream)` wraps an `AsyncIterable` and returns a `ReadableStream` of its values. The lock is acquired before the first value and released exactly once when the stream ends: after it is drained, when the consumer cancels or stops early (`break`, `reader.cancel()` or `iterator.return()`), and when the iterable throws.
  - Nothing is acquired until the first value is requested, so building the stream does not lock anything yet.
  - A failed acquire throws before any value is yielded (`FailedAcquireLockError`, `UnableToAcquireLockError`), and no release is attempted because nothing was acquired.
  - The release is awaited, so the lock is never given back midway through teardown.
  - `Lock` and `ProxyLock` implement `runStream`, which is part of `ILock` exported from `eridu-tech/lock/contracts`.

  ```ts
  async function* rows(): AsyncIterable<string> {
    yield "first";
    yield "second";
  }

  // The lock is held until the stream is drained, cancelled, or throws.
  const stream = lock.runStream(rows());

  for await (const row of stream) {
    console.log(row);
  }
  ```

- 898bc14: Add the `ott` module with one-time token issuing, verification, and storage adapters.

  - `eridu-tech/ott/contracts` exposes `IOtt`, `IOttResolver`, `OttCreateSettings`, `OttVerifySettings`, `OttCreateResult`, `OTT_STATE`, the `IOttState` discriminated union (`IOttSuccessState`, `IOttMissingState`, `IOttExpiredState`, `IOttConsumedState`, `IOttMaxAttemptState` and `IOttMismatchState`), `IOttAdapter` with `IOttAdapterState`, `OttAdapterCreateSettings` and `OttAdapterVerifySettings`, `IOttCodeGenerator`, and the errors `OttVerifyMissingError`, `OttVerifyExpiredError`, `OttVerifyConsumedError`, `OttVerifyMaxAttemptError` and `OttVerifyMismatchError`.
  - `eridu-tech/ott` provides `Ott` with `create`, `verify`, `verifyOrFail` and `runOrFail`, `NbrCodeGenerator` which generates random numeric codes and hashes them with HMAC-SHA-256 using Web Crypto, and `AlphaNumericCodeGenerator` which generates random 10 character codes by default using uppercase and lowercase letters and digits without characters that look like digits and hashes them the same way, and `RandomCodeGenerator` which generates a random code from 256 random bytes by default using a cryptographically secure random number generator and hashes codes the same way.
  - `eridu-tech/ott` also provides `OttResolver`, which creates one `Ott` per named `IOttAdapter` during `init()`, selects an adapter with `use(adapterName?)` and a `defaultAdapter`, and delegates the ott methods to the default adapter. It is accompanied by `ProxyOttResolver` and `ottResolverProvider`, with the corresponding `OttSettingsBase`, `OttAdapters`, `OttResolverSettings`, `ProxyOttResolverSettings`, `OttAdapterTokens`, `OttResolverProviderSettings` and `OttResolverExports` types.
  - Only the code hash reaches storage. Codes are single use, expire after the configured TTL, and stop accepting matching codes once the failed attempt limit is reached.
  - `verify` returns a discriminated state for every outcome and `verifyOrFail` throws the matching error instead. `runOrFail` runs the callback only when the code is accepted.
  - `eridu-tech/ott/memory-ott-adapter`, `eridu-tech/ott/kysely-ott-adapter`, `eridu-tech/ott/mongodb-ott-adapter` and `eridu-tech/ott/redis-ott-adapter` provide `MemoryOttAdapter`, `KyselyOttAdapter`, `MongodbOttAdapter` and `RedisOttAdapter` with the `memoryOttProvider`, `kyselyOttProvider`, `mongodbOttProvider` and `redisOttProvider` DI providers. Each adapter checks the code, increments the attempts and marks the code as consumed in one atomic storage operation.
  - The memory and Kysely adapters implement `removeAllExpired` pruning, and the Kysely adapter creates an expiration index.
  - `eridu-tech/ott/test-utilities` exports `ottTestSuite`, `ottAdapterTestSuite` and `createOttAdapterCreateSettings`.

  ```ts
  import { Ott, NbrCodeGenerator } from "eridu-tech/ott";
  import { MemoryOttAdapter } from "eridu-tech/ott/memory-ott-adapter";

  const ott = new Ott({
    adapter: new MemoryOttAdapter(),
    codeGenerator: new NbrCodeGenerator({ secret: "shared-secret" }),
  });

  const { code } = await ott.create({
    recipient: "ada@example.com",
    purpose: "login",
  });

  await ott.runOrFail(
    {
      recipient: "ada@example.com",
      purpose: "login",
      code,
    },
    () => signIn("ada@example.com")
  );
  ```

- 37c4793: Add `ProxyHttpReq`, an `IHttpReq` proxy that resolves the underlying request through a callback.

  - `ProxyHttpReq` implements `IHttpReq` and forwards every property, method, and async iteration to the request returned by `get`, so the request is resolved on each access.
  - `ProxyHttpReqSettings` is `ProxyResolverSettings<IHttpReq>`; any resolver works, such as a container or an execution context.
  - Import it from `eridu-tech/http-router`.

  ```ts
  import { contextToken } from "eridu-tech/execution-context/contracts";
  import { ProxyHttpReq } from "eridu-tech/http-router";

  import type { IHttpReq } from "eridu-tech/http-router/contracts";

  // Stored in the request-scoped execution context, e.g. by a middleware.
  const HTTP_REQ = contextToken<IHttpReq>("HTTP_REQ");

  const req = new ProxyHttpReq({
    get: () => executionContext.getOrFail(HTTP_REQ),
  });

  // Resolved from the execution context on every access.
  console.log(req.method);
  ```

- f3a7b1d: Add `ProxyHttpRes`, an `IHttpRes` proxy that resolves the underlying response through a callback.

  - `ProxyHttpRes` implements `IHttpRes` and delegates to the response returned by `get`, so the response is resolved on each operation.
  - Setter methods return the proxy, keeping fluent chains resolved through `get`.
  - `ProxyHttpResSettings` is `ProxyResolverSettings<IHttpRes>`; any resolver works, such as a container or an execution context.
  - `httpResProvider` registers a `ProxyHttpRes` token that is bound to the response returned by the route chain in the execution context.
  - Import them from `eridu-tech/http-router`.

  ```ts
  import { httpResProvider } from "eridu-tech/http-router";

  const { httpRes } = container.registerProvider(
    httpResProvider({
      executionContext,
      httpRouter,
    })
  );
  ```

- d7df9be: Add generic `ProxySerde<TSerializedValue>`, an `IFlexibleSerde` that delegates to a serde resolved through a `get` callback.

  - `serialize()` and `deserialize()` delegate to the resolved serde on each call.
  - `registerCustom()` schedules transformer registration through `onAfterInit`, so registration runs when the container initializes. Registering after initialization throws `LateRegistrationDiError`.
  - Exported from `eridu-tech/serde` and `eridu-tech/serde/proxy-serde`.

  ```ts
  import { ProxySerde } from "eridu-tech/serde";

  const serde = new ProxySerde<string>({
    get: () => container.resolveOrFail(serdeToken),
    onAfterInit: (listener) => {
      container.onAfterInit({ serdeToken }, async () => {
        await listener();
      });
    },
  });
  ```

- eff3b8c: Add `runStream` to the execution context so an iterable can run inside a snapshot of the current context.

  - `IExecutionContext.runStream(iterable)` accepts an `Iterable<TValue>` or an `AsyncIterable<TValue>` and returns an iterable of the same kind. It does not consume the source: nothing is pulled until the returned iterable is iterated.
  - The context is snapshotted when `runStream` is called, not when iteration starts, so a stream created inside `run()` can still be iterated after the run has returned.
  - Each `next`, `return` and `throw` call on the wrapped iterator runs inside the captured snapshot, so the iterable's own code (for example a generator body) reads and writes that context. The consumer's `for…of`/`for await` body keeps its own context and is not switched to the snapshot.
  - Mutations made inside the stream apply to the snapshot and never leak into the surrounding context. A `run`, `bind` or nested `runStream` created inside the stream starts from the stream snapshot and leaves it unchanged.
  - Closing the iteration early (`break` or `iterator.return()`) and throwing into the iterator (`iterator.throw()`) run the iterable's `finally`/`catch` blocks inside the snapshot, so cleanup sees the same context.
  - `ExecutionContext` and `ProxyExecutionContext` implement `runStream`, and the overloads are part of `IExecutionContext` exported from `eridu-tech/execution-context/contracts`.

  ```ts
  const REQUEST_ID = contextToken<string>("REQUEST_ID");

  async function* rows(): AsyncIterable<string> {
    yield executionContext.getOr(REQUEST_ID, "none");
  }

  const stream = executionContext.run(() => {
    executionContext.put(REQUEST_ID, "r1");
    return executionContext.runStream(rows()); // the snapshot is taken here
  });

  for await (const requestId of stream) {
    console.log(requestId); // "r1"
  }
  ```

- e7c2ec7: Add `runStream` to the semaphore so a stream can run while holding a slot for its whole lifetime.

  - `ISemaphore.runStream(stream)` wraps an `AsyncIterable` and returns a `ReadableStream` of its values. A slot is acquired before the first value and released exactly once when the stream ends: after it is drained, when the consumer cancels or stops early (`break`, `reader.cancel()` or `iterator.return()`), and when the iterable throws.
  - Nothing is acquired until the first value is requested, so building the stream does not hold a slot yet.
  - A failed acquire throws before any value is yielded (`LimitReachedSemaphoreError`, `UnableToAcquireSemaphoreError`), and no release is attempted because nothing was acquired.
  - The release is awaited, so the slot is never given back midway through teardown.
  - `Semaphore` and `ProxySemaphore` implement `runStream`, which is part of `ISemaphore` exported from `eridu-tech/semaphore/contracts`.

  ```ts
  async function* rows(): AsyncIterable<string> {
    yield "first";
    yield "second";
  }

  // A slot is held until the stream is drained, cancelled, or throws.
  const stream = semaphore.runStream(rows());

  for await (const row of stream) {
    console.log(row);
  }
  ```

- 6f86906: Add the `session` module with session storage contracts, core services, a cache adapter, and middleware.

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
    })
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
    })
  );
  ```

- d72d6b9: Add stream helpers to the shared lock so a stream can run while holding a reader slot or the writer lock for its whole lifetime.

  - `ISharedLock.runReaderStream(stream)` wraps an `AsyncIterable` and returns a `ReadableStream` of its values. A reader slot is acquired before the first value and released exactly once when the stream ends: after it is drained, when the consumer cancels or stops early, and when the iterable throws.
  - `ISharedLock.runWriterStream(stream)` does the same for the writer lock.
  - Nothing is acquired until the first value is requested. A failed acquire throws before any value is yielded (`LimitReachedReaderSemaphoreError`, `FailedAcquireWriterLockError`, ...), and no release is attempted because nothing was acquired.
  - The release is awaited, so the reader slot or writer lock is never given back midway through teardown.
  - `SharedLock` and `ProxySharedLock` implement both members, which are part of `ISharedLock` exported from `eridu-tech/shared-lock/contracts`.

  ```ts
  async function* rows(): AsyncIterable<string> {
    yield "first";
    yield "second";
  }

  // A reader slot is held until the stream is drained, cancelled, or throws.
  const stream = sharedLock.runReaderStream(rows());

  for await (const row of stream) {
    console.log(row);
  }
  ```

- 1b200fd: Add `runStream` to the transaction context so an async iterable can be wrapped with a transaction.

  - `ITransactionRunner.runStream(iterable)` wraps an `AsyncIterable` with a transaction and returns a `ReadableStream` of its values. With `REQUIRED` propagation it reuses an active transaction, otherwise starts a new one when the stream is read.
  - A transaction started by the stream is committed when the stream completes and aborted when the stream fails.
  - `runStream(propagation, iterable)` accepts an explicit `TransactionPropagation` mode: `SUPPORTS` streams without a transaction, `MANDATORY` fails when none is active, and `NEVER` fails when one is active.
  - `TransactionContext` and `ProxyTransactionRunner` implement the overloads, which are part of `ITransactionRunner` exported from `eridu-tech/transaction-context/contracts`.

  ```ts
  async function* rows(): AsyncIterable<string> {
    yield "first";
    yield "second";
  }

  const stream = transactionContext.runStream({
    iterable: rows(),
    propagation: TRANSACTION_PROPAGATION.REQUIRED,
  });

  // The transaction commits when the stream completes and aborts when it fails.
  for await (const row of stream) {
    console.log(row);
  }
  ```

- 7d9d6f1: Add di container provider functions for all implementations.

  The following provider functions are available. Resolver providers and adapter providers are exported from their module entrypoints instead of dedicated subpaths.

  ### Cache

  - `kyselyCacheProvider` — `eridu-tech/cache/kysely-cache-adapter`
  - `memoryCacheProvider` — `eridu-tech/cache/memory-cache-adapter`
  - `mongodbCacheProvider` — `eridu-tech/cache/mongodb-cache-adapter`
  - `noOpCacheProvider` — `eridu-tech/cache/no-op-cache-adapter`
  - `redisCacheProvider` — `eridu-tech/cache/redis-cache-adapter`
  - `cacheResolverProvider` — `eridu-tech/cache`

  ### Circuit Breaker

  - `kyselyCircuitBreakerProvider` — `eridu-tech/circuit-breaker/kysely-circuit-breaker-adapter`
  - `memoryCircuitBreakerProvider` — `eridu-tech/circuit-breaker/memory-circuit-breaker-adapter`
  - `mongodbCircuitBreakerProvider` — `eridu-tech/circuit-breaker/mongodb-circuit-breaker-adapter`
  - `noOpCircuitBreakerProvider` — `eridu-tech/circuit-breaker/no-op-circuit-breaker-adapter`
  - `redisCircuitBreakerProvider` — `eridu-tech/circuit-breaker/redis-circuit-breaker-adapter`
  - `circuitBreakerFactoryResolverProvider` — `eridu-tech/circuit-breaker`

  ### Event Bus

  - `memoryEventBusProvider` — `eridu-tech/event-bus/memory-event-bus-adapter`
  - `mongodbEventBusProvider` — `eridu-tech/event-bus/mongodb-event-bus-adapter`
  - `noOpEventBusProvider` — `eridu-tech/event-bus/no-op-event-bus-adapter`
  - `postgresEventBusProvider` — `eridu-tech/event-bus/postgres-event-bus-adapter`
  - `redisEventBusProvider` — `eridu-tech/event-bus/redis-event-bus-adapter`
  - `eventBusResolverProvider` — `eridu-tech/event-bus`

  ### Execution Context

  - `executionContextProvider` — `eridu-tech/execution-context/execution-context-provider`

  ### File Storage

  - `fsFileStorageProvider` — `eridu-tech/file-storage/fs-file-storage-adapter`
  - `ftpFileStorageProvider` — `eridu-tech/file-storage/ftp-file-storage-adapter`
  - `memoryFileStorageProvider` — `eridu-tech/file-storage/memory-file-storage-adapter`
  - `noOpFileStorageProvider` — `eridu-tech/file-storage/no-op-file-storage-adapter`
  - `s3FileStorageProvider` — `eridu-tech/file-storage/s3-file-storage-adapter`
  - `sftpFileStorageProvider` — `eridu-tech/file-storage/sftp-file-storage-adapter`
  - `signedFileStorageProvider` — `eridu-tech/file-storage/signed-file-storage-adapter`
  - `webdavFileStorageProvider` — `eridu-tech/file-storage/webdav-file-storage-adapter`
  - `fileStorageResolverProvider` — `eridu-tech/file-storage`

  ### Http Router

  - `httpBundleProvider` — `eridu-tech/http-router`
  - `httpReqProvider` — `eridu-tech/http-router`
  - `httpRouterProvider` — `eridu-tech/http-router`

  ### Infra

  - `ftpProvider` — `eridu-tech/infra/ftp-provider`
  - `mongodbDbProvider` — `eridu-tech/infra/mongodb-db-provider`
  - `mongodbProvider` — `eridu-tech/infra/mongodb-provider`
  - `postgresClientProvider` — `eridu-tech/infra/postgres-client-provider`
  - `postgresKysleyProvider` — `eridu-tech/infra/postgres-kysley-provider`
  - `postgresPoolProvider` — `eridu-tech/infra/postgres-pool-provider`
  - `redisClusterProvider` — `eridu-tech/infra/redis-cluster-provider`
  - `redisProvider` — `eridu-tech/infra/redis-provider`
  - `s3Provider` — `eridu-tech/infra/s3-provider`
  - `sftpProvider` — `eridu-tech/infra/sftp-provider`
  - `sqliteKysleyProvider` — `eridu-tech/infra/sqlite-kysley-provider`
  - `sqliteProvider` — `eridu-tech/infra/sqlite-provider`
  - `webdavProvider` — `eridu-tech/infra/webdav-provider`

  ### Lock

  - `kyselyLockProvider` — `eridu-tech/lock/kysely-lock-adapter`
  - `memoryLockProvider` — `eridu-tech/lock/memory-lock-adapter`
  - `mongodbLockProvider` — `eridu-tech/lock/mongodb-lock-adapter`
  - `noOpLockProvider` — `eridu-tech/lock/no-op-lock-adapter`
  - `redisLockProvider` — `eridu-tech/lock/redis-lock-adapter`
  - `toLockProvider` — `eridu-tech/lock/to-lock-adapter`
  - `lockFactoryResolverProvider` — `eridu-tech/lock`

  ### Log

  - `logResolverProvider` — `eridu-tech/log`
  - `consoleLogTransportProvider` — `eridu-tech/log/console-log-transport`
  - `loglayerLogTransportProvider` — `eridu-tech/log/loglayer-log-transport`
  - `memoryLogTransportProvider` — `eridu-tech/log/memory-log-transport`
  - `noOpLogTransportProvider` — `eridu-tech/log/no-op-log-transport`
  - `otelLogTransportProvider` — `eridu-tech/log/otel-log-transport`

  ### Rate Limiter

  - `kyselyRateLimiterProvider` — `eridu-tech/rate-limiter/kysely-rate-limiter-adapter`
  - `memoryRateLimiterProvider` — `eridu-tech/rate-limiter/memory-rate-limiter-adapter`
  - `mongodbRateLimiterProvider` — `eridu-tech/rate-limiter/mongodb-rate-limiter-adapter`
  - `noOpRateLimiterProvider` — `eridu-tech/rate-limiter/no-op-rate-limiter-adapter`
  - `redisRateLimiterProvider` — `eridu-tech/rate-limiter/redis-rate-limiter-adapter`
  - `rateLimiterFactoryResolverProvider` — `eridu-tech/rate-limiter`

  ### Semaphore

  - `kyselySemaphoreProvider` — `eridu-tech/semaphore/kysely-semaphore-adapter`
  - `memorySemaphoreProvider` — `eridu-tech/semaphore/memory-semaphore-adapter`
  - `mongodbSemaphoreProvider` — `eridu-tech/semaphore/mongodb-semaphore-adapter`
  - `noOpSemaphoreProvider` — `eridu-tech/semaphore/no-op-semaphore-adapter`
  - `redisSemaphoreProvider` — `eridu-tech/semaphore/redis-semaphore-adapter`
  - `toSemaphoreProvider` — `eridu-tech/semaphore/to-semaphore-adapter`
  - `semaphoreFactoryResolverProvider` — `eridu-tech/semaphore`

  ### Serde

  - `noOpSerdeProvider` — `eridu-tech/serde/no-op-serde-adapter`
  - `superJsonSerdeProvider` — `eridu-tech/serde/super-json-serde-adapter`

  ### Shared Lock

  - `kyselySharedLockProvider` — `eridu-tech/shared-lock/kysely-shared-lock-adapter`
  - `memorySharedLockProvider` — `eridu-tech/shared-lock/memory-shared-lock-adapter`
  - `mongodbSharedLockProvider` — `eridu-tech/shared-lock/mongodb-shared-lock-adapter`
  - `noOpSharedLockProvider` — `eridu-tech/shared-lock/no-op-shared-lock-adapter`
  - `redisSharedLockProvider` — `eridu-tech/shared-lock/redis-shared-lock-adapter`
  - `sharedLockFactoryResolverProvider` — `eridu-tech/shared-lock`

  ### Transaction Context

  - `kyselyTransactionProvider` — `eridu-tech/transaction-context/kysely-transaction-adapter`
  - `mongodbTransactionBundleProvider` — `eridu-tech/transaction-context/mongodb-transaction-bundle-provider`
  - `mongodbTransactionProvider` — `eridu-tech/transaction-context/mongodb-transaction-adapter`
  - `noOpTransactionProvider` — `eridu-tech/transaction-context/no-op-transaction-adapter`
  - `postgresTransactionBundleProvider` — `eridu-tech/transaction-context/postgres-transaction-bundle-provider`
  - `sqliteTransactionBundleProvider` — `eridu-tech/transaction-context/sqlite-transaction-bundle-provider`
  - `transactionContextResolverProvider` — `eridu-tech/transaction-context`

- 4c9b682: Add configurable batch limits to Kysely adapter pruning.

  - Each Kysely adapter with `removeAllExpired()` accepts an optional `removeAllExpiredLimit` setting.
  - Each call removes up to the configured number of expired rows, defaulting to 500.

- 94dc22a: Add the Kysely circuit breaker adapter at `eridu-tech/circuit-breaker/kysely-circuit-breaker-adapter`.

  - `KyselyCircuitBreakerAdapter` stores the consecutive, count or sampling breaker state in a `circuitBreaker` table (`KyselyCircuitBreakerAdapterSettings` takes a transaction-aware `Kysely` instance and applies the configured `backoffPolicy` and `circuitBreakerPolicy`). Export `KyselyCircuitBreakerTables` from the same subpath to type the table.
  - The adapter implements `IAsyncInitizable` and `IAsyncDeinitizable`: call `init()` once to create the table, and `deInit()` to remove it.
  - Every operation is a single `insert ... on conflict ... returning` statement and never starts a transaction of its own; it joins the ambient transaction of the given `database`. The adapter has been tested with `sqlite` and `postgres`.

- 2a94839: Add `MemoryCircuitBreakerAdapter` at `eridu-tech/circuit-breaker/memory-circuit-breaker-adapter`.

  - `MemoryCircuitBreakerAdapter` owns its storage and applies the configured `CONSECUTIVE`, `COUNT` or `SAMPLING` policy. `MemoryCircuitBreakerAdapterSettings` only takes `backoffPolicy` and `circuitBreakerPolicy`, so no storage wiring is needed.
  - The adapter implements `IDeinitizable` (`deInit()`, which is synchronous).
  - State is process-local, so it is shared neither between processes nor across restarts.

- a971300: Add the MongoDB circuit breaker adapter at `eridu-tech/circuit-breaker/mongodb-circuit-breaker-adapter`.

  - `MongodbCircuitBreakerAdapter` stores the consecutive, count or sampling breaker state in a MongoDB collection (`MongodbCircuitBreakerAdapterSettings` takes a transaction-aware `database`, an optional `collectionName` and optional `collectionSettings`) and applies the configured `backoffPolicy` and `circuitBreakerPolicy`.
  - The adapter implements `IAsyncInitizable` and `IAsyncDeinitizable`: call `init()` once to create the unique `key` index, and `deInit()` to remove the collection.
  - Every operation is a single MongoDB call and never starts a transaction of its own; it joins the ambient transaction of the given `database`.

- 925d9ed: Consolidate the circuit breaker policy API in `eridu-tech/circuit-breaker/contracts` and remove the `eridu-tech/circuit-breaker/policies` module.

  - `BREAKER_POLICIES`, `ConsecutiveBreakerSettings`, `CountBreakerSettings`, `SamplingBreakerSettings`, their `*SettingsEnum` variants and `CircuitBreakerPolicySettingsEnum` now live in `eridu-tech/circuit-breaker/contracts`. Import them from there instead of `eridu-tech/circuit-breaker/policies`.
  - The public `ConsecutiveBreaker`, `CountBreaker` and `SamplingBreaker` policy classes, their `resolve*Settings` helpers, the `Serialized*` settings types, `ICircuitBreakerPolicy`, `CircuitBreakerTrackState`, `CircuitBreakerTrackSettings`, `CLOSED_TRANSITIONS`, `HALF_OPEN_TRANSITIONS`, `ClosedTransitions` and `HalfOpenTransitions` are no longer exported; the adapters apply the policy internally.
  - Per-policy metrics and state types are exported from `eridu-tech/circuit-breaker/contracts` as `ConsecutiveBreakerMetrics`, `CountBreakerMetrics`, `Sample`, `SamplingBreakerMetrics`, `ClosedState`, `HalfOpenState`, `OpenState`, `IsolatedState` and `AllCircuitBreakerState`. `CircuitBreakerClosedState` and `CircuitBreakerHalfOpenState` are renamed to `ClosedState` and `HalfOpenState`.
  - `ConsecutiveBreakerStateEnum`, `CountBreakerStateEnum`, `SamplingBreakerStateEnum` and `CircuitBreakerStateEnum` describe the stored policy state and are exported from `eridu-tech/circuit-breaker/contracts`.

- 59d8297: Remove the standalone circuit breaker storage adapters and the `ICircuitBreakerStorageAdapter` contract.

  - `ICircuitBreakerStorageAdapter` is gone from `eridu-tech/circuit-breaker/contracts`, and `circuitBreakerStorageAdapterTestSuite` is gone from `eridu-tech/circuit-breaker/test-utilities`. No public contract exposes the storage layer anymore.
  - `DatabaseCircuitBreakerAdapter` and `DatabaseCircuitBreakerAdapterSettings` are removed, together with the `eridu-tech/circuit-breaker/database-circuit-breaker-adapter` subpath. Use `MemoryCircuitBreakerAdapter`, `MongodbCircuitBreakerAdapter` or `KyselyCircuitBreakerAdapter` instead.
  - `MongodbCircuitBreakerStorageAdapter`, `KyselyCircuitBreakerStorageAdapter` (including its Postgres and SQLite backends), `MemoryCircuitBreakerStorageAdapter` and `NoOpCircuitBreakerStorageAdapter` and their settings types are removed, together with their package subpaths. There is no storage-adapter plug-in point left; every adapter owns its own persistence.

- fc83e01: Make the DI proxy classes container-agnostic and expose the moved proxies from the main component entrypoints.

  - Every proxy settings type now receives a `get` callback instead of `container` and `resolverToken`.
  - `get` is typed as `InvocableFn<[], TResolver>`, so only plain functions are accepted.
  - Added the reusable `ProxyResolverSettings<TResolver>`, `ProxyOnAfterInit<TResolver>`, and `ProxyOnAfterInitSettings<TResolver>` types to `eridu-tech/utilities`; the proxy settings types now build on them.
  - The lock, semaphore, and shared-lock proxies still accept the optional `defaultTtl` and `createLockId`/`createSlotId` settings.
  - The event-bus proxy now takes `get` and `onAfterInit` callbacks; register listeners before `container.init()`.
  - The proxy entrypoints moved from the `/di` subpaths to the main component entrypoints; see "Changed import paths" and "Changed classes" below.
  - `bindHttpFactory` and `bindHttpMiddlewareFactory` are now also re-exported from `eridu-tech/http-router`; the `eridu-tech/http-router/di` entrypoint still works and is now published from `_module.ts` (renamed from `di/_module-exports.ts`).
  - Updated the documentation samples to use the new `get` settings.

  ### Changed import paths

  - `eridu-tech/cache/di` → `eridu-tech/cache`
  - `eridu-tech/circuit-breaker/di` → `eridu-tech/circuit-breaker`
  - `eridu-tech/event-bus/di` → `eridu-tech/event-bus`
  - `eridu-tech/execution-context/di` → `eridu-tech/execution-context`
  - `eridu-tech/file-storage/di` → `eridu-tech/file-storage`
  - `eridu-tech/http-router/di` → `eridu-tech/http-router` (the proxy only; `eridu-tech/http-router/di` is kept for `bindHttpFactory` and `bindHttpMiddlewareFactory`, which are now also re-exported from `eridu-tech/http-router`)
  - `eridu-tech/lock/di` → `eridu-tech/lock`
  - `eridu-tech/log/di` → `eridu-tech/log`
  - `eridu-tech/rate-limiter/di` → `eridu-tech/rate-limiter`
  - `eridu-tech/semaphore/di` → `eridu-tech/semaphore`
  - `eridu-tech/shared-lock/di` → `eridu-tech/shared-lock`
  - `eridu-tech/transaction-context/di` → `eridu-tech/transaction-context`

  ### Changed classes

  All classes below moved from `eridu-tech/<component>/di` to `eridu-tech/<component>` and their settings types now accept `get` instead of `container` and `resolverToken`. Classes marked `@internal` are excluded because they are not part of the public API.

  - `eridu-tech/cache`: `ProxyCacheResolver`
  - `eridu-tech/circuit-breaker`: `ProxyCircuitBreakerFactoryResolver`
  - `eridu-tech/event-bus`: `ProxyEventBusResolver`
  - `eridu-tech/execution-context`: `ProxyExecutionContext`
  - `eridu-tech/file-storage`: `ProxyFileStorageResolver`
  - `eridu-tech/http-router`: `ProxyHttpRouter`
  - `eridu-tech/lock`: `ProxyLockFactoryResolver`
  - `eridu-tech/log`: `ProxyLogResolver`
  - `eridu-tech/rate-limiter`: `ProxyRateLimiterFactoryResolver`
  - `eridu-tech/semaphore`: `ProxySemaphoreFactoryResolver`
  - `eridu-tech/shared-lock`: `ProxySharedLockFactoryResolver`
  - `eridu-tech/transaction-context`: `ProxyTransactionContextResolver`

  ### `ProxyLockFactoryResolver` (lock proxy)

  Before:

  ```ts
  import { LockFactoryResolver } from "eridu-tech/lock";
  import { ProxyLockFactoryResolver } from "eridu-tech/lock/di";

  const lockFactory = new ProxyLockFactoryResolver({
    container,
    resolverToken: LockFactoryResolver,
  });
  ```

  After:

  ```ts
  import {
    LockFactoryResolver,
    ProxyLockFactoryResolver,
  } from "eridu-tech/lock";

  const lockFactory = new ProxyLockFactoryResolver({
    get: () => container.resolveOrFail(LockFactoryResolver),
  });
  ```

  ### `ProxyEventBusResolver`

  Before:

  ```ts
  import { ProxyEventBusResolver } from "eridu-tech/event-bus/di";

  const eventBus = new ProxyEventBusResolver({
    container,
    resolverToken,
  });
  ```

  After:

  ```ts
  import { ProxyEventBusResolver } from "eridu-tech/event-bus";

  const eventBus = new ProxyEventBusResolver({
    get: () => container.resolveOrFail(resolverToken),
    onAfterInit: (listener) => {
      container.onAfterInit({ resolver: resolverToken }, async () => {
        await listener();
      });
    },
  });
  ```

- c2eeac7: Give the DI lifecycle hooks stage-explicit names and let a registration enhance the instance it produces.

  - `ServiceHooks`: `onInit` is renamed to `onAfterInit` and `onDeInit` to `onBeforeDeInit`. Both still receive the resolved singleton instance.
  - `IContainerHooks`: the `onInit(deps, listener)` / `onInit(listener)` overloads become `onAfterInit(...)`, and the `onDeInit(...)` overloads become `onBeforeDeInit(...)`. Registering a container hook after `init()`, or inside `run()`, still throws `InvalidMethodCallDiError`.
  - `ServiceEnhancer` adds an optional `enhance` callback to factory (all lifetimes), value and alias registrations. It receives the instance the registration produces and returns the instance that replaces it.
  - `enhance` is synchronous and runs each time an instance is produced: once for a singleton, once per scope, and on every transient resolution. An alias enhances only its own resolution.
  - Hooks and injected dependencies see the enhanced instance.
  - The eager `Container` implements the renames and `enhance`; everything is exported from `eridu-tech/di/contracts`.

  ## Before and after

  **Before**

  ```ts
  container.registerFactory({
    token: Cache,
    factory: () => new MemoryCacheAdapter(),
    deps: {},
    lifetime: LIFETIME.SINGLETON,
    onInit: (cache) => cache.warmUp(),
    onDeInit: (cache) => cache.clear(),
  });

  const cache = withPlugin(
    container.resolveOrFail(Cache),
    withCachePrefix("app:")
  );
  ```

  **After**

  ```ts
  container.registerFactory({
    token: Cache,
    factory: () => new MemoryCacheAdapter(),
    deps: {},
    lifetime: LIFETIME.SINGLETON,
    onAfterInit: (cache) => cache.warmUp(),
    onBeforeDeInit: (cache) => cache.clear(),
    // Applied by the container; consumers get the enhanced instance
    enhance: withPlugin<ICacheAdapter>(withCachePrefix("app:")),
  });
  ```

  ## Enhancing a registration

  `enhance` receives the instance the registration produces and returns the instance that replaces it. The curried `withPlugin(plugins)` fits that shape, so it can be passed directly, as in the factory registration above, and it works the same on value and alias registrations:

  ```ts
  container.registerValue({
    token: CONFIG,
    value: rawConfig,
    enhance: withPlugin(withConfigDefaults()),
  });
  ```

  If the service is a function, use the curried `use(middlewares)` instead. It returns the same `(instance) => instance` shape:

  ```ts
  container.registerFactory({
    token: LOAD_USER,
    factory: () => {
      return (id: string) => {
        return userRepository.find(id);
      };
    },
    deps: { userRepository: UserRepository },
    lifetime: LIFETIME.SINGLETON,
    enhance: use(withLogging),
  });
  ```

  Both `withPlugin` and `use` accept one plugin or middleware, or an array of them.

- d13e078: Replace the event-map event bus API with typed event tokens and inline token schema validation.

  ### Contracts (`eridu-tech/event-bus/contracts`)

  - Add `EventToken<TEvent>`, `EventTokenSettings<TEvent>` and the `eventToken(eventName, settings?)` helper, along with `ToEventTokenDeps`, `Events`, and `InferEvents`.
  - `IEventListenable` and `IEventDispatcher` now operate on event tokens:
    - `addListener`, `removeListener`, and `subscribe` accept either a single `EventToken` or an event-name-to-token map.
    - `listenOnce`, `asPromise`, `subscribeOnce`, and `dispatch` accept an `EventToken`.
    - Map listeners receive `InferEvents<TEvents>` (each payload tagged with its map key as `type`); single-token listeners receive the raw event payload.
  - `IEventBus` is now the non-generic intersection of `IEventListenable` and `IEventDispatcher`.
  - `IEventBusResolver<TAdapters>` now picks `addListener` from `IEventListenable` and returns an `IEventDispatcher` from `use()`.
  - Token schemas (`EventToken.schema`) validate event data on `dispatch` and before listener callbacks.
  - **Breaking change:** remove the event-map API types (`BaseEventMap`, `EventMapSchema`, `EventBusSchemaSettings`, `EventWithType`, `InferEvent`, `IEventBusBase`, `IEventBusSchema`, `IEventBusResolverSchema`) and the `withSchema()` methods from `IEventBus` and `IEventBusResolver`.

  ### Derivables

  - `EventBus` now implements the token-based `IEventBus`, validates `token.schema`, and tags map-listener payloads with their map key as `type`. Remove `withSchema()`, `defineEventMapSchema()`, and the internal `withEventBusSchema` plugin.
  - `EventBusResolver<TAdapters>` and `ProxyEventBusResolver<TAdapters>` support single-token and token-map `addListener`, return an `IEventDispatcher` from `use()`, and remove the event-map generic and `withSchema()`.
  - `ProxyEventDispatcher` dispatches with an `EventToken`.
  - Add an internal `isEventToken` guard shared by the event bus and resolvers.

  ### Middlewares

  - `withDispatchBeforeFactory`, `withDispatchAfterFactory`, and `withDispatchOnErrorFactory` settings now take `token: EventToken<TEvent>` instead of an event-map generic plus `type: eventName`.
  - Middleware `payload` callbacks return `TEvent | null`; returning `null` skips dispatch.
  - `use()` continues to select a specific adapter, and dispatch calls pass the event token directly.

  ### Adapters

  - `MemoryEventBusAdapter`, `RedisEventBusAdapter`, `PostgresEventBusAdapter`, and `MongodbEventBusAdapter` accept an optional `executionContext` and carry serializable execution-context entries from `dispatch` to listener callbacks.
  - The context is serialized at dispatch time and restored before the listener runs, so propagation also works across servers through Redis, PostgreSQL, or MongoDB, provided both sides register the serializable context tokens with their serde (for example via `makeSerializableFactory`).

  ## Usage examples

  ### EventBus: single event listener

  Before:

  ```ts
  import { EventBus } from "eridu-tech/event-bus";

  type EventMap = {
    "user.created": { userId: string };
  };

  const eventBus = new EventBus<EventMap>({ adapter });

  await eventBus.addListener("user.created", (event) => {
    console.log(event.userId);
  });
  ```

  After:

  ```ts
  import { EventBus } from "eridu-tech/event-bus";
  import { eventToken } from "eridu-tech/event-bus/contracts";

  const userCreated = eventToken<{ userId: string }>("user.created");
  const eventBus = new EventBus({ adapter });

  await eventBus.addListener(userCreated, (event) => {
    console.log(event.userId);
  });
  ```

  ### EventBus: multiple event listeners

  Before:

  ```ts
  import { EventBus } from "eridu-tech/event-bus";

  type EventMap = {
    "user.created": { userId: string };
    "user.deleted": { userId: string };
  };

  const eventBus = new EventBus<EventMap>({ adapter });

  await eventBus.addListener(["user.created", "user.deleted"], (event) => {
    if (event.type === "user.created") {
      console.log(event.userId);
    }
  });
  ```

  After:

  ```ts
  import { EventBus } from "eridu-tech/event-bus";
  import { eventToken } from "eridu-tech/event-bus/contracts";

  const userCreated = eventToken<{ userId: string }>("user.created");
  const userDeleted = eventToken<{ userId: string }>("user.deleted");
  const eventBus = new EventBus({ adapter });

  await eventBus.addListener(
    {
      userCreated,
      userDeleted,
    },
    (event) => {
      if (event.type === "userCreated") {
        console.log(event.userId);
      }
    }
  );
  ```

  ### `withDispatchAfterFactory`

  Before:

  ```ts
  import { EventBusResolver } from "eridu-tech/event-bus";
  import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
  import { withDispatchAfterFactory } from "eridu-tech/event-bus/middlewares";
  import { use } from "eridu-tech/middleware";

  type EventMap = {
    "user.created": { userId: string; name: string };
  };

  const eventBusResolver = new EventBusResolver<"memory", EventMap>({
    adapters: { memory: new MemoryEventBusAdapter() },
    defaultAdapter: "memory",
  });
  const withDispatchAfter = withDispatchAfterFactory(eventBusResolver);

  const wrappedCreateUser = use(
    createUser,
    withDispatchAfter({
      type: "user.created",
      payload: ({ args, returnValue }) => ({
        userId: args[0],
        name: returnValue,
      }),
    })
  );
  ```

  After:

  ```ts
  import { EventBusResolver } from "eridu-tech/event-bus";
  import { eventToken } from "eridu-tech/event-bus/contracts";
  import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
  import { withDispatchAfterFactory } from "eridu-tech/event-bus/middlewares";
  import { use } from "eridu-tech/middleware";

  const userCreated = eventToken<{ userId: string; name: string }>(
    "user.created"
  );
  const eventBusResolver = new EventBusResolver({
    adapters: { memory: new MemoryEventBusAdapter() },
    defaultAdapter: "memory",
  });
  const withDispatchAfter = withDispatchAfterFactory(eventBusResolver);

  const wrappedCreateUser = use(
    createUser,
    withDispatchAfter({
      token: userCreated,
      payload: ({ args, returnValue }) => ({
        userId: args[0],
        name: returnValue,
      }),
    })
  );
  ```

- a6d9e11: Add the `IWritableContext` contract and `ContextToken` schema validation to `eridu-tech/execution-context/contracts`.

  - `IWritableContext` exposes the write side of the execution context: `add`, `put`, `update`, `remove`, the numeric increment/decrement helpers, the array push helpers, and `when()`. Every method returns `IContext`, so calls stay chainable.
  - `IContext` is now `IReadableContext & IWritableContext`. Its runtime shape is unchanged, and the read-only `IReadableContext` view can still be passed to code that must not mutate the context.
  - `contextToken(id, settings?)` now accepts `ContextTokenSettings<TType>` with an optional Standard Schema (`schema`), stored as `ContextToken.schema`. When a token has a schema, the context validates values written through `add`, `put`, `update`, and their increment/decrement/push variants, as well as values read through `get`, `getOr`, and `getOrFail`, throwing `ValidationError` when validation fails.
  - `ContextToken.id` has been renamed to `ContextToken.contextKey`, `ContextToken._type` is now optional, and `tokenToString` has been removed.
  - Add `makeSerializableFactory(serdes)` to `eridu-tech/execution-context`. It registers a context-token transformer with one or more serdes and returns a function that produces serializable copies of context tokens. Tokens created through it round-trip through the registered serde(s) by their `contextKey` label, so they can be serialized and restored across boundaries (for example, an event bus adapter carrying execution context across servers).

  ```ts
  import { makeSerializableFactory } from "eridu-tech/execution-context";
  import { contextToken } from "eridu-tech/execution-context/contracts";
  import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";

  const serde = new SuperJsonSerdeAdapter();
  const makeSerializable = makeSerializableFactory(serde);
  const requestId = makeSerializable(contextToken<string>("REQUEST_ID"));
  ```

- 17feaae: Add arithmetic helpers to `FileSize` so sizes can be combined without converting to bytes by hand.

  - `FileSize.fromFileSize(fileSize)` creates a `FileSize` from any `IFileSize` implementation.
  - `addBytes`, `addKiloBytes`, `addMegaBytes`, `addGigaBytes`, `addTeraBytes`, `addPetaBytes` and `addFileSize` increase the size and return a new `FileSize`.
  - `subtractBytes`, `subtractKiloBytes`, `subtractMegaBytes`, `subtractGigaBytes`, `subtractTeraBytes`, `subtractPetaBytes` and `subtractFileSize` decrease the size and return a new `FileSize`.
  - `multiply(factor)` and `divide(divisor)` scale the size and round the result to whole bytes.
  - Results are never negative: sizes that would go below zero are clamped to `0`, matching the existing constructor behavior.

  `FileSize` is exported from `eridu-tech/file-size`.

- 727ff59: Add the `isFileSize` guard for narrowing `IFileSize` values.

  - `isFileSize(value)` returns `true` for a `FileSize` instance or any object that implements `IFileSize` with a `TO_BYTES` method, so values can be narrowed without an `instanceof` check.
  - The guard lives in its own module and is exported from `eridu-tech/file-size`.

- c92b54c: Give `IFileStorage` a flat, key-based API next to the `IFile` handle API.

  - The contract is split into `IReadableFileStorage`, `IWritableFileStorage`, `IFileStorageBase` (`IReadableFileStorage & IWritableFileStorage`) and `IFileStorage` (`IFileStorageBase & IFileFactory`). `create(key)` is unchanged.
  - Read methods take a key: `getText`, `getTextOrFail`, `getBytes`, `getBytesOrFail`, `getArrayBuffer`, `getArrayBufferOrFail`, `getReadableStream`, `getReadableStreamOrFail`, `getMetadata`, `getMetadataOrFail`, `exists`, `missing`, `getPublicUrl` and `getSignedDownloadUrl(key, settings?)`. The non-`OrFail` variants return `null` when the key is missing; the `OrFail` ones throw `KeyNotFoundFileError`.
  - Write methods take a key: `put(key, content)`, `putStream(key, stream)`, `copy(source, destination)`, `copyOrFail`, `move`, `moveOrFail`, `getSignedUploadUrl(key, settings?)`, `clear` and `removeMany`.
  - `put`, `putStream` and the URL methods apply the same storage-level defaults (`application/octet-stream` content type, plus the configured content disposition, encoding, cache control and content language) and throw the same `UnableTo*FileError` errors as the `IFile` methods, so both APIs behave identically.
  - `IFile` is now a thin key-bound view over the flat implementation, so the handle and flat APIs cannot drift apart. Serde round-tripping through `FileSerdeTransformer` is unchanged.

  Breaking changes:

  - `removeMany(files)` now takes `OneOrMore<string>` (keys only) and no longer accepts `IFile` values. Pass `file.key` instead.
  - `FileDownloadUrlOptions` is renamed to `FileDownloadUrlSettings` and `FileUploadUrlOptions` to `FileUploadUrlSettings`.
  - `IFile` is split into `IReadableFile` + `IWritableFile`, with `IFile` remaining their intersection. `IFile` members are unchanged.

  The new storage contracts are exported from `eridu-tech/file-storage/contracts`.

  ## Before and after

  ```ts
  // Before
  const file = fileStorage.create("avatar.png");
  await file.put({ data });
  const bytes = await file.getBytes();
  await fileStorage.removeMany([file, otherFile]);

  // After
  await fileStorage.put("avatar.png", { data });
  const bytes = await fileStorage.getBytes("avatar.png");
  await fileStorage.removeMany(["avatar.png", otherFile.key]);
  ```

- fd35dbb: `FtpFactory.destroy` now waits for the client connection to close.

  - `destroy(client)` returns `Promise<void>` and resolves only after the FTP control socket has emitted `close`, so a destroyed client is fully shut down before the pool frees the resource slot and creates or hands out another one.
  - `Client.close()` from `basic-ftp` is synchronous and only starts the teardown, so the previous `void` implementation released the slot while the socket was still closing.
  - `IResourceFactory.destroy` already accepts `Promisable<void>`, so the resource factory contract is unchanged. Only direct callers of `FtpFactory.destroy` are affected: they must `await` the returned promise if they relied on the connection being gone afterwards.

- a090fe5: Rework the `http-router` contracts: handler arguments, response helpers, and file uploads.

  **Handlers, middleware, and the request**

  - `HttpHandlerArgs` now carries only `{ req }`. Handlers no longer receive `res`, the shared execution `context`, or per-request response helpers, and the `HttpHandlerIncomingArgs`, `HttpHandlerOutgoingArgs`, and `IHttpResHelpers` types are removed.
  - The request-scoped execution context is exposed as `IHttpReq.context`, so handlers and middleware share request values through `req.context` instead of a separate `context` argument.

  ```ts
  // Before — the handler received the response builder, the helpers, and a
  // separate execution context.
  router.endpoint({
    url: "/users/:id",
    method: ["GET"],
    handler: ({ req, context, json }) => {
      const user = context.getOrFail(USER);
      return json({ user, params: req.params() });
    },
  });

  // After — the request carries the context and the helpers live on `HttpRes`.
  router.endpoint({
    url: "/users/:id",
    method: ["GET"],
    handler: ({ req }) => {
      const user = req.context.getOrFail(USER);
      return HttpRes.json({ user, params: req.params() });
    },
  });
  ```

  - Schema validation methods (`cookies`, `json`, `params`, `searchParams`, `headers`, `fields`) throw the `ValidationError` raised by the schema instead of an `HttpError`. `HttpRouter` converts the `ValidationError` into a 400 `HttpError` response at the boundary, so clients still receive a 400 while handlers, middleware, and tests can catch `ValidationError` directly.

  ```ts
  // Before — the body reader wrapped the failure in an HttpError.
  try {
    await req.json(createUserSchema);
  } catch (error) {
    error instanceof HttpError; // true
  }

  // After — the schema's own ValidationError is thrown; the router still answers 400.
  try {
    await req.json(createUserSchema);
  } catch (error) {
    error instanceof ValidationError; // true
  }
  ```

  - `HttpReq` body readers (`text()`, `json()`, `arrayBuffer()`, `bytes()`, `blob()`, `files()`, `fields`) memoize their result locally, so calling any of them more than once no longer throws a body-already-used error. Repeated calls resolve with the same value (and the same `Blob`/`ArrayBuffer`/`Uint8Array` instance where applicable).

  ```ts
  // Before — the second call threw because the body was already consumed.
  await req.text();
  await req.text(); // throws "body already used"

  // After — both calls resolve with the same value.
  const first = await req.text();
  const again = await req.text(); // same string
  ```

  - `IWinterTcMiddlewareObject` is now an invocable object (`IInvocableObject`) instead of a function type alias, matching what `use()` already supports at runtime through `callInvocable`.

  ```ts
  // Before — the type only accepted a plain function.
  const timing: IWinterTcMiddlewareObject = async (request, next) => {
    return next(request);
  };

  // After — a function or an invocable object is accepted.
  const timing: IWinterTcMiddlewareObject = {
    invoke: async (request, next) => {
      return next(request);
    },
  };
  ```

  **Route groups**

  - `IHttpRouterBase.group` no longer hands the callback a sub-router: both overloads now take an `Invocable<[], void>` — register routes through the same router instance — and the `HttpRouteGroup`, `HttpRouteGroupFn`, and `IHttpRouteGroupObject` types are removed.
  - The group prefix and the inherited middlewares are carried in the execution context while the callback runs, so nesting accumulates prefixes, middleware added inside a group stays inside it, and the scope is restored once the callback returns.
  - `HttpRouterSettings.executionContext` is now required: it is the context that carries that group state, so the router can no longer fall back to an implicit one.

  ```ts
  // Before — the callback received a sub-router to register routes on.
  router.group("/admin", (admin) => {
    admin.use(requireAdmin);
    admin.endpoint({
      url: "/panel",
      method: ["GET"],
      handler: () => HttpRes.text("panel"),
    });
  });

  // After — the callback registers on the same router, and the group state
  // comes from the execution context.
  const router = new HttpRouter({
    router: defaultHttpRouterAdapter(),
    executionContext: new ExecutionContext(new AlsExecutionContextAdapter()),
  });

  router.group("/admin", () => {
    router.use(requireAdmin); // only applies inside /admin
    router.endpoint({
      url: "/panel",
      method: ["GET"],
      handler: () => HttpRes.text("panel"),
    });

    router.group("/reports", () => {
      router.endpoint({
        url: "/daily",
        method: ["GET"],
        handler: () => HttpRes.text("daily"), // GET /admin/reports/daily
      });
    });
  });
  ```

  **Responses**

  - Response building moves from the injected helpers and the standalone `httpResHelpers` object to static methods on `HttpRes`: `HttpRes.create()`, `HttpRes.fromWebRes(response)`, `HttpRes.text(content)`, `HttpRes.html(content)`, `HttpRes.json(content, schema?)`, `HttpRes.notFound()`, `HttpRes.redirect(url)`, and `HttpRes.permanentRedirect(url)`. The constructor is now private, so use `HttpRes.create()` (or one of the helpers) instead of `new HttpRes()`.
  - `HttpRes.json` keeps accepting an optional Standard Schema and validates the content before serialization.

  ```ts
  // Before — the response was built through the per-request helpers.
  router.endpoint({
    url: "/users",
    method: ["GET"],
    handler: ({ json, notFound }) =>
      users.length === 0 ? notFound() : json(users),
  });

  // After — the same helpers are static methods on `HttpRes`.
  router.endpoint({
    url: "/users",
    method: ["GET"],
    handler: () =>
      users.length === 0 ? HttpRes.notFound() : HttpRes.json(users),
  });

  // Schemas, redirects, and a manually built response.
  HttpRes.json(users, listUsersSchema); // validated before serialization
  HttpRes.permanentRedirect("/users");
  HttpRes.create().setStatus(418).setHeader("X-Teapot", "yes");
  ```

  - `HttpRes` cookie helpers (`putCookie`, `removeCookie`, `withoutCookies`) mutate the response headers in place, so replacing or removing an existing cookie takes effect while unrelated cookies and headers are preserved.

  ```ts
  // Before — the helpers rebuilt the header map, which merged the Set-Cookie
  // values, so replacing or removing one cookie also changed the others.
  const res = HttpRes.create();
  res.putCookie("session", "abc123");
  res.putCookie("theme", "dark");
  res.removeCookie("session"); // the "theme" cookie could disappear with it

  // After — only the targeted cookie is touched.
  const res = HttpRes.create();
  res.putCookie("session", "abc123", { httpOnly: true });
  res.putCookie("theme", "dark");
  res.putCookie("session", "def456"); // replaces only "session"
  res.removeCookie("theme"); // removes only "theme"
  ```

  **File uploads**

  - `IHttpReq.files()` now returns `IHttpReqFiles` — replacing the removed `HttpReqFiles` record type — an iterable of `[field, collection]` pairs with `get(field)`, `getOrFail(field)`, and `has(field)`.
  - `files(schema?)` accepts an optional schema. With a schema, the declared fields are validated, only the declared fields are returned, and uploads to undeclared file fields are rejected. Without a schema, a collection is returned for every form field without validation — fields that hold no upload have an empty collection. Declared fields without an upload are omitted.

  ```ts
  // Before — the result was a record keyed by field name.
  const files = await req.files({ avatar: { contentType: "image/png" } });
  const avatar = files.avatar;

  // After — the result is iterable and exposes lookups.
  const files = await req.files({
    avatar: {
      contentType: "image/png",
      maxFileSize: FileSize.fromMegaBytes(2),
      max: 1,
    },
    docs: {
      contentType: /^application\/pdf$/,
      optional: true,
      max: 5,
    },
  });

  const avatar = files.getOrFail("avatar").firstOrFail();
  for (const [field, collection] of files) {
    console.log(field, collection.size());
  }
  ```

  - `IHttpFileCollection.getOrFail()` and `firstOrFail()` now throw `IndexOutOfBoundFileHttpError` (carrying `fieldName` and `index`); `IHttpReqFiles.getOrFail()` throws `NotFoundFileHttpError` (carrying `fieldName`); and `files(schema)` throws `ValidationFileHttpError` (carrying the failed field names and their messages in `results`). All three errors are exported from `eridu-tech/http-router/contracts`, and `HttpRouter` converts them into a 400 `HttpError` response — with the field results in `details` for validation failures.

  ```ts
  try {
    await req.files({ avatar: { contentType: "image/png" } });
  } catch (error) {
    if (error instanceof ValidationFileHttpError) {
      console.log(error.results); // { avatar: 'Expected "image/png" ...' }
    }
  }
  ```

  - `StaticFileDef`: `fileSize` is replaced by `maxFileSize` (`IFileSize | null`, where `null` means no limit); `contentType` accepts `string | RegExp | FileStringValidator`; `name` accepts `RegExp | FileStringValidator`; `optional` defaults to `false`, `min` to `1` (`0` when optional), and `max` to `1`.
  - New `FileStringValidator` and `FileValidationResult` types for custom content-type and file-name validators, and `DynamicFileDef` now receives an `IHttpFileCollection | null` (`null` when the field has no uploads).

  ```ts
  // Before — only exact strings, regexes, and a `fileSize` limit were accepted.
  const schema = {
    avatar: {
      contentType: "image/png",
      fileSize: FileSize.fromMegaBytes(2),
      name: /\.png$/,
    },
  };

  // After — the limit is named `maxFileSize`, and the content type and name also
  // accept validators that receive the value and return a message or `null`.
  const endsWithPng: FileStringValidator = (name) =>
    name.endsWith(".png")
      ? null
      : `Expected a ".png" file but received "${name}".`;

  const schema = {
    avatar: {
      contentType: /^image\/(png|jpeg)$/,
      maxFileSize: FileSize.fromMegaBytes(2),
      name: endsWithPng,
    },
  };
  ```

  ```ts
  // Before — a dynamic definition always received a collection.
  cover: (collection) => (collection.size() > 3 ? "Too many files" : null),

  // After — the collection is `null` when the field has no uploads.
  cover: (collection) =>
      collection === null ? "A cover image is required" : null,
  ```

  - `RawFormData` maps each field to `OneOrArray<string | IHttpFile>`, so a field can mix text values and file uploads.

  ```ts
  // Before — a field was either all text or all files.
  const value = data["tags"]; // string | string[] | IHttpFile | IHttpFile[]

  // After — a single field can hold both.
  const value = data["tags"]; // string | IHttpFile | Array<string | IHttpFile>
  ```

  **Testing requests**

  - `HttpReq.test(url)` now returns a `TestHttpReqBuilder` instead of a ready `IHttpReq`. The builder starts as a `GET` request to the given path and offers chainable `set*`, `add*`, and `remove*` methods for the http method, hostname, path params, search params, headers, cookies, and context, plus `setJson`, `setFormUrlEncoded`, `setFormData`, and `setBody` for the body variants. Call `build()` to get the `IHttpReq`.
  - Every builder method returns a new builder and never mutates the one it was called on, so partial setups can safely be shared and extended between tests.
  - `updateContext(fn)` sets and manipulates the `IHttpReq.context`, so tests can seed request values such as the current active user without a real auth flow.
  - `HttpReq.test` no longer accepts a settings object, and the builder removes the boilerplate of hand-crafting a web `Request` — encoding the body, setting the matching `Content-Type`, building the URL from a hostname and search params, and serializing cookies — for every test that needs a request.

  ```ts
  // Before — a settings object that produced the request directly.
  const httpReq = HttpReq.test({
    method: "POST",
    url: "/users/1",
    params: { id: "1" },
    headers: { "x-request-id": "r1" },
    body: { type: "application/json", data: { name: "Ada" } },
  });

  // After — a chainable builder that you finish with `build()`.
  const httpReq = HttpReq.test("/users/1")
    .setMethod("POST")
    .addParam("id", "1")
    .addHeader("x-request-id", "r1")
    .setJson({ name: "Ada" })
    .build();
  ```

  ```ts
  // Before — building the web Request by hand meant matching the headers to the
  // body yourself.
  const httpReq = HttpReq.fromWebReq(
    new Request("https://test.local/upload", {
      method: "POST",
      headers: { "Content-Type": "multipart/form-data" },
      body: formData,
    })
  );

  // After — the builder encodes the body and sets the headers it needs.
  const httpReq = HttpReq.test("/upload")
    .setMethod("POST")
    .setFormData({ name: "Ada" })
    .build();
  ```

  ```ts
  // Builder instances are immutable: extending one leaves the original intact.
  const base = HttpReq.test("/users").setMethod("POST");
  const authenticated = base.addHeader("authorization", "Bearer token");

  base.build().headers()["authorization"]; // undefined
  authenticated.build().headers()["authorization"]; // "Bearer token"
  ```

  ```ts
  // Seed the request context instead of standing up an auth flow.
  const httpReq = HttpReq.test("/users/1")
    .updateContext((context) => context.add(USER, { id: "1", role: "admin" }))
    .build();

  httpReq.context.getOrFail(USER); // { id: "1", role: "admin" }
  ```

- fd06350: `KyselyLockAdapterSettings` takes a transaction-aware `database` instead of a `transactionContext`.

  - `new KyselyLockAdapter({ database })` accepts either a `Kysely<KyselyLockTables>` instance or an `ITransactionContext<Kysely<KyselyLockTables>>`. A plain `Kysely` instance is wrapped in a no-op transaction context, so a single-database setup no longer has to build a `TransactionContext`. Passing a `TransactionContext` behaves as before: the adapter's operations join the context's active transaction.
  - The `transactionContext` setting is gone. Rename it to `database` and pass either the context or its underlying `Kysely` instance.

- ccd94e2: `KyselySemaphoreAdapterSettings` takes a transaction-aware `database` instead of a `transactionContext`, and the adapter stores its slots as JSON.

  - `new KyselySemaphoreAdapter({ database })` accepts either a `Kysely<KyselySemaphoreTables>` instance or an `ITransactionContext<Kysely<KyselySemaphoreTables>>`. A plain `Kysely` instance is wrapped in a no-op transaction context, so a single-database setup no longer has to build a `TransactionContext`. Passing a `TransactionContext` behaves as before: the adapter's operations join the context's active transaction.
  - The `transactionContext` setting is gone. Rename it to `database` and pass either the context or its underlying `Kysely` instance.
  - The `semaphoreSlot` table is gone. `init()` now creates a single `semaphore` table with four columns: `key`, `limit`, a JSON `slots` column (`{ id, expiration }[]`) and an `expiration` column (`double precision` on postgres, `real` on sqlite, or null), and the `KyselySemaphoreTables` type only has the `semaphore` key. Existing deployments must recreate the tables (or migrate their rows) before using the new schema.
  - Every adapter operation is now a single SQL statement. `acquire`, `release` and `refresh` use one atomic `INSERT ... ON CONFLICT DO UPDATE`/`UPDATE ... RETURNING` that reads and writes the JSON slots in place, so no transaction or read-modify-write round trip is needed.
  - The `expiration` column mirrors the MongoDB adapter's `expiration` field. It holds the latest acquired slot expiration while at least one slot is held, a past timestamp when no slot is held anymore and `null` when one of the slots never expires.
  - `removeAllExpired` deletes the semaphores whose `expiration` is in the past, so it relies on the `semaphore_expiration` index instead of inspecting the JSON slots. Call it periodically (for example, using a cron job).

- 8b1ccae: `KyselySharedLockAdapterSettings` takes a transaction-aware `database` instead of a `transactionContext`, and the adapter stores the whole shared-lock state in a single table.

  - `new KyselySharedLockAdapter({ database })` accepts either a `Kysely<KyselySharedLockTables>` instance or an `ITransactionContext<Kysely<KyselySharedLockTables>>`. A plain `Kysely` instance is wrapped in a no-op transaction context, so a single-database setup no longer has to build a `TransactionContext`.
  - The `transactionContext` setting is gone. Rename it to `database` and pass either the context or its underlying `Kysely` instance.
  - The `writerLock` and `readerSemaphore` tables are gone. `init()` now creates a single `sharedLock` table with four columns: `key`, a JSON `writerLock` column (`{ owner, expiration }` or null), a JSON `readerSemaphore` column (`{ limit, slots }` or null) and an `expiration` column (`double precision` on postgres, `real` on sqlite, or null). `KyselySharedLockTables` only has the `sharedLock` key, and `KyselyWriterLockTable`, `KyselyReaderSemaphoreTable` and `KyselyReaderSemaphoreSlotTable` are replaced by `KyselyWriterLockEntry`, `KyselyReaderSemaphoreEntry` and `KyselyReaderSemaphoreSlotEntry`. Existing deployments must recreate the tables (or migrate their rows) before using the new schema.
  - Every adapter operation is now a single SQL statement that reads and writes both JSON columns in place, so writer and reader acquisitions serialize on the same row and no transaction or read-modify-write round trip is needed.
  - The `expiration` column mirrors the MongoDB adapter's `expiration` field. It holds the writer expiration while a writer holds the lock, the latest unexpired reader slot expiration while readers hold it, a past timestamp when no slot is held anymore and `null` when the state never expires. Releasing a writer or forcing a release deletes the row.
  - `removeAllExpired` deletes the rows whose `expiration` is in the past, so it relies on the `sharedLock_expiration` index instead of inspecting the JSON columns. Call it periodically (for example, using a cron job).

- ba5f153: `Log` now requires an execution context, and log transports have been renamed to log adapters.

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
    { span: "repository.save", metadata: { userId: "1" } }
  );
  ```

- f987888: Expand the middleware contracts in `eridu-tech/middleware/contracts` with overloaded signatures, curried forms, and a plugin helper that can wrap every method at once.

  - `Use` now has two overloads: `use(invocable, middlewares)` behaves as before, and the curried `use(middlewares)` returns a function that takes the invocable, so one middleware chain can be reused across several invocables.
  - `WithPlugin` gains the matching curried form: `withPlugin(plugins)` returns `(instance: TInstance) => TInstance`, letting a set of plugins be defined once and applied to many instances. Plugins still run last-to-first.
  - `Enhance` accepts a call without a field: `enhance(instance, middlewares)` wraps every method of the instance in place. Existing `enhance(instance, field, middlewares)` calls are unchanged.
  - Wrapping every method only affects methods: non-function members, accessors and JS private (`#`) members are skipped, while static methods and methods inherited from parent classes are included.
  - The copy that plugins enhance keeps the private (`#`) state of methods and accessors declared on the instance's own class, because they are rebound to the original instance. Inherited methods stay on the prototype chain, so an inherited method that relies on its declaring class's private state cannot run against that copy.
  - The contracts that used a single call signature are now object types with one documented block per overload, so each form is described where it is used and the type-level JSDoc is much shorter.

  ## Before and after

  ### `PluginArgs`: a single argument object

  **Before**

  ```ts
  // Plugins received the instance, the enhance utility and the class name
  const plugin: PluginFn<MyService> = (instance, enhance) => {
    enhance(instance, "save", withLogging);
  };
  ```

  **After**

  ```ts
  // Plugins receive one object with the instance, enhance and className
  const plugin: PluginFn<MyService> = ({ enhance, instance }) => {
    enhance(instance, "save", withLogging);
  };
  ```

  ### `use`: a curried middleware chain

  **Before**

  ```ts
  // The invocable had to be present when the chain was built
  const load = use((id: string) => Promise.resolve(id), withLogging);
  ```

  **After**

  ```ts
  // Build the chain once and reuse it for any invocable of the same signature
  const wrap = use<[id: string], Promise<string>>(withLogging);
  const load = wrap((id: string) => Promise.resolve(id));
  ```

  ### `withPlugin`: curried plugins

  **Before**

  ```ts
  const configured = withPlugin(service, loggingPlugin);
  ```

  **After**

  ```ts
  // The type parameter is explicit because plugins are excluded from inference
  const configure = withPlugin<MyService>(loggingPlugin);
  const configured = configure(service);
  ```

  ### `enhance`: every method in a single call

  **Before**

  ```ts
  enhance(service, "save", withLogging);
  enhance(service, "load", withLogging);
  ```

  **After**

  ```ts
  // Includes static methods and methods inherited from parent classes
  enhance(service, withLogging);
  ```

- b1ad2f9: Add the MongoDB event bus adapter.

  ## Features

  - `MongodbEventBusAdapter` dispatches events by inserting documents into a MongoDB collection and listens to them through a change stream, so multiple processes connected to the same database and collection receive every event.
  - The adapter accepts `collectionName`, `collectionSettings` and `transactionHooks` settings, and implements `deInit` for cleanup.
  - The `database` setting is transaction aware, so a `TransactionContext` can be supplied to insert dispatched events within the active transaction.
  - Import it from `eridu-tech/event-bus/mongodb-event-bus-adapter`.

- 9095e1c: Rewrite the `cache` module with new contracts, derivables, adapters, middlewares, plugins and test utilities.

  > **Breaking change.** The new module replaces the previous `eridu-tech/cache` API. Cache adapters and consumers must be updated before upgrading.

  ## Removed methods

  - **`ICacheAdapter`**: `add`, `update`, `increment` and `getOrAdd` (replaced by `getOrPut`).
  - **`IWritableCache` and the cache derivables**: `getOrAdd` (replaced by `getOrPut`), `add`, `addOrFail`, `update`, `updateOrFail`, `increment`, `incrementOrFail`, `decrement`, `decrementOrFail`, `remove` and `removeOrFail`.
  - **`withCacheWriteLock` plugin** (`WithCacheWriteLockMethods`, `WithCacheWriteLockSettings` and its `eridu-tech/cache/plugins` export): removed entirely. `Cache.getOrPut` now serializes function-valued misses with `lockFactory`, `defaultLockTtl` and the per-call `lockTtl` option, while adapters use atomic `getOrPut` / `getAndRemove` operations.
  - **Schema settings**: the `schema` and `shouldValidateOutput` settings on `CacheSettingsBase` (used by `Cache` and `CacheResolver`) are removed. Schema validation is now configured per key through `cacheToken(key, { schema })` and runs when reading values with that token; write-time validation is no longer performed.
  - **Errors**: `KeyExistsCacheError` (only used by `addOrFail`) is removed.

  ## Changed methods

  ### Contracts

  | Member                                     | Change                                                                                                                                                                                                                                                            |
  | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `ICacheAdapter.getOrPut`                   | Renamed from `getOrAdd` and now optional. Takes `(key, valueToAdd: TType, ttl: Date \| null)` with a plain value instead of an invocable loader, because `Cache` evaluates function defaults. Fallback when omitted: `get` + `put`.                               |
  | `ICacheAdapter.getAndRemove`               | Now optional. Fallback when omitted: `get` + `removeMany`.                                                                                                                                                                                                        |
  | `ICacheAdapter.put`                        | Returns `Promise<void>` instead of `Promise<boolean>`.                                                                                                                                                                                                            |
  | `ICacheAdapter.removeMany`                 | Returns `Promise<void>` instead of `Promise<boolean>`.                                                                                                                                                                                                            |
  | `IReadableCache.get`, `getOrFail`, `getOr` | Key type is `CacheToken<TType>` instead of `string`; the value type is inferred from the token, and a token's schema validates read values.                                                                                                                       |
  | `IWritableCache.getAndRemove`              | Key type is `CacheToken<TType>` instead of `string`; the value type is inferred from the token, and a token's schema validates the returned value.                                                                                                                |
  | `IReadableCache.getOr`                     | `defaultValue` is `AsyncLazyable<TType>` instead of `AsyncLazyable<NoneFunc<TType>>`.                                                                                                                                                                             |
  | `IReadableCache.exists`, `missing`         | Accept `CacheToken` instead of `string`.                                                                                                                                                                                                                          |
  | `IWritableCache.getOrPut`                  | Replaces `getOrAdd(key, valueToAdd, ttl?)`. Signature is `getOrPut(key, defaultValue: AsyncLazyable<TType>, settings?: GetOrPutSettings)`, where `GetOrPutSettings` is `{ ttl?, lockTtl? }`. Function defaults run under a lock for the key; resolves to `TType`. |
  | `IWritableCache.put`                       | Key type is `CacheToken<TType>`; returns `Promise<void>` instead of `Promise<boolean>`.                                                                                                                                                                           |
  | `IWritableCache.removeMany`                | Accepts `OneOrMore<CacheToken>` instead of `Array<string>` and returns `Promise<void>` instead of `Promise<boolean>`.                                                                                                                                             |
  | `ICacheResolver`                           | Now extends `ICache<TType>` (previously it only declared `use()`), so `CacheResolver` and `ProxyCacheResolver` expose every cache method directly, delegating to the default adapter.                                                                             |

  ### Derivables, adapters, middlewares and plugins

  - **`Cache`**: constructor no longer accepts `schema` or `shouldValidateOutput`; it adds `defaultLockTtl` (default 30 seconds) and `lockFactory` (default no-op lock), and adapter failures are normalized into `UnableTo*CacheError`. `getOrAdd` is replaced by `getOrPut`; all methods follow the new signatures and validate token schemas on read.
  - **`CacheResolver` / `ProxyCacheResolver`**: follow the new signatures and inherit the new lock settings; `CacheResolver` now also implements the cache methods directly (see `ICacheResolver`).
  - **Adapters** (`memory`, `no-op`, `redis`, `kysely`, `mongodb`): dropped the removed methods and implement the optional `getOrPut` / `getAndRemove` natively where supported (Redis Lua `eridu_cache_*` commands, Kysely `INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING` / `DELETE ... RETURNING`, MongoDB `findOneAndDelete`); `put` and `removeMany` resolve `void`.
  - **`withCacheJitter`**: enhances `put` and `getOrPut` (previously `add`, `put` and `getOrAdd`).
  - **`withCachePrefix`**: enhances `get`, `getAndRemove`, `getOrPut`, `put`, `removeByPrefix` and `removeMany` (previously also `add`, `update`, `increment` and `getOrAdd`).
  - **`withCacheFactory`**: calls `getOrPut` instead of `getOrAdd`; `GetOrAddCacheResolver` selects `Pick<ICache, "getOrPut">`.
  - **`withInvalidationFactory`**: invalidates with `removeMany` instead of `remove`; `RemoveCacheResolver` selects `Pick<ICache, "removeMany">`.
  - **`cacheTestSuite` / `cacheAdapterTestSuite`**: updated for the new API; the adapter suite's `getOrAdd` suite became `getOrPut`, and the `getAndRemove` / `getOrPut` suites are gated by `includeGetAndRemove` / `includeGetOrPut` (default `false`).

  ### Errors

  - Added `UnableToGetCacheError`, `UnableToPutCacheError`, `UnableToRemoveManyCacheError` and `UnableToRemoveByPrefixCacheError`; adapter failures are wrapped in these, while `ValidationError` is propagated unchanged.
  - `KeyNotFoundCacheError` is unchanged.

  ## Typed keys and schemas with `cacheToken`

  `cacheToken<TType>(key, settings?)` creates a `CacheToken<TType>` (`{ cacheKey, schema? }`) that carries the cached value type and an optional Standard Schema validator passed through `CacheTokenSettings<TType>`. Every key-accepting cache method takes `CacheToken<TType>`. Tokens are resolved to their `cacheKey` before reaching adapters, locks and plugins, so those keep receiving plain strings.

  - **Typing a key**: passing a token infers the value type on all cache methods and rejects mismatched values at compile time.
  - **Using a schema**: pass a Standard Schema validator (Zod, Valibot, ArkType, ...) through the `schema` setting. Values read through `get`, `getAndRemove` and `getOrPut` (and therefore `getOrFail` and `getOr`) are validated; invalid values throw `ValidationError` unchanged rather than being wrapped in `UnableTo*CacheError`. Validation is synchronous (async validators are rejected), and `put` does not validate.

  ### Typing a key

  ```ts
  import { Cache } from "eridu-tech/cache";
  import { cacheToken } from "eridu-tech/cache/contracts";
  import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";

  type User = { id: string; name: string };

  const USER_KEY = cacheToken<User>("user:1");

  const cache = new Cache<unknown>({ adapter: new MemoryCacheAdapter() });

  await cache.put(USER_KEY, { id: "1", name: "Ada" });
  const user = await cache.get(USER_KEY); // User | null, inferred from USER_KEY
  await cache.put(USER_KEY, "not a user"); // TypeScript error
  ```

  ### Using a schema

  ```ts
  import { Cache } from "eridu-tech/cache";
  import { cacheToken } from "eridu-tech/cache/contracts";
  import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";
  import { ValidationError } from "eridu-tech/utilities";
  import { z } from "zod";

  type User = { id: string; name: string };

  const userSchema = z.object({ id: z.string(), name: z.string() });
  const USER_KEY = cacheToken<User>("user:1", { schema: userSchema });

  const cache = new Cache<unknown>({ adapter: new MemoryCacheAdapter() });

  // Values are validated when read through USER_KEY.
  await cache.put(USER_KEY, { id: "1", name: "Ada" });
  const user = await cache.get(USER_KEY); // User | null

  // An invalid cached value rejects with ValidationError.
  await cache.put("user:2", { id: 2 });
  await cache.get(cacheToken<User>("user:2", { schema: userSchema })); // throws ValidationError
  ```

  ## Added

  - **Contracts** (`eridu-tech/cache/contracts`): `ICache`, `ICacheBase`, `IReadableCache`, `IWritableCache`, `ICacheAdapter`, `ICacheResolver`, `GetOrPutSettings`, `CacheToken`, `CacheTokenSettings`, `cacheToken` and the cache errors (`UnableToGetCacheError`, `UnableToPutCacheError`, `UnableToRemoveManyCacheError`, `UnableToRemoveByPrefixCacheError`, `KeyNotFoundCacheError`).
  - **Derivables** (`eridu-tech/cache`): `Cache`, `CacheResolver` and `ProxyCacheResolver`, with per-key schema validation, configurable default TTLs and lock settings.
  - **Adapters**: `memory-cache-adapter`, `no-op-cache-adapter`, `redis-cache-adapter`, `kysely-cache-adapter` (SQLite/Postgres) and `mongodb-cache-adapter`.
    - `RedisCacheAdapter` uses Redis Lua scripts: the `eridu_cache_get`, `eridu_cache_put`, `eridu_cache_get_or_add` and `eridu_cache_get_and_remove` commands run through `defineCommand`, so reads, writes and expiry checks are atomic.
    - `KyselyCacheAdapter` performs each operation in a single atomic statement without transactions (`DELETE ... RETURNING` for `getAndRemove`, `INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING` for `getOrPut`).

- 42efab4: New module import paths are available.

  - Utilities are now split into two entry points:
    - `eridu-tech/utilities` — implementation exports from `impl/core`
    - `eridu-tech/utilities/contracts` — contracts and types
  - `eridu-tech/backoff-policies/contracts` is now exported.
  - Codec adapters now use the `-adapter` suffix:
    - `eridu-tech/codec/base-64-codec-adapter` (was `eridu-tech/codec/base-64-codec`)
    - `eridu-tech/codec/base-64-url-codec-adapter` (was `eridu-tech/codec/base-64-url-codec`)
    - Classes renamed: `Base64Codec` to `Base64CodecAdapter`, `Base64UrlCodec` to `Base64UrlCodecAdapter`

- 9d9840e: Add the PostgreSQL event bus adapter at `eridu-tech/event-bus/postgres-event-bus-adapter`.

  - `PostgresEventBusAdapter` uses a single `LISTEN`/`NOTIFY` channel (configurable through `channelName`, default `eridu_tech_event_bus`) instead of one channel per event name. The channel identifier is escaped before it is interpolated into the `LISTEN`/`UNLISTEN` statements, so names with spaces, quotes, dots or mixed case are valid.
  - The adapter starts listening when the first listener is added and stops when the last one is removed. Removing one of several listeners keeps the channel subscribed for the remaining listeners.
  - Every notification carries the event name next to the event payload. Payloads are serialized with the provided `serde` and published through the parameterized `pg_notify($1, $2)` call, so any UTF-8 event name — including empty or very long names — can be used without hashing or truncation.
  - `PostgresEventBusAdapterSettings` takes a `pg` `Client`, a `serde`, an optional `channelName` and optional `transactionHooks` that defer dispatching until the active transaction commits.
  - Requires the `pg` package to be installed alongside `eridu-tech`.

- 71df96e: Rename the DI proxy token settings to `resolverToken`.

  - `ProxyHttpRouterSettings.routerToken` is now `resolverToken`.
  - `ProxyExecutionContextSettings.executionContextToken` is now `resolverToken`.
  - Both proxies resolve the token on every operation, so register the service as a `SINGLETON` when possible.

  ```ts
  container.registerFactory({
    token: HTTP_ROUTER,
    lifetime: LIFETIME.SINGLETON,
    deps: {},
    factory: () => router,
  });

  const proxy = new ProxyHttpRouter({
    container,
    resolverToken: HTTP_ROUTER,
  });
  ```

- a4ee50f: Add the Kysely rate limiter adapter at `eridu-tech/rate-limiter/kysely-rate-limiter-adapter` for SQLite and Postgres.

  - `KyselyRateLimiterAdapter` stores the fixed-window or sliding-window state in one `rateLimiter` table whose `data` column is JSON (`jsonb` on Postgres, `json` on SQLite). `KyselyRateLimiterAdapterSettings` takes a transaction-aware `database` plus the optional `backoffPolicy` and `rateLimiterPolicy`.
  - `KyselyRateLimiterTables` and `KyselyRateLimiterEntryTable` are exported so the database can be typed with `new Kysely<KyselyRateLimiterTables>()`.
  - The adapter implements `IAsyncInitizable`, `IAsyncDeinitizable` and `IAsyncPrunable`: call `init()` once to create the table and its expiration index, `deInit()` to drop them, and `removeAllExpired()` to delete expired entries.
  - The adapter is transaction aware: it reads and writes through the ambient transaction of the given `database` and never starts a transaction of its own.

- a4ee50f: Add `MemoryRateLimiterAdapter` at `eridu-tech/rate-limiter/memory-rate-limiter-adapter`.

  - `MemoryRateLimiterAdapter` owns its storage and applies the configured `FIXED_WINDOW` or `SLIDING_WINDOW` policy. `MemoryRateLimiterAdapterSettings` only takes `backoffPolicy` and `rateLimiterPolicy`, so no storage wiring is needed.
  - The adapter implements `IDeinitizable` (`deInit()`) and `IPrunable` (`removeAllExpired()`). Both are synchronous.
  - State is process-local, so it is shared neither between processes nor across restarts.

- a4ee50f: Add the MongoDB rate limiter adapter at `eridu-tech/rate-limiter/mongodb-rate-limiter-adapter`.

  - `MongdobRateLimiter` stores the fixed-window or sliding-window state in a MongoDB collection (`MongodbRateLimiterSettings` takes a transaction-aware `database`, an optional `collectionName` and optional `collectionSettings`) and applies the configured `backoffPolicy` and `rateLimiterPolicy`.
  - The adapter implements `IAsyncInitizable` and `IAsyncDeinitizable`: call `init()` once to create the `key` and `expiration` indexes, and `deInit()` to remove the collection.
  - Every operation is a single MongoDB call and never starts a transaction of its own; it joins the ambient transaction of the given `database`.

- a4ee50f: Consolidate the rate limiter policy API in `eridu-tech/rate-limiter/contracts` and remove the `eridu-tech/rate-limiter/policies` module.

  - `LIMITER_POLICIES`, `FixedWindowLimiterSettings`, `SlidingWindowLimiterSettings`, `FixedWindowLimiterSettingsEnum`, `SlidingWindowLimiterSettingsEnum` and `RateLimiterPolicySettingsEnum` now live in `eridu-tech/rate-limiter/contracts`. Import them from there instead of `eridu-tech/rate-limiter/policies`.
  - The public `FixedWindowLimiter` and `SlidingWindowLimiter` policy classes, their `resolve*Settings`/`serialize*Settings` helpers, the `Serialized*` settings types and the `IRateLimiterPolicy` contract are no longer exported; the adapters apply the policy internally.
  - Per-policy metrics and state types are exported from `eridu-tech/rate-limiter/contracts` as `FixedWindowLimiterMetrics`, `SlidingWindowLimiterMetrics`, `AllowedState`, `BlockedState` and `AllRateLimiterState`. `FixedWindowLimiterState` and `SlidingWindowLimiterState` are renamed to `FixedWindowLimiterMetrics` and `SlidingWindowLimiterMetrics`.
  - `FixedWindowLimiterStateEnum`, `SlidingWindowLimiterStateEnum` and `RateLimiterStateEnum` describe the stored policy state and are exported from `eridu-tech/rate-limiter/contracts`.

- a4ee50f: Remove the standalone rate limiter storage adapters and the `IRateLimiterStorageAdapter` contract.

  - `IRateLimiterStorageAdapter` and `IRateLimiterStorageAdapterTransaction` are gone from `eridu-tech/rate-limiter/contracts`, and `rateLimiterStorageAdapterTestSuite` is gone from `eridu-tech/rate-limiter/test-utilities`. No public contract exposes the storage layer anymore.
  - `DatabaseRateLimiterAdapter` and `DatabaseRateLimiterAdapterSettings` are removed, together with the `eridu-tech/rate-limiter/database-rate-limiter-adapter` subpath. Use `MemoryRateLimiterAdapter`, `MongdobRateLimiter` or `KyselyRateLimiterAdapter` instead.
  - `MongodbRateLimiterStorageAdapter`, `KyselyRateLimiterStorageAdapter` (including its Postgres and SQLite backends), `MemoryRateLimiterStorageAdapter` and `NoOpRateLimiterStorageAdapter` and their settings types are removed, together with their package subpaths. There is no storage-adapter plug-in point left; every adapter owns its own persistence.
  - `IRateLimiterData` is no longer exported from `eridu-tech/rate-limiter/contracts`.

- 675742a: Update `RedisCircuitBreakerAdapter` to work with Redis Cluster and fix its backoff delays.

  ## Breaking changes

  - The adapter implements `IInitizable`: call `init()` once before the first operation. Calling `init()` more than once is a no-op.
  - Keys are wrapped in a Redis hash tag by default, so state written by older versions lives under the old key name. See **Redis Cluster support** below.

  ## Redis Cluster support

  - Accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client.
  - Uses Redis Cluster shard keys (hash tags) by default: `user` is stored as `{user}`, so keys with the same name share one hash slot. Pass `useShardingKey: false` to keep the plain key; keys that already contain a hash tag are not wrapped twice.

  ## Bug fixes and improvements

  - The exponential, linear and polynomial backoff delays evaluated in Redis now match their in-process counterparts. The exponential delay was computed as `min(maxDelay, minDelay, multiplier^attempt)` instead of `min(maxDelay, minDelay * multiplier^attempt)`, which produced delays far below the configured minimum.

- fa52374: Rename the Redis event bus adapter and fix listener removal.

  ## Breaking changes

  - `RedisPubSubEventBusAdapter` is now `RedisEventBusAdapter`, and `RedisPubSubEventBusAdapterSettings` is now `RedisEventBusAdapterSettings`.
  - The package subpath `eridu-tech/event-bus/redis-pub-sub-event-bus-adapter` is now `eridu-tech/event-bus/redis-event-bus-adapter`.
  - Channel names are wrapped in a Redis hash tag by default, so publishers outside this adapter must publish to the hashed channel name, e.g. `{event}`. See **Redis Cluster support** below.

  ## Bug fixes

  - **Removing one listener no longer disables the others.** `removeListener` used to call `unsubscribe(eventName)` on every removal, which unsubscribes the whole Redis channel. It now unsubscribes only when the last listener for that event is removed.
  - **A single Redis message no longer invokes listeners multiple times.** The `"message"` handler used to be registered again on every `addListener` call, so each message ran through every registered copy of the handler. It is now registered once, and `addListener` subscribes only when the first listener for an event is added.

  ## Tests

  - The adapter test suite now covers two listeners on one event, removing one, and the remaining listener still receiving the event.

  ## Redis Cluster support

  - Accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client.
  - Uses Redis Cluster shard keys (hash tags) by default: `event` becomes `{event}`, and the adapter publishes and subscribes with `SPUBLISH`/`SSUBSCRIBE`, so sharded pub/sub works on Redis Cluster. Pass `useShardingKey: false` to keep the plain channel name; channel names that already contain a hash tag are not wrapped twice.
  - Tests cover the hashed channel names and event delivery through a cluster client.

- 675742a: Update `RedisLockAdapter` to mirror `MemoryLockAdapter` and to work with Redis Cluster.

  ## Breaking changes

  - The adapter now takes `RedisLockAdapterSettings`, so the Redis client is passed as `database`:

    ```ts
    const adapter = new RedisLockAdapter({ database: redis });
    adapter.init();
    ```

  - The adapter implements `IInitizable`: call `init()` once before the first operation. Calling `init()` more than once is a no-op.
  - The lock key stores `{ owner, expiration }` as JSON instead of the bare owner id, so state written by older versions is not readable. Drain in-flight locks before upgrading.
  - Keys are wrapped in a Redis hash tag by default, so state written by older versions lives under the old key name. See **Redis Cluster support** below.

  ## Redis Cluster support

  - Accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client.
  - Uses Redis Cluster shard keys (hash tags) by default: `lock` is stored as `{lock}`, so keys with the same name share one hash slot. Pass `useShardingKey: false` to keep the plain key; keys that already contain a hash tag are not wrapped twice.

  ## Bug fixes and improvements

  - Expirations are unix timestamps in milliseconds and the key TTL is relative, so clock drift between the application and the Redis server no longer expires the lock early.
  - Re-acquiring a lock you already own updates its stored expiration, and `getState` reads the expiration from the stored state instead of `PEXPIRETIME`.

- 675742a: Update `RedisRateLimiterAdapter` to work with Redis Cluster and fix its expiry and backoff handling.

  ## Breaking changes

  - The adapter implements `IInitizable`: call `init()` once before the first operation. Calling `init()` more than once is a no-op.
  - Keys are wrapped in a Redis hash tag by default, so state written by older versions lives under the old key name. See **Redis Cluster support** below.

  ## Redis Cluster support

  - Accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client.
  - Uses Redis Cluster shard keys (hash tags) by default: `user` is stored as `{user}`, so keys with the same name share one hash slot. Pass `useShardingKey: false` to keep the plain key; keys that already contain a hash tag are not wrapped twice.

  ## Bug fixes and improvements

  - The adapter no longer drops stored attempts when the Redis server clock runs ahead of the application clock. Entries were written with an absolute expiry taken from the application clock, so with enough clock drift the key expired the moment it was written and the limiter silently reset on every call. Expiry is now relative.
  - The exponential, linear and polynomial backoff delays evaluated in Redis now match their in-process counterparts. The exponential delay was computed as `min(maxDelay, minDelay, multiplier^attempt)` instead of `min(maxDelay, minDelay * multiplier^attempt)`, which produced delays far below the configured minimum.

- 675742a: Update `RedisSemaphoreAdapter` to mirror `MemorySemaphoreAdapter` and to work with Redis Cluster.

  ## Breaking changes

  - The adapter now takes `RedisSemaphoreAdapterSettings`, so the Redis client is passed as `database`:

    ```ts
    const adapter = new RedisSemaphoreAdapter({ database: redis });
    adapter.init();
    ```

  - The adapter implements `IInitizable`: call `init()` once before the first operation. Calling `init()` more than once is a no-op.
  - Keys are wrapped in a Redis hash tag by default, so state written by older versions lives under the old key names. See **Redis Cluster support** below.

  ## Redis Cluster support

  - Accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client.
  - Uses Redis Cluster shard keys (hash tags) by default: the semaphore stores its state under `{key}` and `{key}__limit`, so both keys share one hash slot. Pass `useShardingKey: false` to keep the plain keys; keys that already contain a hash tag are not wrapped twice.

  ## Bug fixes and improvements

  - Expirations are unix timestamps in milliseconds and the key TTLs are relative, so clock drift between the application and the Redis server no longer expires state early.
  - The semaphore keys now actually receive a TTL: the previous max-expiration lookup read the score-0 range, so keys with only expirable slots never expired.
  - The limit is reset by the next acquire once every slot has been released or has expired, matching `MemorySemaphoreAdapter`.

- 675742a: Update `RedisSharedLockAdapter` to mirror `MemorySharedLockAdapter` and to work with Redis Cluster.

  ## Breaking changes

  - The adapter now takes `RedisSharedLockAdapterSettings`, so the Redis client is passed as `database`:

    ```ts
    const adapter = new RedisSharedLockAdapter({ database: redis });
    adapter.init();
    ```

  - The adapter implements `IInitizable`: call `init()` once before the first operation. Calling `init()` more than once is a no-op.
  - The writer lock stores `{ owner, expiration }` as JSON instead of the bare owner id, so state written by older versions is not readable. Drain in-flight locks before upgrading.
  - Keys are wrapped in a Redis hash tag by default, so state written by older versions lives under the old key names. See **Redis Cluster support** below.

  ## Redis Cluster support

  - Accepts either a standalone ioredis `Redis` client or an ioredis `Cluster` client.
  - Uses Redis Cluster shard keys (hash tags) by default: the shared lock stores its state under `{key}__writer`, `{key}__reader` and `{key}__reader__limit`, so all keys share one hash slot. Pass `useShardingKey: false` to keep the plain keys; keys that already contain a hash tag are not wrapped twice.

  ## Bug fixes and improvements

  - Expirations are unix timestamps in milliseconds and the key TTLs are relative, so clock drift between the application and the Redis server no longer expires state early. The reader semaphore keys now actually receive a TTL: the previous max-expiration lookup read the score-0 range, so keys with only expirable slots never expired.
  - An expired writer lock no longer blocks readers, and expired-only reader slots no longer block writers, matching `MemorySharedLockAdapter`.

- 71c04e5: Make resolver contracts extend the resolved target contract and update resolver classes to implement those methods directly.

  ### Resolver contracts

  The following resolver contracts now intersect the target contract with `use()`, so a resolver can be used directly as the resolved cache/factory/log/file storage:

  - `ICacheResolver` extends `ICache`
  - `ICircuitBreakerFactoryResolver` extends `ICircuitBreakerFactory`
  - `IFileStorageResolver` extends `IFileStorage`
  - `ILockFactoryResolver` extends `ILockFactory`
  - `ILogResolver` extends `ILog`
  - `IRateLimiterFactoryResolver` extends `IRateLimiterFactory`
  - `ISemaphoreFactoryResolver` extends `ISemaphoreFactory`
  - `ISharedLockFactoryResolver` extends `ISharedLockFactory`

  ### Resolver classes

  The following resolver classes now implement the target contract methods by delegating to `use()`, so direct calls use the default adapter:

  - `CacheResolver` implements the `ICache` methods; `ProxyCacheResolver` implements only `ICacheResolver`
  - `CircuitBreakerFactoryResolver` adds `create()`; `ProxyCircuitBreakerFactoryResolver` implements only `ICircuitBreakerFactoryResolver`
  - `FileStorageResolver` implements the `IFileStorage` methods; `ProxyFileStorageResolver` implements only `IFileStorageResolver`
  - `LockFactoryResolver` adds `create()`; `ProxyLockFactoryResolver` implements only `ILockFactoryResolver`
  - `LogResolver` implements the `ILog` methods; `ProxyLogResolver` implements only `ILogResolver`
  - `RateLimiterFactoryResolver` adds `create()`; `ProxyRateLimiterFactoryResolver` implements only `IRateLimiterFactoryResolver`
  - `SemaphoreFactoryResolver` adds `create()`; `ProxySemaphoreFactoryResolver` implements only `ISemaphoreFactoryResolver` and its `create()` delegates to `use().create()`
  - `SharedLockFactoryResolver` adds `create()`; `ProxySharedLockFactoryResolver` implements only `ISharedLockFactoryResolver`

- 9db60a6: Add the `isTimeSpan` guard for narrowing `ITimeSpan` values.

  - `isTimeSpan(value)` returns `true` for a `TimeSpan` instance or any object that implements `ITimeSpan` with a `TO_MILLISECONDS` method, so values can be narrowed without an `instanceof` check.
  - The guard lives in its own module and is exported from `eridu-tech/time-span`.

- 1e4f561: Add `ToLockAdapter`, which exposes a shared lock adapter as a lock adapter.

  - `ToLockAdapter` implements `ILockAdapter` using the writer side of an `ISharedLockAdapter`: `acquire`, `release` and `refresh` map to `acquireWriter`, `releaseWriter` and `refreshWriter`, while `forceRelease` releases the entire shared lock.
  - `getState` reports the writer lock, so a shared lock held only by readers has no owner and is reported as `null`.
  - Import it from `eridu-tech/lock/to-lock-adapter`.

  ```ts
  const locks = new LockFactory({
    adapter: new ToLockAdapter(sharedLockAdapter),
  });
  ```

- 1e4f561: Add `ToSemaphoreAdapter`, which exposes a shared lock adapter as a semaphore adapter.

  - `ToSemaphoreAdapter` implements `ISemaphoreAdapter` using the reader side of an `ISharedLockAdapter`: the semaphore `slotId` becomes the reader `lockId`, `limit` is forwarded to the shared lock, and `forceReleaseAll` releases the entire shared lock.
  - `getState` reports the reader semaphore, so a shared lock held by a writer is reported as `null`.
  - Import it from `eridu-tech/semaphore/to-semaphore-adapter`.

  ```ts
  const semaphores = new SemaphoreFactory({
    adapter: new ToSemaphoreAdapter(sharedLockAdapter),
  });
  ```

- c42697b: Rework the transaction-context contracts around settings objects and add lifecycle hooks.

  - `ITransactionRunner.run()` now takes `TransactionRunSettings` (`{ scope, propagation?, beforeStart?, afterStart? }`) instead of an invocable plus an optional propagation argument.
  - `ITransactionRunner.runStream()` now takes `TransactionStreamSettings` (`{ iterable, propagation?, beforeStart?, afterStart? }`).
  - `TransactionSettings` is the shared shape for both. `beforeStart` and `afterStart` accept one or more hooks (`TransactionHooksInput`), where a hook is either a plain invocable or an `ITransactionHookObject` (`{ hook, runIfNoTransaction? }`).
  - `ITransactionHooks` exposes `beforeCommit()`, `afterCommit()`, `beforeAbort()`, and `afterAbort()`. `TransactionContext`, `MultiTransactionHooks`, `TransactionContextResolver`, and the DI proxies implement them.
  - `AfterCommitSettings` is renamed to `TransactionHookSettings`; `TransactionHook`, `ITransactionHookObject`, and `TransactionHooksInput` are new exported types.
  - Hooks registered for the same phase run in registration order. When no transaction is active, `runIfNoTransaction` (default `true`) decides whether the hook runs immediately or is discarded.
  - `beforeStart` and `afterStart` only run when `REQUIRED` propagation starts a new transaction. When an active transaction is reused, or another propagation mode is used, they are skipped. For `runStream()`, they run when the stream is consumed and starts its own transaction.
  - A `REQUIRED`-propagation stream now commits when the consumer stops reading early.
  - New middlewares: `withBeforeCommitFactory`, `withBeforeAbortFactory`, and `withAfterAbortFactory`; `withAfterCommitFactory` now accepts `TransactionHookSettings`.

  ## Hooks

  ### `beforeStart`

  Runs before the transaction starts.

  ```ts
  await transactionContext.run({
    beforeStart: () => metrics.start(),
    scope: async () => {
      await repository.save(entity);
    },
  });
  ```

  ### `afterStart`

  Runs after the transaction starts.

  ```ts
  await transactionContext.run({
    afterStart: () => metrics.markStarted(),
    scope: async () => {
      await repository.save(entity);
    },
  });
  ```

  ### `beforeCommit`

  Runs before the active transaction commits.

  ```ts
  await transactionContext.run({
    scope: async () => {
      await transactionContext.beforeCommit(() => metrics.beforeCommit());
      await repository.save(entity);
    },
  });
  ```

  ### `afterCommit`

  Runs after the active transaction commits.

  ```ts
  await transactionContext.run({
    scope: async () => {
      await transactionContext.afterCommit(() => metrics.afterCommit());
      await repository.save(entity);
    },
  });
  ```

  ### `beforeAbort`

  Runs before the active transaction aborts.

  ```ts
  await transactionContext.run({
    scope: async () => {
      await transactionContext.beforeAbort(() => metrics.beforeAbort());
      throw new Error("abort transaction");
    },
  });
  ```

  ### `afterAbort`

  Runs after the active transaction aborts.

  ```ts
  await transactionContext.run({
    scope: async () => {
      await transactionContext.afterAbort(() => metrics.afterAbort());
      throw new Error("abort transaction");
    },
  });
  ```

  On the commit path the order is `beforeStart -> afterStart -> beforeCommit -> afterCommit`. On the abort path it is `beforeStart -> afterStart -> beforeAbort -> afterAbort`.

  ## Before and after

  ```ts
  // Before
  await transactionContext.run(TRANSACTION_PROPAGATION.REQUIRED, async () => {
    await repository.save(entity);
  });

  // After
  await transactionContext.run({
    propagation: TRANSACTION_PROPAGATION.REQUIRED,
    scope: async () => {
      await repository.save(entity);
    },
  });
  ```

- a4ee50f: Rename the asynchronous pruning contract and add a synchronous variant in `eridu-tech/utilities/contracts`.

  - The `IPrunable` contract whose `removeAllExpired()` returned a `Promise` is renamed to `IAsyncPrunable`.
  - `IPrunable` now describes synchronous pruning with `removeAllExpired(): void`.
  - `MongodbLockAdapter`, `MongodbSemaphoreAdapter`, `MongodbSharedLockAdapter`, `MongodbCircuitBreakerStorageAdapter`, `MemoryLockAdapter`, `MemorySemaphoreAdapter`, `MemorySharedLockAdapter`, `MemoryCacheAdapter`, `KyselyLockAdapter`, `KyselySemaphoreAdapter`, `KyselySharedLockAdapter` and `KyselyCacheAdapter` now implement `IAsyncPrunable`, so annotations using `IPrunable` for them must be updated.

  ```ts
  // Before — one contract covered both the sync and async adapters.
  async function prune(target: IPrunable) {
    await target.removeAllExpired();
  }

  // After — async adapters implement `IAsyncPrunable`, sync ones `IPrunable`.
  async function pruneAsync(target: IAsyncPrunable) {
    await target.removeAllExpired();
  }

  function pruneSync(target: IPrunable): void {
    target.removeAllExpired();
  }
  ```

- 33b52d5: Add the `withTempFileStorage` WinterTC middleware for parsing `multipart/form-data` requests into temp storage.

  - `withTempFileStorage({ adapter, multipartSettings?, createFileId? })` parses the request before the next handler, writes file parts through an `ITempFileStorageAdapter`, and passes a `ParsedMultipartRequest` whose `formData()` returns the already-parsed fields. Non-multipart requests are passed through unchanged.
  - `multipartSettings` accepts `FileSize` values for `maxHeaderSize`, `maxFileSize` and `maxTotalSize` plus `maxParts`. Defaults match `parseMultipartRequest`: an 8 KB header, 2 MB per part, 1000 parts and `maxFileSize × 20 + 1 MB` in total.
  - File parts are stored under generated ids and exposed as `LazyFile` values, so fields can be read without buffering the upload.
  - An unparsable body throws `MultipartParsingError` with the parser error as `cause`; a stored file that has disappeared throws `TempFileNotFoundError`.
  - `ITempFileStorageAdapter` is exported from `eridu-tech/http-router/contracts`, the middleware from `eridu-tech/http-router/middlewares`, and `eridu-tech/http-router/to-temp-file-storage-adapter` exports `ToTempFileStorageAdapter`, which reuses any `IFileStorageAdapter` as temp storage.

  ```ts
  const router = new HttpRouter({
    router: defaultHttpRouterAdapter(),
    executionContext: new ExecutionContext(new AlsExecutionContextAdapter()),
    middlewares: withTempFileStorage({
      adapter: new ToTempFileStorageAdapter(new MemoryFileStorageAdapter()),
      multipartSettings: { maxFileSize: FileSize.fromMegaBytes(5) },
    }),
  });

  router.endpoint({
    url: "/upload",
    method: ["POST"],
    handler: async ({ req }) => {
      const files = await req.files({
        avatar: { contentType: "image/png" },
      });
      const avatar = files.getOrFail("avatar").firstOrFail();
      return HttpRes.json({ name: avatar.name });
    },
  });
  ```

### Patch Changes

- fd35dbb: `FtpFileStorageAdapter.getStream` no longer produces unhandled rejections when a download is aborted, and a failed download now fails the read instead of quietly ending it.

  - Stopping a download early is now a normal end of the read: it no longer leaves an unhandled rejection behind, so it can no longer crash the server.
  - When a download fails for any other reason, the consumer's `for await` throws instead of handing back a truncated file.
  - The pooled client is returned exactly once when the stream ends, and the return completes before the read is reported as finished.
  - `getStream` still resolves as soon as the existence check completes; it does not wait for the download to finish.

- 5fed8a6: Middleware registered inside a route group no longer applies to routes registered afterwards.

  - `IHttpRouter.group()` passes its middleware list to the group, and `use()` mutated that shared list. Middleware added inside a group such as `/admin` therefore also ran for later endpoints on the parent router and for later sibling groups.
  - `use()` now stores a new list instead of pushing into the existing one, so a group's middleware stays confined to that group while still inheriting the middleware the parent registered before the group.

- 16924a4: `HttpReq.test(...).setFormData(...)` now sends the correct `Content-Type` header for multipart bodies.

  - The test request builder no longer sets `Content-Type: multipart/form-data` itself. The `multipart/form-data; boundary=...` header is generated from the `FormData` body, so the request has the boundary the parser needs.
  - Multipart requests built with `HttpReq.test()` can now be read back with `fields()`, `formData()`, and `files()` — directly or through `HttpRouter` — instead of failing because the boundary was missing.

- 66dc8a5: Fix the schema setup and teardown of the Kysely adapters.

  - `KyselyCacheAdapter`, `KyselyCircuitBreakerAdapter`, `KyselyLockAdapter`, `KyselyRateLimiterAdapter`, `KyselySemaphoreAdapter` and `KyselySharedLockAdapter` now create and drop their table and index with `IF NOT EXISTS` / `IF EXISTS` instead of wrapping the schema call in a `try/catch`. Repeated `init()` and `deInit()` calls are still no-ops, but real failures (insufficient permissions, unreachable database, invalid column types) are no longer silently ignored and now reject the returned promise.
  - Fixed the invalid `drop index ... on "<table>"` statement that `deInit()` emitted on `sqlite` and `postgres`. The `ON` clause is MySQL-only syntax, so dropping an index always failed and the error was swallowed by the previous `try/catch`.
  - Known limitation: MySQL supports neither `CREATE INDEX IF NOT EXISTS` nor `DROP INDEX IF EXISTS`, so `KyselyCacheAdapter.init()` and `deInit()` no longer work on MySQL.

- f987888: Fix `enhance` and `withPlugin` so middleware also applies to methods inherited from parent classes.

  - `enhance(instance, middlewares)` and `withPlugin(instance, plugins)` now wrap methods declared on parent class prototypes, not just the ones declared on the instance's own class.
  - Enhancing a class (`enhance(Child, middlewares)` or `withPlugin(Child, plugins)`) now wraps the static methods declared on the parent class as well.
  - `withPlugin` rebinds the instance's own methods and accessors, plus the ones declared on the class prototype, to the original instance, so JS private (`#`) members stay usable on the copy. Members inherited from parent classes stay on the prototype chain instead of being rebound.
  - An inherited method that depends on a private (`#`) member of its declaring class therefore cannot run against the copy `withPlugin` returns; call `enhance` on the instance itself, where the receiver is the original, to wrap that method.
  - The copy `withPlugin` returns no longer exposes non-writable `Function.prototype` members such as `Symbol.hasInstance` as own properties, so wrapping inherited static methods completes instead of throwing a `TypeError`.

  ```ts
  class BaseRepository {
    save(): void {}
  }

  class UserRepository extends BaseRepository {
    load(): void {}
  }

  const repository = enhance(new UserRepository(), withLogging);

  repository.load(); // wrapped
  repository.save(); // wrapped too — declared on the parent class prototype
  ```

- 66dc8a5: Stop hiding MongoDB schema errors in the MongoDB adapters.

  - `MongodbCacheAdapter`, `MongodbCircuitBreakerAdapter`, `MongodbEventBusAdapter`, `MongodbLockAdapter`, `MongodbRateLimiterAdapter`, `MongodbSemaphoreAdapter` and `MongodbSharedLockAdapter` no longer wrap `createIndex` in a `try/catch`. `createIndex` is already a no-op when the same index exists, so `init()` stays idempotent, while real failures (missing permissions, authentication errors, or an existing index with conflicting options such as a different `unique` or `expireAfterSeconds` setting) now reject the returned promise instead of being ignored.
  - `deInit()` no longer wraps `dropIndexes()` and `drop()` in `try/catch`, and only drops the collection. Dropping a collection removes its indexes, and the MongoDB driver reports a missing collection as `false` instead of throwing, so `deInit()` still resolves when the collection was never created.

## 0.75.1

### Patch Changes

- 2321dca: Fix the log metadata middlewares.

  - `withMetadataFactory` and `withSyncMetadataFactory` are now exported from `eridu-tech/log/middlewares`, so the metadata middleware can be imported from its documented entry point.
  - The asynchronous metadata middleware exposes its own API types, `WithMetadata`, `WithMetadataSettings` and `WithMetadataResolver`, instead of reusing `WithLogging`, `WithLoggingSettings` and `WithLoggingResolver`, which belong to `withLoggingFactory`.

## 0.75.0

### Minor Changes

- 9f3250f: The logger module uses the `Log` naming: `Log`, `LogSettings`, `LogSettingsBase`, `ILog`, `ILogTransport`, `ILogResolver`, `LogResolver`, `LogResolverSettings`, `LogTransports`, `ComposedLog`, `ProxyLogResolver`, `ProxyLogResolverSettings` and `ProxyLog`.

  The transports are named `ConsoleLogTransport`, `LogLayerLogTransport`, `MemoryLogTransport`, `NoOpLogTransport` and `OtelLogTransport`, with the `LogLayerLogTransportSettings.log` and `OtelLogTransportSettings.log` settings holding the backend instance. The transport entry points are `eridu-tech/log/console-log-transport`, `eridu-tech/log/loglayer-log-transport`, `eridu-tech/log/memory-log-transport`, `eridu-tech/log/no-op-log-transport` and `eridu-tech/log/otel-log-transport`.

- 1c21fd1: Add the Log module: leveled logging with execution-scoped spans, metadata and groups, pluggable transports, composable middlewares, and a DI proxy.

  **Contracts**

  - `ILog` offers `debug`, `verbose`, `info`, `warn`, `error` and `fatal`, plus `run` and `putMetadata` (values or key-value form).
  - Each level takes the values to log as an array and an optional `LogExtraInfo`, so a group and metadata can be attached to a single entry without opening a scope. The failure levels take a `FailureLogExtraInfo`, which also accepts the `error` of the failure. Only the messages are logged; the group, the metadata and the error travel on the entry.
  - `run(invocable, settings?)` is the single way to open a scope. `RunLogSettings` carries the same `group` and `metadata` plus `span`, which names the span that measures the invocation. Entries logged inside inherit the scope, nested scopes merge and are restored on exit, and the return value of the invocation is passed through untouched.
  - `putMetadata` merges values into the metadata of the current scope without opening a new one, and the result is not restored afterwards.
  - `ILogTransport`, `LogData`, `LogSpans`, `LogMetadata`, `LOG_LEVEL`, `AllLogLevels`, `LogExtraInfo`, `FailureLogExtraInfo` and `RunLogSettings` describe how entries reach a logging backend. `LogData` is self-contained — `level`, `loggedAt` and `messages`, plus optional `group`, `metadata`, `error` and `spans` — so a transport only has to format and output it. `LogMetadata` and `LogSpans` alias the metadata and span maps, and `LOG_LEVEL.VERBOSE` sits between `debug` and `info` for detailed progress information that is still meant for humans.
  - `ILogResolver` selects a log with `use(transportName?)`, throwing `DefaultAdapterNotDefinedError` when no alias is passed and no default is configured, and `UnregisteredAdapterError` for an unknown alias.

  **Transports**

  - `ConsoleLogTransport` writes each entry to the matching console method, with `error` and `fatal` both using `console.error` and `verbose` using `console.trace`. `loggedAt` is rendered as a `Date`, spans in milliseconds, and the optional fields the entry does not carry (`metadata`, `error`, `spans`) are left out.
  - `LogLayerLogTransport` forwards each entry to a configured `LogLayer` instance through `LogLayer.raw`, mapping `verbose` to LogLayer's `trace` level. `loggedAt` is attached to the metadata when `includeLoggedAt` is enabled (the default), spans are attached in milliseconds, the `error` is forwarded as is, and a grouped entry is written through `withPrefix` so its messages carry the `[group]` prefix. Logged values are passed through untouched. Requires the optional `loglayer` peer dependency.
  - `NoOpLogTransport` drops every entry.

  **Derivables**

  - `Log`, `LogSettings` and `LogSettingsBase`. `transport` is a single `ILogTransport`. The context tokens default to one set per transport (`Log.<TransportName>.spans`, `.metadata` and `.groupName`) and can be overridden with `spansToken`, `metadataToken` and `groupNameToken`. `run` opens the span, the group and the metadata of the invocation, and `putMetadata` merges into the current scope. Empty `metadata` and `spans` are dropped from the entry, so consumers can tell "nothing attached" from "empty". Scopes are inert with the default `NoOpExecutionContextAdapter`, so pair the log with `AlsExecutionContextAdapter`.
  - `LogResolver`, `LogResolverSettings` and `LogTransports`. Each alias maps to one transport; `init()` creates one `Log` per alias, and `use(transportName?)` returns it, falling back to `defaultTransport`.

  **Middlewares**

  - `withLogSpanFactory` (`WithLogSpanResolver`) and `withSyncLogSpanFactory` (`WithSyncLogSpanResolver`) run the wrapped function through `run` with `span` set to the middleware label, so every entry logged by it carries the elapsed time of the span.
  - `withLoggingFactory` (`WithLoggingResolver`) and `withSyncLoggingFactory` (`WithSyncLoggingResolver`) log the class name (when configured), the function name, the comma-joined arguments and the return value at the `verbose` level, and report failures at the `error` level — or `fatal` when `useFatalLevel` is enabled — with the caught error attached, then re-throw it untouched.
  - `withMetadataFactory` (`WithMetadataResolver`) and `withSyncMetadataFactory` (`WithSyncMetadataResolver`) run the wrapped function through `run` with `filePath`, `class` and `function` metadata merged with the output of the `metadata` callback, where the built-in entries win on collision.
  - All middleware factories accept an `ILogResolver`. Calling the returned factory uses the resolver's default transport, while `use(transportName?)` returns the same middleware bound to the selected transport.

  **Dependency injection**

  - `ProxyLogResolver`, `ProxyLogResolverSettings` and the `ProxyLog` it hands out resolve the log resolver from an `IServiceResolver` on every operation, then select a log with `use(transportName?)` or use the default transport. Every `LIFETIME` is supported. Prefer `SINGLETON` or `SCOPED`: a `TRANSIENT` resolver creates new logs per operation, so `run` scopes and `putMetadata` do not carry across operations.

  **Component plugins**

  - `withLockLogging` (`eridu-tech/lock/plugins`), `withSharedLockLogging` (`eridu-tech/shared-lock/plugins`), `withSemaphoreLogging` (`eridu-tech/semaphore/plugins`), `withRateLimiterLogging` (`eridu-tech/rate-limiter/plugins`), `withFileStorageLogging` (`eridu-tech/file-storage/plugins`), `withEventBusLogging` (`eridu-tech/event-bus/plugins`) and `withCircuitBreakerLogging` (`eridu-tech/circuit-breaker/plugins`) log every adapter call through an `ILog`.
  - A successful call is reported as a `debug` entry and a failed call as an `error` entry, which is logged before the error is re-thrown unchanged. Entries are named `<component>.<methodName> succeeded` and `<component>.<methodName> failed`.
  - On success the call arguments and the returned value are merged into the metadata as `<component>.args` and `<component>.result` before the entry is logged.
  - Every call runs inside a `run` scope whose metadata holds the adapter class name as `<component>.adapter`, so calls from several adapters sharing one log stay distinguishable.
  - The plugins need the `debug`, `error`, `run` and `putMetadata` methods, so any `Pick<ILog, "debug" | "error" | "run" | "putMetadata">` is accepted.
  - `withFileStorageLogging` drops the `data` payload of `put` and `putStream` before logging, so written content never reaches the log while the file key and the remaining settings do.

- 9f3250f: `LogLayerLogTransport` now nests logged metadata under an `attributes` field, so user metadata no longer collides with the transport's own `loggedAt` and `spans` metadata.
- 9f3250f: Add `MemoryLogTransport`, which stores log entries in memory and exposes them through `entries`, with `clear()` to remove them. Useful in tests to assert on the entries a log produced.
- 484b415: Hooks passed to `withBeforeHook`, `withAfterHook` and `withOnError` are now always awaited, and the `detach` option has been removed from all three factories.
- 9f3250f: Add `OtelLogTransport`, which forwards log entries to an OpenTelemetry `Log`, defaulting to `logs.getLogger("eridu-tech")`.

  - Levels map to OTel severity numbers, with `verbose` mapped to `TRACE`, and the level name is sent as `severityText`.
  - Logged values become the record `body`.
  - `group`, `metadata`, `error`, and spans in milliseconds are attached as attributes.

  Requires the optional `@opentelemetry/api` peer dependency.

- 9196eb6: Add a secret wrapper that redacts string output and supports serialization.

  ```ts
  import { secret } from "eridu-tech/secret";

  const apiKey = secret("example-api-key");

  console.log(`Using API key: ${apiKey}`); // Using API key: [redacted]
  const rawApiKey = apiKey.get(); // Handle this value carefully.
  ```

## 0.74.0

### Minor Changes

- 83d50bf: Serde is now synchronous.

  `ISerializer.serialize()` and `IDeserializer.deserialize()` return their results directly instead of returning a `Promise`, and `ISerde`/`IFlexibleSerde` inherit the synchronous signatures:

  ```ts
  const serialized = serde.serialize(order);
  const restored = serde.deserialize<Order>(serialized);
  ```

  `ISerdeTransformer` hooks are synchronous too, so custom transformers no longer need to be `async`:

  ```ts
  type SerializedUser = SerializedValueBase & {
    name: string;
    age: number;
  };

  class UserTransformer implements ISerdeTransformer<User, SerializedUser> {
    name = "User";

    isApplicable(value: unknown): boolean {
      return value instanceof User;
    }

    serialize(deserializedValue: User): SerializedUser {
      return {
        version: "1",
        name: deserializedValue.name,
        age: deserializedValue.age,
      };
    }

    deserialize(serializedValue: SerializedUser): User {
      return new User(serializedValue.name, serializedValue.age);
    }
  }
  ```

  - `ISerdeTransformer.isApplicable()`, `serialize()` and `deserialize()` no longer accept or return `Promisable` values.
  - `SuperJsonSerde` now uses the synchronous `superjson` package instead of the async-capable `@eridu-tech/superjson` fork, and `NoOpSerde` returns values directly.
  - Serialization failures throw `UnableToSerializeSerdeError`/`UnableToDeserializeSerdeError` immediately instead of rejecting a promise.
  - The built-in serde transformers exposed by the lock, shared-lock, semaphore, rate-limiter, circuit-breaker and file-storage components, along with the `internalSerializationId()` method of their DI proxies, are now synchronous as a consequence.

  ### Breaking changes

  - `ISerializer.serialize()` and `IDeserializer.deserialize()` no longer return a `Promise`; awaiting their results still works, but chaining `.then()`/`.catch()` does not.
  - `ISerdeTransformer.isApplicable()`, `serialize()` and `deserialize()` no longer return a `Promise`, so `async` transformers no longer type-check as `ISerdeTransformer` implementations. Perform asynchronous work before calling `serialize`/`deserialize`.
  - `internalSerializationId()` on the DI proxies for lock, shared-lock, semaphore, rate-limiter, circuit-breaker and file-storage returns `string` instead of `Promise<string>`.

## 0.73.0

### Minor Changes

- 8f78172: Added a dependency-injection aware middleware binder to the `eridu-tech/http-router/di` entrypoint.

  `bindHttpMiddlewareFactory(container)` returns a binder that turns a middleware registered in the container into an `HttpMiddlewareFn`. The binder takes the middleware's token, resolves the middleware from the container for each request, and invokes it with the middleware arguments:

  ```ts
  import { Container } from "eridu-tech/di";
  import { genericToken } from "eridu-tech/di/contracts";
  import { ExecutionContext } from "eridu-tech/execution-context";
  import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
  import { HttpRouter, defaultHttpRouterAdapter } from "eridu-tech/http-router";
  import { bindHttpMiddlewareFactory } from "eridu-tech/http-router/di";

  import type { HttpMiddleware } from "eridu-tech/http-router/contracts";

  const container = new Container({
    executionContext: new ExecutionContext(new AlsExecutionContextAdapter()),
  });
  const router = new HttpRouter({ router: defaultHttpRouterAdapter() });

  const requestLoggerToken = genericToken<HttpMiddleware>("requestLogger");

  container.registerValue({
    token: requestLoggerToken,
    value: {
      async invoke({ next, req }) {
        console.log(`${req.method} ${req.url}`);
        return next();
      },
    },
  });

  await container.init();

  router.use(bindHttpMiddlewareFactory(container)(requestLoggerToken));
  ```

  - `eridu-tech/http-router/di` exports `bindHttpMiddlewareFactory`.
  - The binder resolves the middleware with `container.resolveOrFail` on every request, so the middleware's lifetime follows its container registration.
  - Both middleware functions and invocable objects (values with an `invoke` method) are supported.
  - The resulting middleware throws `UnexpectedError` when the resolved middleware is not invocable.

- 006e28f: New `UnableTo` errors that describe a circuit breaker adapter failure, available from `eridu-tech/circuit-breaker/contracts`:

  - `UnableToGetStateCircuitBreakerError`
  - `UnableToUpdateStateCircuitBreakerError`
  - `UnableToIsolateCircuitBreakerError`
  - `UnableToTrackFailureCircuitBreakerError`
  - `UnableToTrackSuccessCircuitBreakerError`
  - `UnableToResetCircuitBreakerError`

  They are registered in `CIRCUIT_BREAKER_ERRORS`, so `isCircuitBreakerError()` and `AllCircuitBreakerErrors` include them. Each error wraps the unexpected adapter error as its `cause`, and `getState()`, `runOrFail()`, `isolate()` and `reset()` now document the `UnableTo` error they can throw when the underlying adapter fails, alongside `OpenCircuitBreakerError`.

  The new `handleUnexpectedCircuitBreakerAdapterError` plugin applies that mapping to every adapter method. `CircuitBreakerFactory` wraps the provided adapter with it internally, so `try`/`catch` covers `getState`, `updateState`, `isolate`, `trackFailure`, `trackSuccess` and `reset` and rethrows the matching error with the original error as its cause. Circuit breakers created by the factory, including deserialized ones, therefore only reject with circuit breaker errors.

- 4f8d032: Error instances in `eridu-tech/circuit-breaker/contracts` now expose the circuit `key` they were created for:

  - `OpenCircuitBreakerError.key`
  - `IsolatedCircuitBreakerError.key`
  - `UnableToGetStateCircuitBreakerError.key`
  - `UnableToUpdateStateCircuitBreakerError.key`
  - `UnableToIsolateCircuitBreakerError.key`
  - `UnableToTrackFailureCircuitBreakerError.key`
  - `UnableToTrackSuccessCircuitBreakerError.key`
  - `UnableToResetCircuitBreakerError.key`

  Each `create()` factory passes the key to the error, so it is available as a `readonly` field alongside the existing `message` and `cause`.

- 3b86f22: New `UnableTo` errors that describe an event bus adapter failure, available from `eridu-tech/event-bus/contracts`:

  - `UnableToDispatchEventBusError`
  - `UnableToAddListenerEventBusError`
  - `UnableToRemoveListenerEventBusError`

  They are registered in `EVENT_BUS_ERRORS`, so `isEventBusError()` and `AllEventBusErrors` include them. Each error wraps the unexpected adapter error as its `cause`, and the `IEventListenable` and `IEventDispatcher` methods now document the `UnableTo` error they can throw when the underlying adapter fails.

  The new `handleUnexpectedEventBusAdapterError` plugin applies that mapping to every adapter method. `EventBus` wraps the provided adapter with it internally, so `try`/`catch` covers `dispatch`, `addListener` and `removeListener` and rethrows the matching error with the original error as its cause, including through schema plugins and `withListenerTracking`.

- 4f8d032: Error instances in `eridu-tech/event-bus/contracts` now expose the `eventName` they were created for:

  - `UnableToDispatchEventBusError.eventName`
  - `UnableToAddListenerEventBusError.eventName`
  - `UnableToRemoveListenerEventBusError.eventName`

  Each `create()` factory passes the event name to the error, so it is available as a `readonly` field alongside the existing `message` and `cause`.

- 0bb6d64: Added an `eridu-tech/execution-context/di` entrypoint that exports the directly constructible `ProxyExecutionContext` class. `ProxyExecutionContext` now implements the synchronous `IExecutionContext` contract and resolves the registered context from the container for each operation. Mutations return `IContext` and are no longer awaitable chains that share a single resolution.

  The `executionContextToken` is resolved through the container on every proxy call with `IServiceResolver.resolveOrFail`, so the proxy can be constructed before the container is initialized. Scoped registrations must be used inside `IContainer.run()`. Transient registrations create a new context for each proxy call, so context values are not shared across separate calls; use a singleton or scoped registration when values need to persist.

  ```ts
  import { genericToken, LIFETIME } from "eridu-tech/di/contracts";
  import { ExecutionContext } from "eridu-tech/execution-context";
  import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
  import { ProxyExecutionContext } from "eridu-tech/execution-context/di";

  import type { IExecutionContext } from "eridu-tech/execution-context/contracts";

  const executionContextToken =
    genericToken<IExecutionContext>("executionContext");

  // Register with a container that has already been created.
  container.registerFactory({
    token: executionContextToken,
    factory: () => new ExecutionContext(new AlsExecutionContextAdapter()),
    deps: {},
    lifetime: LIFETIME.SINGLETON,
  });

  export const executionContext = new ProxyExecutionContext({
    container,
    executionContextToken,
  });
  ```

  ### Breaking changes

  - Removed `AsyncExecutionContext` and the asynchronous execution-context contracts (`IAsyncExecutionContext`, `IAsyncContext` and `IAsyncContextChain`). Use `ExecutionContext` and the synchronous `IExecutionContext`/`IContext` contracts instead.
  - `ProxyExecutionContext` now implements `IExecutionContext`: context operations return direct values, `getOr()` takes a synchronous lazy default, and `contains()` takes a synchronous predicate. Mutations return `IContext`, not a `PromiseLike` chain. Separate calls to the proxy resolve independently; chaining from a mutation's returned `IContext` continues on that resolved instance.

- 8c7b5c4: New `UnableTo` errors that describe a file storage adapter failure, available from `eridu-tech/file-storage/contracts`:

  - `UnableToGetPublicUrlFileError`
  - `UnableToGetSignedDownloadUrlFileError`
  - `UnableToGetSignedUploadUrlFileError`
  - `UnableToExistsFileError`
  - `UnableToGetStreamFileError`
  - `UnableToGetBytesFileError`
  - `UnableToGetMetaDataFileError`
  - `UnableToPutFileError`
  - `UnableToPutStreamFileError`
  - `UnableToCopyFileError`
  - `UnableToMoveFileError`
  - `UnableToRemoveManyFileError`
  - `UnableToRemoveByPrefixFileError`

  They are registered in `FILE_STORAGE_ERRORS`, so `isFileError()` and `AllFileErrors` include them. Each error wraps the unexpected adapter error as its `cause`, and the `IReadableFile`, `IFile` and `IFileStorage` methods now document the `UnableTo` error they can throw when the underlying adapter fails, alongside `KeyNotFoundFileError`.

  The new `handleUnexpectedFileStorageAdapterError` plugin applies that mapping to every adapter method. `FileStorage` wraps the provided adapter with it internally, so every `ISignedFileStorageAdapter` method is guarded and rethrows the matching error with the original error as its cause. Files created by the storage, including deserialized ones, therefore only reject with file storage errors.

- 4f8d032: Error instances in `eridu-tech/file-storage/contracts` now expose the file identifiers they were created for:

  - `KeyNotFoundFileError.key`
  - `InvalidKeyFileError.key`
  - `UnableToGetPublicUrlFileError.key`
  - `UnableToGetSignedDownloadUrlFileError.key`
  - `UnableToGetSignedUploadUrlFileError.key`
  - `UnableToExistsFileError.key`
  - `UnableToGetStreamFileError.key`
  - `UnableToGetBytesFileError.key`
  - `UnableToGetMetaDataFileError.key`
  - `UnableToPutFileError.key`
  - `UnableToPutStreamFileError.key`
  - `UnableToCopyFileError.source` and `UnableToCopyFileError.destination`
  - `UnableToMoveFileError.source` and `UnableToMoveFileError.destination`
  - `UnableToRemoveManyFileError.keys`
  - `UnableToRemoveByPrefixFileError.prefix`

  Each `create()` factory passes the identifiers to the error, so they are available as `readonly` fields alongside the existing `message` and `cause`.

- 4f8d032: `HttpError` now exposes arbitrary error data as `details` instead of `payload`, and accepts optional `headers` that the router applies to the error response:

  - `HttpErrorSettings.payload` was renamed to `HttpErrorSettings.details`.
  - `HttpError.payload` was renamed to `HttpError.details`.
  - New `HttpErrorSettings.headers` setting, exposed as `HttpError.headers` (for example `{ "Retry-After": "30" }`).
  - `HttpRouter` still serializes `details` as `payload` in the JSON error body, and now applies `HttpError.headers` to the response.
  - Request body validation errors from `HttpReq` now attach the validation issues through `details`.

- 16e1efe: New `withHttp*Error` middlewares that translate component errors into `HttpError` responses, available from the matching `<module>/middlewares` entry point:

  - `withHttpCircuitBreakerError()` from `eridu-tech/circuit-breaker/middlewares` - maps `OpenCircuitBreakerError`, `IsolatedCircuitBreakerError` and every `UnableTo*CircuitBreakerError` to `503`.
  - `withHttpRateLimiterError()` from `eridu-tech/rate-limiter/middlewares` - maps `BlockedRateLimiterError` to `429` (setting the `RateLimit` and `Retry-After` headers), plus every `UnableTo*RateLimiterError` to `503`.
  - `withHttpLockError()` from `eridu-tech/lock/middlewares` - maps the `Failed*LockError` errors to `409` and every `UnableTo*LockError` to `503`.
  - `withHttpSemaphoreError()` from `eridu-tech/semaphore/middlewares` - maps `LimitReachedSemaphoreError` to `429`, the `Failed*SemaphoreError` errors to `409` and every `UnableTo*SemaphoreError` to `503`.
  - `withHttpSharedLockError()` from `eridu-tech/shared-lock/middlewares` - maps `LimitReachedReaderSemaphoreError` to `429`, every `Failed*` reader/writer error to `409` and every `UnableTo*` error to `503`.
  - `withHttpEventBusError()` from `eridu-tech/event-bus/middlewares` - maps every `UnableTo*EventBusError` to `503`.
  - `withHttpFileStorageError()` from `eridu-tech/file-storage/middlewares` - maps `InvalidKeyFileError` to `400`, `KeyNotFoundFileError` to `404` and every `UnableTo*FileError` to `503`.

  Blocked rate limiter responses also carry the `RateLimit` and `Retry-After` headers.

  Every middleware rethrows errors it does not recognize untouched, preserves the original error as the `HttpError` `cause`, and responds with a fixed message, so keys and other identifiers never leak into the response.

- 3cab268: Added a dependency-injection aware middleware binder to the `eridu-tech/http-router/di` entrypoint.

  `bindHttpMiddlewareFactory(container)` returns a binder that turns a middleware registered in the container into an `HttpMiddlewareFn`. The binder takes the middleware's token, resolves the middleware from the container for each request, and invokes it with the middleware arguments:

  ```ts
  import { Container } from "eridu-tech/di";
  import { genericToken } from "eridu-tech/di/contracts";
  import { ExecutionContext } from "eridu-tech/execution-context";
  import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";
  import { HttpRouter, defaultHttpRouterAdapter } from "eridu-tech/http-router";
  import { bindHttpMiddlewareFactory } from "eridu-tech/http-router/di";

  import type { HttpMiddleware } from "eridu-tech/http-router/contracts";

  const container = new Container({
    executionContext: new ExecutionContext(new AlsExecutionContextAdapter()),
  });
  const router = new HttpRouter({ router: defaultHttpRouterAdapter() });

  const requestLoggerToken = genericToken<HttpMiddleware>("requestLogger");

  container.registerValue({
    token: requestLoggerToken,
    value: {
      async invoke({ next, req }) {
        console.log(`${req.method} ${req.url}`);
        return next();
      },
    },
  });

  await container.init();

  router.use(bindHttpMiddlewareFactory(container)(requestLoggerToken));
  ```

  - `eridu-tech/http-router/di` exports `bindHttpMiddlewareFactory`.
  - The binder resolves the middleware with `container.resolveOrFail` on every request, so the middleware's lifetime follows its container registration.
  - Both middleware functions and invocable objects (values with an `invoke` method) are supported.
  - The resulting middleware throws `UnexpectedError` when the resolved middleware is not invocable.

- ba57729: New `UnableTo` errors that describe a lock adapter failure, available from `eridu-tech/lock/contracts`:

  - `UnableToAcquireLockError`
  - `UnableToReleaseLockError`
  - `UnableToForceReleaseLockError`
  - `UnableToRefreshLockError`
  - `UnableToGetStateLockError`

  They are registered in `LOCK_ERRORS`, so `isLockError()` and `AllLockErrors` include them. Each error wraps the unexpected adapter error as its `cause`, and `getState()` and the `ILockBase` methods now document the `UnableTo` error they can throw when the underlying adapter fails, alongside the existing `Failed*` errors.

  The new `handleUnexpectedLockAdapterError` plugin applies that mapping to every adapter method. `LockFactory` wraps the provided adapter with it internally, so `try`/`catch` covers `acquire`, `release`, `forceRelease`, `refresh` and `getState` and rethrows the matching `UnableTo*LockError` with the original error as its cause. Locks created by the factory, including deserialized ones, therefore only reject with lock errors.

- 4f8d032: Error instances in `eridu-tech/lock/contracts` now expose the lock identifiers they were created for:

  - `FailedAcquireLockError.key`
  - `FailedReleaseLockError.key` and `FailedReleaseLockError.lockId`
  - `FailedRefreshLockError.key` and `FailedRefreshLockError.lockId`
  - `UnableToAcquireLockError.key`
  - `UnableToReleaseLockError.key` and `UnableToReleaseLockError.lockId`
  - `UnableToForceReleaseLockError.key`
  - `UnableToRefreshLockError.key` and `UnableToRefreshLockError.lockId`
  - `UnableToGetStateLockError.key`

  Each `create()` factory passes the identifiers to the error, so they are available as `readonly` fields alongside the existing `message` and `cause`.

- ac1e6f1: New `UnableTo` errors that describe a rate limiter adapter failure, available from `eridu-tech/rate-limiter/contracts`:

  - `UnableToGetStateRateLimiterError`
  - `UnableToUpdateStateRateLimiterError`
  - `UnableToResetRateLimiterError`

  They are registered in `RATE_LIMITER_ERRORS`, so `isRateLimiterError()` and `AllRateLimiterErrors` include them. Each error wraps the unexpected adapter error as its `cause`, and `getState()`, `runOrFail()` and `reset()` now document the `UnableTo` error they can throw when the underlying adapter fails, alongside `BlockedRateLimiterError`.

  The new `handleUnexpectedRateLimiterAdapterError` plugin applies that mapping to every adapter method. `RateLimiterFactory` wraps the provided adapter with it internally, so `try`/`catch` covers `getState`, `updateState` and `reset` and rethrows the matching error with the original error as its cause. Rate limiters created by the factory, including deserialized ones, therefore only reject with rate limiter errors.

- 4f8d032: Error instances in `eridu-tech/rate-limiter/contracts` now expose the rate limiter `key` they were created for:

  - `BlockedRateLimiterError.key`
  - `UnableToGetStateRateLimiterError.key`
  - `UnableToUpdateStateRateLimiterError.key`
  - `UnableToResetRateLimiterError.key`

  Each `create()` factory passes the key to the error, so it is available as a `readonly` field alongside the existing `message`, `state` and `cause`.

- db64e13: Renamed the codec errors to use the `UnableTo` prefix:

  - `EncodingError` to `UnableToEncodeCodecError`
  - `DecodingError` to `UnableToDecodeCodecError`

  The `CODEC_ERRORS` fields were renamed to match:

  - `CODEC_ERRORS.Encoding` to `CODEC_ERRORS.UnableToEncode`
  - `CODEC_ERRORS.Decoding` to `CODEC_ERRORS.UnableToDecode`

  `isCodecError()` keeps its name and now references the renamed classes.

- c653ec3: Renamed the serde errors to use the `UnableTo` prefix:

  - `SerializationSerdeError` to `UnableToSerializeSerdeError`
  - `DeserializationSerdeError` to `UnableToDeserializeSerdeError`

  The `SERDE_ERRORS` fields were renamed to match:

  - `SERDE_ERRORS.Serialization` to `SERDE_ERRORS.UnableToSerialize`
  - `SERDE_ERRORS.Deserialization` to `SERDE_ERRORS.UnableToDeserialize`

  `isSerdeError()` keeps its name and now references the renamed classes.

- b0bb697: New `UnableTo` errors that describe a semaphore adapter failure, available from `eridu-tech/semaphore/contracts`:

  - `UnableToAcquireSemaphoreError`
  - `UnableToReleaseSemaphoreError`
  - `UnableToForceReleaseAllSemaphoreError`
  - `UnableToRefreshSemaphoreError`
  - `UnableToGetStateSemaphoreError`

  They are registered in `SEMAPHORE_ERRORS`, so `isSemaphoreError()` and `AllSemaphoreErrors` include them. Each error wraps the unexpected adapter error as its `cause`, and `getState()` and the `ISemaphoreBase` methods now document the `UnableTo` error they can throw when the underlying adapter fails, alongside the existing `LimitReached`, `FailedRefresh` and `FailedRelease` errors.

  The new `handleUnexpectedSemaphoreAdapterError` plugin applies that mapping to every adapter method. `SemaphoreFactory` wraps the provided adapter with it internally, so `try`/`catch` covers `acquire`, `release`, `forceReleaseAll`, `refresh` and `getState` and rethrows the matching `UnableTo*SemaphoreError` with the original error as its cause. Semaphores created by the factory, including deserialized ones, therefore only reject with semaphore errors.

- 4f8d032: Error instances in `eridu-tech/semaphore/contracts` now expose the semaphore identifiers they were created for:

  - `LimitReachedSemaphoreError.key`
  - `FailedRefreshSemaphoreError.key` and `FailedRefreshSemaphoreError.slotId`
  - `FailedReleaseSemaphoreError.key` and `FailedReleaseSemaphoreError.slotId`
  - `UnableToAcquireSemaphoreError.key`
  - `UnableToReleaseSemaphoreError.key` and `UnableToReleaseSemaphoreError.slotId`
  - `UnableToForceReleaseAllSemaphoreError.key`
  - `UnableToRefreshSemaphoreError.key` and `UnableToRefreshSemaphoreError.slotId`
  - `UnableToGetStateSemaphoreError.key`

  Each `create()` factory passes the identifiers to the error, so they are available as `readonly` fields alongside the existing `message` and `cause`.

- 745f30f: New `UnableTo` errors that describe a shared-lock adapter failure, available from `eridu-tech/shared-lock/contracts`:

  - `UnableToAcquireReaderSemaphoreError`
  - `UnableToReleaseReaderSemaphoreError`
  - `UnableToRefreshReaderSemaphoreError`
  - `UnableToAcquireWriterLockError`
  - `UnableToReleaseWriterLockError`
  - `UnableToRefreshWriterLockError`
  - `UnableToForceReleaseSharedLockError`
  - `UnableToGetStateSharedLockError`

  They are registered in `READER_SEMAPHORE_ERRORS`, `WRITER_LOCK_ERRORS` and `SHARED_LOCK_ERRORS`, so `isSharedLockError()` and `AllSharedLockErrors` include them. Each error wraps the unexpected adapter error as its `cause`, and `getState()` and the `ISharedLockBase` methods now document the `UnableTo` error they can throw when the underlying adapter fails, alongside the existing errors.

  The new `handleUnexpectedSharedLockAdapterError` plugin applies that mapping to every adapter method. `SharedLockFactory` wraps the provided adapter with it internally, so `try`/`catch` covers `acquireWriter`, `releaseWriter`, `refreshWriter`, `acquireReader`, `releaseReader`, `refreshReader`, `forceRelease` and `getState` and rethrows the matching error with the original error as its cause. Shared locks created by the factory, including deserialized ones, therefore only reject with shared lock errors.

- 4f8d032: Error instances in `eridu-tech/shared-lock/contracts` now expose the shared-lock identifiers they were created for.

  Reader semaphore errors:

  - `LimitReachedReaderSemaphoreError.key`
  - `FailedRefreshReaderSemaphoreError.key` and `FailedRefreshReaderSemaphoreError.slotId`
  - `FailedReleaseReaderSemaphoreError.key` and `FailedReleaseReaderSemaphoreError.slotId`
  - `UnableToAcquireReaderSemaphoreError.key`
  - `UnableToReleaseReaderSemaphoreError.key` and `UnableToReleaseReaderSemaphoreError.slotId`
  - `UnableToRefreshReaderSemaphoreError.key` and `UnableToRefreshReaderSemaphoreError.slotId`

  Writer lock errors:

  - `FailedAcquireWriterLockError.key`
  - `FailedReleaseWriterLockError.key` and `FailedReleaseWriterLockError.lockId`
  - `FailedRefreshWriterLockError.key` and `FailedRefreshWriterLockError.lockId`
  - `UnableToAcquireWriterLockError.key` and `UnableToAcquireWriterLockError.lockId`
  - `UnableToReleaseWriterLockError.key` and `UnableToReleaseWriterLockError.lockId`
  - `UnableToRefreshWriterLockError.key` and `UnableToRefreshWriterLockError.lockId`

  Shared-lock errors:

  - `UnableToForceReleaseSharedLockError.key`
  - `UnableToGetStateSharedLockError.key`

  Each `create()` factory passes the identifiers to the error, so they are available as `readonly` fields alongside the existing `message` and `cause`.

- abd9712: The dependency-injection container now resolves services synchronously.

  `IServiceResolver.resolve()`, `resolveOr()`, `resolveOrFail()` and `has()` return their results directly instead of a `Promise`, and `IDynamicServiceRegister.get()`, `getOrFail()` and `has()` are synchronous as well. Service factories are invoked during the resolution call, so errors they throw propagate synchronously rather than rejecting a promise:

  ```ts
  const logger = container.resolveOrFail(LOGGER);
  const hasLogger = container.has(LOGGER);
  ```

  `ServiceFactory` now returns `TRegisteredType` instead of `Promisable<TRegisteredType>`, so factories must be synchronous:

  ```ts
  container.registerFactory({
    token: CONFIG,
    factory: () => ({ apiUrl: "https://api.example.com", timeout: 5000 }),
    deps: {},
    lifetime: LIFETIME.SINGLETON,
  });
  ```

  Lifecycle hooks remain asynchronous: `onInit` and `onDeInit` still accept `Promisable<void>`. Their hook argument now uses `NoInfer<TRegisteredType>`, so it is inferred from the registration instead of widening the registered type.

  ### Breaking changes

  - `IServiceResolver.resolve()`, `resolveOr()`, `resolveOrFail()` and `has()` no longer return a `Promise`; awaiting their results still works, but chaining `.then()`/`.catch()` does not.
  - `IDynamicServiceRegister.get()`, `getOrFail()` and `has()` no longer return a `Promise`.
  - `ServiceFactory` must return the service instance synchronously, so `async` factories no longer type-check. Perform asynchronous setup in the service itself or in an `onInit` hook after construction.

- edc75b6: Added `UnableTo` error guards and registries so adapter failures can be detected without checking every error class:

  - `isUnableToLockError()` / `AllUnableLockErrors` / `UNABLE_LOCK_ERRORS`
  - `isUnableToSemaphoreError()` / `AllUnableSemaphoreErrors` / `UNABLE_SEMAPHORE_ERRORS`
  - `isUnableToRateLimiterError()` / `AllUnableRateLimiterErrors` / `UNABLE_RATE_LIMITER_ERRORS`
  - `isUnableToEventBusError()` / `AllUnableEventBusErrors` / `UNABLE_EVENT_BUS_ERRORS`
  - `isUnableToFileError()` / `AllUnableFileErrors` / `UNABLE_FILE_STORAGE_ERRORS`
  - `isUnableToReaderSemaphoreError()` / `AllUnableReaderSemaphoreErrors` / `UNABLE_READER_SEMAPHORE_ERRORS`
  - `isUnableToWriterLockError()` / `AllUnableWriterLockErrors` / `UNABLE_WRITER_LOCK_ERRORS`
  - `isUnableToSharedLockError()` / `AllUnableSharedLockErrors` / `UNABLE_SHARED_LOCK_ERRORS`

  `LOCK_ERRORS`, `SEMAPHORE_ERRORS`, `RATE_LIMITER_ERRORS`, `EVENT_BUS_ERRORS`, `FILE_STORAGE_ERRORS`, `READER_SEMAPHORE_ERRORS`, `WRITER_LOCK_ERRORS` and `SHARED_LOCK_ERRORS` now spread their matching `UNABLE_*_ERRORS` registry, so the existing `is*Error()` guards and `All*Errors` types keep matching every adapter error.

### Patch Changes

- 8b810d7: Fixed `NotFoundExecutionContextError` missing from `eridu-tech/execution-context/contracts`.

  - `execution-context.errors.ts` was never re-exported by the contracts entrypoint, so `getOrFail()` could throw an error that consumers had no way to import and detect.
  - `NotFoundExecutionContextError` is now exported from `eridu-tech/execution-context/contracts`, alongside the execution context contracts.

## 0.72.0

### Minor Changes

- 2e7f9a1: Removed `SingleResourcePool` from `eridu-tech/generic-pool` because it was not needed.

  `SingleResourcePool` existed to give exactly one caller access to a client at a time, but the same behaviour is already covered by the other pool implementations, so it added no value of its own. Use `QueuePool` when concurrent callers must each borrow a resource, or `NoOpPool` when a client is already exclusive.

  ### Breaking changes

  - `eridu-tech/generic-pool` no longer exports `SingleResourcePool` or its `SinglePoolSettings` type, so imports of those names no longer resolve.

## 0.71.0

### Minor Changes

- 006a5dc: The file-storage contracts now expose a single upsert write path and non-nullable URLs.

  - `IFileStorageAdapter.put()` and `IFileStorageAdapter.putStream()` return `Promise<void>` instead of a boolean indicating whether the file already existed.
  - `IFileStorageAdapter.copy()` and `IFileStorageAdapter.move()` return `Promise<boolean>` and overwrite the destination when it exists, replacing the previous enum-based `copy()`/`move()` and the separate `copyAndReplace()`/`moveAndReplace()` methods.
  - `IFileStorageAdapter.removeMany()` and `IFileStorage.removeMany()` return `Promise<void>`.
  - `IFileUrlAdapter.getPublicUrl()` and `IFileUrlAdapter.getSignedDownloadUrl()` return `Promise<string>` and report failures by throwing instead of returning `null`.
  - `IReadableFile.getPublicUrl()` and `IReadableFile.getSignedDownloadUrl()` follow the same non-nullable contract, returning a URL or throwing when the file is not found or public access is unsupported.
  - `IFile.put()`, `IFile.putStream()` and `IFile.remove()` return `Promise<void>`.
  - `IFile.copyOrFail()` and `IFile.moveOrFail()` no longer throw `KeyExistsFileError`, since `copy()` and `move()` overwrite the destination.
  - `file-storage-adapter.contract.ts` is re-exported as types only from `eridu-tech/file-storage/contracts`.

  ### Breaking changes

  - Removed `IFileStorageAdapter.add()`, `addStream()`, `update()` and `updateStream()`; use `put()`/`putStream()`, which upsert.
  - Removed `IFileStorageAdapter.copyAndReplace()` and `moveAndReplace()`; `copy()` and `move()` now overwrite existing destinations.
  - Removed the `FILE_WRITE_ENUM` constant and `FileWriteEnum` type.
  - Removed `IFile.add()`, `addOrFail()`, `addStream()`, `addStreamOrFail()`, `update()`, `updateOrFail()`, `updateStream()`, `updateStreamOrFail()` and `removeOrFail()`; use `put()`/`putStream()` and `remove()`.
  - Removed `IFile.copyAndReplace()`, `copyAndReplaceOrFail()`, `moveAndReplace()` and `moveAndReplaceOrFail()`; use `copy()`/`move()` or their `*OrFail` variants, which now replace the destination.
  - `IFile.getPublicUrl()` and `IFile.getSignedDownloadUrl()` no longer return `null`; the `getPublicUrlOrFail()` and `getSignedDownloadUrlOrFail()` variants were removed.
  - Removed `KeyExistsFileError`; `FILE_STORAGE_ERRORS` no longer contains a `KeyExists` entry.

- 8f0cce5: `FsFileStorageAdapter` now stores files in a safe, collision-free folder layout.

  - Key segments become nested folders (`"a/b"` → `<location>/N/S_<a>/K/S_<b>`), so `"a"` and `"a/b"` can coexist and long keys stay under the file name limit.
  - New `codec` setting (base64url by default) encodes each segment, so unsafe characters work and `"../secret"` cannot escape the root folder.
  - `copy()` creates the destination folders, and `removeByPrefix("")` deletes the root folder.
  - `init()`/`deInit()` are idempotent and no longer swallow filesystem errors.

- 13f7aac: New `FtpFileStorageAdapter` for storing files on an FTP server, available from `eridu-tech/file-storage/ftp-file-storage-adapter`.

  - The `pool` setting accepts an `IGenericPoolBase<Client>`: an `IGenericPool` (for example `QueuePool` or `SingleResourcePool`) is borrowed from and released on every operation, so concurrent calls do not share one connection.
  - `FtpFactory` is an `IResourceFactory<Client>` for those pools. It opens and logs in with `accessSettings`, applies `timeout` (default `30000`) and `clientSettings`, closes the connection on destroy, and validates idle connections with `pwd()`. A custom `clientFactory` replaces the whole connect step, so use it when connections need custom setup, such as upgrading to FTPS.
  - `ftpPool()` combines the factory with an optional `poolFactory` into a ready-to-use pool.
  - Keys map to nested folders under `location` (default `"/"`), split by `delimiter` (default `"/"`), and each segment is encoded with `codec` (default `Base64UrlCodec`). Unsafe characters work and keys such as `"../secret"` cannot escape the root folder.
  - `pathType` selects POSIX or win32 path handling and defaults to `PATH_TYPE.POSIX`.
  - Implements the full `IFileStorageAdapter` contract, including `putStream()`, `copy()`, `move()`, `removeMany()` and `removeByPrefix()`. `getMetaData()` returns an `etag` derived from the remote size and modification time, and a missing file resolves to `null`/`false` instead of throwing.

  Requires `basic-ftp` as an optional peer dependency.

- 7de51c5: New `generic-pool` component for reusing expensive resources such as database connections or SFTP clients.

  - `eridu-tech/generic-pool/contracts` exposes the `IResourceFactory`, `IGenericPoolBase`, and `IGenericPool` `Poolable` types.
  - `QueuePool` creates resources through an `IResourceFactory` and queues callers in FIFO order when none are idle. The pool size is bounded by `maxResources` (default `10`) and the wait queue by `maxWaitSize` (default `null`, meaning unbounded).
  - Resource recycling goes through `IResourceFactory.validate()`, so an unusable resource is destroyed and replaced instead of being handed to the next caller.
  - `SingleResourcePool` lets exactly one caller use a client at a time, queueing the rest up to `maxWaitSize`.
  - `NoOpPool` hands the same client to every caller and ignores releases, which is useful when a client is already exclusive.
  - `acquireOrFail()` rejects with `UnableToAcquireError` when the pool is closed or the wait queue is full.
  - `eridu-tech/generic-pool` re-exports the implementations, and `eridu-tech/generic-pool/contracts` re-exports the types and errors.

- 7de51c5: New `SftpFileStorageAdapter` for storing files on an SFTP server, available from `eridu-tech/file-storage/sftp-file-storage-adapter`.

  - The `pool` setting accepts a `IGenericPoolBase<SftpClient>`: an `IGenericPool` (for example `QueuePool` or `SingleResourcePool`) is borrowed from and released on every operation, so concurrent calls do not share one connection.
  - `SftpFactory` is an `IResourceFactory<SftpClient>` for those pools. It connects with `SftpClient.ConnectOptions`, ends the connection on destroy, and validates idle connections with `cwd()`.
  - Keys map to nested folders under `location` (default `"/"`), split by `delimiter` (default `"/"`), and each segment is encoded with `codec` (default `Base64UrlCodec`). Unsafe characters work and keys such as `"../secret"` cannot escape the root folder.
  - `pathType` selects POSIX or win32 path handling and defaults to `PATH_TYPE.POSIX`.
  - Implements the full `IFileStorageAdapter` contract, including `putStream()`, `copy()`, `move()`, `removeMany()` and `removeByPrefix()`.

  Requires `ssh2-sftp-client` as a peer dependency.

## 0.70.1

### Patch Changes

- cebeb81: Added `.use(adapter)` support to `withInvalidationFactory`, `withDispatchBeforeFactory`, `withDispatchAfterFactory`, and `withDispatchOnErrorFactory`. Each middleware can now use a specific registered cache or event-bus adapter. Calling the factory directly continues to use the resolver's configured default adapter.

## 0.70.0

### Minor Changes

- b3f8250: Updated `CacheResolver` to initialize and retain adapter-specific caches. Call `init()` before selecting a cache adapter.

  The cache DI entrypoint now exposes `ProxyCacheResolver` as a directly constructible class that resolves the registered resolver lazily from the container. This removes the extra DI factory helper from setup.

  ### Breaking changes

  - Replace `cacheResolverDiFactory(container, token)` with `new ProxyCacheResolver({ container, resolverToken })`.
  - Import `ProxyCacheResolver` from `eridu-tech/cache/di`; the proxy is now a public class constructed with one settings object.

- b3f8250: `CircuitBreakerFactoryResolver` now initializes its adapter-specific factories during `init()`; call it before selecting a factory. The database-specific resolver implementation was removed in favor of the generic adapter resolver.

  The circuit-breaker factory now uses the async-capable serde contract and defaults to `NoOpSerde`. Supply `SuperJsonSerde` or another serde explicitly when serialized circuit breakers must be transformed across a boundary.

  The circuit-breaker DI entrypoint exposes `ProxyCircuitBreakerFactoryResolver` as a directly constructible class that resolves the registered resolver lazily from the container. Construct the proxy directly instead of going through a separate DI factory helper.

  ### Breaking changes

  - Replace `circuitBreakerFactoryResolverDiFactory(container, token)` with `new ProxyCircuitBreakerFactoryResolver({ container, resolverToken })`.
  - Import `ProxyCircuitBreakerFactoryResolver` from `eridu-tech/circuit-breaker/di`; the proxy is now a public class constructed with one settings object.

- 73abed6: `EventBusResolver` now creates and retains one event bus per registered adapter during `init()`. Register listeners with `addListener()` before the application starts; each listener is attached to every configured adapter. `use()` returns a dispatcher for the selected adapter and uses `defaultAdapter` when no adapter name is supplied.

  The new `ProxyEventBusResolver` is available from `eridu-tech/event-bus/di`. It resolves the registered resolver from the DI container and returns lightweight dispatchers. Register the resolver as a singleton, and call the proxy's `addListener()` before `container.init()`.

  ### Breaking changes

  - `IEventBusResolver.use()` now returns `IEventDispatcher` rather than a listenable `IEventBus`; register listeners on the resolver with `addListener()`.
  - `EventBusResolver.setEventMapType()` and `setEventMapSchema()` were removed. Configure the event map type and schema when constructing the resolver.

- b3f8250: `FileStorageResolver` initializes and retains its adapter-specific storage instances during `init()`; call it before selecting a storage adapter.

  File serialization now uses the async-capable serde contract and defaults to `NoOpSerde`. Supply `SuperJsonSerde` or another serde explicitly when file objects must be transformed across a serialization boundary.

  The file-storage DI entrypoint exposes `ProxyFileStorageResolver` as a directly constructible class that resolves the registered resolver lazily from the container. Construct the proxy directly instead of going through a separate DI factory helper.

  ### Breaking changes

  - Replace `fileStorageResolverDiFactory(container, token)` with `new ProxyFileStorageResolver({ container, resolverToken })`.
  - Import `ProxyFileStorageResolver` from `eridu-tech/file-storage/di`; the proxy is now a public class constructed with one settings object.

- b3f8250: `LockFactoryResolver` initializes and retains an adapter-specific factory for each registered adapter during `init()`; call it before selecting a factory.

  Lock serialization now uses the async-capable serde contract and defaults to `NoOpSerde`. Supply `SuperJsonSerde` or another serde explicitly when locks must be transformed across a serialization boundary.

  The lock DI entrypoint exposes `ProxyLockFactoryResolver` as a directly constructible class that resolves the registered resolver lazily from the container, eliminating the separate DI factory helper. Proxy settings support the default TTL and lock ID generator.

  ### Breaking changes

  - Replace `lockFactoryResolverDiFactory(container, token)` with `new ProxyLockFactoryResolver({ container, resolverToken })`.
  - Import `ProxyLockFactoryResolver` from `eridu-tech/lock/di`; the proxy is now a public class constructed with one settings object.

- b3f8250: `RateLimiterFactoryResolver` initializes and retains adapter-specific factories during `init()`; call it before selecting a factory. The database-specific resolver implementation was removed in favor of the generic adapter resolver.

  Rate-limiter serialization now uses the async-capable serde contract and defaults to `NoOpSerde`. Supply `SuperJsonSerde` or another serde explicitly when rate limiters must be transformed across a serialization boundary.

  The rate-limiter DI entrypoint exposes `ProxyRateLimiterFactoryResolver` as a directly constructible class that resolves the registered resolver lazily from the container. Construct the proxy directly instead of going through a separate DI factory helper.

  ### Breaking changes

  - Replace `rateLimiterFactoryResolverDiFactory(container, token)` with `new ProxyRateLimiterFactoryResolver({ container, resolverToken })`.
  - Import `ProxyRateLimiterFactoryResolver` from `eridu-tech/rate-limiter/di`; the proxy is now a public class constructed with one settings object.

- b3f8250: `SemaphoreFactoryResolver` initializes and retains adapter-specific factories during `init()`; call it before selecting a factory.

  Semaphore serialization now uses the async-capable serde contract and defaults to `NoOpSerde`. Supply `SuperJsonSerde` or another serde explicitly when semaphores must be transformed across a serialization boundary.

  The semaphore DI entrypoint exposes `ProxySemaphoreFactoryResolver` as a directly constructible class that resolves the registered resolver lazily from the container, eliminating the separate DI factory helper. Proxy settings support the default TTL and slot ID generator.

  ### Breaking changes

  - Replace `semaphoreFactoryResolverDiFactory(container, token)` with `new ProxySemaphoreFactoryResolver({ container, resolverToken })`.
  - Import `ProxySemaphoreFactoryResolver` from `eridu-tech/semaphore/di`; the proxy is now a public class constructed with one settings object.

- b3f8250: `SharedLockFactoryResolver` initializes and retains adapter-specific factories during `init()`; call it before selecting a factory.

  Shared-lock serialization now uses the async-capable serde contract and defaults to `NoOpSerde`. Supply `SuperJsonSerde` or another serde explicitly when shared locks must be transformed across a serialization boundary.

  The shared-lock DI entrypoint exposes `ProxySharedLockFactoryResolver` as a directly constructible class that resolves the registered resolver lazily from the container, eliminating the separate DI factory helper. Proxy settings support the default TTL and lock ID generator.

  ### Breaking changes

  - Replace `sharedLockFactoryResolverDiFactory(container, token)` with `new ProxySharedLockFactoryResolver({ container, resolverToken })`.
  - Import `ProxySharedLockFactoryResolver` from `eridu-tech/shared-lock/di`; the proxy is now a public class constructed with one settings object.

- eed533b: Added an `eridu-tech/transaction-context/di` entrypoint that exports the directly constructible `ProxyTransactionContextResolver` class.

  `ProxyTransactionContextResolver` implements `ITransactionContextResolver` and resolves the registered `TransactionContextResolver` from a dependency-injection container. The `resolverToken` is resolved through the container on every operation with `IServiceResolver.resolveOrFail`, so the proxy can be constructed at any point and every lifetime is supported: singleton and transient registrations can be used once `IContainer.init()` has been awaited, while scoped registrations are resolved per operation and must be used inside `IContainer.run()`.

  ```ts
  import { TransactionContextResolver } from "eridu-tech/transaction-context";
  import { ProxyTransactionContextResolver } from "eridu-tech/transaction-context/di";

  const transactionContextResolver = new TransactionContextResolver({
    adapters: { primary: adapter },
    defaultAdapter: "primary",
    executionContext,
  });
  container.registerValue({
    token: TransactionContextResolver,
    value: transactionContextResolver,
  });

  const transactionContext = new ProxyTransactionContextResolver({
    container,
    resolverToken: TransactionContextResolver,
  });

  await container.init();

  await transactionContext.run(async () => {
    // delegates to the resolved TransactionContextResolver
  });
  ```

  `run()` and `afterCommit()` resolve the registered resolver and delegate to it. `use(adapterName?)` returns a lightweight `ITransactionRunner` whose `run()` resolves the registered resolver the first time it is invoked.

  ### Notes

  - Configure the proxy with a `ProxyTransactionContextResolverSettings` object (`container` and `resolverToken`).
  - Follows the same pattern as the other `Proxy*` classes exported from the `*/di` entrypoints (see `proxy-resolver-di-helpers`).

- b3f8250: Updated `TransactionContextResolver` to initialize and retain a transaction context for each registered adapter. Call `init()` before selecting an adapter or registering after-commit hooks.
- 40afa5d: Added `TransactionContextResolver` for dynamically selecting between registered transaction adapters.

  `TransactionContextResolver` registers named transaction adapters and resolves one into an `ITransactionRunner` through `use(adapterName?)`. Because `ITransactionContextResolver` extends `ITransactionHooks`, the returned runner exposes `run()` while the resolver itself exposes `afterCommit()`.

  ```ts
  import { TransactionContextResolver } from "eridu-tech/transaction-context";

  const transactionContextResolver = new TransactionContextResolver({
    adapters: { primary: adapter },
    defaultAdapter: "primary",
    executionContext,
  });

  await transactionContextResolver.use().run(async () => {
    // ...
  });
  ```

  - `use(adapterName?)` resolves the named adapter to an `ITransactionRunner`, defaulting to `defaultAdapter`. It throws `DefaultAdapterNotDefinedError` when no name is given and no default is configured, and `UnregisteredAdapterError` for an unknown name.
  - `eridu-tech/transaction-context` exports `TransactionContextResolver` and `TransactionContextResolverSettings`, and `eridu-tech/transaction-context/contracts` exports the `ITransactionContextResolver` contract.

  Reworked the `withTransactionFactory` middleware to the same resolver-based pattern as the other middleware factories:

  - `withTransactionFactory(transactionContextResolver)` now takes a `RunTransactionResolver` (a narrowed form of `ITransactionContextResolver`) and returns a `WithTransaction` that is also a `WithTransactionResolver`.
  - Calling the returned factory uses the resolver's default adapter; `withTransaction.use("adapter")` runs the wrapped function through a specific registered adapter.
  - The propagation mode moved into a `WithTransactionSettings` object and still defaults to `TRANSACTION_PROPAGATION.REQUIRED`.
  - `eridu-tech/transaction-context/middlewares` exports `RunTransactionResolver`, `WithTransaction`, `WithTransactionSettings` and `WithTransactionResolver`.

  ```ts
  import { withTransactionFactory } from "eridu-tech/transaction-context/middlewares";

  const withTransaction = withTransactionFactory(transactionContextResolver);

  const createUserInTransaction = use(createUser, withTransaction());

  const createUserInExistingTransaction = use(
    createUser,
    withTransaction({ propagation: TRANSACTION_PROPAGATION.MANDATORY })
  );

  const createUserOnPrimary = use(createUser, withTransaction.use("primary")());
  ```

  ### Breaking changes

  - `withTransactionFactory` now takes a transaction context resolver instead of a single transaction context, and returns a callable middleware factory with an additional `use(adapter?)` method.
  - The propagation mode is passed in a settings object — `withTransaction({ propagation })` — instead of as the factory's positional argument. `withTransaction(TRANSACTION_PROPAGATION.MANDATORY)` no longer compiles.

  ### Notes

  - The `eridu-tech/transaction-context/di` entrypoint exports `ProxyTransactionContextResolver`, which wraps this resolver, resolves it lazily through the container, and supports every lifetime (see `transaction-context-di-proxy`).
  - `MultiTransactionHooks` (`transaction-context/implementations/derivables/multi-transaction-hooks`) is internal: it is marked `@internal`, is not exported from any public entrypoint, and is therefore excluded from the generated API documentation. It backs `TransactionContextResolver.afterCommit()` by forwarding a registered hook to every registered adapter that currently has an active transaction.

## 0.69.0

### Minor Changes

- 1fae1d7: Added a dependency-injection aware controller binder to the `eridu-tech/http-router/di` entrypoint.

  `bindHttpFactory(container)` returns a binder that turns a controller method into an `HttpHandlerFn`. The binder takes the controller's token and the name of one of its handler methods, resolves the controller from the container for each request, and invokes the bound method:

  ```ts
  import { bindHttpFactory } from "eridu-tech/http-router/di";
  import type { HttpHandlerFn } from "eridu-tech/http-router/contracts";

  class UsersController {
    getUser: HttpHandlerFn = ({ text }) => text("Hi from UsersController");
  }

  const bindHttp = bindHttpFactory(container);

  router.endpoint({
    method: "GET",
    url: "/users/:id",
    handler: bindHttp(UsersController, "getUser"),
  });
  ```

  - `eridu-tech/http-router/di` exports `bindHttpFactory`.
  - The binder resolves the controller with `container.resolveOrFail` on every request, so the controller's lifetime follows its container registration.
  - The resulting handler throws `UnexpectedError` when the bound member is not invocable.

- 1fae1d7: Removed the request-scoping HTTP middleware and the `REQUEST` token from the `eridu-tech/http-router/di` entrypoint.

  `registerRequest(container)` declared the `REQUEST` token as a dynamic token and returned an `HttpMiddlewareFn` that ran the rest of the request inside `container.run()`, with the incoming `IHttpReq` registered under `REQUEST`. It was removed because it will be rewritten using the new DI module component. `registerRequest`, the `REQUEST` token and their tests are removed.

  ### Breaking changes

  - `eridu-tech/http-router/di` no longer exports `registerRequest`.
  - `eridu-tech/http-router/di` no longer exports the `REQUEST` token (`DiToken<IHttpReq>`).
  - Registering the middleware with `router.use(registerRequest(container))` or resolving `REQUEST` from the container no longer compiles.

  ### Migration

  The request-scoping middleware is planned to be reintroduced, rewritten using the new DI module component. Until then, no replacement is available.

## 0.68.0

### Minor Changes

- 5d29bd7: Added dependency-injection aware factory resolver helpers for the cache, circuit breaker, file storage, lock, rate limiter, semaphore and shared lock modules. Each helper takes a container and the token its resolver is registered under, and returns a proxy that delegates to that resolver once `IContainer.init()` has run, so a resolver can be pulled from the container instead of being constructed by hand.

  ```ts
  import { Container } from "eridu-tech/di";
  import { CacheResolver } from "eridu-tech/cache";
  import { cacheResolverDiFactory } from "eridu-tech/cache/di";
  import { NoOpCacheAdapter } from "eridu-tech/cache/no-op-cache-adapter";
  import { ExecutionContext } from "eridu-tech/execution-context";
  import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

  const executionContext = new ExecutionContext(
    new AlsExecutionContextAdapter()
  );
  const container = new Container({ executionContext });

  const cacheResolver = new CacheResolver({
    adapters: { memory: new NoOpCacheAdapter() },
    defaultAdapter: "memory",
  });
  container.registerValue({ token: CacheResolver, value: cacheResolver });

  // Create the proxy before init(), then use it after init() has run.
  const cache = cacheResolverDiFactory(container, CacheResolver);

  await container.init();

  await cache.put("key", "value");
  await cache.use("memory").get("key");
  ```

  - `eridu-tech/cache/di` exports `cacheResolverDiFactory(container, cacheResolverToken)`, returning an `ICacheResolver & ICache` proxy.
  - `eridu-tech/circuit-breaker/di` exports `circuitBreakerFactoryResolverDiFactory(container, circuitBreakerFactoryResolverToken)`, returning an `ICircuitBreakerFactoryResolver & ICircuitBreakerFactory` proxy.
  - `eridu-tech/file-storage/di` exports `fileStorageResolverDiFactory(container, fileStorageResolverToken)`, returning an `IFileStorageResolver & IFileStorage` proxy.
  - `eridu-tech/lock/di` exports `lockFactoryResolverDiFactory(container, lockFactoryResolverToken)`, returning an `ILockFactoryResolver & ILockFactory` proxy.
  - `eridu-tech/rate-limiter/di` exports `rateLimiterFactoryResolverDiFactory(container, rateLimiterFactoryResolverToken)`, returning an `IRateLimiterFactoryResolver & IRateLimiterFactory` proxy.
  - `eridu-tech/semaphore/di` exports `semaphoreFactoryResolverDiFactory(container, semaphoreFactoryResolverToken)`, returning an `ISemaphoreFactoryResolver & ISemaphoreFactory` proxy.
  - `eridu-tech/shared-lock/di` exports `sharedLockFactoryResolverDiFactory(container, sharedLockFactoryResolverToken)`, returning an `ISharedLockFactoryResolver & ISharedLockFactory` proxy.

  ### Details

  - The token is resolved once during `container.init()`, so the helper must be created before `init()` is awaited. Until then, `use()` and the delegated operations throw.
  - The token must be registered; otherwise `container.init()` throws `CanNotResolveServiceDiError`.
  - The returned proxy implements both the resolver interface and the operations interface of its module, so it can be used directly without calling `use()`: operations run against the resolver's default adapter, while `use(adapterName)` selects a specific one.
  - Every helper is typed with a `TAdapters` generic that defaults to `string`, so the registered adapter names can be narrowed at the call site.

- f769c1d: Added token aliases to the DI container, so an existing service can be resolved through additional tokens.

  ```ts
  import { Container } from "eridu-tech/di";
  import { genericToken } from "eridu-tech/di/contracts";
  import { ExecutionContext } from "eridu-tech/execution-context";
  import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

  const executionContext = new ExecutionContext(
    new AlsExecutionContextAdapter()
  );
  const container = new Container({ executionContext });

  const IDATABASE = genericToken<IDatabase>("Database service");
  const DATABASE_ALIAS = genericToken<IDatabase>(
    "Alias for the database service"
  );

  container.registerAlias({
    target: IDATABASE,
    alias: DATABASE_ALIAS,
  });
  ```

  - `container.registerAlias({ target, alias })` registers `alias` as another token for the service registered under `target`, so resolving either token returns the same instance.
  - `eridu-tech/di/contracts` exports the `AliasRegistration<TRegisteredType>` type used by the new method.
  - An alias is registered as a `Singleton` service that depends on its target, so the target must be a singleton (a value registered with `registerValue()` qualifies).

- 126c0e4: Reworked the DI container contracts: dependencies can be marked as optional, registrations can run their own lifecycle hooks, and container-wide hooks can now declare the dependencies they need as tokens.

  ```ts
  import { Container } from "eridu-tech/di";
  import {
    genericToken,
    optionalToken,
    LIFETIME,
  } from "eridu-tech/di/contracts";
  import { ExecutionContext } from "eridu-tech/execution-context";
  import { AlsExecutionContextAdapter } from "eridu-tech/execution-context/als-execution-context-adapter";

  const CONFIG = genericToken<Config>("CONFIG");
  const CACHE = genericToken<Cache>("CACHE");

  const container = new Container({
    executionContext: new ExecutionContext(new AlsExecutionContextAdapter()),
  });

  // Container-wide hooks can declare the tokens they need; the container resolves
  // them before the listener runs.
  container.onInit({ config: CONFIG }, ({ config }) => config.warmUp());
  container.onDeInit({ config: CONFIG }, ({ config }) => config.dispose());

  container.registerFactory({
    token: CONFIG,
    // CACHE is optional: when it is never registered the factory receives
    // `undefined` instead of the graph failing validation.
    deps: { cache: optionalToken(CACHE) },
    factory: ({ cache }) => loadConfig(cache),
    lifetime: LIFETIME.SINGLETON,
    // Per-registration hooks receive the resolved service instance.
    onInit: (config) => config.warmUp(),
  });

  await container.init();
  await container.deInit();
  ```

  ## Added

  - **Optional dependencies.** `optionalToken(token)` creates an optional variant of a token. The variant is a distinct token, so the original stays a required dependency elsewhere: one service can require a dependency while another only optionally depends on it. An optional dependency that was never registered is dropped from the graph, so `container.init()` succeeds and the factory receives `undefined` for it (typed as `TRegisteredType | undefined`). Registered optional dependencies behave exactly like required ones, including lifetime/edge and cycle validation.
  - **Per-registration lifecycle hooks.** `FactoryRegistration` and `ValueRegistration` accept `onInit` / `onDeInit`, which receive the resolved service instance. `onInit` runs during `container.init()` once the service is available, and `onDeInit` runs during `container.deInit()`. Hooks are only available on singleton registrations.
  - **Declarative container hook listeners.** `container.onInit(...)` and `container.onDeInit(...)` now accept a dependency record of `DiToken`s next to the listener — `container.onInit({ config: CONFIG }, ({ config }) => ...)` — so the container resolves those tokens first and passes them to the listener. The record supports required and `optionalToken` dependencies. `container.onInit(listener)` / `container.onDeInit(listener)` register a listener that needs no dependencies. Hook execution is otherwise unchanged: registration order, `onInit` during `container.init()` and `onDeInit` during `container.deInit()`, no registration after `container.init()` or inside a run scope, a rejecting `onInit` leaves the container terminated, and `onDeInit` runs every hook even if one rejects.
  - Added the `ContainerListener<TDeps>` and `EmptyListener` types to `eridu-tech/di/contracts`.
  - Added the `ServiceHooks<TRegisteredType>`, `FactoryRegistrationBase<TDeps, TRegisteredType>`, `FactoryRegistrationSingleton<TDeps, TRegisteredType>`, and `FactoryRegistrationNoneSingleton<TDeps, TRegisteredType>` types to `eridu-tech/di/contracts`. `FactoryRegistration` is now a union of the singleton variant (which carries the hooks) and the non-singleton variant.
  - Renamed the `EmptyDepRecord` type to `EmptyRecord`.

  ## Breaking changes

  - Renamed the container-wide hooks: `IContainerHooks.onContainerInit()` and `onContainerDeInit()` are now `onInit()` and `onDeInit()`, and their listeners receive the resolved dependencies instead of the container's service resolver. `IContainerHooks` also moved off `IServiceRegister` and onto `IContainer`, so the hooks are registered on the container itself.
  - The `DiHook` type is no longer exported from `eridu-tech/di/contracts`; hook listeners are typed by `ContainerListener<TDeps>` and `EmptyListener`.
  - Removed the `FactoryRegistrationOverride` type. `container.overrideFactory()` now takes `FactoryRegistrationBase`, the dependency-injection settings shared by every factory registration.
  - Renamed the exported `EmptyDepRecord` type to `EmptyRecord`, so imports of the old name no longer resolve.
  - Removed the service-provider registration API (`IServiceProviderRegister`, `ServiceProviderFn`, `IServiceProvider`, `ServiceProvider`, and `IServiceRegister.registerProvider`) as part of dropping the `providers` module; see the `removed-providers-module` changeset for the migration.

  ## Migration

  ### Container-wide hooks

  Declare the tokens the hook needs instead of resolving them from the container.

  **Before:**

  ```ts
  container.onContainerInit(async (resolver) => {
    const config = await resolver.resolveOrFail(CONFIG);
    config.warmUp();
  });

  container.onContainerDeInit(async (resolver) => {
    const config = await resolver.resolveOrFail(CONFIG);
    config.dispose();
  });
  ```

  **After:**

  ```ts
  container.onInit({ config: CONFIG }, ({ config }) => {
    config.warmUp();
  });

  container.onDeInit({ config: CONFIG }, ({ config }) => {
    config.dispose();
  });
  ```

  ### Per-registration hooks

  Move hooks that belong to a single service onto its registration.

  **Before:**

  ```ts
  container.registerFactory({
    token: CONFIG,
    deps: {},
    factory: () => createConfig(),
    lifetime: LIFETIME.SINGLETON,
  });

  container.onContainerInit(async (resolver) => {
    const config = await resolver.resolveOrFail(CONFIG);
    config.warmUp();
  });

  container.onContainerDeInit(async (resolver) => {
    const config = await resolver.resolveOrFail(CONFIG);
    config.dispose();
  });
  ```

  **After:**

  ```ts
  container.registerFactory({
    token: CONFIG,
    deps: {},
    factory: () => createConfig(),
    lifetime: LIFETIME.SINGLETON,
    onInit: (config) => {
      config.warmUp();
    },
    onDeInit: (config) => {
      config.dispose();
    },
  });
  ```

- 3b638b4: Extracted the serde conformance tests out of the lock, semaphore, shared lock and file storage test suites into dedicated serde test-suite functions, so the serde behaviour can be exercised on its own or alongside the existing suite.

  ```ts
  import { beforeEach, describe, expect, test } from "vitest";
  import { LockFactory } from "eridu-tech/lock";
  import { MemoryLockAdapter } from "eridu-tech/lock/memory-lock-adapter";
  import {
    lockFactorySerdeTestSuite,
    lockFactoryTestSuite,
  } from "eridu-tech/lock/test-utilities";
  import { Serde } from "eridu-tech/serde";
  import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";

  describe("class: MyLockFactory", () => {
    const createLockFactory = () => {
      const serde = new Serde(new SuperJsonSerdeAdapter());
      const lockFactory = new LockFactory({
        serde,
        adapter: new MemoryLockAdapter(),
      });
      return { lockFactory, serde };
    };

    lockFactoryTestSuite({
      createLockFactory,
      beforeEach,
      describe,
      expect,
      test,
    });

    lockFactorySerdeTestSuite({
      createLockFactory,
      beforeEach,
      describe,
      expect,
      test,
    });
  });
  ```

  - `eridu-tech/lock/test-utilities` exports `lockFactorySerdeTestSuite` and `LockFactorySerdeTestSuiteSettings`.
  - `eridu-tech/semaphore/test-utilities` exports `semaphoreFactorySerdeTestSuite` and `SemaphoreFactorySerdeTestSuiteSettings`.
  - `eridu-tech/shared-lock/test-utilities` exports `sharedLockFactorySerdeTestSuite` and `SharedLockFactorySerdeTestSuiteSettings`.
  - `eridu-tech/file-storage/test-utilities` exports `fileStorageSerdeTestSuite` and `FileStorageSerdeTestSuiteSettings`.

  Each new function accepts the vitest `expect` / `test` / `describe` / `beforeEach` APIs plus the matching `create<Name>` callback, which returns the created instance together with the `serde` it was built with. It registers tests that serialize and deserialize the instance through that `serde` and assert its state afterwards.

  ### Breaking changes

  - `lockFactoryTestSuite`, `semaphoreFactoryTestSuite`, `sharedLockFactoryTestSuite` and `fileStorageTestSuite` no longer register the serde tests.
  - The `excludeSerdeTests` setting was removed from those four test suites.

  ### Migration

  Call the matching serde test-suite next to the existing one, passing the same `create<Name>` callback, so the previous coverage is preserved (see the example above). Remove the `excludeSerdeTests` setting; omit the serde test-suite instead to skip those tests.

- 3521df2: The lock, shared-lock, semaphore, rate-limiter and circuit-breaker middlewares now take a factory resolver instead of a single factory, and expose a `use(adapterName)` method for selecting a specific adapter. This mirrors `withCacheFactory`, so the value can be passed straight from the matching `eridu-tech/*/di` helper or constructed with the `*FactoryResolver` class.

  ```ts
  import { withLockFactory } from "eridu-tech/lock/middlewares";
  import { LockFactoryResolver } from "eridu-tech/lock";
  import { MemoryLockAdapter } from "eridu-tech/lock/memory-lock-adapter";

  const lockFactoryResolver = new LockFactoryResolver({
    adapters: { memory: new MemoryLockAdapter() },
    defaultAdapter: "memory",
  });

  const withLock = withLockFactory(lockFactoryResolver);

  // Uses the default adapter.
  await use(processJob, withLock({ key: ([jobId]) => `job:${jobId}` }))("1");

  // Uses the explicit adapter.
  await use(
    processJob,
    withLock.use("memory")({ key: ([jobId]) => `job:${jobId}` })
  )("1");
  ```

  - `withLockFactory`, `withSharedLockFactory`, `withSemaphoreFactory`, `withRateLimiterFactory` and `withCircuitBreakerFactory` now accept an `I<Name>FactoryResolver` and return a callable that is also a resolver. Calling the result uses the resolver's default adapter; `use(adapterName)` selects a specific one.
  - `eridu-tech/lock/middlewares` exports `CreateLockResolver`, `WithLock` and `WithLockResolver`.
  - `eridu-tech/shared-lock/middlewares` exports `CreateSharedLockResolver`, `WithSharedLock` and `WithSharedLockResolver`.
  - `eridu-tech/semaphore/middlewares` exports `CreateSemaphoreResolver`, `WithSemaphore` and `WithSemaphoreResolver`.
  - `eridu-tech/rate-limiter/middlewares` exports `CreateRateLimiterResolver`, `WithRateLimiter` and `WithRateLimiterResolver`.
  - `eridu-tech/circuit-breaker/middlewares` exports `CreateCircuitBreakerResolver`, `WithCircuitBreaker` and `WithCircuitBreakerResolver`.

  ### Breaking changes

  - The five middleware factories no longer accept a bare factory. Passing a `LockFactory`, `SharedLockFactory`, `SemaphoreFactory`, `RateLimiterFactory` or `CircuitBreakerFactory` no longer compiles; pass the matching resolver instead.

  ### Migration

  **Before:**

  ```ts
  const lockFactory = new LockFactory({ adapter: new MemoryLockAdapter() });
  const withLock = withLockFactory(lockFactory);
  ```

  **After:**

  ```ts
  const lockFactoryResolver = new LockFactoryResolver({
    adapters: { memory: new MemoryLockAdapter() },
    defaultAdapter: "memory",
  });
  const withLock = withLockFactory(lockFactoryResolver);
  ```

- c7aa991: Removed the dependency-injection aware middleware registrars and their `eridu-tech/*/middlewares/di` package exports.

  The registrars resolved a middleware's dependency from an `IContainer` and returned the same middleware the matching factory produces. The same result is available by resolving the dependency from the container and passing it to the factory, so the DI-specific copies were redundant.

  - Removed the `eridu-tech/cache/middlewares/di` entry point (`registerWithCache`, `registerWithInvalidation`).
  - Removed the `eridu-tech/circuit-breaker/middlewares/di` entry point (`registerWithCircuitBreaker`).
  - Removed the `eridu-tech/event-bus/middlewares/di` entry point (`registerWithDispatchBefore`, `registerWithDispatchAfter`, `registerWithDispatchOnError`).
  - Removed the `eridu-tech/lock/middlewares/di` entry point (`registerWithLock`).
  - Removed the `eridu-tech/rate-limiter/middlewares/di` entry point (`registerWithRateLimiter`).
  - Removed the `eridu-tech/semaphore/middlewares/di` entry point (`registerWithSemaphore`).
  - Removed the `eridu-tech/shared-lock/middlewares/di` entry point (`registerWithSharedLock`).
  - Removed the `eridu-tech/transaction-context/middlewares/di` entry point (`registerWithTransaction`, `registerWithAfterCommit`).

  ### Breaking changes

  - The `eridu-tech/*/middlewares/di` package exports no longer resolve.

  ### Migration

  Resolve the dependency from the container and pass it to the matching middleware factory. The `eridu-tech/*/di` resolver helpers return a proxy that delegates to the container once `IContainer.init()` has run, so the helper can be created before `init()` and used after it.

  **Before:**

  ```ts
  import { registerWithLock } from "eridu-tech/lock/middlewares/di";

  const withLock = registerWithLock(container, LOCK_FACTORY);
  ```

  **After:**

  ```ts
  import { lockFactoryResolverDiFactory } from "eridu-tech/lock/di";
  import { withLockFactory } from "eridu-tech/lock/middlewares";

  const lockFactory = lockFactoryResolverDiFactory(container, LOCK_FACTORY);
  const withLock = withLockFactory(lockFactory);
  ```

  The resolver proxy reads from the container once during `IContainer.init()`.

- 668b9fe: Removed the `providers` module and its `eridu-tech/providers/*` package exports.

  The module bundled dependency-injection aware service providers for the MongoDB, MySQL, PostgreSQL, Redis and SQLite clients, plus the Kysely providers layered on top of them. The container service-provider pattern they were built on turned out to be insufficient and too constrained to scale: it was not flexible enough to describe how applications actually wire their infrastructure, and it made the DI container glue code hard to maintain. The providers and the container API they relied on are gone.

  - Removed the `eridu-tech/providers/mongodb-provider`, `eridu-tech/providers/mysql-provider`, `eridu-tech/providers/postgres-provider`, `eridu-tech/providers/redis-provider` and `eridu-tech/providers/sqlite-provider` entry points, along with their `mongodbProvider` / `mysqlProvider` / `postgresProvider` / `redisProvider` / `sqliteProvider` functions, their `MONGODB_CLIENT` / `MYSQL_CLIENT` / `POSTGRES_CLIENT` / `REDIS_CLIENT` / `SQLITE_CLIENT` tokens and their settings types.
  - Removed the `eridu-tech/providers/kysely-mysql-provider`, `eridu-tech/providers/kysely-postgres-provider` and `eridu-tech/providers/kysely-sqlite-provider` entry points, along with their `kyselyMysqlProvider` / `kyselyPostgresProvider` / `kyselySqliteProvider` functions, their `KYSELY_MYSQL` / `KYSELY_POSTGRES` / `KYSELY_SQLITE` tokens and their settings types.

  ### Breaking changes

  - Removed the container service-provider registration API: `Container.registerProvider`, `IServiceRegister.registerProvider`, `ServiceProviderFn`, `IServiceProvider` and `IServiceProviderRegister`.
  - Removed every `eridu-tech/providers/*` package export listed above, so imports from the `providers` module no longer resolve.

  ### Migration

  Register the client yourself with `registerFactory` and move the work the provider used to do into the per-registration `onInit` / `onDeInit` hooks:

  **Before:**

  ```ts
  import { Container } from "eridu-tech/di";
  import {
    sqliteProvider,
    SQLITE_CLIENT,
  } from "eridu-tech/providers/sqlite-provider";

  const container = new Container({ executionContext });

  container.registerProvider(sqliteProvider({ filename: ":memory:" }));

  await container.init();
  await container.deInit();
  ```

  **After:**

  ```ts
  import Sqlite, { type Database } from "better-sqlite3";
  import { Container } from "eridu-tech/di";
  import { genericToken, LIFETIME } from "eridu-tech/di/contracts";

  const SQLITE_CLIENT = genericToken<Database>("SQLITE_CLIENT");

  const container = new Container({ executionContext });

  container.registerFactory({
    token: SQLITE_CLIENT,
    deps: {},
    factory: () => new Sqlite(":memory:"),
    lifetime: LIFETIME.SINGLETON,
    onInit: (client) => {
      client.pragma("journal_mode = WAL");
    },
    onDeInit: (client) => {
      client.close();
    },
  });

  await container.init();
  await container.deInit();
  ```

## 0.67.0

### Minor Changes

- a420b90: Added a dependency-injection aware HTTP middleware that opens a container scope for each request.

  The new `eridu-tech/http-router/di` entrypoint exports `registerRequest`, which returns an `HttpMiddlewareFn` that runs the rest of the request inside `container.run()` with the incoming request registered under the `REQUEST` token. Handlers and services can then resolve the current request from the container instead of receiving it through every call:

  ```ts
  import { Container } from "eridu-tech/di";
  import { HttpRouter } from "eridu-tech/http-router";
  import { REQUEST, registerRequest } from "eridu-tech/http-router/di";

  const container = new Container({ executionContext });
  const router = new HttpRouter({ router });

  // Declares REQUEST as a dynamic token, so it must run before the container is initialized
  // Important call it only once per di container at the root of the HttpRouter
  router.use(registerRequest(container));
  await container.init();

  router.endpoint({
    url: "/users/:id",
    method: ["GET"],
    handler: async ({ text }) => {
      const req = await container.resolveOrFail(REQUEST);
      return text(req.url);
    },
  });
  ```

  - `eridu-tech/http-router/di` exports `registerRequest` and the `REQUEST` token (`DiToken<IHttpReq>`).
  - `registerRequest(container)` returns the middleware itself, so it is passed to `router.use()` or an endpoint's `use()` without being called again.

  ### Details

  - `registerRequest` declares `REQUEST` as a dynamic token itself, so it has to be called before `container.init()` and only once per container. Calling it later throws `InvalidMethodCallDiError`, and calling it a second time throws `CanNotRegisterServiceDiError`.
  - Every request is handled in its own container scope, so a request object never leaks into another request and scoped services stay isolated per request.
  - The middleware uses the execution context to track run scopes, so the container needs a real execution-context adapter such as `AlsExecutionContextAdapter`; the no-op adapter stores no scope state and every request fails.

- 4322c20: Added dependency-injection aware middlewares for the `cache`, `circuit-breaker`, `event-bus`, `lock`, `rate-limiter`, `semaphore`, `shared-lock` and `transaction-context` components.

  Every component that ships middleware factories now also ships a `.../middlewares/di` entrypoint. A DI registrar takes an `IContainer` and a `DiToken`, resolves the dependency for the middleware, and returns the same middleware the matching factory would return. Middlewares can therefore be declared against a token instead of a hand-resolved instance:

  ```ts
  import { registerWithLock } from "eridu-tech/lock/middlewares/di";
  import { LockFactory } from "eridu-tech/lock";
  import { use } from "eridu-tech/middleware";

  const withLock = registerWithLock(container, LockFactory);

  async function createUser(id: string): Promise<void> {
    // ...
  }

  const createUserWithLock = use(
    createUser,
    withLock({ key: ([id]) => `user:${id}` })
  );
  ```

  - `eridu-tech/cache/middlewares/di` exports `registerWithCache` and `registerWithInvalidation`.
  - `eridu-tech/circuit-breaker/middlewares/di` exports `registerWithCircuitBreaker`.
  - `eridu-tech/event-bus/middlewares/di` exports `registerWithDispatchBefore`, `registerWithDispatchAfter` and `registerWithDispatchOnError`.
  - `eridu-tech/lock/middlewares/di` exports `registerWithLock`.
  - `eridu-tech/rate-limiter/middlewares/di` exports `registerWithRateLimiter`.
  - `eridu-tech/semaphore/middlewares/di` exports `registerWithSemaphore`.
  - `eridu-tech/shared-lock/middlewares/di` exports `registerWithSharedLock`.
  - `eridu-tech/transaction-context/middlewares/di` exports `registerWithTransaction` and `registerWithAfterCommit`.

  ### Details

  - The token is resolved on every invocation of the wrapped function, so a token that is overridden or scoped after the middleware is built still takes effect.
  - Every registrar accepts the same settings (or propagation argument) as its matching factory and returns a middleware with the same signature.
  - Registering a token that the container does not know about fails with `CanNotResolveServiceDiError` on invocation.
  - The existing `.../middlewares` entrypoints are unchanged, so this is purely additive.

## 0.66.0

### Minor Changes

- f11bcc4: Made metric tracking synchronous in the `CircuitBreakerFactory` and `RateLimiterFactory` components.

  Metric tracking is now always awaited, so circuit-breaker and rate-limiter state no longer lags behind in-flight calls, and the rate-limiter can no longer allow more attempts than its `limit`.

  ### Breaking changes

  - Removed `enableAsyncTracking` from `RateLimiterFactorySettingsBase`. The setting only had an effect when `onlyError` was `true`, and backgrounding the metric could let the limiter exceed its `limit`.
  - `CircuitBreakerFactory` no longer tracks metrics in the background by default; `enableAsyncTracking` now defaults to `false`.

  ### Migration

  Remove the `enableAsyncTracking` option from `RateLimiterFactory`:

  **Before:**

  ```ts
  import { RateLimiterFactory } from "eridu-tech/rate-limiter";

  const rateLimiterFactory = new RateLimiterFactory({
    adapter,
    onlyError: true,
    enableAsyncTracking: false,
  });
  ```

  **After:**

  ```ts
  import { RateLimiterFactory } from "eridu-tech/rate-limiter";

  const rateLimiterFactory = new RateLimiterFactory({
    adapter,
    onlyError: true,
  });
  ```

  Opt the circuit-breaker back in to background tracking:

  ```ts
  import { CircuitBreakerFactory } from "eridu-tech/circuit-breaker";

  const circuitBreakerFactory = new CircuitBreakerFactory({
    adapter,
    enableAsyncTracking: true,
  });
  ```

## 0.65.0

### Minor Changes

- 93ae788: Added an optional `baseUrl` setting to `HttpRouter`.

  - `baseUrl` is a path prefix prepended to every route registered on the router, so the router can be mounted under a sub-path without repeating the prefix on each endpoint. For example, with `baseUrl: "/api"` an endpoint registered at `/users` responds to `GET /api/users`.
  - `baseUrl` defaults to `"/"`, which preserves the previous routing behavior.
  - Fixed `HttpRouterBase.endpoint()` so it prepends the router prefix to endpoint URLs. Routes registered inside `group(prefix, ...)` are now served under that prefix, as documented, instead of being registered at their raw path.

- 05188a3: Turned `defaultHttpRouterAdapter` into a factory that returns a new adapter on every call.

  - `defaultHttpRouterAdapter()` returns a fresh `SmartRouter` instance, so `HttpRouter` instances no longer share one route matcher. Hono's `SmartRouter` builds and freezes its matcher on the first matched request, so a shared adapter both rejected route registrations made after that request and let one router serve another router's routes.

    ### Breaking changes

    - `defaultHttpRouterAdapter` is a function now, so it has to be called when it is passed to `HttpRouterSettings.router`.

    ### Migration

    **Before:**

    ```ts
    import {
      HttpRouter,
      defaultHttpRouterAdapter,
    } from "eridu-tech/http-router";

    const router = new HttpRouter({ router: defaultHttpRouterAdapter });
    ```

    **After:**

    ```ts
    import {
      HttpRouter,
      defaultHttpRouterAdapter,
    } from "eridu-tech/http-router";

    const router = new HttpRouter({ router: defaultHttpRouterAdapter() });
    ```

### Patch Changes

- 10e7e7b: Fixed the route paths of `HttpRouter` so an endpoint is reachable at the path it was registered with, whatever slashes are used.

  - A registered path never contains `//` anymore. Previously the prefix and the endpoint URL were joined and the doubled slashes collapsed afterwards, so the default prefix `/` plus `/users` registered `//users` and every request to `/users` answered `404`.
  - Slashes were collapsed one pair at a time, so a prefix written as `baseUrl: "/api/"` or `group("/api/", ...)` left every endpoint under it unreachable.
  - Leading, trailing and repeated slashes now resolve to one prefix: `"api"`, `"/api"`, `"/api/"` and `"//api//"` are the same, and a slashes-only prefix is the root path `/`.
  - The request path is normalized the same way before matching, so `GET /users` and `GET /users/` both reach the endpoint registered at `/users`.

- 89f5cd3: Made `Container.createDynamicServiceRegister` private.

  - The method is only used internally by `Container` and is not part of the `IContainer` contract, so this only removes it from the accidental public surface of the class.

- 89f5cd3: Tightened the `WinterTcRequestHandler` return type from `Promisable<Response>` to `Promise<Response>`.

  - Implementations must now return a promise, so a handler that returned a `Response` synchronously has to be declared `async` or return `Promise.resolve(response)`.
  - Removed the now unused `Promisable` import from the contract file.

## 0.64.2

### Patch Changes

- 03f8bd8: Added the collection methods that were documented but missing

  - Added the `getOr` method to the `ICollection` and `IAsyncCollection` contracts
  - Implemented `getOr` in the `IterableCollection`, `ListCollection` and `AsyncIterableCollection` collections

- 7b467dc: Updated README file

## 0.64.1

### Patch Changes

- 938a9d1: Declared the optional runtime integrations as peer dependencies and removed the unused `raw-loader` dev dependency.

  - `hono` is now declared as an optional peer dependency. The `http-router` component imports it directly, so the package is now a stated requirement instead of an implicit one. Because it is marked optional in `peerDependenciesMeta`, it is only needed by consumers that use `http-router`.
  - `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner` were already marked as optional, but were missing from `peerDependencies`. Both are now declared there, so consumers of the `file-storage` S3 adapter get a proper peer dependency requirement instead of a missing-module error at runtime.
  - Relaxed the `kysely` peer dependency range from `^0.29.4` to `^0.29.0`, so every `0.29.x` release is accepted.
  - Removed the unused `raw-loader` dev dependency.

## 0.64.0

### Minor Changes

- a4e4bde: Added the `MultiTransactionHooks` derivable, which fans `afterCommit()` hooks out to several transaction contexts.

  - `new MultiTransactionHooks(transactionContexts)` implements `ITransactionHooks` over multiple `ITransactionContext` instances, so one consumer can stay transaction-aware across databases a project uses in separate, non-nested parts of its code, for example PostgreSQL in one part and MongoDB in another.

  - When at least one wrapped context is inside a transaction, the hook is forwarded to all of them with `runIfNoTransaction: false`: it runs once per committing transaction and is discarded by the contexts that have no active transaction.

  - When none of them is inside a transaction, the hook runs immediately unless `runIfNoTransaction: false` is passed, in which case it is discarded. The caller's setting only affects this decision, since the fan-out always forwards `runIfNoTransaction: false`.

  - `MultiTransactionHooks` is exported from `eridu-tech/transaction-context`, next to `TransactionContext`, with tests covering all three behaviors above.

  - Renamed `AfterCommitSettings.runWithoutTransaction` to `AfterCommitSettings.runIfNoTransaction`. The old name described the hook as running without a transaction, while the setting only decides what happens when there is no transaction. The behavior and its default (`true`) are unchanged. This affects `ITransactionHooks.afterCommit()` and the settings of `withAfterCommitFactory`.

    ### Breaking changes

    - The `runWithoutTransaction` option of `afterCommit()` and of the `withAfterCommitFactory` middleware was renamed to `runIfNoTransaction`.

    ### Migration

    **Before:**

    ```ts
    await transactionContext.afterCommit(hook, {
      runWithoutTransaction: false,
    });
    ```

    **After:**

    ```ts
    await transactionContext.afterCommit(hook, {
      runIfNoTransaction: false,
    });
    ```

- a5c2aad: Added the `withAfterCommitFactory` middleware, which defers the wrapped function until the active transaction commits.

  - `withAfterCommitFactory(transactionContext)` takes an `ITransactionHooks` implementation, such as a `TransactionContext`, and returns a middleware factory. The optional `settings` argument of type `AfterCommitSettings` is forwarded to `ITransactionHooks.afterCommit()`, so `runIfNoTransaction` decides what happens when no transaction is active: the wrapped function runs immediately (the default) or is discarded.

    - The middleware resolves to `Promise<void>`, so the wrapped function's return value is not propagated to the caller.

  - The middleware is exported from `eridu-tech/transaction-context/middlewares`, next to `withTransactionFactory`. Added tests covering the `afterCommit` call and the forwarded settings.

- 0dda15e: The `MemoryEventBusAdapter` and `RedisPubSubEventBusAdapter` can now defer event dispatching until the active transaction commits.

  - Added an optional `transactionHooks` setting of type `ITransactionHooks` to `MemoryEventBusAdapterSettings` and `RedisPubSubEventBusAdapterSettings`. `dispatch()` is now wrapped in `transactionHooks.afterCommit()`, so events are only emitted or published once the active transaction commits. When no transaction is active, events are still dispatched immediately. The setting defaults to `TransactionContext.noOp(null)`, so events keep being dispatched immediately and unconditionally, exactly as they were before this change.

  - `MemoryEventBusAdapter` now accepts a settings object instead of a positional `EventEmitter`, so an `EventEmitter` is provided through the new optional `eventEmitter` setting (defaults to `new EventEmitter()`).

    ### Breaking changes

    - `new MemoryEventBusAdapter(eventEmitter?)` was replaced with `new MemoryEventBusAdapter({ eventEmitter?, transactionHooks? })`.

    ### Migration

    **Before:**

    ```ts
    const eventBusAdapter = new MemoryEventBusAdapter(eventEmitter);
    ```

    **After:**

    ```ts
    const eventBusAdapter = new MemoryEventBusAdapter({ eventEmitter });
    ```

  - The `RedisPubSubEventBusAdapter` constructor signature is unchanged, since its settings were already passed as an object. Its `dispatch()` now publishes through `transactionHooks.afterCommit()`.

  - Added after-commit integration tests to both adapters.

- ca31d9c: Integrated the `transaction-context` component with every Kysely-backed adapter, so their operations join the active transaction instead of always starting their own.

  - The `kysely` setting of every Kysely-backed adapter is replaced by a `transactionContext` setting typed `ITransactionContext<Kysely<...Tables>>`:

    - `KyselyCacheAdapter` (`KyselyCacheAdapterSettings`)
    - `KyselyCircuitBreakerStorageAdapter` (`KyselyCircuitBreakerStorageAdapterSettings`)
    - `KyselyLockAdapter` (`KyselyLockAdapterSettings`)
    - `KyselyRateLimiterStorageAdapter` (`KyselyRateLimiterStorageAdapterSettings`)
    - `KyselySemaphoreAdapter` (`KyselySemaphoreAdapterSettings`)
    - `KyselySharedLockAdapter` (`KyselySharedLockAdapterSettings`)

    Adapters given the same instance share the same transaction, reads and writes run on `transactionContext.current`, and multi-statement operations are wrapped in `transactionContext.run(...)`, which uses `REQUIRED` propagation, so an adapter called inside an ambient transaction joins it instead of opening a nested one. The private per-adapter transaction helpers that used to call `kysely.transaction()` were removed.

    - Lock, semaphore and shared-lock adapters no longer set the isolation level themselves. It now comes from the `isolationLevel` setting of `KyselyTransactionAdapter`, which defaults to `"serializable"` and therefore preserves the previous behavior unless it is overridden.
    - `init()` and `deInit()` keep using `transactionContext.client`, the base connection, because the table and index statements they run are not allowed inside a transaction. `removeAllExpired()` behaves the same way in `KyselyCacheAdapter`, `KyselyLockAdapter`, `KyselyRateLimiterStorageAdapter` and `KyselySemaphoreAdapter`, while `KyselySharedLockAdapter.removeAllExpired()` runs inside the transaction context like its other operations.

    ### Breaking changes

    - The `kysely` setting was renamed to `transactionContext` and a plain `Kysely` instance is no longer accepted, so every construction site has to be updated.

    ### Migration

    **Before:**

    ```ts
    const cacheAdapter = new KyselyCacheAdapter({
      kysely,
      serde,
    });
    ```

    **After:**

    ```ts
    const transactionContext = new TransactionContext({
      token: contextToken("kysely"),
      executionContext: new ExecutionContext(new AlsExecutionContextAdapter()),
      adapter: new KyselyTransactionAdapter({
        database: kysely,
      }),
    });

    const cacheAdapter = new KyselyCacheAdapter({
      transactionContext,
      serde,
    });
    ```

  The `circuitBreakerStorageAdapterTestSuite` and `rateLimiterStorageAdapterTestSuite` functions accept a new optional `transactionAware` setting, which defaults to `true`. It controls the `method: transaction` describe block of the suite, asserting that changes are not persisted when the transaction fails and that they are persisted when the transaction succeeds. Adapters that are not transaction aware pass `false`, which `MemoryCircuitBreakerStorageAdapter` and `MemoryRateLimiterStorageAdapter` do, because they apply changes immediately and never roll them back.

- 73d4898: Integrated the `transaction-context` component with all MongoDB-backed adapters, so their operations join the active transaction instead of always running against the base client.

  - The `database` setting of `MongodbCacheAdapter`, `MongodbLockAdapter`, `MongodbSemaphoreAdapter` and `MongodbSharedLockAdapter` is now typed `TransactionAware<Db, ClientSession>` instead of `Db`, and is resolved with `resolveTransactionAware`. Passing a plain `Db` keeps the previous behavior because it is wrapped in a no-op transaction context, while passing a `TransactionContext` makes the adapter participate in the ambient transaction.

  - Every read and write now passes `session: this.trxCtx.transaction ?? undefined` to the underlying collection call, so the operation runs inside the transaction when one is active. The collection is still created from `trxCtx.client`.

    - `init()` and `deInit()` are intentionally kept outside of the transaction, because `createIndex`, `dropIndexes` and `drop` are not allowed inside a MongoDB transaction.

  - `MongodbCircuitBreakerStorageAdapter` and `MongodbRateLimiterStorageAdapter` now require `transactionContext: ITransactionContext<Db, ClientSession>`, replacing the previous `database: Db` and `client: MongoClient` settings, because their operations rely on transactions to stay correct. A plain `Db` is no longer accepted, so unlike the adapters above there is no silent no-op fallback and no `database` setting to resolve. Their `transaction(fn)` method runs the callback through the provided transaction context with `REQUIRED` propagation.

  - Removed the optional `session?: ClientSession` parameter from `MongodbCircuitBreakerStorageAdapter.find`/`remove` and `MongodbRateLimiterStorageAdapter.upsert`/`find`/`remove`, since the session is now always derived from the active transaction.

  - Added transaction integration tests to all MongoDB adapters and updated their expiration tests.

## 0.63.0

### Minor Changes

- f2d170c: Added new `withBeforeHook`, `withAfterHook`, `withOnError`, `withBeforeHookSync`, `withAfterHookSync` and `withOnErrorSync` middlewares, which cover the common around-advice use cases without having to write them by hand.

  - `withBeforeHook` runs a `BeforeHook` before the wrapped function. The hook receives the argument tuple and can replace it by returning a new tuple; returning `void`/`undefined` keeps the original arguments. Both the hook and the wrapped function may be async.

  - `withAfterHook` runs an `AfterHook` after the wrapped function resolves. The hook receives the argument tuple and the result, and can replace the result by returning a new value; returning `void`/`undefined` keeps the original result. The hook is skipped when the wrapped function throws.

  - `withOnError` runs an `OnErrorHook` when the wrapped function throws. The hook receives the argument tuple and the error for side effects only, and the error is always re-thrown unchanged. The hook is skipped when the wrapped function succeeds.

  - `withBeforeHook`, `withAfterHook` and `withOnError` accept an optional `detach` setting. When `true`, the hook is invoked without being awaited, which means it cannot change the arguments or the result (and for `withOnError` it cannot affect the re-thrown error).

  Each middleware also has a synchronous variant, which returns a `MiddlewareFn` instead of a promise so errors propagate synchronously:

  - `withBeforeHookSync`, `withAfterHookSync` and `withOnErrorSync` take a synchronous `BeforeHookSync`, `AfterHookSync` or `OnErrorHookSync` callback. They have no `detach` setting, and the hook is always invoked.

  - Because the wrapped function is not awaited, `withAfterHookSync` receives the unresolved result and `withOnErrorSync` only catches synchronous throws, not promise rejections.

- f2d170c: Added a new `transaction-context` component for running code inside a transaction scope. It is available from `eridu-tech/transaction-context`, `eridu-tech/transaction-context/contracts`, `eridu-tech/transaction-context/middlewares` and the `eridu-tech/transaction-context/{kysely,mongodb,no-op}-transaction-adapter` adapter paths.

  - Added the `TransactionContext` derivable, which tracks the active transaction in an execution context, so nested calls join the same transaction instead of starting a new one:

    - `run(invocable)` runs an invocable inside a transaction with `REQUIRED` propagation. `run(propagation, invocable)` accepts a `TransactionPropagation` mode: `TRANSACTION_PROPAGATION.REQUIRED` joins an active transaction or starts one, `SUPPORTS` joins an active transaction or runs without one, `MANDATORY` requires an active transaction and `NEVER` requires that none is active.

    - `client`, `transaction` and `isInTransaction` expose the base client and the current transaction, while `current` returns the transaction-scoped client when a transaction is active and the base client otherwise.

    - `getTransactionOrFail()` returns the transaction-scoped client and throws `MandatoryPropagationError` when no transaction is active.

    - `afterCommit(invocable, settings)` registers an invocable that runs once the active transaction commits. When no transaction is active it runs immediately, unless `runWithoutTransaction: false` is passed, in which case it is discarded.

    - `TransactionContext.noOp(client)` creates a context that never uses a transaction, which is useful when transactions are not needed or not supported.

  - Added the `ITransactionAdapter`, `ITransaction`, `ITransactionContext`, `ITransactionContextBase`, `ITransactionConnection`, `ITransactionHooks` and `TransactionAware` contracts, the `TRANSACTION_PROPAGATION` constant with its `TransactionPropagation` type, and the `MandatoryPropagationError`, `NeverPropagationError`, `StartTransactionError`, `CommitTransactionError` and `AbortTransactionError` errors.

  - Added new adapters:

    - `KyselyTransactionAdapter` starts Kysely transactions from a base `Kysely` client using a configurable access mode (default `"read write"`) and isolation level (default `"serializable"`).

    - `MongodbTransactionAdapter` starts MongoDB transactions from a `MongoClient` session, with configurable session, transaction, commit/abort timeout and end-session settings.

    - `NoOpTransactionAdapter` performs no transactional work, so `start()` resolves to `null` and `commit()`/`abort()` have no effect.

  - Added the `withTransactionFactory` middleware, which runs the wrapped function inside a transaction through the given transaction context and defaults to `TRANSACTION_PROPAGATION.REQUIRED`.

## 0.62.2

### Patch Changes

- eb41d9c: Exported the `SemaphoreFactoryResolver` class as a runtime value from `eridu-tech/semaphore`. `SemaphoreFactoryResolver` was previously exported as type-only, which prevented it from being instantiated at runtime.

## 0.62.1

### Patch Changes

- 6ff46d2: Exported the `HttpRes` class and its `IHttpResSettings` type from `eridu-tech/http-router`.

## 0.62.0

### Minor Changes

- c71084f: Middleware settings callbacks that derive a key from the wrapped function's arguments now receive those arguments as a single tuple instead of as spread positional arguments.

  This affects the `key` setting of `withCacheFactory`, `withInvalidationFactory`, `withCircuitBreakerFactory`, `withLockFactory`, `withRateLimiterFactory`, `withSemaphoreFactory`, and `withSharedLockFactory`, as well as the `lockId` setting of `withLockFactory` / `withSharedLockFactory` and the `slotId` setting of `withSemaphoreFactory`.

  These settings are now typed as `Invocable<[args: TParameters], string>` and are invoked with the argument tuple (`callInvocable(key, args)`) instead of with the arguments spread.

  This change was made so that type inference works correctly: because the callbacks previously received the parameters spread out, TypeScript could not infer the wrapped function's parameter tuple from the callback (it fell back to the `unknown[]` default, causing the middleware to lose the exact parameter types and produce type errors). Passing the arguments as a single tuple lets TypeScript infer the exact tuple type of the wrapped function's parameters.

  ### Migration

  Destructure the arguments tuple in the callback instead of declaring one parameter per argument:

  ```ts
  // Before
  withCache({
    key: (userId: string) => `user:${userId}`,
  });

  withLock({
    key: (userId: string, postId: string) => `user:${userId}:post:${postId}`,
  });

  // After
  withCache({
    key: ([userId]) => `user:${userId}`,
  });

  withLock({
    key: ([userId, postId]) => `user:${userId}:post:${postId}`,
  });
  ```

- 7afc09f: Serialization registration is no longer based on runtime class names. `ISerderRegister` was renamed to `ISerdeRegister` and its `registerClass` method was removed, along with the `ISerializable` and `SerializableClass` contracts.

  Bundlers and minifiers rename classes, so `registerClass` could assign the same deserialization identifier to unrelated classes and deserialize values into the wrong type. Registration now always requires an explicit name, which is only possible through `registerCustom`.

  ### Breaking changes

  - Renamed `ISerderRegister` to `ISerdeRegister`.
  - Removed `ISerderRegister.registerClass`, `ISerializable`, and `SerializableClass`.
  - `ICollection` no longer implements `ISerializable`. `FileSize`, `TimeSpan`, `ListCollection`, and `IterableCollection` no longer implement it either; their `serialize()` and static `deserialize()` methods were replaced by a static `serdeTransformer` property that is passed to `registerCustom`.

  ### Migration

  Replace `registerClass` with `registerCustom`, giving the transformer an explicit `name`:

  **Before:**

  ```ts
  class User implements ISerializable<ISerializedUser> {
    static deserialize(serializedUser: ISerializedUser): User {
      return new User(serializedUser.name, serializedUser.age);
    }

    constructor(public readonly name: string, public readonly age: number) {}

    serialize(): ISerializedUser {
      return { version: "1", name: this.name, age: this.age };
    }
  }

  serde.registerClass(User);
  ```

  **After:**

  ```ts
  class User {
    static readonly serdeTransformer: ISerdeTransformer<User, ISerializedUser> =
      {
        name: "User",
        isApplicable: (value): value is User => value instanceof User,
        serialize: (user) => ({
          version: "1",
          name: user.name,
          age: user.age,
        }),
        deserialize: (serializedUser) =>
          new User(serializedUser.name, serializedUser.age),
      };

    constructor(public readonly name: string, public readonly age: number) {}
  }

  serde.registerCustom<User, ISerializedUser>(User.serdeTransformer);
  ```

  Built-in types expose the transformer to register:

  **Before:**

  ```ts
  serde.registerClass(FileSize);
  ```

  **After:**

  ```ts
  serde.registerCustom(FileSize.serdeTransformer);
  ```

## 0.61.1

### Patch Changes

- d725cdc: Fixed missing and type-only exports so the following runtime helpers are now available from the package's public API:

  - `defineEventMapSchema` — from `eridu-tech/event-bus`
  - `defineMiddleware` — from `eridu-tech/middleware/contracts`
  - `defineHttpMiddleware` and `defineWinterTcMiddleware` — from `eridu-tech/http-router/contracts`
  - `withCacheFactory` and `withInvalidationFactory` — from `eridu-tech/cache/middlewares`
  - `withFileStorageInferContentTypeOnRead`, `withFileStorageInferContentTypeOnWrite`, `withFileStorageInferFileTypeOnRead`, and `withFileStorageInferFileTypeOnWrite` — from `eridu-tech/file-storage/plugins`

  These were previously either not exported at all or exported only as types, which prevented them from being imported and used at runtime.

## 0.61.0

### Minor Changes

- 83d134e: `ICacheAdapter.getOrAdd` now always takes a lazy function that produces the value to cache, instead of accepting either a plain value or a function. The value producer is invoked **only on a cache miss** (when the key is missing or expired), so the value is never computed when a cached entry already exists.

  This also makes adapters easier to implement: they no longer need to branch between plain values and functions and can rely on a single, uniform lazy invocation for the value to add.

- e77cc4f: Enhanced the event bus dispatch middlewares so you can return `null` from the `payload` invocable if you don't want to dispatch an event:

  - Return `null` from the `payload` of `withDispatchBefore` to skip dispatching and invoke the wrapped function directly.
  - Return `null` from the `payload` of `withDispatchAfter` to skip dispatching and return the wrapped function's result.
  - Return `null` from the `payload` of `withDispatchOnError` to skip dispatching and re-throw the original error.

  The `payload` type of the three middlewares is now `TEventMap[TEventName] | void`.

- 37a4973: Simplified the HttpRouter component with a unified schema-aware request API.

  ### Breaking changes

  - Replaced the `raw*` request accessors (`rawCookies`, `rawJson`, `rawFormData`, `rawParams`, `rawSearchParams`, `rawHeaders`) with `cookies()`, `json()`, `params()`, `searchParams()`, `headers()`, `fields()`, and `files()`.
  - Removed the `withSchema()` flow along with the `IValidatedHttpReq`, `IHttpReqBase`, `IHttpReqValidation`, `HttpReqSchemas`, and `ReqInputs` types. Each request accessor now accepts an optional Standard Schema directly and returns the validated result.
  - Removed the `ValidatedHttpReq` implementation.
  - `IHttpFileCollection.count` is now the `size()` method, and `IHttpFileCollection.isEmpty` is now the `isEmpty()` method.
  - `IHttpFileCollection.getOrFail()` and `firstOrFail()` now throw an `HttpError` with status `400` instead of the removed `FileIndexOutOfBoundsError` and `EmptyFileCollectionError`.
  - Removed the `FileIndexOutOfBoundsError` and `EmptyFileCollectionError` error classes.
  - `StaticFileDef.name` now accepts only a `RegExp` (previously `string | RegExp`).
  - `DynamicFileDef` now receives the uploaded `IHttpFileCollection` and returns an error message `string | null` (previously received an `IHttpFile` and returned a `StaticFileDef`).

  ### Additions

  - Added `CoercibleStringInputs` and `CoercibleMultiStringInputs` output types for schema-validated request data.
  - Added `payload` to `HttpError` (and `HttpErrorSettings.payload`), now used to carry validation issues.

  ### Validation behavior

  - Validation failures in `HttpReq` now throw an `HttpError` with status `400` and the validation issues attached as `payload`, instead of throwing `ValidationError`.

- 42f4765: Removed the unused force-release methods from the shared-lock component to simplify its API.

  ### Breaking changes

  - Removed `forceReleaseWriter` from `ISharedLockAdapter` and `IWriterLock`.
  - Removed `forceReleaseAllReaders` from `ISharedLockAdapter` and `IReaderSemaphore`.

  These methods allowed bypassing ownership checks to release locks for emergency or administrative cleanup, but they were redundant with the existing ownership-based release methods and have been removed along with their implementations in `KyselySharedLockAdapter`, `MemorySharedLockAdapter`, `MongodbSharedLockAdapter`, `NoOpSharedLockAdapter`, `RedisSharedLockAdapter`, the derived `SharedLock`, and the `withSharedLockPrefix` plugin.

  ### Migration

  Use the `forceRelease` method instead.

- 29a7a2d: - Reworked context tokens and unified them across modules. In the execution-context module, `ContextToken` is now a union of a new `ClassToken` (a class constructor used directly as the key) and `GenericToken`, whose identifier is a string `description` instead of a runtime-unique symbol. The DI `DiToken` is now a type alias of the execution-context `ContextToken`, so dependency injection and execution context now share a single token type.
  - Reworked `IDynamicServiceRegister`, used to set dynamic values inside `run()`:
    - `set` no longer accepts a `DynamicValueWrapper` callback as its value and is now synchronous. It writes the value directly to the execution context and implicitly overwrites an existing value for the token.
    - Added `get` and `getOrFail` to read a dynamic value, and `has` to check whether one is available. `getOrFail` throws `CanNotResolveServiceDiError` when the token is not registered as dynamic or has no value.
  - Dynamic values are now stored in and read from the execution context directly, instead of the container's isolated registry.
  - Renamed the `run()` setting `dynamicRegistration` to `registration`.
  - Added DI error flags thrown by the `IDynamicServiceRegister` methods:
    - `IDynamicServiceRegister.set` throws `CanNotRegisterServiceDiError.DYNAMIC_SERVICE_PROVIDER_REGISTRATION_TOKEN_IS_NOT_DYNAMIC` when the token is not registered as dynamic, and `CanNotRegisterServiceDiError.DYNAMIC_SERVICE_PROVIDER_REGISTRATION_TOKEN_DO_NOT_EXIST` when the token does not exist.
    - `IDynamicServiceRegister.getOrFail` throws `CanNotResolveServiceDiError.DYNAMIC_SERVICE_PROVIDER_NOT_DYNAMIC_TOKEN` when the token is not registered as dynamic.

### Patch Changes

- a9b309c: Fixed a bug in `MongodbLockAdapter.refresh` and `MongodbSharedLockAdapter.refreshWriter` where a caller that doesn't own the lock could still modify its expiration.

  Previously, both methods only filtered the MongoDB document by `key` and checked ownership _after_ the update was applied. As a result, calling `refresh` (or `refreshWriter`) with a stale or foreign `lockId`, or after the lock had already expired, would still mutate the stored expiration even though the method ultimately returned `false`.

  The owner and unexpired-expiration checks are now part of the MongoDB query filter itself, making the refresh conditional and atomic:

  - `MongodbLockAdapter.refresh` only updates documents matching `key`, `owner: lockId`, and an unexpired `expiration`.
  - `MongodbSharedLockAdapter.refreshWriter` only updates documents matching `key`, `writer.owner: lockId`, and an unexpired `writer.expiration`.

  A refresh by a non-owner (or of an expired lock) now leaves the document untouched and returns `false` as expected.

## 0.60.0

### Minor Changes

- 7be8c5e: Removed the usage of the `TimeSpan` class from the following adapter contracts, which now use `Date` for expiration/TTL values:

  - `ICacheAdapter`
  - `ISemaphoreAdapter`
  - `ILockAdapter`
  - `ISharedLockAdapter`
  - `IRateLimiterAdapter`

  This change decouples the contracts from other classes, making them easier to integrate with external libraries. Expiration values are now absolute, which also makes the tests less flaky.

- a6bae8f: # Re-add built-in schema validation for `Cache` and `EventBus`

  Re-added schema validation directly to the `Cache` and `EventBus` classes to improve the developer experience. Schemas are now inferred automatically from the corresponding settings, and the schema plugins are no longer part of the public API.

  ## Changes

  - `Cache` now accepts `schema` and `shouldValidateOutput` settings for validating cache values against a Standard-schema on write and, optionally, on read. `CacheSettingsBase` and `CacheSettings` are now generic over the cache value type.
  - `CacheResolver` now provides a `setSchema` method. `CacheAdapters` and `CacheResolverSettings` are now generic over the cache value type.
  - `EventBus` now accepts `eventMapSchema` and `shouldValidateListeners` settings for validating event data against a Standard-schema on dispatch and, optionally, when delivering events to listeners. `EventBusSettingsBase` and `EventBusSettings` are now generic over the event map.
  - `EventBusResolver` now provides a `setEventMapSchema` method, and its settings are now generic over the event map.
  - `withCacheSchema` and `withEventBusSchema` are no longer public plugins. They have been moved from `eridu-tech/cache/plugins` and `eridu-tech/event-bus/plugins` to internal derivables and are applied automatically by the `Cache` and `EventBus` constructors.
  - If you previously applied `withCacheSchema` or `withEventBusSchema` manually, remove the plugin and configure the corresponding schema settings on `Cache` or `EventBus` instead.

- 14cd6f3: Updated the `getOrAdd` method to support lazy value factories.

  `getOrAdd` now accepts either a concrete value or an invocable function that produces the value to store, instead of only a concrete value.

  - `ICacheAdapter.getOrAdd` now accepts `TType | InvocableFn<[], Promisable<TType>>` as `valueToAdd`.
  - `IWritableCache.getOrAdd` (and thus `ICache.getOrAdd`) accepts an `AsyncLazyable<TType>` as `valueToAdd`.
  - All built-in cache adapters (`KyselyCacheAdapter`, `MemoryCacheAdapter`, `MongodbCacheAdapter`, `NoOpCacheAdapter`, and `RedisCacheAdapter`) now resolve an invocable `valueToAdd` before storing it.
  - The `Cache` derivable now resolves the `AsyncLazyable` value before delegating to the underlying adapter.

- 454876e: Added the `withInvalidationFactory` middleware to `eridu-tech/cache/middlewares`.

  `withInvalidationFactory` creates a middleware that invalidates a cache entry after the wrapped function has been invoked. The cache key is derived from the wrapped function's arguments via the `key` setting. After the wrapped function runs, the `shouldInvalidate` setting decides whether to invalidate based on the function's arguments and return value; when it returns `true` (the default), the cache entry is removed from the provided `ICache`.

  This is useful for write-invalidation caching patterns, where stale cached data must be cleared after a mutation.

  ### Usage

  ```ts
  import { use } from "eridu-tech/middleware";
  import {
    withCacheFactory,
    withInvalidationFactory,
  } from "eridu-tech/cache/middlewares";
  import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";
  import { Cache } from "eridu-tech/cache";

  const cache = new Cache({
    adapter: new MemoryCacheAdapter(),
  });
  const withCache = withCacheFactory(cache);
  const withInvalidation = withInvalidationFactory(cache);

  async function getUser(userId: string): Promise<User> {
    return fetchUser(userId);
  }

  // Cache the result of getUser keyed by the user id
  const getCachedUser = use(
    getUser,
    withCache({
      key: (userId: string) => `user:${userId}`,
    })
  );

  async function updateUser(user: User): Promise<void> {
    await saveUser(user);
  }

  // Invalidate the cached user after saving the updated version
  const updateUserWithInvalidation = use(
    updateUser,
    withInvalidation({
      key: (user: User) => `user:${user.id}`,
    })
  );
  ```

  ### Settings

  | Option             | Type                                                            | Description                                                                                                                                         |
  | ------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `key`              | `Invocable<TParameters, string>`                                | A function (or invocable object) that produces the cache key from the wrapped function's arguments                                                  |
  | `shouldInvalidate` | `Invocable<[args: TParameters, returnValue: TReturn], boolean>` | Determines whether to invalidate the cache entry after the wrapped function runs, based on its arguments and return value. Defaults to `() => true` |

- 0ac2312: Added three new dispatch middlewares to `eridu-tech/event-bus/middlewares`:

  - `withDispatchBeforeFactory` — dispatches an event **before** the wrapped function is invoked.
  - `withDispatchAfterFactory` — dispatches an event **after** the wrapped function resolves.
  - `withDispatchOnErrorFactory` — dispatches an event when the wrapped function **throws**, then re-throws the original error.

  Each factory takes an `IEventDispatcher` (such as an `EventBus`) and returns a middleware configured through a `settings` object containing the event `type` and a `payload`. The payload can be either a concrete value or an invocable that is resolved with a settings object before dispatching — `{ args }` for `withDispatchBeforeFactory`, `{ args, returnValue }` for `withDispatchAfterFactory`, and `{ args, error }` for `withDispatchOnErrorFactory`. This is useful for emitting lifecycle or failure events around a wrapped function.

  ### Usage

  ```ts
  import { use } from "eridu-tech/middleware";
  import {
    withDispatchBeforeFactory,
    withDispatchAfterFactory,
    withDispatchOnErrorFactory,
  } from "eridu-tech/event-bus/middlewares";
  import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus";
  import { EventBus } from "eridu-tech/event-bus";

  type EventMap = {
    "user.before.create": { userId: string };
    "user.after.create": { userId: string; name: string };
    "user.error": { userId: string; error: unknown };
  };

  const eventBus = new EventBus<EventMap>({
    adapter: new MemoryEventBusAdapter(),
  });

  const withDispatchBefore = withDispatchBeforeFactory(eventBus);
  const withDispatchAfter = withDispatchAfterFactory(eventBus);
  const withDispatchOnError = withDispatchOnErrorFactory(eventBus);

  const createUser = use(
    (userId: string) => `user-${userId}`,
    withDispatchBefore({
      type: "user.before.create",
      payload: ({ args: [userId] }) => ({ userId }),
    }),
    withDispatchAfter({
      type: "user.after.create",
      payload: ({ args: [userId], returnValue }) => ({
        userId,
        name: returnValue,
      }),
    }),
    withDispatchOnError({
      type: "user.error",
      payload: ({ args: [userId], error }) => ({
        userId,
        error,
      }),
    })
  );
  ```

- 9c61a49: Add `removeAllExpired` support to the in-memory adapters so expired data can be cleaned up.

  Previously, each in-memory adapter used a separate `setTimeout` per key to handle expiration. This approach is not performant because it requires more memory, and as more timers are scheduled, timing drift can occur. Expired data is now only removed when `removeAllExpired` is called (for example, on a regular interval or cron job).

  Affected adapters:

  - `MemoryCacheAdapter`
  - `MemoryLockAdapter`
  - `MemoryRateLimiterStorageAdapter`
  - `MemorySemaphoreAdapter`
  - `MemorySharedLockAdapter`

  Also includes internal refactors to the memory adapters (renaming underscore-prefixed internals) and documentation for the new `removeAllExpired` behavior.

- 10cd194: Updated the contract methods of the following adapters to remove the trailing `IReadableContext` argument:

  - `ICacheAdapter`
  - `ICircuitBreakerAdapter`
  - `ICircuitBreakerStorageAdapter`
  - `IEventBusAdapter`
  - `IFileUrlAdapter`
  - `IFileStorageAdapter`
  - `ISignedFileStorageAdapter`
  - `ILockAdapter`
  - `ISemaphoreAdapter`
  - `ISharedLockAdapter`
  - `IRateLimiterAdapter`
  - `IRateLimiterStorageAdapter`

  Before this update, the `IExecutionContext` was passed to classes such as `Cache` via the constructor. These classes never used the context themselves; they only forwarded it as `IReadableContext` to the underlying adapter. This was unnecessary indirection.

  After this update, an adapter that needs to be execution-context aware receives a shared `IExecutionContext` instance directly, avoiding the unnecessary indirection.

- 453b32a: Simplified `FileStorage` to require a signed file storage adapter.

  `FileStorage` and `FileStorageResolver` previously accepted any file storage adapter (signed or not) together with an optional partial `IFileUrlAdapter`, wrapping plain adapters internally in a `SignedFileStorageAdapter`. This wrapping is no longer done automatically.

  Changes:

  - `FileStorageSettings.adapter` now requires an `ISignedFileStorageAdapter` directly instead of `FileStorageAdapterVariants`.
  - Removed the `urlAdapter` setting from `FileStorage` and the `setUrlAdapter` method from `FileStorageResolver`.
  - Removed the `FileStorageAdapterVariants` contract type and the internal `isSignedFileStorageAdapter`.
  - Moved `SignedFileStorageAdapter` (with its `MergedFileUrlAdapter` and `NoOpFileUrlAdapter` helpers) from `implementations/derivables/file-storage/` to the new public `implementations/adapters/signed-file-storage-adapter/` location, importable from `"eridu-tech/file-storage/signed-file-storage-adapter"`. Its constructor now takes a `{ adapter, urlAdapter }` settings object.
  - `File` and `FileSerdeTransformer` no longer track a separate original adapter; serde transformer name resolution uses the adapter directly.

  To customize URL generation, wrap your storage adapter in a `SignedFileStorageAdapter` before passing it to `FileStorage` or `FileStorageResolver`.

- 482cbe1: Removed the `currentDate` option from `KyselySharedLockAdapterSettings`. It was an internal testing setting that is no longer used. The adapter now always uses the current time `Date.now()`.

### Patch Changes

- 11827f4: Fix a concurrency bug in `KyselySharedLockAdapter` where `getState` and `removeAllExpired` executed multiple database operations concurrently with `Promise.all`.

  Because `Promise.all` runs queries non-atomically, a partial failure or race condition could leave the shared-lock tables in an inconsistent state. These methods now run their internal operations sequentially inside a single database transaction, guaranteeing atomicity and data consistency.

- d7f809d: Fixed `RedisCacheAdapter` to use absolute expiration (`PXAT`) instead of relative TTL (`PX`) when setting key expirations.

  Previously, the adapter used Redis's relative expiration option (`PX`) and passed a duration in milliseconds (`ttl.toMilliseconds()`). With relative expiration, Redis only computes the expiry timestamp when the command is executed, so the effective lifetime of a key includes any network and command-processing latency. As a result, keys could outlive their requested `TimeSpan`, causing cache entries to drift from the intended expiration schedule.

  The adapter now converts the `TimeSpan` into an absolute expiration timestamp via `ttl.toEndDate().getTime()` and passes it to Redis using the `PXAT` option. This guarantees each key expires at exactly the intended moment, independent of when the command is actually processed by the server.

  Affected operations:

  - `getOrAdd` (the `eridu_cache_get_or_add` Lua script)
  - `add` (when a TTL is provided, using the `NX` guard)
  - `put` (when a TTL is provided, using the `GET` guard)

  The shared cache adapter test suite was also updated to use a larger delay buffer (`TTL / 2` instead of `TTL / 4`) so the assertions stay reliable under the higher timing precision of absolute expiration.

## 0.59.0

### Minor Changes

- dbcb9e3: # New DI Component: Eager Dependency-Injection Container

  A new dependency-injection (IoC) component is available at `eridu-tech/di`. The
  `./di` package export now resolves to the **eager** container implementation
  (`dist/di/implementations/eager`), and its public contract surface lives in
  `eridu-tech/di/contracts`.

  ## What's included

  - **Registrations** — `registerFactory`, `registerValue`, `registerDynamic`,
    plus `overrideFactory` / `overrideValue` for testing and `registerProvider`
    for grouped, provider-based registration.
  - **Lifetimes** — `singleton`, `transient`, and `scoped`.
  - **Object-literal dependencies** — factories declare dependencies as a record
    (`DepsTokens<TDeps>`) and receive a single `deps` object plus the current
    execution context: `ServiceFactory = Invocable<[deps, executionContext], ...>`.
  - **Scopes & forking** — `container.run()` executes a scope in which scoped
    services resolve once, and `container.fork()` creates child containers that
    inherit registrations and overrides.
  - **Graph validation** — on `init()`, the container validates the service graph
    and eagerly initializes singletons in dependency order, surfacing
    `InvalidGraphDiError` for cycles, invalid lifetime edges, and undeclared
    dependencies.

- dfa440e: # Architectural Shift: Composable FileStorage Plugins

  The file-storage module has undergone a significant architectural refactoring. Cross-cutting behaviours that were previously hard-coded into `FileStorage`, `FileStorageResolver`, and even `FsFileStorageAdapter` (key validation, lowercase normalisation, and content-type inference) have been extracted into standalone, composable plugins built on the middleware plugin system (`PluginFn`/`withPlugin`). The core `FileStorage` class is now a thin passthrough, while optional capabilities are layered on via plugins.

  ## Motivation

  The previous architecture baked key validation, lowercase normalisation, and content-type inference directly into the core classes and the filesystem adapter. This made these behaviours difficult to opt out of, mix, reorder, or reuse across different adapters, and forced every consumer to pay the cost of behaviour they might not need.

  The new plugin-based architecture keeps the core classes focused on a single responsibility — delegating to an `IFileStorageAdapter` — and provides each cross-cutting behaviour as an independent `PluginFn<IFileStorageAdapter>` that can be composed via `withPlugin(adapter, ...plugins)`.

  ### Breaking Changes

  **Removed from `FileStorage` / `FileStorageSettingsBase`:**

  - The `defaultContentType` setting — content-type inference is now handled by the `withFileStorageInferContentTypeOnWrite` / `withFileStorageInferContentTypeOnRead` plugins. `application/octet-stream` is used as the default content type on write and read unless you use a plugin that can infer the content type.
  - The `onlyLowercase` setting — key lowercasing is now handled by the `withFileStorageLowerCase` plugin.
  - The `keyValidator` setting — key validation is now handled by the `withFileStorageKeyValidator` plugin.

  **Removed from `FileStorageResolver`:**

  - `setDefaultContentType(contentType)` — use the content-type inference plugins instead.
  - `setOnlyLowercase(onlyLowercase)` — use the `withFileStorageLowerCase` plugin instead.
  - `setKeyValidator(keyValidator)` — use the `withFileStorageKeyValidator` plugin instead.

  **Moved exports:**

  - `defaultKeyValidator` and `FileKeyValidator` are no longer exported from `eridu-tech/file-storage`. They now live in the plugins module alongside `withFileStorageKeyValidator`.

  **Changed contracts:**

  - `FileAdapterMetadata.contentType` is now `string | null`. A `null` value indicates the storage backend does not store or expose a content type for the file; reading such metadata through `FileStorage` falls back to `application/octet-stream` unless a content-type inference plugin is applied.

  **Changed adapter behaviour:**

  - `FsFileStorageAdapter.getMetaData` no longer infers the content type from the file key extension and now reports `null` for the content type. Apply the `withFileStorageInferContentTypeOnRead` or `withFileStorageInferFileTypeOnRead` plugins to restore content-type inference.

  ### New Plugins

  The plugins below are applied to a file-storage adapter with `withPlugin(adapter, ...plugins)`.

  **`withFileStorageKeyValidator`** — Validates every file key before it reaches a file-storage adapter. When a key fails validation, an `InvalidKeyFileError` is thrown and the underlying adapter method is never invoked.

  - Uses the built-in `defaultKeyValidator` by default, which rejects keys containing `../`, newlines (`\n`), tabs (`\t`), and keys that are empty or whitespace-only.
  - A custom validator can be supplied as the first argument.

  ```ts
  import { withPlugin } from "eridu-tech/middleware";
  import { MemoryFileStorageAdapter } from "eridu-tech/file-storage/memory-file-storage-adapter";
  import { withFileStorageKeyValidator } from "eridu-tech/file-storage/plugins";

  const adapter = withPlugin(
    new MemoryFileStorageAdapter(),
    withFileStorageKeyValidator()
  );
  ```

  **`withFileStorageLowerCase`** — Lowercases every file key before it reaches the underlying adapter, enforcing a consistent, case-insensitive key format.

  ```ts
  import { withPlugin } from "eridu-tech/middleware";
  import { MemoryFileStorageAdapter } from "eridu-tech/file-storage/memory-file-storage-adapter";
  import { withFileStorageLowerCase } from "eridu-tech/file-storage/plugins";

  const adapter = withPlugin(
    new MemoryFileStorageAdapter(),
    withFileStorageLowerCase()
  );
  ```

  **`withFileStorageInferContentTypeOnRead`** — Infers the content type from the file key extension when reading file metadata (`getMetaData`). Meant for adapters that cannot save the content type of a file and instead need it inferred, such as `FsFileStorageAdapter`.

  **`withFileStorageInferContentTypeOnWrite`** — Infers the content type from the file key extension when writing files or generating signed URLs. Inference for signed URLs can be toggled via the `inferSignedDownloadUrl` and `inferSignedUploadUrl` settings (both default to `true`).

  **`withFileStorageInferFileTypeOnRead`** — Infers the content type from the actual file bytes (via the `file-type` library) when reading file metadata.

  **`withFileStorageInferFileTypeOnWrite`** — Infers the content type from the actual file bytes (via the `file-type` library) when writing files, so files with misleading or missing extensions still get an accurate content type.

  ### Migration

  **Before (built-in behaviour):**

  ```ts
  const fileStorage = new FileStorage({
    adapter: new MemoryFileStorageAdapter(),
    defaultContentType: "application/octet-stream",
    onlyLowercase: true,
    keyValidator: myValidator,
  });
  ```

  **After (explicit plugin composition):**

  ```ts
  import { withPlugin } from "eridu-tech/middleware";
  import { MemoryFileStorageAdapter } from "eridu-tech/file-storage/memory-file-storage-adapter";
  import {
    withFileStorageKeyValidator,
    withFileStorageLowerCase,
  } from "eridu-tech/file-storage/plugins";

  const adapter = withPlugin(
    new MemoryFileStorageAdapter(),
    withFileStorageKeyValidator(myValidator),
    withFileStorageLowerCase()
  );
  const fileStorage = new FileStorage({ adapter });
  ```

  ### New Dependency

  - Added `file-type` for content-based file type detection, used by the file-type inference plugins.

## 0.58.0

### Minor Changes

- bbfafec: ## Cache adapter API simplification

  Simplified the `ICacheAdapter` contract by removing the `removeAll` method and renaming `removeByKeyPrefix` to `removeByPrefix`.

  ### What changed

  - **Removed** `ICacheAdapter.removeAll(context)`.
  - **Renamed** `ICacheAdapter.removeByKeyPrefix(prefix, context)` to `ICacheAdapter.removeByPrefix(prefix, context)`.
  - Calling `removeByPrefix` with an empty string prefix (`""`) now clears the entire cache, which replaces the removed `removeAll` method.

  ### Migration

  - Replace calls to `removeAll(context)` with `removeByPrefix("", context)`.
  - Rename any calls to `removeByKeyPrefix(prefix, context)` to `removeByPrefix(prefix, context)`.
  - If you maintain a custom implementation of `ICacheAdapter`, update it to the new contract and remove the `removeAll` method.

## 0.57.4

### Patch Changes

- 95bc7f2: Changed all type-only imports to the top-level `import type` form and adjusted the ESLint config accordingly, so the compiled output no longer emits runtime side-effect imports for type-only packages like `@standard-schema/spec` (fixes `ERR_MODULE_NOT_FOUND` for consumers).

## 0.57.3

### Patch Changes

- e513526: Updated dependency versions.

  > **Minimum Node.js version is now `>=24`** — added via the `engines` field in `package.json`. Ensure your runtime uses Node.js 24 or newer.

  **dependencies**

  | Package     | From      | To        |
  | ----------- | --------- | --------- |
  | `superjson` | `^2.2.2`  | `^2.2.6`  |
  | `type-fest` | `^5.6.0`  | `^5.8.0`  |
  | `uuid`      | `^11.0.5` | `^14.0.1` |

  **peerDependencies**

  | Package   | From      | To        |
  | --------- | --------- | --------- |
  | `ioredis` | `^5.0.0`  | `^6.0.0`  |
  | `kysely`  | `^0.28.0` | `^0.29.4` |
  | `mongodb` | `^6.0.0`  | `^7.5.0`  |

  **devDependencies**

  | Package                            | From        | To          |
  | ---------------------------------- | ----------- | ----------- |
  | `@aws-sdk/client-s3`               | `^3.1011.0` | `^3.1102.0` |
  | `@aws-sdk/s3-request-presigner`    | `^3.1011.0` | `^3.1102.0` |
  | `@changesets/cli`                  | `^2.27.7`   | `^2.31.1`   |
  | `@standard-schema/spec`            | `^1.0.0`    | `^1.1.0`    |
  | `@testcontainers/minio`            | `^11.13.0`  | `^12.0.4`   |
  | `@testcontainers/mongodb`          | `^10.13.2`  | `^12.0.4`   |
  | `@testcontainers/mysql`            | `^11.0.0`   | `^12.0.4`   |
  | `@testcontainers/postgresql`       | `^11.0.0`   | `^12.0.4`   |
  | `@testcontainers/redis`            | `^10.13.2`  | `^12.0.4`   |
  | `@types/better-sqlite3`            | `^7.6.13`   | `^9.6.0`    |
  | `@types/node`                      | `^25.6.0`   | `^26.1.2`   |
  | `@types/pg`                        | `^8.15.4`   | `^8.20.3`   |
  | `@types/uuid`                      | `^10.0.0`   | `^11.0.0`   |
  | `@typescript-eslint/eslint-plugin` | `^8.1.0`    | `^8.66.0`   |
  | `@typescript-eslint/parser`        | `^8.1.0`    | `^8.66.0`   |
  | `better-sqlite3`                   | `^12.5.0`   | `^13.0.2`   |
  | `commitizen`                       | `^4.3.1`    | `^4.3.2`    |
  | `execa`                            | — (new)     | `^10.0.1`   |
  | `hono`                             | `^4.12.26`  | `^4.13.0`   |
  | `ioredis`                          | `^5.4.1`    | `^6.0.0`    |
  | `kysely`                           | `^0.28.2`   | `^0.29.4`   |
  | `mongodb`                          | `^6.10.0`   | `^7.5.0`    |
  | `mysql2`                           | `^3.14.1`   | `^3.23.2`   |
  | `pg`                               | `^8.16.0`   | `^8.22.0`   |
  | `publint`                          | `^0.3.8`    | `^0.3.22`   |
  | `rimraf`                           | `^6.0.1`    | `^6.1.3`    |
  | `testcontainers`                   | `^11.13.0`  | `^12.0.4`   |
  | `tsc-alias`                        | `^1.8.10`   | `^1.9.1`    |
  | `tsx`                              | `^4.21.0`   | `^4.23.5`   |
  | `typedoc`                          | `^0.27.1`   | `^0.28.20`  |
  | `typedoc-plugin-merge-modules`     | `^6.1.0`    | `^7.0.0`    |
  | `typescript`                       | `^5.5.4`    | `^6.0.3`    |
  | `vite-tsconfig-paths`              | `^4.3.2`    | `^6.1.1`    |
  | `vitest`                           | `^3.0.2`    | `^4.1.10`   |
  | `zod`                              | `^3.25.49`  | `^4.4.3`    |

## 0.57.2

### Patch Changes

- 50d8345: First release under the new package name

## 0.57.1

### Patch Changes

- 121c86c: Updated readme

## 0.57.0

### Minor Changes

- f04a94b: Renamed `IInvokableObject` to `IInvocableObject` type
  Renamed `InvokableFn` to `InvocableFn` type
  Renamed `Invokable` to `Invocable` type
- dc2a537: ## Simplified Database Adapter Settings

  Removed the `enableTransactions`, `shouldRemoveExpiredKeys`, and `expiredKeysRemovalInterval` settings from all database-backed adapters. Database operations are now always wrapped in a transaction, and the built-in background cleanup of expired records has been removed.

  ### What changed

  **Removed `enableTransactions` from:**

  - `KyselyCacheAdapter`
  - `KyselyCircuitBreakerStorageAdapter`
  - `KyselyLockAdapter`
  - `KyselyRateLimiterStorageAdapter`
  - `KyselySemaphoreAdapter`
  - `KyselySharedLockAdapter`
  - `MongodbCircuitBreakerStorageAdapter`
  - `MongodbRateLimiterStorageAdapter`

  Every operation is now always executed inside a database transaction (with `serializable` isolation for the Kysely lock, semaphore, and shared-lock adapters), which matches the previous default behavior.

  **Removed `shouldRemoveExpiredKeys` and `expiredKeysRemovalInterval` from:**

  - `KyselyCacheAdapter`
  - `KyselyLockAdapter`
  - `KyselyRateLimiterStorageAdapter`
  - `KyselySemaphoreAdapter`
  - `KyselySharedLockAdapter`

  The background task that periodically removed expired records is no longer started automatically.

  ### Migration

  - Remove any `enableTransactions`, `shouldRemoveExpiredKeys`, or `expiredKeysRemovalInterval` options from adapter settings — they are no longer accepted.
  - If you relied on automatic expired-key cleanup, schedule `removeAllExpired()` yourself (e.g. with a cron job or `setInterval`), as the adapters no longer run it in the background.

## 0.56.0

### Minor Changes

- 12a2908: ## Execution Context Integration for All Adapters

  All adapter contracts across `Cache`, `CircuitBreaker`, `EventBus`, `FileStorage`, `Lock`, `RateLimiter`, `Semaphore`, and `SharedLock` now accept an `IReadableContext` parameter as the last argument on every method. This enables passing execution-scoped metadata — such as request IDs, tenant IDs, correlation tokens, or authentication context — through the adapter layer without adding framework-specific coupling.

  ### Motivation

  Previously, adapter methods had no standard mechanism to receive execution-scoped metadata. Users who needed to propagate context (e.g., for logging, tracing, or tenant isolation) had to implement workarounds such as storing context in closures, using global state, or threading custom parameters through non-standard extensions.

  By adding `context: IReadableContext` as the final parameter on all adapter methods, the execution context becomes a first-class citizen of the adapter contract. This follows the dependency inversion principle — adapters depend on the abstract `IReadableContext` interface rather than any concrete context implementation, keeping them portable across environments.

  ### Breaking Changes

  **All adapter methods** across the following contracts now require `context: IReadableContext` as the last positional argument:

  | Contract                 | Affected Methods                                                                                                                                                                                       |
  | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | `ICacheAdapter`          | `get`, `getAndRemove`, `add`, `getOrAdd`, `put`, `update`, `increment`, `removeMany`, `removeAll`, `removeByKeyPrefix`                                                                                 |
  | `ILockAdapter`           | `acquire`, `release`, `forceRelease`, `refresh`, `getState`                                                                                                                                            |
  | `ICircuitBreakerAdapter` | `getState`, `trackFailure`, `trackSuccess`, `updateState`, `reset`, `isolate`                                                                                                                          |
  | `IEventBusAdapter`       | `dispatch`, `addListener`, `removeListener`                                                                                                                                                            |
  | `IFileStorageAdapter`    | `exists`, `getStream`, `getBytes`, `getMetaData`, `add`, `addStream`, `update`, `updateStream`, `put`, `putStream`, `copy`, `copyAndReplace`, `move`, `moveAndReplace`, `removeMany`, `removeByPrefix` |
  | `IFileUrlAdapter`        | `getPublicUrl`, `getSignedDownloadUrl`, `getSignedUploadUrl`                                                                                                                                           |
  | `IRateLimiterAdapter`    | `getState`, `reset`, `updateState`                                                                                                                                                                     |
  | `ISemaphoreAdapter`      | `release`, `forceReleaseAll`, `refresh`, `getState`                                                                                                                                                    |
  | `ISharedLockAdapter`     | `acquireWriter`, `releaseWriter`, `forceReleaseWriter`, `refreshWriter`, `releaseReader`, `forceReleaseAllReaders`, `refreshReader`, `forceRelease`, `getState`                                        |

  **Note:** `ISemaphoreAdapter.acquire` and `ISharedLockAdapter.acquireReader` accept `context` via a settings object (`SemaphoreAcquireSettings` / `SharedLockAcquireSettings`) rather than as a positional argument, due to the number of parameters involved.

  ### Migration

  All call sites that invoke adapter methods directly must now pass a `context: IReadableContext` value as the last argument. In test environments, use `NoOpContext`:

  ```diff
  -import { NoOpContext } from "@daiso-tech/core/execution-context";
  -
  -const context = new NoOpContext();
  -await adapter.get(context, "myKey");
  +import { NoOpContext } from "@daiso-tech/core/execution-context";
  +
  +const context = new NoOpContext();
  +await adapter.get("myKey", context);
  ```

  All built-in adapter implementations (`Redis*Adapter`, `Kysely*Adapter`, `Memory*Adapter`, `MongoDB*Adapter`, `NoOp*Adapter`) have already been updated to accept and propagate the context parameter.

- 5c28ea2: ## Architectural Shift: Composable Cache Plugins

  The cache module has undergone a significant architectural refactoring. Behaviours that were previously hard-coded into the `Cache` and `CacheResolver` implementations — schema validation, TTL jitter, and write-lock serialisation — have been extracted into standalone, composable plugins. The core `Cache` class is now a thin passthrough that delegates operations directly to the underlying `ICacheAdapter`, while optional capabilities are layered on via the middleware plugin system (`PluginFn`/`withPlugin`).

  ### Motivation

  The previous architecture baked cross-cutting concerns like schema validation, TTL jittering, and distributed write locking directly into the `Cache` and `CacheResolver` classes. This had several drawbacks:

  - **Tight coupling**: Users who wanted only one feature (e.g., schema validation) still paid the overhead of the other features.
  - **Difficult to extend**: Adding new cross-cutting behaviours required modifying the core `Cache` class, increasing complexity and risk.
  - **No composability**: Behaviours could not be mixed, matched, or reordered independently.
  - **Testing complexity**: Core cache tests had to account for all combined behaviours.

  The new plugin-based architecture solves these problems by keeping the `Cache` class focused on a single responsibility — delegating to an `ICacheAdapter` — and providing each cross-cutting behaviour as an independent `PluginFn<ICacheAdapter>` that can be composed via `withPlugin(adapter, ...plugins)`.

  ### Breaking Changes

  **Removed from `CacheSettingsBase`:**

  - `schema` — use the `withCacheSchema` plugin instead.
  - `lockFactory` — use the `withCacheWriteLock` plugin instead.

  **Removed types:**

  - `CacheWriteSettings` — TTL is now passed as an inline `ITimeSpan | null` parameter on `add`, `put`, `getOrAdd`, and related methods.

  **Changed API signatures:**

  - `Cache` constructor no longer accepts `schema` or `lockFactory` settings.
  - `CacheResolver` no longer carries schema or write-lock configuration.
  - `ICache.getOrAdd` now accepts `ttl?: ITimeSpan | null` as its third parameter instead of a `CacheWriteSettings` object.

  ### New Plugin-Based Capabilities

  The following behaviours are no longer built into `Cache` or `CacheResolver`. They are available as opt-in plugins:

  **`withCacheJitter`** — Adds random jitter to TTL values on `add` and `put` operations to help prevent cache stampedes (thundering-herd problems).

  - Configurable via `defaultJitter` (default ±20 %).
  - `WITHOUT` this plugin, TTLs are stored as-is — no jitter is applied.
  - Import path: `@daiso-tech/core/cache/plugins`

  **`withCacheSchema`** — Validates cache values against a `StandardSchemaV1`-compliant schema before storing (`add`, `put`, `update`) and optionally on retrieval (`get`, `getAndRemove`).

  - Controlled via `shouldValidateOutput` (default `true`).
  - `WITHOUT` this plugin, no schema validation occurs — any value type is accepted.
  - Import path: `@daiso-tech/core/cache/plugins`

  **`withCacheWriteLock`** — Acquires a distributed lock via `ILockFactory` before executing mutating cache operations (`add`, `put`, `update`, `increment`, `getAndRemove`, `removeMany`), ensuring concurrent writes to the same cache entry are serialised.

  - The set of protected methods is configurable via `onlyMethods`.
  - `WITHOUT` this plugin, concurrent writes proceed without locking — the adapter's own concurrency guarantees apply.
  - Import path: `@daiso-tech/core/cache/plugins`

  ### How the New Architecture Works

  The `Cache` class has been simplified to a thin wrapper that:

  1. Accepts an `ICacheAdapter` (optionally enhanced by plugins) via `CacheSettings.adapter`.
  2. Delegates every operation (`get`, `add`, `put`, `update`, `increment`, `remove`, `clear`, etc.) directly to the adapter.
  3. No longer performs schema validation, TTL jittering, or write-lock acquisition internally.

  ### Migration

  Users who relied on the previous built-in schema validation, TTL jitter, or write-lock behaviour must now explicitly compose the corresponding plugins.

  | Previous behaviour                      | New requirement                                               |
  | --------------------------------------- | ------------------------------------------------------------- |
  | Schema validation on cache reads/writes | Apply `withCacheSchema({ schema })` to the adapter            |
  | TTL jitter to prevent stampedes         | Apply `withCacheJitter({ defaultJitter })` to the adapter     |
  | Distributed write locking               | Apply `withCacheWriteLock({ lockFactory })` to the adapter    |
  | All three behaviours combined           | Apply all three plugins via `withPlugin(adapter, p1, p2, p3)` |

  **Before (built-in behaviour):**

  ```ts
  const cache = new Cache({ adapter, schema: mySchema });
  ```

  **After (explicit plugin composition):**

  ```ts
  import { withPlugin } from "@daiso-tech/core/middleware";
  import { withCacheSchema } from "@daiso-tech/core/cache/plugins";

  const adapter = withPlugin(
    new MemoryCacheAdapter(),
    withCacheSchema({ schema: mySchema })
  );
  const cache = new Cache({ adapter });
  ```

  If you do not apply any plugins, the cache behaves as a pure passthrough — no validation, no jitter, no locking. This reduces overhead when these features are not needed.

- 2467757: ## Architectural Shift: Composable EventBus Plugins

  The event-bus module has undergone a significant architectural refactoring. Schema validation that was previously hard-coded into the `EventBus` class has been extracted into a standalone, composable plugin. The core `EventBus` class is now a thin passthrough that delegates operations directly to the underlying `IEventBusAdapter`, while optional capabilities are layered on via the middleware plugin system (`PluginFn`/`withPlugin`).

  ### Motivation

  The previous architecture baked schema validation directly into the `EventBus` and `EventBusResolver` classes. This had several drawbacks:

  - **Tight coupling**: Users who didn't need schema validation still paid the overhead of importing the validation infrastructure.
  - **Difficult to extend**: Adding new cross-cutting behaviours (such as event name prefixing) required modifying the core `EventBus` class.
  - **No composability**: Behaviours could not be mixed, matched, or reordered independently.
  - **Testing complexity**: Core EventBus tests had to account for all combined validation scenarios.

  The new plugin-based architecture solves these problems by keeping the `EventBus` class focused on a single responsibility — delegating to an `IEventBusAdapter` — and providing each cross-cutting behaviour as an independent `PluginFn<IEventBusAdapter>` that can be composed via `withPlugin(adapter, ...plugins)`.

  ### Breaking Changes

  **Removed from `EventBus` class:**

  - `EventBusSettings` and `EventBusSettingsBase` no longer accept `eventMapSchema` or `shouldValidateOutput`. These are now configured via the `withEventBusSchema` plugin.
  - `EventBusSettings` is no longer generic over `TEventMap` — the constructor signature is now `constructor(settings: EventBusSettings)` instead of `constructor(settings: EventBusSettings<TEventMap>)`.

  **Removed from `EventBusResolver` class:**

  - `EventBusResolverSettings` no longer accepts the `TEventMap` generic parameter — simplified to `EventBusResolverSettings<TAdapters>`.
  - The `setEventMapSchema()` method has been removed. Use the `withEventBusSchema` plugin instead.

  **Removed types:**

  - `EventMapSchema` (previously exported from `@daiso-tech/core/event-bus`) — now exported from `@daiso-tech/core/event-bus/plugins` with an updated API.

  **Removed behaviour:**

  - The `EventBus` class no longer validates event data on `dispatch`, nor validates listener output on `addListener`, `listenOnce`, `asPromise`, `subscribeOnce`, or `subscribe`. Schema validation is now opt-in via the `withEventBusSchema` plugin.

  ### New Plugin-Based Capabilities

  The following behaviours are no longer built into `EventBus`. They are available as opt-in plugins:

  **`withEventBusSchema`** — Validates event data against a `StandardSchemaV1`-compliant schema map. On `dispatch`, the event data is validated before being forwarded to the adapter. When `shouldValidateListeners` is `true` (default), listener functions are also wrapped to validate event data before it reaches the listener.

  - The `defineEventMapSchema` helper provides type-safety when defining the schema map.
  - `WITHOUT` this plugin, no schema validation occurs — any event data is accepted.
  - Import path: `@daiso-tech/core/event-bus/plugins`

  ```ts
  import { withPlugin } from "@daiso-tech/core/middleware";
  import { MemoryEventBusAdapter } from "@daiso-tech/core/event-bus/memory-event-bus-adapter";
  import { withEventBusSchema } from "@daiso-tech/core/event-bus/plugins";
  import { z } from "zod";

  const adapter = withPlugin(
    new MemoryEventBusAdapter(),
    withEventBusSchema({
      eventMapSchema: {
        add: z.object({ a: z.number(), b: z.number() }),
      },
    })
  );
  ```

  **`withEventBusPrefix`** — Prefixes all event names passed to an event bus adapter. Every method that accepts an event name (`dispatch`, `addListener`, `removeListener`) will have the given prefix prepended before the call is forwarded to the underlying adapter.

  - Useful for multi-tenant systems, environment isolation, and module scoping.
  - Import path: `@daiso-tech/core/event-bus/plugins`

  ```ts
  import { withPlugin } from "@daiso-tech/core/middleware";
  import { MemoryEventBusAdapter } from "@daiso-tech/core/event-bus/memory-event-bus-adapter";
  import { withEventBusPrefix } from "@daiso-tech/core/event-bus/plugins";

  const adapter = withPlugin(
    new MemoryEventBusAdapter(),
    withEventBusPrefix("app:")
  );
  ```

  **`withListenerTracking`** — Solves the listener reference tracking problem that arises when middleware plugins wrap listener functions in `addListener`. It maintains an internal `original → wrapper` mapping so that `removeListener` correctly resolves the original listener to its wrapped counterpart before forwarding.

  - Use this when composing plugins that wrap listeners (like `withEventBusSchema` with `shouldValidateListeners` enabled).
  - Import path: `@daiso-tech/core/event-bus/plugins`

  ```ts
  import { withPlugin } from "@daiso-tech/core/middleware";
  import { MemoryEventBusAdapter } from "@daiso-tech/core/event-bus/memory-event-bus-adapter";
  import {
    withEventBusSchema,
    withListenerTracking,
    defineEventMapSchema,
  } from "@daiso-tech/core/event-bus/plugins";
  import { z } from "zod";

  const eventMapSchema = defineEventMapSchema({
    add: z.object({ a: z.number(), b: z.number() }),
  });
  const adapter = withPlugin(
    new MemoryEventBusAdapter(),
    withListenerTracking(withEventBusSchema({ eventMapSchema }))
  );
  ```

  ### How the New Architecture Works

  The `EventBus` class has been simplified to a thin wrapper that:

  1. Accepts an `IEventBusAdapter` (optionally enhanced by plugins) via `EventBusSettings.adapter`.
  2. Delegates every operation (`dispatch`, `addListener`, `removeListener`, `listenOnce`, `asPromise`, `subscribeOnce`, `subscribe`) directly to the adapter.
  3. No longer performs schema validation internally.

  Plugins receive the adapter and an `enhance` function, allowing them to intercept and modify specific methods using the same middleware pattern used by all other daiso-core components.

  ### Migration

  **Before (built-in validation):**

  ```ts
  const eventBus = new EventBus({
    adapter: new MemoryEventBusAdapter(),
    eventMapSchema,
  });
  ```

  **After (explicit plugin composition):**

  ```ts
  import { withPlugin } from "@daiso-tech/core/middleware";
  import { withEventBusSchema } from "@daiso-tech/core/event-bus/plugins";

  const adapter = withPlugin(
    new MemoryEventBusAdapter(),
    withEventBusSchema({ eventMapSchema })
  );
  const eventBus = new EventBus({ adapter });
  ```

  ### New Export Path

  A new export path has been added to `package.json`:

  ```
  @daiso-tech/core/event-bus/plugins
  ```

  This exports `withEventBusSchema`, `withEventBusPrefix`, `withListenerTracking`, `EventMapSchema`, `WithEventBusSchemaSettings`, and `defineEventMapSchema`.

- 6594c43: ## Simplified Cache Adapter Contract

  The `IDatabaseCacheAdapter`, `IDatabaseCacheTransaction`, and `ICacheData` contracts have been removed in favor of the simpler `ICacheAdapter` contract. This eliminates the transaction-based database abstraction layer, making the cache adapter interface more straightforward.

  ### Motivation

  The `IDatabaseCacheAdapter` contract introduced unnecessary complexity by wrapping all results in `ICacheData` / `ICacheDataExpiration` objects and requiring transaction support. The simpler `ICacheAdapter` contract returns primitive values directly, reducing boilerplate for adapter implementors and improving runtime performance.

  ### Breaking Changes

  **Removed types:**

  - `IDatabaseCacheAdapter`
  - `IDatabaseCacheTransaction`
  - `ICacheData`
  - `ICacheDataExpiration`

  **Removed test utility:**

  - `databaseCacheAdapterTestSuite` — use `cacheAdapterTestSuite` instead.

  **Refactored adapters:**

  - `KyselyCacheAdapter` now implements `ICacheAdapter` directly instead of `IDatabaseCacheAdapter`.

  ### Migration

  Custom `IDatabaseCacheAdapter` implementations should migrate to `ICacheAdapter`. The new contract expects methods to return primitive values (`TType | null`, `boolean`, `void`) directly instead of wrapping results in `ICacheData` / `ICacheDataExpiration` objects. Use `cacheAdapterTestSuite` instead of `databaseCacheAdapterTestSuite` for testing.

- 1f6cbd6: ## Simplified Lock Adapter Contract

  The `IDatabaseLockAdapter`, `IDatabaseLockTransaction`, and `ILockData` contracts have been removed in favor of the simpler `ILockAdapter` contract. This eliminates the transaction-based database abstraction layer, making the lock adapter interface more straightforward.

  ### Motivation

  The `IDatabaseLockAdapter` contract introduced unnecessary complexity by wrapping results in `ILockData` / `ILockExpirationData` objects and requiring transaction support. The simpler `ILockAdapter` contract returns primitive values directly, reducing boilerplate for adapter implementors and improving runtime performance.

  ### Breaking Changes

  **Removed types:**

  - `IDatabaseLockAdapter`
  - `IDatabaseLockTransaction`
  - `ILockData`
  - `ILockExpirationData`

  **Removed test utility:**

  - `databaseLockAdapterTestSuite` — use `lockAdapterTestSuite` instead.

  **Removed classes:**

  - `DatabaseLockAdapter` derivable class

  **Refactored adapters:**

  - `KyselyLockAdapter` now implements `ILockAdapter` directly with `acquire`, `release`, `forceRelease`, `refresh`, and `getState` methods.

  ### Migration

  Custom `IDatabaseLockAdapter` implementations should migrate to `ILockAdapter`. The new contract expects methods with the following signatures:

  - `acquire(context, key, lockId, ttl): Promise<boolean>`
  - `release(context, key, lockId): Promise<boolean>`
  - `forceRelease(context, key): Promise<boolean>`
  - `refresh(context, key, lockId, ttl): Promise<boolean>`
  - `getState(context, key): Promise<ILockAdapterState | null>`

  Use `lockAdapterTestSuite` instead of `databaseLockAdapterTestSuite` for testing. Replace custom `DatabaseLockAdapter` subclasses with direct `ILockAdapter` implementations.

- 69c0ddf: ## Simplified Semaphore Adapter Contract

  The `IDatabaseSemaphoreAdapter`, `IDatabaseSemaphoreTransaction`, and related data contracts have been removed in favor of the simpler `ISemaphoreAdapter` contract. This eliminates the transaction-based database abstraction layer, making the semaphore adapter interface more straightforward.

  ### Motivation

  The `IDatabaseSemaphoreAdapter` contract introduced unnecessary complexity by wrapping results in `ISemaphoreData`, `ISemaphoreSlotData`, and `ISemaphoreSlotExpirationData` objects and requiring transaction support. The simpler `ISemaphoreAdapter` contract returns primitive values directly, reducing boilerplate for adapter implementors and improving runtime performance.

  ### Breaking Changes

  **Removed types:**

  - `IDatabaseSemaphoreAdapter`
  - `IDatabaseSemaphoreTransaction`
  - `ISemaphoreData`
  - `ISemaphoreSlotData`
  - `ISemaphoreSlotExpirationData`

  **Removed test utility:**

  - `databaseSemaphoreAdapterTestSuite` — use `semaphoreAdapterTestSuite` instead.

  **Refactored adapters:**

  - `KyselySemaphoreAdapter` now implements `ISemaphoreAdapter` directly with `acquire`, `release`, `forceReleaseAll`, `refresh`, and `getState` methods.

  ### Migration

  Custom `IDatabaseSemaphoreAdapter` implementations should migrate to `ISemaphoreAdapter`. The new contract expects methods with the following signatures:

  - `acquire(settings: SemaphoreAcquireSettings): Promise<boolean>`
  - `release(context, key, slotId): Promise<boolean>`
  - `forceReleaseAll(context, key): Promise<boolean>`
  - `refresh(context, key, slotId, ttl): Promise<boolean>`
  - `getState(context, key): Promise<ISemaphoreAdapterState | null>`

  Use `semaphoreAdapterTestSuite` instead of `databaseSemaphoreAdapterTestSuite` for testing. Replace custom `IDatabaseSemaphoreAdapter` subclasses with direct `ISemaphoreAdapter` implementations.

- 69c0ddf: ## Simplified Shared Lock Adapter Contract

  The `IDatabaseSharedLockAdapter`, `IDatabaseSharedLockTransaction`, and related data contracts have been removed in favor of the simpler `ISharedLockAdapter` contract. This eliminates the transaction-based database abstraction layer, making the shared-lock adapter interface more straightforward.

  ### Motivation

  The `IDatabaseSharedLockAdapter` contract introduced unnecessary complexity by wrapping results in `IWriterLockData`, `IReaderSemaphoreData`, and related objects, while requiring transaction support. The simpler `ISharedLockAdapter` contract returns primitive values directly, reducing boilerplate for adapter implementors and improving runtime performance.

  ### Breaking Changes

  **Removed types:**

  - `IDatabaseSharedLockAdapter`
  - `IDatabaseSharedLockTransaction`
  - `IWriterLockData`
  - `IWriterLockExpirationData`
  - `IReaderSemaphoreSlotExpirationData`
  - `IReaderSemaphoreSlotData`
  - `IReaderSemaphoreData`

  **Removed test utility:**

  - `databaseSharedLockAdapterTestSuite` — use `sharedLockAdapterTestSuite` instead.

  **Removed classes:**

  - `DatabaseSharedLockAdapter` derivable class

  **Refactored adapters:**

  - `KyselySharedLockAdapter` now implements `ISharedLockAdapter` directly with `acquireWriter`, `releaseWriter`, `forceReleaseWriter`, `refreshWriter`, `acquireReader`, `releaseReader`, `forceReleaseAllReaders`, `refreshReader`, `forceRelease`, and `getState` methods.

  ### Migration

  Custom `IDatabaseSharedLockAdapter` implementations should migrate to `ISharedLockAdapter`. The new contract expects methods with the following signatures:

  - `acquireWriter(context, key, lockId, ttl): Promise<boolean>`
  - `releaseWriter(context, key, lockId): Promise<boolean>`
  - `forceReleaseWriter(context, key): Promise<boolean>`
  - `refreshWriter(context, key, lockId, ttl): Promise<boolean>`
  - `acquireReader(settings: SharedLockAcquireSettings): Promise<boolean>`
  - `releaseReader(context, key, slotId): Promise<boolean>`
  - `forceReleaseAllReaders(context, key): Promise<boolean>`
  - `refreshReader(context, key, slotId, ttl): Promise<boolean>`
  - `forceRelease(context, key): Promise<boolean>`
  - `getState(context, key): Promise<ISharedLockAdapterState | null>`

  Use `sharedLockAdapterTestSuite` instead of `databaseSharedLockAdapterTestSuite` for testing. Replace custom `DatabaseSharedLockAdapter` subclasses with direct `ISharedLockAdapter` implementations.

- 2e8ee5d: ## Cross-Platform File Storage and Extracted Locking

  The `IFileStorage` contract has been updated to remove Node.js-specific read methods and extract built-in locking into a standalone plugin. The `FileStorage` class now works in non-Node.js environments such as Cloudflare Workers without requiring Node.js compatibility.

  ### Motivation

  The previous `IFileStorage` contract included Node.js-specific methods (`getBuffer`, `getReadable`) that prevented the component from working in edge-runtime environments. Additionally, built-in locking coupled the `FileStorage` class to the lock infrastructure even for users who didn't need it. By extracting locking into a plugin and replacing Node-specific APIs with runtime-agnostic alternatives, the file-storage module is now portable across environments.

  ### Breaking Changes

  **Removed methods from `IFile`:**

  - `IFile.getBuffer` — use `IFile.getBytes` instead (returns `Uint8Array | null`).
  - `IFile.getBufferOrFail` — use `IFile.getBytesOrFail` instead (returns `Uint8Array` or throws).
  - `IFile.getReadable` — use `IFile.getStream` instead (returns a readable stream).
  - `IFile.getReadableOrFail` — use `IFile.getStreamOrFail` instead (returns a readable stream or throws).

  **Removed behaviour:**

  - Built-in locking from the `FileStorage` class — locking is now provided by the standalone `withFileStorageLock` plugin.

  ### New Plugin-Based Capabilities

  **`withFileStorageLock`** — Adds distributed locking to file storage operations.

  - Import path: `@daiso-tech/core/file-storage/plugins`

  ```ts
  import { withPlugin } from "@daiso-tech/core/middleware";
  import { withFileStorageLock } from "@daiso-tech/core/file-storage/plugins";
  import { MemoryFileStorageAdapter } from "@daiso-tech/core/file-storage/memory-file-storage-adapter";
  import { MemoryLockFactory } from "@daiso-tech/core/lock/memory-lock-factory";

  const adapter = withPlugin(
    new MemoryFileStorageAdapter(),
    withFileStorageLock({ lockFactory: new MemoryLockFactory() })
  );
  ```

  ### Migration

  - Replace all calls to `getBuffer(key)` with `getBytes(key)`.
  - Replace all calls to `getBufferOrFail(key)` with `getBytesOrFail(key)`.
  - Replace all calls to `getReadable(key)` with `getStream(key)`.
  - Replace all calls to `getReadableOrFail(key)` with `getStreamOrFail(key)`.
  - If you relied on the built-in locking, apply the `withFileStorageLock` plugin to your file storage adapter as shown above.

- 65e14ba: ## Architectural Shift: Composable `with*Prefix` Plugins

  The built-in namespacing system has been refactored into opt-in `with*Prefix` plugins across all affected components. The `@daiso-tech/core/namespace` module has been removed entirely. Key management is now simplified to plain strings, and prefixing is handled via middleware plugins when needed.

  ### Motivation

  The previous namespace system (`INamespace`, `IKey`, `Namespace` class) added unnecessary complexity for what is fundamentally a string-prefixing concern. Every component had to carry namespace configuration through its settings, and keys were wrapped in `IKey` objects instead of plain strings. This made the API harder to use and increased bundle size for users who didn't need namespacing.

  The new approach removes the namespace abstraction entirely. Key prefixing is now an opt-in `PluginFn` applied directly to the adapter, keeping the core components simple and the API surface clean.

  ### Breaking Changes

  **Removed `@daiso-tech/core/namespace` module:**

  - `INamespace` contract
  - `IKey` interface
  - `Namespace` class
  - `NoOpNamespace` class

  **Removed `namespace` setting** from component constructors:

  - `Cache` — `CacheSettingsBase.namespace`
  - `EventBus` — `EventBusSettingsBase.namespace`
  - `LockFactory` — `LockFactorySettingsBase.namespace`
  - `CircuitBreakerFactory`, `FileStorage`, `RateLimiterFactory`, `SemaphoreFactory`, `SharedLockFactory` — same pattern

  **Simplified key types** across all components:

  - All method parameters changed from `IKey` to `string`
  - `removeMany(keys: Iterable<string>)` changed to `removeMany(keys: Array<string>)`
  - Error classes (`KeyNotFoundCacheError`, `KeyExistsCacheError`, etc.) now accept `string` instead of `IKey`
  - `ILockState.key` changed from `IKey` to `string`

  ### New Plugin-Based Capabilities

  Key prefixing is now opt-in via middleware plugins. Available plugins:

  | Component       | Plugin                     | Import path                                |
  | --------------- | -------------------------- | ------------------------------------------ |
  | cache           | `withCachePrefix`          | `@daiso-tech/core/cache/plugins`           |
  | circuit-breaker | `withCircuitBreakerPrefix` | `@daiso-tech/core/circuit-breaker/plugins` |
  | file-storage    | `withFileStoragePrefix`    | `@daiso-tech/core/file-storage/plugins`    |
  | lock            | `withLockPrefix`           | `@daiso-tech/core/lock/plugins`            |
  | rate-limiter    | `withRateLimiterPrefix`    | `@daiso-tech/core/rate-limiter/plugins`    |
  | semaphore       | `withSemaphorePrefix`      | `@daiso-tech/core/semaphore/plugins`       |
  | shared-lock     | `withSharedLockPrefix`     | `@daiso-tech/core/shared-lock/plugins`     |
  | event-bus       | `withEventBusPrefix`       | `@daiso-tech/core/event-bus/plugins`       |

  ```ts
  import { withPlugin } from "@daiso-tech/core/middleware";
  import { withCachePrefix } from "@daiso-tech/core/cache/plugins";

  const adapter = withPlugin(
    new MemoryCacheAdapter(),
    withCachePrefix("tenant-42:")
  );

  // Keys are automatically prefixed:
  await adapter.add(context, "my-key", "value");
  // Internally calls adapter.add(context, "tenant-42:my-key", "value")
  ```

  ### How the New Architecture Works

  Instead of passing a `Namespace` instance to the component constructor, prefixing is now applied at the adapter level. The `with*Prefix` plugin intercepts key-related method calls and prepends the configured prefix before forwarding to the underlying adapter. This keeps components adapter-agnostic and makes prefixing composable with other plugins.

  ### Migration

  **If you used `Namespace` directly**, replace with a `with*Prefix` plugin on the adapter:

  ```diff
  -import { Cache, Namespace } from "@daiso-tech/core";
  -
  -const cache = new Cache({
  -    adapter: new MemoryCacheAdapter(),
  -    namespace: new Namespace("my-app"),
  -});
  +import { Cache } from "@daiso-tech/core";
  +import { withPlugin } from "@daiso-tech/core/middleware";
  +import { withCachePrefix } from "@daiso-tech/core/cache/plugins";
  +
  +const adapter = withPlugin(new MemoryCacheAdapter(), withCachePrefix("my-app:"));
  +const cache = new Cache({ adapter });
  ```

  **If you imported `INamespace` or `IKey` types**, update to use plain `string` instead.

  **If you were using `NoOpNamespace`**, simply omit the `namespace` setting (it was the default).

## 0.55.0

### Minor Changes

- 7edaf05: ### Middleware Component Overhaul

  - **Decoupled middleware from execution-context**: The middleware component no longer depends on the `execution-context` component. The `Use` type and `useFactory` implementation have been refactored to remove the `IExecutionContext` dependency — middleware can now receive context via other mechanisms.
  - **Added `WithPlugin` contract and `withPluginFactory`**: Introduced the `WithPlugin` type and `withPluginFactory(enhance)` implementation, which applies one or more plugins (function or object-based) to an object instance, each receiving the instance and an `Enhance` function.

  ### Resilience Middleware Renaming

  All resilience component middleware factories have been renamed from `{name}-middleware-factory` to `with-{name}-factory` for a more consistent and descriptive naming convention:

  - **Cache**: `cacheMiddlewareFactory` → `withCacheFactory`
  - **Circuit Breaker**: `circuitBreakerMiddlewareFactory` → `withCircuitBreakerFactory`
  - **Lock**: `lockMiddlewareFactory` → `withLockFactory`
  - **Rate Limiter**: `rateLimiterMiddlewareFactory` → `withRateLimiterFactory` (detected as rename)
  - **Semaphore**: `semaphoreMiddlewareFactory` → `withSemaphoreFactory`
  - **Shared Lock**: `sharedLockMiddlewareFactory` → `withSharedLockFactory`

  ### Context Dependency Updates

  All resilience components now depend on `IReadableContext` instead of `IExecutionContext`:

  - Cache
  - Circuit Breaker
  - Event Bus
  - File Storage
  - Lock
  - Rate Limiter
  - Semaphore
  - Shared Lock

- 6fcfd1f: ### Middleware system simplification

  The middleware module has been simplified by removing the factory layer and exposing pre-configured public APIs directly.

  #### Breaking changes

  - **`useFactory` is now internal.** Instead of calling `useFactory()` to create a `Use` function, import the pre-configured `use` constant directly from `@daiso-tech/core/middleware`.
  - **`enhanceFactory` is now internal.** Instead of calling `enhanceFactory(use)` to create an `Enhance` function, import the pre-configured `enhance` constant directly from `@daiso-tech/core/middleware`.
  - **`withPluginFactory` is now internal.** Instead of calling `withPluginFactory(enhance)` to create a `WithPlugin` function, import the pre-configured `withPlugin` constant directly from `@daiso-tech/core/middleware`.
  - **`UseFactorySettings` type and `defaultPriority` option removed.** `useFactory` no longer accepts a settings object. The default priority for function-based middlewares is now always `0`. To assign a custom priority, set the `priority` property on an `IMiddlewareObject`.

  #### New public API

  - Added `use` — a pre-configured middleware application function. Import directly from `@daiso-tech/core/middleware`.
  - Added `enhance` — a pre-configured method enhancer. Import directly from `@daiso-tech/core/middleware`.
  - Added `withPlugin` — a pre-configured plugin applicator. Import directly from `@daiso-tech/core/middleware`.

  #### Migration guide

  **Before:**

  ```ts
  import {
    useFactory,
    enhanceFactory,
    withPluginFactory,
  } from "@daiso-tech/core/middleware";

  const use = useFactory();
  const enhance = enhanceFactory(use);
  const withPlugin = withPluginFactory(enhance);
  ```

  **After:**

  ```ts
  import { use, enhance, withPlugin } from "@daiso-tech/core/middleware";
  ```

  You cannot rely on `defaultPriority` setting, all middlewares default priorities are `0`.

## 0.54.1

### Patch Changes

- 3377c6d: Updatead README.md file

## 0.54.0

### Minor Changes

- d945731: Add new `HttpRouter` component — a framework-agnostic HTTP router implementing the Winter TC fetch standard.

  Key features:

  - **Winter TC compliant** — Exposes a standard `fetch(request: Request): Response` signature compatible with any runtime (Node.js, Bun, Deno, Cloudflare Workers, etc.)
  - **Typed routing** — Path parameters, optional parameters, wildcards, regex-constrained parameters, and method matching
  - **Route grouping** — Prefix-based route grouping with nesting support
  - **Three middleware layers** — Router-level Winter TC middleware, shared middleware via `router.use()`, and endpoint-specific middleware via `middlewares` builder
  - **Rich request handling** — `HttpReq` with access to JSON body, form data (including file uploads), path/query parameters, headers, cookies, and Standard Schema validation
  - **Fluent response builder** — `HttpRes` with status codes, headers, cookie management (set, remove, check, strip), and helpers for `text()`, `html()`, `json()`, `notFound()`, `redirect()`, `permanentRedirect()`
  - **Winter TC interoperability** — `HttpRouter.fromWinterTcHandler()` static method to adapt Winter TC handlers for use as endpoint handlers, plus `WinterTcMiddlewareFn`, `IWinterTcMiddlewareObject`, and `defineWinterTcMiddleware`
  - **Typed HTTP errors** — `HttpError` class for structured error responses with status codes
  - **File upload support** — `HttpFile` with content access methods (text, bytes, stream, buffer) and file properties
  - **Testing utilities** — `HttpReq.test()` with `TestReqSettings` for creating synthetic requests with mocked params, headers, cookies, and body variants (JSON, URL-encoded, multipart, custom)
  - **Composable architecture** — Built on Hono's router engine (SmartRouter, RegExpRouter, TrieRouter) with support for custom router adapters

## 0.53.0

### Minor Changes

- e7404ad: Introduced new component `@daiso-tech/core/config-accessor`, including the `ConfigAccessor` class and the `IConfigAccessor` contract. This component provides a type-safe way to read domain configuration values by path, with support for optional schema validation and default values.
- 3a8c200: Introduced new component `@daiso-tech/core/env-accessor`, including the `EnvAccessor` class and the `IEnvAccessor` contract. This component provides a type-safe way to read environment variables, with support for required schema validation, default values and multiple sources (e.g you can read from aws secret manager and process.env and merge them together).

## 0.52.3

### Patch Changes

- fbf668e: Update @daiso-tech/execution-context/contracts exports to not use type imports so the executionContext function can be used.

## 0.52.2

### Patch Changes

- b4769e0: Updated website docs start page and README.md file

## 0.52.1

### Patch Changes

- e1f0d97: Updated `enhanceFactory` function to take a `Use` function instance.

## 0.52.0

### Minor Changes

- e0f63c8: Added new middlewares factories:

  - `cacheMiddlewareFactory`
  - `circuitBreakerMiddlewareFactory`
  - `lockMiddlewareFactory`
  - `rateLimiterMiddlewareFactory`
  - `semaphoreMiddlewareFactory`
  - `sharedLockMiddlewareFactory`

- e0f63c8: Added new middleware utility `enhanceFactory` that allows apply middlewares to methods.

  Works with object literal methods:

  ```ts
  import {
    enhanceFactory,
    type MiddlewareFn,
  } from "@daiso-tech/core/middleware";

  const enhance = enhanceFactory();
  function log<TReturn>(): MiddlewareFn<TParameters, Promise<TReturn>> {
    return async ({ next, args }) => {
      const argsAsStr = args.map((arg) => String(arg)).join(", ");
      console.log(`args: ${argsAsStr}`);
      return await next();
    };
  }

  const obj = {
    async hello(name: string): Promise<string> {
      return `Hello world, ${name}`;
    },
  };
  enhance(obj, "hello", [log()]);

  // Will log "args: Jhon"
  await obj.hello("Jhon");
  ```

  Works with instance methods:

  ```ts
  import {
    enhanceFactory,
    type MiddlewareFn,
  } from "@daiso-tech/core/middleware";

  const enhance = enhanceFactory();
  function log<TReturn>(): MiddlewareFn<TParameters, Promise<TReturn>> {
    return async ({ next, args }) => {
      const argsAsStr = args.map((arg) => String(arg)).join(", ");
      console.log(`args: ${argsAsStr}`);
      return await next();
    };
  }

  class Obj {
    async hello(name: string): Promise<string> {
      return `Hello world, ${name}`;
    }
  }
  const obj = new Obj();
  enhance(obj, "hello", [log()]);

  // Will log "args: Jhon"
  await obj.hello("Jhon");
  ```

  Works with static methods:

  ```ts
  import {
    enhanceFactory,
    type MiddlewareFn,
  } from "@daiso-tech/core/middleware";

  const enhance = enhanceFactory();
  function log<TReturn>(): MiddlewareFn<TParameters, Promise<TReturn>> {
    return async ({ next, args }) => {
      const argsAsStr = args.map((arg) => String(arg)).join(", ");
      console.log(`args: ${argsAsStr}`);
      return await next();
    };
  }

  class Obj {
    static async hello(name: string): Promise<string> {
      return `Hello world, ${name}`;
    }
  }
  enhance(Obj, "hello", [log()]);

  // Will log "args: Jhon"
  await Obj.hello("Jhon");
  ```

  Works with prototypes methods:

  ```ts
  import {
    enhanceFactory,
    type MiddlewareFn,
  } from "@daiso-tech/core/middleware";

  const enhance = enhanceFactory();
  function log<TReturn>(): MiddlewareFn<TParameters, Promise<TReturn>> {
    return async ({ next, args }) => {
      const argsAsStr = args.map((arg) => String(arg)).join(", ");
      console.log(`args: ${argsAsStr}`);
      return await next();
    };
  }

  class Obj {
    async hello(name: string): Promise<string> {
      return `Hello world, ${name}`;
    }
  }
  enhance(Obj.prototype, "hello", [log()]);

  const obj = new Obj();

  // Will log "args: Jhon"
  await obj.hello("Jhon");
  ```

- e064850: Now you can passs both `IEventBus` or `IEventBusAdapter` to:

  - `CacheSettingsBase.eventBus`
  - `EventBusSettingsBase.eventBus`
  - `FileStorageSettingsBase.eventBus`
  - `CircuitBreakerFactorySettingsBase.eventBus`
  - `RateLimiterBreakerFactorySettingsBase.eventBus`
  - `LockFactorySettingsBase.eventBus`
  - `SemaphoreFactorySettingsBase.eventBus`
  - `SharedLockFactorySettingsBase.eventBus`

  Reduces boilerplate by eliminating the need to manually initialize an `EventBus` instance.

  Now you also can passs both `ILockFactoryBase`, `ILockAdapter` or `IDatabaseLockAdapter` to:

  - `CacheSettingsBase.lockFactory`
  - `FileStorageSettingsBase.lockFactory`

  Reduces boilerplate by eliminating the need to manually initialize an `LockFactory` instance.

### Patch Changes

- e0f63c8: Added missing package json exports:

  - `"@daiso-tech/core/file-size"`
  - `"@daiso-tech/core/file-storage"`
  - `"@daiso-tech/core/file-storage/contracts"`
  - `"@daiso-tech/core/file-storage/fs-file-storage-adapter"`
  - `"@daiso-tech/core/file-storage/memory-file-storage-adapter"`
  - `"@daiso-tech/core/file-storage/no-op-file-storage-adapter"`
  - `"@daiso-tech/core/file-storage/s3-file-storage-adapter"`
  - `"@daiso-tech/core/shared-lock"`

## 0.51.1

### Patch Changes

- 320fba6: Updated README file

## 0.51.0

### Minor Changes

- 07f2b2a: #### Added ExecutionContext support for managing execution state and context propagation. Includes:

  - `IExecutionContext` contract defining the execution context interface
  - `ExecutionContext` class for managing execution state
  - `AlsExecutionContextAdapter` for AsyncLocalStorage-based context tracking
  - `NoOpExecutionContextAdapter` for environments without context support
  - Context management utilities for tracking execution flow across async operations

- bc1abbe: Now you can listen to multiple events when using event-bus component
- c989553: You can now pass `ILockFactory` to the `FileStorage` class constructor to ensure concurrency safety and data integrity.
- 6ba746b: #### Integrated execution-context with the following adapters:

  - `ICacheAdapter`
  - `IDatabaseCacheAdapter`
  - `ICircuitBreakerAdapter`
  - `ICircuitBreakerStorageAdapter`
  - `IEventBusAdapter`
  - `IFileStorageAdapter`
  - `ISignedFileStorageAdapter`
  - `ILockAdapter`
  - `IDatabaseLockAdapter`
  - `IRateLimiterAdapter`
  - `IRateLimiterStorageAdapter`
  - `ISemaphoreAdapter`
  - `IDatabaseSemaphoreAdapter`
  - `ISharedLockAdapter`
  - `IDatabaseSharedLockAdapter`

  Now all these adapters take instance of `IReadableExecutionContext` as first argument.

  #### Integrated execution-context with following classes:

  - `Cache`
  - `CircuitBreakerFactory`
  - `EventBus`
  - `FileStorage`
  - `LockFactory`
  - `RateLimiterFactory`
  - `SemaphoreFactory`
  - `SharedLockFactory`

  Now you can pass `IExecutionContext` contract via the constructor.

- 3a3df7c: - **Unified Middleware System**: Introduced a new middleware component that replaces the legacy Hooks system. - **Hybrid Support**: Natively handles both synchronous and asynchronous functions within a single interface. - **Execution Context**: Added full support for passing execution context through the middleware chain. - **Priority Management**: Built-in support for defining execution order via priority levels.

  ### Changed

  - **Removed Hooks Component**: The legacy Hooks system has been removed to reduce architectural complexity.
    - **Simplified API**: Removed the need for separate classes for sync and async hooks, significantly reducing boilerplate.
    - **Refined DX**: Replaced the verbose and complex Hooks API with a more ergonomic and streamlined middleware pattern.

- 8ecb340: #### Breaking Changes

  The `Task` class and `ITask` contract have been removed completely. Now native `Promise` is used across following components:

  - cache
  - collection
  - event-bus
  - file-storage
  - rate-limiter
  - circuit-breaker
  - lock
  - semaphore
  - shared-lock

  #### New Features

  - Added a reusable delay utility
  - The following classes support `waitUntil` configuration, facilitating seamless integration with serverless environments like `Vercel`, `Cloudflare`, and `Netlify`:
    - `Cache`
    - `LockFactory`
    - `SemaphoreFactory`
    - `SharedLockFactory`
    - `CircuitBreakerFactory`
    - `RateLimiterFactory`
    - `FileStorage`
    - `EventBus`

### Patch Changes

- 068bdc6: # Summary

  Introduced the `retryInterval` middleware and streamlined the concurrency API by removing legacy blocking methods.

  ## Breaking Changes

  Removed several "blocking" methods across the locking and semaphore contracts. These methods are now redundant, as their behavior can be more flexibly achieved using the new `retryInterval` middleware.

  **Affected Methods:**

  - `ILock`: `acquireBlocking`, `acquireBlockingOrFail`, `runBlockingOrFail`
  - `ISemaphore`: `acquireBlocking`, `acquireBlockingOrFail`, `runBlockingOrFail`
  - `ISharedLock`:
    - Writer: `acquireWriterBlocking`, `acquireWriterBlockingOrFail`, `runWriterBlockingOrFail`
    - Reader: `acquireReaderBlocking`, `acquireReaderBlockingOrFail`, `runReaderBlockingOrFail`

  ## New Features

  - **`retryInterval` Middleware**: A new utility that retries a function call at a specified interval until a defined timeout is reached. This provides a unified way to handle retries across the framework without needing specialized "blocking" variants of every method.

## 0.50.0

### Minor Changes

- 0ec316f: Renamed following contracts and classes:

  - Renamed `ILockProvider` contract to `ILockFactory`
  - Renamed `ILockProviderFactory` contract to `ILockFactoryResolver`
  - Renamed `LockProvider` class to `LockFactory`
  - Renamed `LockProviderFactory` class to `LockFactoryResolver`
  - Renamed `lockProviderTestSuite` function to `lockFactoryTestSuite`
  - Renamed `ISemaphoreProvider` contract to `ISemaphoreFactory`
  - Renamed `ISemaphoreProviderFactory` contract to `ISemaphoreFactoryResolver`
  - Renamed `SemaphoreProvider` class to `SemaphoreFactory`
  - Renamed `SemaphoreProviderFactory` class to `SemaphoreFactoryResolver`
  - Renamed `semaphoreProviderTestSuite` function to `semaphoreFactoryTestSuite`
  - Renamed `ISharedLockProvider` contract to `ISharedLockFactory`
  - Renamed `ISharedLockProviderFactory` contract to `ISharedLockFactoryResolver`
  - Renamed `SharedLockProvider` class to `SharedLockFactory`
  - Renamed `SharedLockProviderFactory` class to `SharedLockFactoryResolver`
  - Renamed `sharedLockProviderTestSuite` function to `sharedLockFactoryTestSuite`
  - Renamed `ICacheFactory` contract to `ICacheResolver`
  - Renamed `CacheFactory` class to `CacheResolver`
  - Renamed `IEventBusFactory` contract to `IEventBusResolver`
  - Renamed `EventBusFactory` class to `EventBusResolver`
  - Renamed `IFileStorageFactory` contract to `IFileStorageResolver`
  - Renamed `FileStorageFactory` class to `FileStorageResolver`
  - Renamed `IFileProvider` contract to `IFileFactory`
  - Renamed `FileProvider` class to `FileFactory`
  - Renamed `ICircuitBreakerProvider` contract to `ICircuitBreakerFactory`
  - Renamed `ICircuitBreakerProviderFactory` contract to `ICircuitBreakerFactoryResolver`
  - Renamed `CircuitBreakerProvider` class to `CircuitBreakerFactory`
  - Renamed `CircuitBreakerProviderFactory` class to `CircuitBreakerFactoryResolver`
  - Renamed `DatabaseCircuitBreakerProviderFactory` class to `DatabaseCircuitBreakerFactoryResolver`
  - Renamed `IRateLimiterProvider` contract to `IRateLimiterFactory`
  - Renamed `IRateLimiterProviderFactory` contract to `IRateLimiterFactoryResolver`
  - Renamed `RateLimiterProvider` class to `RateLimiterFactory`
  - Renamed `RateLimiterProviderFactory` class to `RateLimiterFactoryResolver`
  - Renamed `DatabaseRateLimiterProviderFactory` class to `DatabaseRateLimiterFactoryResolver`

## 0.49.1

### Patch Changes

- b44bb9f: Updated readme

## 0.49.0

### Minor Changes

- 7db431a: Updated `IKey` to extend `IEquals` to support key comparison for `INamespace`.
- 7db431a: Introduced a new contract `IReadableCache` which allows only reading from the cache.
- 7db431a: Added new FileStorage component.
- 7db431a: Updated following contracts `IRateLimiter`, `ICircuitBreaker`, `ILock`, `ISemaphore`, and `ISharedLock`. Their `key` field has been updated from a `string` to the more specific `IKey` contract.

## 0.48.5

### Patch Changes

- a32ca36: Updated package.json to point to new website

## 0.48.4

### Patch Changes

- 7742543: Updated readme

## 0.48.3

### Patch Changes

- 6fbbea5: Updated README file and docs url

## 0.48.2

### Patch Changes

- 9a8421e: Updated docs

## 0.48.1

### Patch Changes

- a7ae31c: Updated `ICollection` contract to `IterableValue` type instead of `Iterable` type.

## 0.48.0

### Minor Changes

- 313375a: The method for listening to events dispatched by various components, such as the cache, has changed.

  Before update:

  ```ts
  import { ICache, CACHE_EVENTS.FOUND } from "@daiso-tech/core/cache/contracts";

  declare const cache: ICache

  await cache.addListener(CACHE_EVENTS.FOUND, event => {
      console.log(event);
  })
  ```

  After update:

  ```ts
  import { ICache, CACHE_EVENTS.FOUND } from "@daiso-tech/core/cache/contracts";

  declare const cache: ICache

  await cache.events.addListener(CACHE_EVENTS.FOUND, event => {
      console.log(event);
  })
  ```

## 0.47.0

### Minor Changes

- 4f3a8c1: Added new setting to `KyselyRateLimiterStorageAdapter`, `KyselyCircuitBreakerStorageAdapter`, `KyselyLockAdapter`, `KyselySemaphoreAdapter` and `KyselySharedLockAdapter`that allows for disabling transactions.
- 49c470c: Added new setting to all `MongodbRateLimiterStorageAdapter` and `MongodbCircuitBreakerStorageAdapter` that allows for disabling transactions.

## 0.46.0

### Minor Changes

- f1eb8eb: Updated and simplified the `IDatabaseCacheAdapter` contract.

### Patch Changes

- f1eb8eb: Fixed a bug where MongoDB was imported from an incorrect file, causing a 'module not found' error.

## 0.45.0

### Minor Changes

- 58ed80b: Added `INamespace` contract and `NoOpNamespace` class for disabling namespacing
- bce1f55: Update `Namespace` class to be serializable.
- c0e55b3: Now `RateLimiter` objects created by `RateLimiterProvider` class is serializable and deserializable
- e690f13: Added a new static method, `TimeSpan.fromStr`, which parses a time-formatted string to create a new `TimeSpan` instance.

  Example:

  ```ts
  import { TimeSpan } from "@daiso-tech/core/time-span";

  TimeSpan.fromStr("5s");
  ```

## 0.44.0

### Minor Changes

- fd9f21d: Added a new rate-limiter component

### Patch Changes

- 670763b: Updated `RedisCircuitBreakerAdapterSettings`:

  before:

  ```ts
  export type RedisCircuitBreakerAdapterSettings = {
    database: Redis;

    backoff?: BackoffSettingsEnum;

    policy?: CircuitBreakerPolicySettingsEnum;
  };
  ```

  now:

  ```ts
  export type RedisCircuitBreakerAdapterSettings = {
    database: Redis;

    backoffPolicy?: BackoffSettingsEnum;

    circuitBreakerPolicy?: CircuitBreakerPolicySettingsEnum;
  };
  ```

## 0.43.2

### Patch Changes

- 48d0b06: Update ci-cd release.yaml workflow
- 8db5b00: Updated relase.yaml file
- 32bab22: Update gh actions relase.yaml

## 0.43.1

### Patch Changes

- 76d6295: Updated documentation

## 0.43.0

### Minor Changes

- 2e300d5: Updated the backoff policies so the jitter can be disabled by passing null as value.
- 512063a: You can now pass in `boolean`, `Task<boolean>`, `Invokable<[], Promiseable<boolean>>` to the `pipeWhen` method of an `Task` and `AsyncHooks`.
- 3caa433: Added new methods to `ICache` contract:

  - `addOrFail` same as the `add` method but throws an error if key already exists
  - `updateOrFail` same as `update` method but throws an error if key is not found
  - `incrementOrFail` same as `increment` method but throws an error if key is not found
  - `decrementOrFail` same as `decrement` method but throws an error if key is not found
  - `removeOrFail` same as `remove` method but throws an error if key is not found

  Seperated `WrittenCacheEvent` to multiple events:

  - `AddedCacheEvent`
  - `UpdatedCacheEvent`
  - `RemovedCacheEvent`
  - `IncrementedCacheEvent`
  - `DecrementedCacheEvent`

  Removed `TypeCollectionError` of the Collection component.

- d58a233: Removed runReader, runReaderBlock, runWriter and runWriterBlocking from ISharedLock contract
- fa85e84: Added rate limiter component
- a944e5f: Added new event bus adapter contracts:

  - `IEventBusDispatcherAdapter`
  - `IEventBusListenableAdapter`

- f90e497: Now you can pass an array of Error classes as error policy.
- d58a233: Removed run and runBlocking methods from ISemaphore contract
- d58a233: Removed run and runBlocking methods from ILock contract
- a944e5f: Renamed `IEventBus.asPromise` to `IEventBus.asTask`
- 30cbe23: Update ICollection, IAsyncCollection, ListCollection, IterableCollection and AsyncIterableCollection to work with ArrayLike types.

  **Feature**: Enhance collection interfaces/classes to support `ArrayLike` types.

  **Details**: Updates `ICollection`, `IAsyncCollection`, `ListCollection` contracats and `IterableCollection`, `AsyncIterableCollection` classes to correctly handle `ArrayLike` inputs, improving interoperability.

- 16be35d: Added new circuit-breaker component
- d58a233: Removed Result type
- b0cf7e8: Added new `ITask` contract
- b7a4d46: Renamed backoff policies to not use the "Policy" as suffix.

## 0.42.0

### Minor Changes

- 12de151: Updated the import paths of all adapters. Refer to [documentation](https://daiso-core.vercel.app/).

## 0.41.1

### Patch Changes

- cd19230: Updated the readme file

## 0.41.0

### Minor Changes

- fcbfd0c: Updated `RedisPubSubEventBusAdapterSettings` type. The previous fields, `dispatcherClient` and `listenerClient`, have been removed. You'll now use a single field, client, which handles both dispatching and listening.
- 3e47a49: Moved `Hooks` and `AsyncHooks` classes to their own module.
  Now you import `Hooks` and `AsyncHooks` class from `"@daiso-tech/core/hooks"`.
- d4cd60b: Update the `IDatabaseLockAdapter` contract.

  before:

  ```ts
  export type IDatabaseLockAdapter = {
    insert(key: string, owner: string, expiration: Date | null): Promise<void>;

    updateIfExpired(
      key: string,
      owner: string,
      expiration: Date | null
    ): Promise<number>;

    remove(key: string): Promise<ILockExpirationData | null>;

    removeIfOwner(key: string, owner: string): Promise<ILockData | null>;

    updateExpirationIfOwner(
      key: string,
      owner: string,
      expiration: Date
    ): Promise<number>;

    find(key: string): Promise<ILockData | null>;
  };
  ```

  after:

  ```ts
  export type IDatabaseLockAdapter = {
    transaction<TReturn>(
      fn: InvokableFn<[transaction: IDatabaseLockTransaction], Promise<TReturn>>
    ): Promise<TReturn>;

    remove(key: string): Promise<ILockExpirationData | null>;

    removeIfOwner(key: string, lockId: string): Promise<ILockData | null>;

    updateExpiration(
      key: string,
      lockId: string,
      expiration: Date
    ): Promise<number>;

    find(key: string): Promise<ILockData | null>;
  };
  ```

- 974f5e3: ## Feature: Introducing `ITimeSpan` Contract for Flexible Time Handling ⏱️

  A new contract, `ITimeSpan`, has been introduced:

  ```ts
  export const TO_MILLISECONDS = Symbol("TO_MILLISECONDS");

  export type ITimeSpan = {
    /**
     * Converts the time span to its total duration in milliseconds.
     */
    [TO_MILLISECONDS](): number;
  };
  ```

  By replacing the concrete `TimeSpan` class with this interface, we achieve greater flexibility and interoperability. This makes it easy for developers to use external time libraries (e.g., `Luxon`) by simply implementing `ITimeSpan` on their duration objects.

- d4cd60b: Updated `LockProviderCreateSettings` type.

  before:

  ```ts
  export type LockProviderCreateSettings = {
    ttl?: TimeSpan | null;

    owner?: OneOrMore<string>;
  };
  ```

  after:

  ```ts
  export type LockProviderCreateSettings = {
    ttl?: TimeSpan | null;

    lockId?: string;
  };
  ```

- d4cd60b: Updated `ILock` contract.

  - Removed the method `getRemainingTime`.
  - Removed the method `getOwner`.
  - Removed the method `isExpired`.
  - Removed the method `isLocked`.
  - Added `getState` method that replaces the following methods `getRemainingTime`, `getOwner`, `isExpired` and `isLocked`.
  - Added `key` readonly field that returns the lock instance key.
  - Added `id` readonly field that returns the lock instance id.
  - Added `ttl` readonly field that returns the lock instance ttl.
  - The `refreshOrFail` now only throws one error, it throws `FailedRefreshLockError`

- 9d85f6c: - Renamed constant variable `ASYNC_ERRORS` to `RESILIENCE_ERRORS`.

  - Removed base `ResilienceError` class.
  - Removed `bulkhead` middleware.
  - Removed `sequentialHedging` and `concurrentHedging` middlewares.
  - Removed resilience error hierarchy.

- eb98bd2: - Added new contract `IComparable`, `IGreaterThan`, `IGreaterThanOrEquals`, `ILessThan` and `ILessThanOrEquals` which are used for comparing objects.

  - Updated `TimeSpan` class so it implements the `IComparable` contract.

- 93c3c3a: Added new default namespaces for the following components:

  - `Cache`
  - `CacheFactory`
  - `EventBus`
  - `EventBusFactory`
  - `LockProvider`
  - `LockFactory`

  Now you can use following constant variables:

  - ```ts
    const DEFAULT_CACHE_NAMESPACE = new Namespace("@cache");
    ```
  - ```ts
    const DEFAULT_EVENT_BUS_NAMESPACE = new Namespace("@event-bus");
    ```
  - ```ts
    const DEFAULT_LOCK_PROVIDER_NAMESPACE = new Namespace("@lock-provider");
    ```

- d4cd60b: Updated LockProviderFactory class.

  - Renamed `setCreateOwnerId` to `setCreateLockId`.

- d4cd60b: Updated and removed some lock events.

  - Renamed error `KeyAlreadyAcquiredLockError` to `FailedAcquireLockError`.
  - Renamed error `UnownedReleaseLockError` to `FailedReleaseLockError`.
  - Renamed error `UnownedRefreshLockError` to `FailedRefreshLockError`.

- eb98bd2: Update `TimeSpan` class `fromDateRange` method arguments. Now it only takes on required argument which is an object of type `TimeSpanFromDateRangeSettings`.

  ````ts
  export type TimeSpanFromDateRangeSettings = {
    /**
     * @default
     * ```ts
     * new Date()
     * ```
     */
    start?: Date;

    /**
     * @default
     * ```ts
     * new Date()
     * ```
     */
    end?: Date;
  };
  ````

- d4cd60b: Renamed, updated and removed some lock events.

  - Renamed event `UnownedReleaseTryLockEvent` to `FailedReleaseLockEvent`.
  - Renamed event `UnownedRefreshTryLockEvent` to `FailedRefreshLockEvent`.
  - Removed event `UnexpireableKeyRefreshTryLockEvent`.
  - Renamed `owner` field to `lockId`.
  - Now in all events you can access the lock state.

- 9cfd9ea: Changed the `NamespaceSettings` type:

  before:

  ```ts
  export type NamespaceSettings = {
    identifierDelimeter?: string;

    keyDelimeter?: string;

    rootIdentifier?: string;
  };
  ```

  after:

  ```ts
  /**
   *
   * IMPORT_PATH: `"@daiso-tech/core/utilities"`
   * @group Namespace
   */
  export type NamespaceSettings = {
    delimeter?: string;

    rootIdentifier?: string;
  };
  ```

- d4cd60b: Update the `ILockAdapter` contract.

  before:

  ```ts
  export type ILockAdapter = {
    acquire(key: string, owner: string, ttl: TimeSpan | null): Promise<boolean>;

    release(key: string, owner: string): Promise<boolean>;

    forceRelease(key: string): Promise<boolean>;

    refresh(
      key: string,
      owner: string,
      ttl: TimeSpan
    ): Promise<LockRefreshResult>;
  };
  ```

  after:

  ```ts
  export type ILockAdapter = {
    acquire(
      key: string,
      lockId: string,
      ttl: TimeSpan | null
    ): Promise<boolean>;

    release(key: string, lockId: string): Promise<boolean>;

    forceRelease(key: string): Promise<boolean>;

    refresh(key: string, lockId: string, ttl: TimeSpan): Promise<boolean>;

    getState(key: string): Promise<ILockAdapterState | null>;
  };
  ```

- 24228e2: Added shared lock component (a.k.a reader writer lock).
- 48df7f5: Moved `Namespace` class to it's own module. The `Namespace` class have been simplified to be used publicly.
  Now you import `Namespace` class from `"@daiso-tech/core/namespace"`.
- 974f5e3: Moved `TimeSpan` class and `ITimeSpan` contract to their own module.
  Now you import `TimeSpan` class from `"@daiso-tech/core/time-span"`.
  Now you import `ITimeSpan` contract from `"@daiso-tech/core/time-span/contracts"`.
- 2ce4a7b: Enforced versioning in `IFlexibleSerde` contract and `Serde` class to support future format changes in serialized data.
- 4ce80a4: Updated `ICacheBase` contract to not use `OneOrMore` types as keys meaning you cannot pass in an iterable of string as a key.

  `ICacheBase` contract before:

  ```ts
  export type ICacheBase<TType = unknown> = {
    exists(key: OneOrMore<string>): LazyPromise<boolean>;

    missing(key: OneOrMore<string>): LazyPromise<boolean>;

    get(key: OneOrMore<string>): LazyPromise<TType | null>;

    getOrFail(key: OneOrMore<string>): LazyPromise<TType>;

    getAndRemove(key: OneOrMore<string>): LazyPromise<TType | null>;

    getOr(
      key: OneOrMore<string>,
      defaultValue: AsyncLazyable<NoneFunc<TType>>
    ): LazyPromise<TType>;

    getOrAdd(
      key: OneOrMore<string>,
      valueToAdd: AsyncLazyable<NoneFunc<TType>>,
      ttl?: ITimeSpan | null
    ): LazyPromise<TType>;

    add(
      key: OneOrMore<string>,
      value: TType,
      ttl?: ITimeSpan | null
    ): LazyPromise<boolean>;

    put(
      key: OneOrMore<string>,
      value: TType,
      ttl?: ITimeSpan | null
    ): LazyPromise<boolean>;

    update(key: OneOrMore<string>, value: TType): LazyPromise<boolean>;

    increment(
      key: OneOrMore<string>,
      value?: Extract<TType, number>
    ): LazyPromise<boolean>;

    decrement(
      key: OneOrMore<string>,
      value?: Extract<TType, number>
    ): LazyPromise<boolean>;

    remove(key: OneOrMore<string>): LazyPromise<boolean>;

    removeMany(keys: Iterable<OneOrMore<string>>): LazyPromise<boolean>;

    clear(): LazyPromise<void>;
  };
  ```

  `ICacheBase` contract after:

  ```ts
  export type ICacheBase<TType = unknown> = {
    exists(key: string): LazyPromise<boolean>;

    missing(key: string): LazyPromise<boolean>;

    get(key: string): LazyPromise<TType | null>;

    getOrFail(key: string): LazyPromise<TType>;

    getAndRemove(key: string): LazyPromise<TType | null>;

    getOr(
      key: string,
      defaultValue: AsyncLazyable<NoneFunc<TType>>
    ): LazyPromise<TType>;

    getOrAdd(
      key: string,
      valueToAdd: AsyncLazyable<NoneFunc<TType>>,
      ttl?: ITimeSpan | null
    ): LazyPromise<TType>;

    add(
      key: string,
      value: TType,
      ttl?: ITimeSpan | null
    ): LazyPromise<boolean>;

    put(
      key: string,
      value: TType,
      ttl?: ITimeSpan | null
    ): LazyPromise<boolean>;

    update(key: string, value: TType): LazyPromise<boolean>;

    increment(
      key: string,
      value?: Extract<TType, number>
    ): LazyPromise<boolean>;

    decrement(
      key: string,
      value?: Extract<TType, number>
    ): LazyPromise<boolean>;

    remove(key: string): LazyPromise<boolean>;

    removeMany(keys: Iterable<string>): LazyPromise<boolean>;

    clear(): LazyPromise<void>;
  };
  ```

- 3cb44fb: Removed `lazyPromiseFactory` setting field from following types:

  - `CacheSettingsBase`
  - `CacheFactorySettings`
  - `EventBusSettingsBase`
  - `EventBusFactorySettings`
  - `LockProviderSettingsBase`
  - `LockProviderFactorySettings`
  - `AsyncIterableCollectionSettings`

- 69ab9fc: Added semaphore component.

### Patch Changes

- 69ab9fc: Updated bug with `KyselyCacheAdapter`, now when the `detInit` method is called it will remove the interval timer.
- 69ab9fc: Updated bug with `KyselyLockAdapter`, now when the `detInit` method is called it will remove the interval timer.
- 4a83f7e: Fixed: `SuperJsonSerdeAdapter` no longer replaces an existing `ISerdeTransformerAdapter` when registerCustom is called with a duplicate name.

## 0.40.0

### Minor Changes

- 99e8913: Simplified `ILockAdapter` methods, now they return `Promise` instead of `PromiseLike`. Also updated `forceRelease` and `refresh` methods:
  - `forceRelease` method returns true if the lock was released or false if the lock doesnt exists.
  - `forceRelease` method returns `LockRefreshResult` enum instead of `boolean`.
- 99e8913: Updated `IDatabaseLockAdapter` contract.

  Before update:

  ```ts
  export type ILockData = {
    owner: string;
    expiration: Date | null;
  };

  export type IDatabaseLockAdapter = {
    insert(
      key: string,
      owner: string,
      expiration: Date | null
    ): PromiseLike<void>;

    update(
      key: string,
      owner: string,
      expiration: Date | null
    ): PromiseLike<number>;

    remove(key: string, owner: string | null): PromiseLike<void>;

    refresh(key: string, owner: string, expiration: Date): PromiseLike<number>;

    find(key: string): PromiseLike<ILockData | null>;
  };
  ```

  After update:

  ```ts
  export type ILockExpirationData = {
    expiration: Date | null;
  };

  export type ILockData = ILockExpirationData & {
    owner: string;
  };

  export type IDatabaseLockAdapter = {
    insert(key: string, owner: string, expiration: Date | null): Promise<void>;

    updateIfExpired(
      key: string,
      owner: string,
      expiration: Date | null
    ): Promise<number>;

    remove(key: string): Promise<ILockExpirationData | null>;

    removeIfOwner(key: string, owner: string): Promise<ILockData | null>;

    updateExpirationIfOwner(
      key: string,
      owner: string,
      expiration: Date
    ): Promise<number>;

    find(key: string): Promise<ILockData | null>;
  };
  ```

- 85d0b53: Simplified the `IEventBusAdapter` it now uses `Promises` intead of `PromiseLike`
- 99e8913: Updated `ILock` contract, now `forceRelease` method returns `true` when if the lock was released or `false` if the lock doesnt exists.
- 9b004d2: Simplified `ICacheAdapter` and `IDatabaseCacheAdapter`, now they return `Promise` instead of `PromiseLike`
- 99e8913: Updated `IPrunable`, `IDeinitizable`, and `IInitizable` contracts, they now use Promises instead of PromiseLike

## 0.39.0

### Minor Changes

- 7d25a1f: Removed `UnexpectedLockError`, `UnexpectedCollectionError`, `UnexpectedCacheError`, `registerLockErrorsToSerde`, `registerCahceErrorsToSerde`, `registerCollectionErrorsToSerde`, removed `EventBusError` and `UnexpectedEventBusError`

### Patch Changes

- 4a8b68f: Made the internal types, KyselyLockAdapterTable, KyselyLockAdapterTables, KyselyCacheAdapterTable, KyselyCacheAdapterTables, KyselyCacheAdapterSettings, MongodbLockDocument and MongodbCacheDocument public.
- aea3c29: Updated documentation
- 4a8b68f: KyselyCacheAdapter now performs cleanup periodically instead of once.
- 4a8b68f: KyselyCacheAdapter now performs cleanup periodically instead of once.
- 9a1e697: Updated the docs

## 0.38.0

### Minor Changes

- 279becc: Update `HedgingSettings.waitTime` field. Instead you can now pass in a middlewares that wrap the primary function and fallback function.
- 90340f9: Now the `fallback` middleware works with `Result` type, meaning the middleware will add a fallback value when the function returns a failed `Result`.
- 32f0a88: Changed the result type to be object instead of an array
- 90340f9: The `observe` middleware works now with `Result` type. This means the middleware will call the `onError` callback when the function returns a failed `Result`.
- 90340f9: Removed `RetryAsyncError`. Now the `retry` middleware will throw the last error.
- 279becc: Removed `concurrentHedging` middleware because it was buggy and unreliable.
- 90340f9: Now the `retry` middleware works with `Result` type, meaning the middleware will retry when the function returns a failed `Result`.
- 90340f9: The `ErrorPolicy` type has been updated and now you can pass a class. The `ErrorPolicy` will verify whether the error is an instance of that class.
- 8608081: Now `ErrorPolicy` can handle return values that are false boolean values.
- ba6907b: Removed the following `EventBus` errors:

  - `UnableToRemoveListenerEventBusError`
  - `UnableToAddListenerEventBusError`
  - `UnableToDispatchEventBusError`

  `EventBus` errors obscures unexpected errors originating from the underlying client, making it harder to identify the root cause.

- ba6907b: Removed the following `LockProvider` errors:

  - `UnableToReleaseLockError`
  - `UnableToAquireLockError`

  `LockProvider` errors obscures unexpected errors originating from the underlying client, making it harder to identify the root cause.

## 0.37.3

### Patch Changes

- 3ca15f1: Updated package.json

## 0.37.2

### Patch Changes

- 8cbf371: Updated package.json

## 0.37.1

### Patch Changes

- 4137d8c: Updated the docs

## 0.37.0

### Minor Changes

- bd9e529: ---

  ## "@daiso-tech/core": minor

  `LibsqlLockAdapter` and `SqliteLockAdapter` have been removed. Use `KyselyLockAdapter` instead. It supports `postgres`, `mysql`, and `sqlite` (including derived databases) via `kysely`.

- bd9e529: `LibsqlCacheAdapter` and `SqliteCacheAdapter` have been removed. Use `KyselyCacheAdapter` instead. It supports `postgres`, `mysql`, and `sqlite` (including derived databases) via `kysely`.
- 2cb3dd2: Added [standard schema](https://standardschema.dev/) integration with following components:

  - `Collection` and `AsyncCollection` components can now use [standard schema](https://standardschema.dev/) object filter all items match the schema and thereafter transform the matched items.
  - `Cache` component can now use [standard schema](https://standardschema.dev/) object to validate all input and output data.
  - `EventBus` component can now use [standard schema](https://standardschema.dev/) object to validate all input and output data.
  - `fallback` middleware can now use [standard schema](https://standardschema.dev/) as error policy.
  - `retry` middleware can now use [standard schema](https://standardschema.dev/) as error policy.

## 0.36.0

### Minor Changes

- 3ca9190: Renamed `FallbackSettings.fallbackPolicy` to `FallbackSettings.errorPolicy`
- 3ca9190: - Removed the following types:

                                                                                                                                      - `AsyncFactoryable`
                                                                                                                                      - `Factoryable`

  - Updated remaining factory types to use the new `InvokableFn` and `InvokableObject` contracts:
    - Synchronous factories:
      - `FactoryFn`
      - `IFactoryObject`
      - `Factory`
    - Asynchronous factories:
      - `AsyncFactoryFn`
      - `IAsyncFactoryObject`
      - `AsyncFactory`

  This change simplifies the type hierarchy and ensures consistent behavior between factory and invokable patterns.

- 3ca9190: Renamed `IAsyncCollection.values` method `IAsyncCollection.copy`
- 3ca9190: Renamed `ICollection.values` method `ICollection.copy`
- 3ca9190: Made `LockProviderSettingsBase.namespace` optional by using default value
- 3ca9190: Made `CacheSettingsBase.namespace` optional by using default value
- 3ca9190: Renamed `RetrySettings.retryPolicy` to `RetrySettings.errorPolicy`
- 47f061a: Renamed the `KeyPrefixer` class to `Namespace`.
  Renamed the `CacheSettingsBase.keyPrefixer` setting to `CacheSettingsBase.namespace`.
  Renamed the `EvebtBusSettingsBase.keyPrefixer` setting to `EvebtBusSettingsBase.namespace`.
  Renamed the `LockProviderSettingsBase.keyPrefixer` setting to `LockProviderSettingsBase.namespace`.
- 3ca9190: Added new methods to the `Namespace` class:

  - `setIdentifierDelimeter` method: allows for overriding `NamespaceSettings.identifierDelimeter`
  - `setKeyDelimeter` method: allows for overriding `NamespaceSettings.keyDelimeter`
  - `setRootIdentifier` method: allows for overriding `NamespaceSettings.rootIdentifier`
  - `appendRoot` method: allows for appending to `InternalNamespace` class constructor argument `_rootPrefix`

- 3ca9190: Added new types `ResultFailure` and `ResultSuccess`.
- 3ca9190: Made `CacheSettingsBase.namespace` optional by using default value

### Patch Changes

- cc0d9e9: Fixed a serialization issue in the Lock class where using multiple adapters caused improper serialization and deserialization. The Lock now correctly serializes and deserializes across all supported adapters.
- d2f36f2: Added documentation website

## 0.35.4

### Patch Changes

- 9747f8d: Renamed `FoundCacheEventt` type to `FoundCacheEvent`.

## 0.35.3

### Patch Changes

- 9a127d2: Updated documentation

## 0.35.2

### Patch Changes

- a3223f5: docs/async-hooks
- a3223f5: Updated docs of `AsyncHooks` and `Hooks` classes.

## 0.35.1

### Patch Changes

- b7438c6: Updated `concurentHedging middleware to abort promises by AbortSignal`

## 0.35.0

### Minor Changes

- a2c56f4: Added a new `sequentialHedging` middleware that executes the primary function and all fallback functions sequentially.
  It returns the result of the first successful function and automatically cancels all remaining function.
  If all function fail than error is thrown.
- a2c56f4: Updated the settings of `dynamic`, `fallback`, `hedging`, `observe`, `retry`, and `timeout` middlewares.
- a2c56f4: Updated the `AsyncHook` class to accept an `AbortSignalBinder` parameter. This enables binding an `AbortSignal` to the middleware for two-way abortion control.
  The `AsyncHook` know exposes function name to the middleware function which is useful for logging.
- f604f53: Simplified the `IEventBus` contract to use event map instead of classes for events. The following classes / contracts are effected:
  - `ILockProvider` contract and `LockProvider` class.
  - `ICache` contract and `Cache` class.
  - `IFlexibleSerde` contract and `Serde` class.
    - The `registerEvent` method is not needed longer and thereby is removed.
- f604f53: Renamed the cache events.
- a2c56f4: Updated `Hook` class. It know exposes function name to the middleware function which can is useful for logging.
- a2c56f4: Added new `bulkhead` middleware to limit concurrent execution of `PromiseLike` objects to a specified maximum.
- f604f53: Renamed the lock events.
- a2c56f4: Added a new `concurrentHedging` middleware executes the primary function and all fallback functions concurrently.
  It returns the result of the first successful function and automatically aborts all remaining functions.
  If all function fail than error is thrown.

## 0.34.0

### Minor Changes

- 7e5a059: Added new utility `Hooks` class which allows for adding middlewares to any sync functions.
- 96e2f95: Removed `delay`, `takeUntilAbort` `takeUntilTimeout` from `IAsyncCollection` contract.
- 96e2f95: Following methods where removed from `LazyPromise`:

  - `setAbortSignal`
  - `setTotalTimeout`
  - `setRetryTimeout`
  - `setRetryPolicy`
  - `setRetryAttempts`
  - `setBackofPolicy`

  The new approach allows you to apply `AsyncMiddleware` to `LazyPromise` by the `pipe` and `pipeWhen` methods. This change promotes a more composable and extendable design while reducing API surface area.

- f8a6439: Added following middlewares:
  - `dynamic`: Enables runtime configuration of other middlewares for flexible behavior adjustments.
  - `fallback`: Provides a default value or fallback mechanism when an error occurs.
  - `retry`: Automatically retries failed operations with customizable retry policies.
  - `timeout`: Ensures functions terminate after a specified duration to prevent hanging.
  - `observe`: Monitors async functions, tracking success/failure states for logging or analytics.
- 7e5a059: Added new utility `AsyncHooks` class which allows for adding middlewares to any sync and async functions.

### Patch Changes

- ea8aff2: Enhanced performance of `crossJoin` method in the following collection classes:
  - `ListCollection`
  - `IterableCollection`
  - `AsyncIterableCollection`

## 0.33.0

### Minor Changes

- afba80e: Changed `ILock` contract to not extend `IEventListenable` contract. Meaning you can't add listeners to a specific `ILock`. This feature was unnecessary.
- 73973ef: Removed `addListenerMany`, `removeListenerMany`, `subscribeMany`, and `dispatchMany` from `IEventBus` contract because they where unnecessary.
- d223f07: Removed `IGroupableEventBus` contract and remove `getGroup` method from `IEventBus` meaning you cant longer use `withGroup` and `getGroup` methods of the `EventBus`class. This feature was not flexible.
- 2ae41e0: Changed `Cache` class so it cannot take adapter factory. This feature was not flexible and unnecessary.
- 653a224: Removed `IGroupableLockProvider` contract and remove `getGroup` method from `ILockProvider` meaning you cant longer use `withGroup` and `getGroup` methods of the `LockProvider`class. This feature was not flexible.
- de018b1: Changed `EventBus` class so it cannot take adapter factory. This feature was not flexible and unnecessary.
- f54390c: Removed the `group` field from all `ICache` events.
- ab20280: Removed `IGroupableCache` contract and remove `getGroup` method from `ICache` meaning you cant longer use `withGroup` and `getGroup` methods of the `Cache`class. This feature was not flexible.
- 75a0999: Changed `LockProvider` class so it cannot take adapter factory. This feature was not flexible and unnecessary.

## 0.32.1

### Patch Changes

- 7b77989: Updated documentation.

## 0.32.0

### Minor Changes

- d66438f: Addded new static method to <i>LazyPromise</i> class:
  - The <i>fromCallback</i> method is a convenient utility for wrapping Node.js-style callback functions into a <i>LazyPromise</i>.
- d66438f: Removed <i>onError</i>, <i>onSuccess</i>, and <i>onFinally</i> from <i>LazyPromise</i>. Added <i>addListener</i> and <i>removeListener</i> instead, making it easier to track and handle all states of a <i>LazyPromise</i> which is useful for observability.
- d66438f: Removed <i>LazyPromiseSettings</i> from the follwing classes:

  - Cache
  - CacheFactory
  - LockProvider
  - LockProviderFactory
  - EventBus
  - EventBusFactory
  - AsyncIterableCollection

  Instead, you now pass a <i>lazyPromiseFactory</i> settings field to configure <i>LazyPromise</i> defaults for these classes.

## 0.31.1

### Patch Changes

- 1747137: Improved docs

## 0.31.0

### Minor Changes

- a897a71: Updated the <i>LazyPromise</i> <i>wrapFn</i> method to support <i>Invokable</i> tyeps as an argument

### Patch Changes

- a897a71: Fixed a typing bug in the static <i>LazyPromise</i> wrap method.

## 0.30.0

### Minor Changes

- 45bc897: Updated <i>ICollection</i> and <i>IAsyncCollection</i> to support <i>Invokable</i> types, for example allowing <i>IInvokableObject</i> instances as predicates.

## 0.29.0

### Minor Changes

- c4058ae: Added <i>subscribeOnce</i> method to the <i>IEventBus</i> contract. It works like <i>listenOnce</i> but returns an <i>unsubscribe</i> function for easier management.

### Patch Changes

- c4058ae: Fixed a bug in the <i>EventBus</i> class's <i>listenOnce</i> method: listener can now be removed before their first trigger.
- 501e19c: Fixed major bug with package.json exports field

## 0.28.1

### Patch Changes

- d597727: Fixed a bug in <i>LockProvider</i> where using two <i>ILockAdapter<i> instances with the same name caused ILock serialization/deserialization issues. Now, you can pass in unique prefix to <i>LockProvider</i> to differentiate them.

## 0.28.0

### Minor Changes

- f7c33fb: Added new <i>ICacheAdapter</i> class: <i>NoOpCacheAdapter</i> that is used for easily mocking <i>ICache</i> for testing.
- ceaac8a: Removed <i>setTimeout</i> method of <i>LazyPromise</i> class.
- f7c33fb: Added <i>ILockAdapter</i> class: <i>NoOpLockAdapter</i> that is used for easily mocking <i>ILockProvider</i> for testing.
- ceaac8a: Added new method to <i>LazyPromise</i> class:
  - <i>setRetryTimeout</i>: Sets a timeout for each retry attempt, ensuring it aborts if retry exceeds the specified time.
- ceaac8a: Added new method to <i>LazyPromise</i> class:
  - <i>setTotalTimeout</i>: Sets a timeout <i>LazyPromise</i>, ensuring it aborts if <i>LazyPromise</i> exceeds the specified time.
- 8285a0d: Added new methods to ILock contract: runBlockingOrFail, and acquireBlockingOrFail.

### Patch Changes

- 8f69793: Updated documentation
- f7c33fb: Fixed a bug with <i>LockProviderFactory</i> class, now each named <i>ILockAdapter</i> has a unique <i>KeyPrefixer</i> instance.
- f7c33fb: Updated old types of <i>LockProviderFactory</i> class.
- f7c33fb: Fixed a bug with <i>CacheFactory</i> class, now each named <i>ICacheAdapter</i> has a unique <i>KeyPrefixer</i> instance.
- 8f69793: Fixed a bug with resolving the OneOrMore type
- f7c33fb: Fixed a bug with <i>KeyPrefixer</i> class <i>originalRootPrefix</i> method.
- f7c33fb: Updated old types of <i>EventBusFactory</i> class.
- 6cae88d: Updated the <i>ICache</i> contract: modified the <i>removeMany</i> method to accept an <i>Iterable</i> argument instead of an <i>Array</i>.

## 0.27.0

### Minor Changes

- e6ad128: Added new method <i>onError</i> on <i>LazyPromise</i> class.
- 5a2a996: Updated the <i>Cache</i> and <i>CacheFactory</i> classes, they can now take factory function/object that returns a <i>ICacheAdapter</i> and <i>IDatabaseCacheAdapter</i>.
- 0602f10: Made the <i>LockProviderFactory</i> class configurable by using the builder pattern.
- d947cb3: Shortend the import paths
- e6ad128: Changed <i>LazyPromise</i> class to be immutable.
- 9c8b932: Made the <i>CacheFactory</i> class configurable by using the builder pattern.
- e6ad128: Moved the <i>delay</i> function to <i>LazyPromise</i> class as a static method.
- e6ad128: Added new method <i>onSuccess</i> on <i>LazyPromise</i> class.
- 5a2a996: Removed <i>withGroup</i> and <i>group</i> methods from <i>ICacheAdapter</i>. Added <i>removeAll</i> method to <i>ICacheAdapter</i>.
- e6ad128: Removed callbacks from <i>LazyPromise</i> <i>defer</i> method.
- 0602f10: Updated the <i>LockProvider</i> and <i>LockProviderFactory</i> classes, they can now take factory function/object that returns a <i>ILockAdapter</i> or <i>IDatabaseLockAdapter</i>.
- 5a2a996: Removed the following methods from <i>ICache</i> contract:
  - <i>existsMany</i>
  - <i>missingMany</i>
  - <i>getMany</i>
  - <i>getOrMany</i>
  - <i>addMany</i>
  - <i>updateMany</i>
  - <i>putMany</i>
    Changed the <i>removeMany<i> method, it now returns a boolean.
- b9d03e1: Removed <i>withGroup</i> and <i>group</i> methods from <i>IEventBusAdapter</i> contract.
- 0602f10: Removed <i>withGroup</i> and <i>group</i> methods from <i>ILockAdapter</i> and <i>IDatabaseLockAdapter</i>.
- 9c8b932: Made the <i>EventBusFactory</i> class configurable by using the builder pattern.
- 5a2a996: Added <i>IDatabaseCacheAdapter</i> contract.
- e6ad128: Added new method <i>onFinally</i> on <i>LazyPromise</i> class.
- b9d03e1: Updated the <i>EventBus</i> and <i>EventBusFactory</i> classes, they can now take factory function/object that returns a <i>IEventBusAdapter</i>.

### Patch Changes

- 5a2a996: Fixed a bug with <i>LockProvider</i> class
- dd22f21: Fixed a typecript bug with <i>IEventListenable</i> contract.

## 0.26.1

### Patch Changes

- 2128106: Fixed a but <i>LockProvider</i> class

## 0.26.0

### Minor Changes

- a93ee80: The <i>Pipeline</i> class <i>invoke</i> method can now take function, async function, LazyPromise and reguler value
- 70e2494: Changed <i>IInvokableObject</i> method name
- b34c3dc: The <i>LazyPromise</i> <i>defer</i> method now accepts callbacks <i>onSuccess</i>, <i>onFailure</i>, and <i>onFinally</i>.
- 70e2494: Removed <i>IEventListenerObject</i> and <i>EventListener</i> types.
- 84e333c: Added new <i>Pipeline</i> utility class makes it easy to chain multiple functions and <i>IInvokableObject</i> instances together. Each function or object in the pipeline can inspect or modify the input as it passes through. The <i>Pipeline</i> class is immutable, so you can safely extend or modify it without causing issues.
- 0cc289d: Changed the serialization, deserialization of the <i>TimeSpan</i> class

## 0.25.0

### Minor Changes

- a4349e5: Renamed <i>ILockListener</i> contract to <i>ILockListenable</i>.
- a4349e5: Renamed <i>ICacheListener</i> contract to <i>ICacheListenable</i>.
- 92d7dd3: The <i>LockProvider</i> class and <i>LockProviderFactory</i> class uses <i>MemoryEventBusAdapter</i> by default now.
- 76063a4: Renamed <i>IEventListener</i> contract to <i>IEventListenable</i>.
- 89aa51e: Added 2 new methods for <i>ILock</i> contract, <i>acquireBlocking</i> and <i>runBlocking</i>.
  They retry acquiring the lock at a set interval until the timeout is reached."
- 76063a4: Renamed <i>Listener</i> type to <i>EventListener</i>
- 76063a4: Enhanced the <i>IEventListenable</i> contract to support both function, object literal and class instance listeners, providing greater flexibility in event handling.
- afa57c7: Added new method <i>asPromise</i> to the <I>IEventBus<i>. The <i>asPromise</i> method returns <i>LazyPromise</i> objecet that resolves once the <i>BaseEvent</i> is dispatched.

### Patch Changes

- 57e4bb5: Updated documentation
- 92d7dd3: The <i>Cache</i> class and <i>CacehFactory</i> class uses <i>MemoryEventBusAdapter</i> by default now.

## 0.24.0

### Minor Changes

- 1f1b344: Renamed function <i>registerEventBusErrors</i> to <i>registerEventBusErrorsToSerde</i>.
- 78bad79: Made <i>ListCollection</i> and <i>IterableCollection</i> class serializable and deserializable.
- 1f1b344: Renamed function <i>registerCacheErrors</i> to <i>registerCacheErrorsToSerde</i>
- 8253d62: Changed <i>Lock</i> class so it now doesn't implement <i>ISerdeTransformer</i> contract.
- fadaaeb: - Changes
  - Converted the project to ESM only module.
  - Removed the main entrypoint and multiple entry points to the project via package.json exports field.
- 4e4b1b8: Added new <i>Serde</i> class that implements <i>IFlexibleSerded</i> and that can be derivied from <i>IFlexibleSerdeAdapter</i>.
- 1f1b344: Renamed function <i>registerCacheEvents</i> to <i>registerCacheEventsToSerde</i>
- 66215ea: The <i>ISerdeTransformer</i> contract name field can now be bot a <i>string</i> and <i>string[]</i>.

### Patch Changes

- 7055619: Improved lock component documentation
- 8253d62: Fixed a bug with <i>Lock</i> class serialization and deserialization
- 1f1b344: Added new functions <i>registerCollectionsToSerde</i> and <i>registerCollectionErrorsToSerde</i>

## 0.23.0

### Minor Changes

- 9160158: Renamed <i>UnownedExtendLockError</i> to <i>UnownedRefreshLockError</i>
- ebd0666: Removed <i>IDatabaseLockAdapter</i> inheritance from <i>IDeinitizable</i> and <i>IInitizable</i> to simplify the contract.
- 4a4b537: Removed the <i>ISerdeRegistrable</i> contract
- ebd0666: Removed <i>isLocked</i> method and <i>getRemainingTime</i> method from <i>ILockAdapter</i>.

### Patch Changes

- 4a4b537: Updated READNE.md and package.json.
- ebd0666: - <i>Lock</i> class
  - Fixed a bug in <i>acquireOrFail</i>, it now correctly throws an error.

## 0.22.2

### Patch Changes

- e456cbe: Updated READNE.md and package.json.

## 0.22.1

### Patch Changes

- c2a6a79: Added more documentation for the lock component

## 0.22.0

### Minor Changes

- ecabc49: - Changes
  - Remove static settings methods and settings builder classes from:
    - EventBus class
    - EventBusFactory class
    - MemoryEventBusAdapter class
    - RedisPubSubEventBusAdapter class
- 1c41caf: - New features
  - Added new <i>ILock</i> <i>UnexpectedLockErrorEvent</i> that will dispatched when error occurs.
  - Added event listeners to <i>ILockProvider</i>, enabling monitoring of lock events from multiple locks.
  - Changes
    - Made all the <i>ILock</i> events defered when dispatched.
- 1821d46: - New features
  - Added new <i>ICache</i> <i>UnexpectedCacheErrorEvent</i> that will dispatched when error occurs.
  - Changes
    - Made all the <i>ICache</i> events defered when dispatched.
- 9a0c764: - Changes
  - Remove static settings methods and settings builder classes from:
    - Cache class
    - CacheFactory class
    - MemoryCacheAdapter class
    - MongodbCacheAdapter class
    - LibsqlCacheAdapter class
    - SqliteCacheAdapter class
    - RedisCacheAdapter class
- 9ef0a81: - New features
  - Added distributed lock.
    - Contracts
      - Added IDatabaseLockAdapter
      - Added ILockAdapter
      - ILockProvider
      - ILockProviderFactory
      - ILock
    - Derivables
      - Added <i>LockProvider</i> class.
      - Added <i>LockProviderFactory</i> class.
    - Adapter
      - LibsqlLockAdapter
      - MemoryLockAdapter
      - MongodbLockAdapter
      - RedisLockAdapter
      - SqliteLockAdapter
- 0dfe16c: - Changes
  - Simplified the cacheAdapterTestSuite
  - Simplified the cacheTestSuite
- 8fa218c: - Changes
  - Simplified the eventBusAdapterTestSuite
  - Simplified the eventBusTestSuite
- e2f6d79: - Changes
  - IAsyncCollection: You can now pass in LazyPromise as default value in the following methods.
    - firstOr
    - lastOr
    - beforeOr
    - afterOr
  - Cache: You can now pass in LazyPromise as default value in the following methods.
    - getOr
    - getOrAdd

### Patch Changes

- ef2315b: Fixed a minor type bug
- d486046: Added missing exports
- 604e43f: - Improved documentations

## 0.21.1

### Patch Changes

- c3aaf06: - Fixed bugs with LazyPromise class
- ccf442d: - Removed <i>exists</i> mehtod from the <i>ICacheAdapter</i> contract and all classes that implement the contract.

## 0.21.0

### Minor Changes

- afdd280: - Removed <i>shouldRegisterEvents</i> and <i>shouldRegisterErrors</i> from <i>CacheSettings</i>.
  - Removed <i>shouldRegisterErrors</i> from <i>EventBusSettings</i>.
- 81396af: - Updated the documentation and made <i>CacheSettings.eventBus</i> field required.

## 0.20.0

### Minor Changes

- 3dfbd75: - Updated the <i>ICacheAdapter</i> contract: The <i>withGroup</i> method now accepts only a string as its argument.
  - Updated the <i>IEventBusAdapter</i> contract: The <i>withGroup</i> method now accepts only a string as its argument.

## 0.19.0

### Minor Changes

- 615e616: - Added new settings to the <i>Cache</i> class, allowing you to decide whether to register all <i>Cache</i> related events and errors.

## 0.18.0

### Minor Changes

- 29334ad: ### Changes
  - Simplified the event registration process by removing the <i>registerCacheEvents</i> function.
  - All cache-related events are now registered directly within the <i>Cache</i> class constructor for improved clarity and maintainability.
- a6fe783: ### Changes
  - Made all the cahce related Error serializable and deserializable
  - All cache related error are registered directly within the <i>Cache</i> class constructor for improved clarity and maintainability
- 97a3934: ### Changes
  - Made all the event bus related Error serializable and deserializable
  - All event bus related error are registered directly within the <i>EventBus</i> class constructor for improved clarity and maintainability
- f64191c: ### Changes
  - Introduced a new method, <i>registerCustom</i>, in the <i>IFlexibleSerde</i> contract.
    This method enables support for custom serialization and deserialization processes.

## 0.17.4

### Patch Changes

- 29aa4d7: Improved documentation

## 0.17.3

### Patch Changes

- 6d9dd94: Updated documentation

## 0.17.2

### Patch Changes

- c31871e: Added missing imports

## 0.17.1

### Patch Changes

- 5f8076b: Improved documentation

## 0.17.0

### Minor Changes

- e21e0ce: ### Changes

  - <i>ICache</i> and <i>ICacheAdapter</i> Enhancements:
    - All <i>ICache</i> and <i>ICacheAdapter</i> classes now take a single constructor argument.
    - A settings builder has been introduced for all <i>ICache</i> and <i>ICacheAdapter</i> classes.
  - <i>IEventBus</i> and <i>IEventBusAdapter</i> Enhancements:
    - All <i>IEventBus</i> and <i>IEventBusAdapter</i> classes now take a single constructor argument.
    - A settings builder has been introduced for all <i>IEventBus</i> and <i>IEventBusAdapter</i> classes.
  - <i>LazyPromise</i> class Enhancements:
    - Removed the settings from <i>LazyPromise</i> class.
    - Renamed to methods to use set as prefix

### Patch Changes

- e21e0ce: ### Changes
  - Generic Type Defaults: Added default generic types for the following interfaces and classes
  - Caching
    - ICache contract
    - Cache class
    - ICacheAdapter contract
    - MemoryCacheAdapter class
    - SqliteCacheAdapter class
    - LibsqlCacheAdapter class
    - RedisCacheAdapter class
    - MongodbCacheAdapter class
  - Event bus:
    - IEventBus contract
    - EventBus class
  - Collections:
    - IAsyncCollection contract
    - AsyncIterableCollection class
    - ICollection contract
    - IterableCollection class
    - ListCollection class
- caa9f36: ## Changes
  - Ensured consistent serialization and deserialization in all the cache adapters and event bus adapters.
- e21e0ce: ### Changes
  - Remove <i>withType</i> method from <i>ICacheFactory</i> and <i>IEventBusFactory</i>.

## 0.16.0

### Minor Changes

- 9197902: ## Changes
  - Moved cache group logic from the <i>Cache</i> class into the adapters classes.
    - **Key Impact**: Each adapter is now required to implement the <i>getGroup</i> and <i>withGroup</i> methods.
    - This change enhances flexibility for adapter-specific logic.
- 7d07f5d: ## New Features

  - Introduced new static helper methods for the <i>LazyPromise</i> class:

    - <i>all</i>
    - <i>allSettled</i>
    - <i>race</i>
    - <i>any</i>

    These methods are similar to JavaScript <i>Promise</i> methods but execute lazily.

- 29bfdf2: ## Changes
  - Renamed everything that start with </i>namespace</i> to </i>group</i>.
- cd2342b: ## Changes

  - Renamed all instances of the <i>ISerializer</i> contract to <i>ISerde</i>.
  - Added two new contracts:
    - <i>IDeserializer</i>: Handles only deserialization.
    - <i>ISerializer</i>: Handles olny serialization.

  ## New Features

  - Introduced the <i>ISerializable</i> contract, enabling classes to be marked as serializable.
  - Added the <i>IFlexibleSerde</i> contract, allowing registration of custom classes for serialization and deserialization.
  - Implemented the <i>ISerializable</i> contract the <i>TimeSpan</i> class.

- 46d2474: ## New features
  - Introduced a new static helper method <i>wrapFn</i> for the <i>LazyPromise</i> class.
    This method simplifies the process of wrapping asynchronous functions with <i>LazyPromise</i>.
- d3eec52: ## Changes
  - Removed abstract <i>BaseCache</i> class
  - Removed abstract <i>BaseEventBus</i> class
  - Added lazyPromiseSettings for <i>AsyncIterableCollection</i> class
  - Added lazyPromiseSettings for <i>Cache</i> class
  - Added lazyPromiseSettings for <i>EventBus</i> class
- 5e7dae8: ## New features

  - Introduced a instance static method <i>listenOnce</i> for the <i>IEventBus</i> contract and <i>EventBus</i> class.
    This method simplifies add listener that will only execute once.

  ## Changes

  - Moved event bus group logic from the <i>Cache</i> class into the adapters classes.
    - **Key Impact**: Each adapter is now required to implement the <i>getGroup</i> and <i>withGroup</i> methods.
    - This change enhances flexibility for adapter-specific logic.

- 67ec890: ## New Features
  - Introduced new static helper methods for the <i>AsyncIterableCollection</i>, <i>IterableCollection</i> and <i>ListCollection</i> classes:
    - <i>concat</i>
    - <i>difference</i>
    - <i>zip</i>

## 0.15.0

### Minor Changes

- e08c7d6: ## Changes
  - Changed <i>IEventBus</i> contract to use event maps types.
- 18e68be: ## Changes
  - Removed <i>abort</i>, <i>retry</i>, <i>timeout</i> methods.
  - Added these methods as part of the <i>LazyPromise</i> class for better developer experience.

### Patch Changes

- 2cc89b6: ## Minor features
  - Added reusable tests for <i>ICace</i> contract.

## 0.14.0

### Minor Changes

- 8b27f63: ## Changes
  - Added: A new <i>NoOpCacheAdapter</i> for mocking cache operations in testing environments.
  - Updated: All cache and eventbus adapters now require a serializer to be explicitly provided, ensuring consistent serialization behavior.
  - Removed: The validation feature has been removed from the <i>EventBus</i> and <i>EventBusFactory</i> classes.
  - Added: A new abstract class <i>BaseEventBus</i> to simplify the implementation of <i>IEventBus</i>. This allows direct use without needing <i>IEventBusAdapter</i>.

## 0.13.0

### Minor Changes

- 29e7aee: ### ICollection

  - **Added `toRecord`**: Converts a collection to a `Record` if the items are tuples of two elements, where the first element is a `string`, `number`, or `symbol`.
  - **Added `toMap`**: Converts a collection to a `Map` if the items are tuples of two elements.

  ### IAsyncCollection

  - **Added `toRecord`**: Converts a collection to a `Record` if the items are tuples of two elements, where the first element is a `string`, `number`, or `symbol`.
  - **Added `toMap`**: Converts a collection to a `Map` if the items are tuples of two elements.

## 0.12.0

### Minor Changes

- dc33da1: ## Changes

  - Added Cache module that can work ttl keys and none ttl keys.
  - Remove Storage module in favor of the Cache module because it can with ttl keys and none ttl keys.
  - Added MongodbCacheAdapter
  - Added SqliteCacheAdapter
  - Added LibsqlCacheAdapter
  - Added RedisCacheAdapter
  - Added MemoryCacheAdapter

  ## Changes

  - Added Cache module: Introduced a new Cache module that supports both TTL (time-to-live) keys and non-TTL keys.
  - Removed Storage module: Its functionality has been replaced by the more versatile Cache module, which supports both TTL and non-TTL keys.
    - New Cache Adapters: Added the following cache adapters for improved flexibility and compatibility:
    - MongodbCacheAdapter
    - SqliteCacheAdapter
    - LibsqlCacheAdapter
    - RedisCacheAdapter
    - MemoryCacheAdapter

## 0.11.0

### Minor Changes

- 6308641: ## Changes
  - Enhanced the IStorageFactory, so the will throw runtime erros.
  - Enhanced the IEventBusFactory, so the will throw runtime erros.
  - Simplified the IStorage contract
  - Simplified the IStorageAdapter contract
  - Simplified Storage class
  - Rewrote all the adapters

## 0.10.0

### Minor Changes

- f675866: ## Changes
  - Changed IAsyncCollection contract to use LazyPromise instead PromiseLike.
  - Changed IEventBus contract to use LazyPromise instead PromiseLike.
  - Changed IStorage contract to use LazyPromise instead PromiseLike.
  - Changed ISerializer contract to use PrommiseLike instead Promise.

## 0.9.0

### Minor Changes

- adfe30a: ## Changes
  - Added <i>get</i>, <i>getOrFail</i> and <i>set</i> methods for the <i>ICollection</i> and <i>IAsyncCollection</i> contracts
    - <i>get</i> method makes it easy to retrieve an item based on index. If item is not found null will be returned.
    - <i>getOr</i> method makes it easy to retrieve an item based on index. If item is not found an error will be thrown.
    - <i>set</i> method makes it easy to set item by index.

## 0.8.1

### Patch Changes

- 0684e61: ## Changes
  - Improved the IEventBusManager
  - Improved the IStorageManager

## 0.8.0

### Minor Changes

- a462c8f: ## New features

  - Added EventBus class and IEventBus contract that includes methods that are useful for multitennacy.
  - Added IEventBusAdapter, RedisEventBusAdapter and MemoryEventBusAdapter.

  ## Improvements

  - Improvevd IStorage so they trigger events that can be listenable
  - Improved IStorage by adding new methods that that are useful for multitennacy

  ## New Features

  - Introduced the `EventBus` class and the `IEventBus` contract, which provide essential methods for supporting multitenancy.
  - Added IEventBusAdapter contract the following event bus adapters:
    - `RedisEventBusAdapter`
    - `MemoryEventBusAdapter`

  ## Improvements

  - Enhanced `IStorage` to trigger events that can be subscribed to for better event-driven behavior.
  - Expanded `IStorage` with new methods designed to support multitenancy effectively.

## 0.7.0

### Minor Changes

- 99c4671: Simplified the storage contracts

## 0.6.0

### Minor Changes

- f324fc1: # Storage
  - Simplified StorageAdapter contract
  - Changed the StorageAdapter and Storage contract to use PromiseLike instead of Promise.
  - Changed the Storage class to use LazyPromise instead of Promise.
  - Removed unnecessary try catches from Storage class so unknown error can propagate up

## 0.5.0

### Minor Changes

- 790a76c: # IAsyncCollection and AsyncIterableCollection
  Changed IAsyncCollection contract to use PromiseLike instead of Promise.
  Changed AsyncIterableCollection to use LazyPromise instead of Promise.
  Removed all try catches catched unknown errors.
  Renamed timeout to takeUntilTimeout, and abort to takeUntilAbort.

## 0.4.0

### Minor Changes

- e2031da: # New features

  ## Async utilities

  - Added <i>abortable</i> async utility function.
  - Added <i>abortableIterable</i> utility function.
  - Added <i>delay</i> async utility function.
  - Added <i>delayIterable</i> utility function.
  - Added <i>retry</i> async utility function.
  - Added <i>retryIterable</i> utility function.
  - Added <i>timeout</i> async utility function.
  - Added <i>timeoutIterable</i> utility function.
  - Added <i>LazyPromise</i> class utility.
  - Added <i>constant</i>, <i>exponential</i>, <i>linear</i> and <i>polynomial</i> backoff policies.

  ## Utilities

  - Added TimeSpan class that makes easy to work time intervals.

- d070f85: Introduced a new namespace feature for the Storage contract. This enhancement enables the creation of a new Storage instance with a specified prefixed namespace, derived from the current Storage.

### Patch Changes

- d070f85: Removed AsyncDispose for StorageContract

## 0.3.0

### Minor Changes

- ff9b885: ## Cache

  ### Contracts

  - Added cache contract
  - Added cache adapter contract.

  ### Adapters

  - Added redis cache adapter
  - Added mongodb cache adapter
  - Added sqlite cache adapter.

  ## Serializer

  ### Contracts

  - Added serializer contract

  ### Adapters

  - Added super json serializer adapter
  - Added redis serializer adapter
  - Added mongodb serializer adapter
  - Added sqlite serializer adapter.

## 0.2.1

### Patch Changes

- fad301c: Removed documentation for internal functions

## 0.2.0

### Minor Changes

- 7cb54cb: ## ICollection and IAsyncCollection changes
  Removed the <i>throwOnIndexOverflow</i> setting from all ICollection and IAsyncCollection methods. This change was made because the setting <i>throwOnIndexOverflow</i> was unnecessary; it only applied to very large collections, where using JavaScript is not advisable.

  Changed the <i>slice</i> method signature to align with the JavaScript version.

  Changed the <i>shuffle</i> method to accept a custom Math.random function, making it easier for testing.

  Changed the <i>sum</i>, <i>average</i>, <i>median</i>, <i>min</i>, <i>max</i>, and <i>percentage</i> methods to throw an error when the collection is empty.

  Changed the <i>crossJoin</i> method signature and its usage to ensure proper type inference.

## 0.1.5

### Patch Changes

- 7206c93: Updated the docs

## 0.1.4

### Patch Changes

- 218a64c: Added link to docs in readme

## 0.1.3

### Patch Changes

- 60c686d: Added proper documentation, changed som method names, added 2 new methods

## 0.1.2

### Patch Changes

- a10193f: Empty collection class instances can be created without passing in empty arrays

## 0.1.1

### Patch Changes

- 25b7503: Added npmignore

## 0.1.0

### Minor Changes

- First release
