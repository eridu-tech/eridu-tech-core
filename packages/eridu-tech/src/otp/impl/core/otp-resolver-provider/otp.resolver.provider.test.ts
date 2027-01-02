import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { OTP_STATE } from "@/otp/contracts/_module-exports.js";
import { memoryOtpProvider } from "@/otp/impl/adapters/memory-otp-adapter/_module-exports.js";
import { OtpCodeGenerator, OtpResolver } from "@/otp/impl/core/_module-exports.js";
import { otpResolverProvider } from "@/otp/impl/core/otp-resolver-provider/_module.js";

const SECRET = "secret";
const RECIPIENT = "recipient";
const PURPOSE = "purpose";

describe("function: otpResolverProvider", { tags: ["Memory", "Core", "Impl", "Otp"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and initialize a resolver from tokenized adapters", async () => {
        const { memoryOtp } = container.registerProvider(memoryOtpProvider());
        const { otpResolver } = container.registerProvider(
            otpResolverProvider({
                adapters: {
                    primary: memoryOtp,
                },
                codeGenerator: new OtpCodeGenerator({ secret: SECRET }),
                defaultAdapter: "primary",
            }),
        );

        await container.init();

        const resolver = container.resolveOrFail(otpResolver);
        expect(resolver).toBeInstanceOf(OtpResolver);

        const { code } = await resolver.use().create({
            recipient: RECIPIENT,
            purpose: PURPOSE,
        });
        expect(
            await resolver.use().verify({
                recipient: RECIPIENT,
                purpose: PURPOSE,
                code,
            }),
        ).toEqual({ type: OTP_STATE.SUCCESS });

        await container.deInit();
    });
});
