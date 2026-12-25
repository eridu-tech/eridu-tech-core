import { ProxyEventBusResolver } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";

import { container } from "./container.js";
import { resolverToken } from "./register-event-bus-resolver-provider.js";

import type { Adapters } from "./register-event-bus-resolver-provider.js";

export const eventBus = new ProxyEventBusResolver<Adapters>({
    get: () => {
        return container.resolveOrFail(resolverToken);
    },
    onAfterInit: (listener) => {
        container.onAfterInit({ resolver: resolverToken }, async () => {
            await listener();
        });
    },
});

export const userCreatedEvent = eventToken<{ userId: string }>("userCreated");

// Register listeners during application setup, before container.init()
await eventBus.addListener(userCreatedEvent, (event) => {
    console.log(event.userId);
});

await container.init();
