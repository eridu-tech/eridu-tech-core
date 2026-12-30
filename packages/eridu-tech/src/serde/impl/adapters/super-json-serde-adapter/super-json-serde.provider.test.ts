import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { SuperJsonSerdeAdapter } from "@/serde/impl/adapters/super-json-serde-adapter/super-json-serde.adapter.js";
import { superJsonSerdeProvider } from "@/serde/impl/adapters/super-json-serde-adapter/super-json-serde.provider.js";

describe("function: superJsonSerdeProvider", { tags: ["Impl", "Serde"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve a SuperJSON serde", async () => {
        const { superJsonSerde } = container.registerProvider(superJsonSerdeProvider());

        await container.init();

        const serde = container.resolveOrFail(superJsonSerde);
        const serialized = serde.serialize({ value: 1 });

        expect(serde).toBeInstanceOf(SuperJsonSerdeAdapter);
        expect(serde.deserialize(serialized)).toEqual({ value: 1 });

        await container.deInit();
    });
});
