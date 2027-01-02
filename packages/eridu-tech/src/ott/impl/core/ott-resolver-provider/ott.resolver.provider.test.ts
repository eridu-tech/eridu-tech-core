import { beforeEach, describe, expect, test } from "vite-plus/test";

import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { OTT_STATE } from "@/ott/contracts/_module-exports.js";
import { memoryOttProvider } from "@/ott/impl/adapters/memory-ott-adapter/_module-exports.js";
import { NbrCodeGenerator, OttResolver } from "@/ott/impl/core/_module-exports.js";
import { ottResolverProvider } from "@/ott/impl/core/ott-resolver-provider/_module.js";

const SECRET = "secret";
const RECIPIENT = "recipient";
const PURPOSE = "purpose";

describe("function: ottResolverProvider", { tags: ["Memory", "Core", "Impl", "Ott"] }, () => {
    let container: Container;

    beforeEach(() => {
        container = new Container({
            adapter: new EagerContainerAdapter(),
        });
    });

    test("Should register and initialize a resolver from tokenized adapters", async () => {
        const { memoryOtt } = container.registerProvider(memoryOttProvider());
        const { ottResolver } = container.registerProvider(
            ottResolverProvider({
                adapters: {
                    primary: memoryOtt,
                },
                codeGenerator: new NbrCodeGenerator({ secret: SECRET }),
                defaultAdapter: "primary",
            }),
        );

        await container.init();

        const resolver = container.resolveOrFail(ottResolver);
        expect(resolver).toBeInstanceOf(OttResolver);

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
        ).toEqual({ type: OTT_STATE.SUCCESS });

        await container.deInit();
    });
});
