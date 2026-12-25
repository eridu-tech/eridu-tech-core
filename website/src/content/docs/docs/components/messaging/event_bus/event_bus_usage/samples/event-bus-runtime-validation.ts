import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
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

// Throws a ValidationError because userId is missing
// oxlint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
await eventBus.dispatch(userCreatedEvent, {
    name: "Jane",
});
