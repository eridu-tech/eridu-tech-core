import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { MemoryOttAdapter } from "@/ott/impl/adapters/memory-ott-adapter/_module-exports.js";
import { OttResolver } from "@/ott/impl/core/ott-resolver/_module.js";
import { NbrCodeGenerator } from "@/ott/impl/core/ott/_module.js";
import { ProxyOttResolver } from "@/ott/impl/core/proxy-ott-resolver/_module.js";

import type { IOtt, IOttAdapter, IOttResolver } from "@/ott/contracts/_module-exports.js";
import type { Mock } from "vite-plus/test";

const SECRET = "secret";
const RECIPIENT = "recipient";
const PURPOSE = "purpose";

describe("class: ProxyOttResolver", { tags: ["Memory", "Core", "Impl", "Ott"] }, () => {
    type Adapters = "adapter1" | "adapter2";

    let ott: IOttResolver<Adapters> & IOtt;
    let container: Container;
    let create1: Mock<IOttAdapter["create"]>;
    let create2: Mock<IOttAdapter["create"]>;

    beforeEach(async () => {
        vi.restoreAllMocks();
        vi.clearAllMocks();

        container = new Container({
            adapter: new EagerContainerAdapter(),
        });

        const adapter1 = new MemoryOttAdapter();
        create1 = vi.spyOn(adapter1, "create");

        const adapter2 = new MemoryOttAdapter();
        create2 = vi.spyOn(adapter2, "create");

        const codeGenerator = new NbrCodeGenerator({ secret: SECRET });
        const token = container.registerFactory({
            label: "ottResolver",
            factory: () => {
                return new OttResolver<Adapters>({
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
        ott = new ProxyOttResolver<Adapters>({
            get: () => {
                return container.resolveOrFail(token);
            },
        });

        await container.init();
    });

    test("Should use the default adapter", async () => {
        await ott.create({ recipient: RECIPIENT, purpose: PURPOSE });

        expect(create1).toHaveBeenCalledOnce();
        expect(create2).not.toHaveBeenCalled();
    });

    test("Should use the selected adapter", async () => {
        await ott.use("adapter1").create({ recipient: RECIPIENT, purpose: PURPOSE });
        await ott.use("adapter2").create({ recipient: RECIPIENT, purpose: PURPOSE });

        expect(create1).toHaveBeenCalledOnce();
        expect(create2).toHaveBeenCalledOnce();
    });
});
