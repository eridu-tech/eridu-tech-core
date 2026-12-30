import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { NoOpSerdeAdapter } from "@/serde/impl/adapters/no-op-serde-adapter/no-op-serde.adapter.js";
import { noOpSerdeProvider } from "@/serde/impl/adapters/no-op-serde-adapter/no-op-serde.provider.js";

describe("function: noOpSerdeProvider", { tags: ["Impl", "Serde"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve a no-op serde", async () => {
        const { noOpSerde } = container.registerProvider(noOpSerdeProvider());

        await container.init();

        const serde = container.resolveOrFail(noOpSerde);

        expect(serde).toBeInstanceOf(NoOpSerdeAdapter);
        expect(serde.serialize("value")).toBe("value");
        expect(serde.deserialize("value")).toBe("value");

        await container.deInit();
    });
});
