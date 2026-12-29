import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { MemoryCacheAdapter } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { ProxySessionResolver } from "@/session/impl/core/proxy-session-resolver/_module.js";
import { SessionResolver } from "@/session/impl/core/session-resolver/_module.js";

import type {
    ISession,
    ISessionAdapter,
    ISessionResolver,
} from "@/session/contracts/_module-exports.js";
import type { Mock } from "vite-plus/test";

describe("class: ProxySessionResolver", { tags: ["Memory", "Core", "Impl", "Session"] }, () => {
    type Adapters = "adapter1" | "adapter2";
    let session: ISessionResolver<Adapters> & ISession;
    let container: Container;
    let get1: Mock<ISessionAdapter["get"]>;
    let get2: Mock<ISessionAdapter["get"]>;

    beforeEach(async () => {
        vi.restoreAllMocks();
        vi.clearAllMocks();

        container = new Container({
            adapter: new EagerContainerAdapter(),
        });

        const adapter1 = new CacheSessionAdapter({
            adapter: new MemoryCacheAdapter(),
        });
        get1 = vi.spyOn(adapter1, "get");

        const adapter2 = new CacheSessionAdapter({
            adapter: new MemoryCacheAdapter(),
        });
        get2 = vi.spyOn(adapter2, "get");

        const token = container.registerFactory({
            label: "sessionResolver",
            factory: () => {
                return new SessionResolver<Adapters>({
                    adapters: {
                        adapter1,
                        adapter2,
                    },
                    defaultAdapter: "adapter1",
                });
            },
            onAfterInit: (factory) => {
                factory.init();
            },
            deps: {},
        });
        session = new ProxySessionResolver<Adapters>({
            get: () => {
                return container.resolveOrFail(token);
            },
        });

        await container.init();
    });

    test("Should use the default adapter", async () => {
        await session.get("session-id");

        expect(get1).toHaveBeenCalledExactlyOnceWith("session-id");
        expect(get2).not.toHaveBeenCalled();
    });

    test("Should use the selected adapter", async () => {
        await session.use("adapter1").get("session-id");
        await session.use("adapter2").get("session-id");

        expect(get1).toHaveBeenCalledExactlyOnceWith("session-id");
        expect(get2).toHaveBeenCalledExactlyOnceWith("session-id");
    });
});
