import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { SuperJsonSerde } from "@/serde/implementations/adapters/super-json-serde/super-json-serde.js";
import { superJsonSerdeProvider } from "@/serde/implementations/adapters/super-json-serde-provider/super-json-serde.provider.js";

describe("function: superJsonSerdeProvider", { tags: ["Serde"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and resolve a SuperJSON serde", async () => {
        const { superJsonSerde } = container.registerProvider(
            superJsonSerdeProvider(),
        );

        await container.init();

        const serde = container.resolveOrFail(superJsonSerde);
        const serialized = serde.serialize({ value: 1 });

        expect(serde).toBeInstanceOf(SuperJsonSerde);
        expect(serde.deserialize(serialized)).toEqual({ value: 1 });

        await container.deInit();
    });
});
