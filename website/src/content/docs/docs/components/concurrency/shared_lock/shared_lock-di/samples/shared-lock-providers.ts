import { sharedLockFactoryResolverProvider } from "eridu-tech/shared-lock";
import { memorySharedLockProvider } from "eridu-tech/shared-lock/memory-shared-lock-adapter";

import { container } from "./container.js";

const { memorySharedLock } = container.registerProvider(memorySharedLockProvider());

export const { sharedLockFactoryResolver } = container.registerProvider(
    sharedLockFactoryResolverProvider<"memory">({
        adapters: {
            memory: memorySharedLock,
        },
        defaultAdapter: "memory",
    }),
);

await container.init();
