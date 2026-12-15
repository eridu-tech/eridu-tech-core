import { beforeEach, describe, expect, test } from "vitest";

import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpSerde } from "@/serde/implementations/adapters/no-op-serde/no-op-serde.js";
import { noOpSerdeProvider } from "@/serde/implementations/adapters/no-op-serde-provider/no-op-serde.provider.js";

describe("function: noOpSerdeProvider", { tags: ["Serde"] }, () => {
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

        expect(serde).toBeInstanceOf(NoOpSerde);
        expect(serde.serialize("value")).toBe("value");
        expect(serde.deserialize("value")).toBe("value");

        await container.deInit();
    });
});
