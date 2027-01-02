---
"eridu-tech": minor
---

Add the `ott` module with one-time password issuing, verification, and storage adapters.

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
    () => signIn("ada@example.com"),
);
```
