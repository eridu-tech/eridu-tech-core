import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { MemoryOtpAdapter } from "@/otp/impl/adapters/memory-otp-adapter/_module-exports.js";
import { OtpResolver } from "@/otp/impl/core/otp-resolver/_module.js";
import { OtpCodeGenerator } from "@/otp/impl/core/otp/_module.js";
import { ProxyOtpResolver } from "@/otp/impl/core/proxy-otp-resolver/_module.js";

import type { IOtp, IOtpAdapter, IOtpResolver } from "@/otp/contracts/_module-exports.js";
import type { Mock } from "vite-plus/test";

const SECRET = "secret";
const RECIPIENT = "recipient";
const PURPOSE = "purpose";

describe("class: ProxyOtpResolver", { tags: ["Memory", "Core", "Impl", "Otp"] }, () => {
    type Adapters = "adapter1" | "adapter2";

    let otp: IOtpResolver<Adapters> & IOtp;
    let container: Container;
    let create1: Mock<IOtpAdapter["create"]>;
    let create2: Mock<IOtpAdapter["create"]>;

    beforeEach(async () => {
        vi.restoreAllMocks();
        vi.clearAllMocks();

        container = new Container({
            adapter: new EagerContainerAdapter(),
        });

        const adapter1 = new MemoryOtpAdapter();
        create1 = vi.spyOn(adapter1, "create");

        const adapter2 = new MemoryOtpAdapter();
        create2 = vi.spyOn(adapter2, "create");

        const codeGenerator = new OtpCodeGenerator({ secret: SECRET });
        const token = container.registerFactory({
            label: "otpResolver",
            factory: () => {
                return new OtpResolver<Adapters>({
                    adapters: {
                        adapter1,
                        adapter2,
                    },
                    codeGenerator,
                    defaultAdapter: "adapter1",
                });
            },
            onAfterInit: (factory) => {
                factory.init();
            },
            deps: {},
        });
        otp = new ProxyOtpResolver<Adapters>({
            get: () => {
                return container.resolveOrFail(token);
            },
        });

        await container.init();
    });

    test("Should use the default adapter", async () => {
        await otp.create({ recipient: RECIPIENT, purpose: PURPOSE });

        expect(create1).toHaveBeenCalledOnce();
        expect(create2).not.toHaveBeenCalled();
    });

    test("Should use the selected adapter", async () => {
        await otp.use("adapter1").create({ recipient: RECIPIENT, purpose: PURPOSE });
        await otp.use("adapter2").create({ recipient: RECIPIENT, purpose: PURPOSE });

        expect(create1).toHaveBeenCalledOnce();
        expect(create2).toHaveBeenCalledOnce();
    });
});
