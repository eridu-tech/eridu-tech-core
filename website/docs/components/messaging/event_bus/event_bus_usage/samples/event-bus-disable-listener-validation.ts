import { EventBus } from "eridu-tech/event-bus";
import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { z } from "zod";

type UserCreatedEvent = {
    userId: string;
    name: string;
};

const userCreatedEvent = eventToken<UserCreatedEvent>("user.created", {
    schema: z.object({
        userId: z.string(),
        name: z.string(),
    }),
});

const eventBus = new EventBus({
    adapter: new MemoryEventBusAdapter(),
});

await eventBus.dispatch(userCreatedEvent, {
    userId: "123",
    name: "John",
});
