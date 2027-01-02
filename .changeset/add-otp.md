---
"eridu-tech": minor
---

Add the `otp` module with one-time password issuing, verification, and storage adapters.

- `eridu-tech/otp/contracts` exposes `IOtp`, `IOtpResolver`, `OtpCreateSettings`, `OtpVerifySettings`, `OtpCreateResult`, `OTP_STATE`, the `IOtpState` discriminated union (`IOtpSuccessState`, `IOtpMissingState`, `IOtpExpiredState`, `IOtpConsumedState`, `IOtpMaxAttemptState` and `IOtpMismatchState`), `IOtpAdapter` with `IOtpAdapterState`, `OtpAdapterCreateSettings` and `OtpAdapterVerifySettings`, `IOtpCodeGenerator`, and the errors `OtpVerifyMissingError`, `OtpVerifyExpiredError`, `OtpVerifyConsumedError`, `OtpVerifyMaxAttemptError` and `OtpVerifyMismatchError`.
- `eridu-tech/otp` provides `Otp` with `create`, `verify`, `verifyOrFail` and `runOrFail`, `NbrCodeGenerator` which generates random numeric codes and hashes them with HMAC-SHA-256 using Web Crypto, and `AlphaNumericCodeGenerator` which generates random alphanumeric codes of 32 characters by default and hashes them the same way.
- `eridu-tech/otp` also provides `OtpResolver`, which creates one `Otp` per named `IOtpAdapter` during `init()`, selects an adapter with `use(adapterName?)` and a `defaultAdapter`, and delegates the otp methods to the default adapter. It is accompanied by `ProxyOtpResolver` and `otpResolverProvider`, with the corresponding `OtpSettingsBase`, `OtpAdapters`, `OtpResolverSettings`, `ProxyOtpResolverSettings`, `OtpAdapterTokens`, `OtpResolverProviderSettings` and `OtpResolverExports` types.
- Only the code hash reaches storage. Codes are single use, expire after the configured TTL, and stop accepting matching codes once the failed attempt limit is reached.
- `verify` returns a discriminated state for every outcome and `verifyOrFail` throws the matching error instead. `runOrFail` runs the callback only when the code is accepted.
- `eridu-tech/otp/memory-otp-adapter`, `eridu-tech/otp/kysely-otp-adapter`, `eridu-tech/otp/mongodb-otp-adapter` and `eridu-tech/otp/redis-otp-adapter` provide `MemoryOtpAdapter`, `KyselyOtpAdapter`, `MongodbOtpAdapter` and `RedisOtpAdapter` with the `memoryOtpProvider`, `kyselyOtpProvider`, `mongodbOtpProvider` and `redisOtpProvider` DI providers. Each adapter checks the code, increments the attempts and marks the code as consumed in one atomic storage operation.
- The memory and Kysely adapters implement `removeAllExpired` pruning, and the Kysely adapter creates an expiration index.
- `eridu-tech/otp/test-utilities` exports `otpTestSuite`, `otpAdapterTestSuite` and `createOtpAdapterCreateSettings`.

```ts
import { Otp, NbrCodeGenerator } from "eridu-tech/otp";
import { MemoryOtpAdapter } from "eridu-tech/otp/memory-otp-adapter";

const otp = new Otp({
    adapter: new MemoryOtpAdapter(),
    codeGenerator: new NbrCodeGenerator({ secret: "shared-secret" }),
});

const { code } = await otp.create({
    recipient: "ada@example.com",
    purpose: "login",
});

await otp.runOrFail(
    {
        recipient: "ada@example.com",
        purpose: "login",
        code,
    },
    () => signIn("ada@example.com"),
);
```
