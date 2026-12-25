import { eventToken } from "eridu-tech/event-bus/contracts";
import { withDispatchOnErrorFactory } from "eridu-tech/event-bus/middlewares";
import { use } from "eridu-tech/middleware";

import { eventBusResolver } from "./event-bus.js";

const withDispatchOnError = withDispatchOnErrorFactory(eventBusResolver);

const userErrorEvent = eventToken<{ userId: string; error: unknown }>("user.error");

const createUser = async (userId: string): Promise<string> => {
    // ... create the user
    throw new Error("boom");
};

// Wrap with an error dispatch using the default adapter (`memory`)
const wrappedCreateUser = use(
    createUser,
    withDispatchOnError({
        token: userErrorEvent,
        payload: ({ args, error }) => ({
            userId: args[0],
            error,
        }),
    }),
);

// Wrap with an error dispatch using a specific adapter (`redis`)
const wrappedCreateUserOnRedis = use(
    createUser,
    withDispatchOnError.use("redis")({
        token: userErrorEvent,
        payload: ({ args, error }) => ({
            userId: args[0],
            error,
        }),
    }),
);

try {
    await wrappedCreateUser("123");
} catch (error) {
    // The "user.error" event is dispatched with the caught error,
    // then the original error is re-thrown
}
