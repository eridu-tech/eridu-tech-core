import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import {
    MemoryOttAdapter,
    memoryOttProvider,
} from "@/ott/impl/adapters/memory-ott-adapter/_module-exports.js";
import { createOttAdapterCreateSettings } from "@/ott/impl/test-utilities/_module-exports.js";

describe("function: memoryOttProvider", { tags: ["Memory", "Impl", "Ott"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve a memory ott adapter", async () => {
        const { memoryOtt } = container.registerProvider(memoryOttProvider());

        await container.init();

        const adapter = container.resolveOrFail(memoryOtt);

        expect(adapter).toBeInstanceOf(MemoryOttAdapter);
        expect(await adapter.create(createOttAdapterCreateSettings())).toEqual(
            expect.objectContaining({ consumed: false, attempts: 0 }),
        );

        await container.deInit();
    });
});
