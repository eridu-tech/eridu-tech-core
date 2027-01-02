import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import {
    MemoryOtpAdapter,
    memoryOtpProvider,
} from "@/otp/impl/adapters/memory-otp-adapter/_module-exports.js";
import { createOtpAdapterCreateSettings } from "@/otp/impl/test-utilities/_module-exports.js";

describe("function: memoryOtpProvider", { tags: ["Memory", "Impl", "Otp"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve a memory otp adapter", async () => {
        const { memoryOtp } = container.registerProvider(memoryOtpProvider());

        await container.init();

        const adapter = container.resolveOrFail(memoryOtp);

        expect(adapter).toBeInstanceOf(MemoryOtpAdapter);
        expect(await adapter.create(createOtpAdapterCreateSettings())).toEqual(
            expect.objectContaining({ consumed: false, attempts: 0 }),
        );

        await container.deInit();
    });
});
