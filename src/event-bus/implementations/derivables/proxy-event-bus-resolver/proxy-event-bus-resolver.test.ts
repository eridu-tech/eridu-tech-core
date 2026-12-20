import { EventEmitter } from "node:events";

import { beforeEach, describe, expect, test, vi } from "vitest";
import { z } from "zod";

import { LateRegistrationDiError } from "@/di/contracts/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { eventToken } from "@/event-bus/contracts/event-bus.contract.js";
import { MemoryEventBusAdapter } from "@/event-bus/implementations/adapters/memory-event-bus-adapter/_module-exports.js";
import { EventBusResolver } from "@/event-bus/implementations/derivables/event-bus-resolver/event-bus-resolver.js";
import { ProxyEventBusResolver } from "@/event-bus/implementations/derivables/proxy-event-bus-resolver/proxy-event-bus-resolver.js";
import { ValidationError } from "@/utilities/_module-exports.js";

import type { Mock } from "vitest";

import type { DiToken } from "@/di/contracts/_module-exports.js";
import type { IEventBusAdapter } from "@/event-bus/contracts/_module-exports.js";

describe(
    "class: ProxyEventBusResolver",
    { tags: ["Memory", "Derivables", "Implementations", "EventBus"] },
    () => {
        type Adapters = "adapter1" | "adapter2";
        type UserCreated = {
            userId: string;
        };
        const userCreatedToken = eventToken<UserCreated>("userCreated");

        let eventBus: ProxyEventBusResolver<Adapters>;
        let container: Container;
        let resolverToken: DiToken<EventBusResolver<Adapters>>;
        let dispatch1: Mock<IEventBusAdapter["dispatch"]>;
        let dispatch2: Mock<IEventBusAdapter["dispatch"]>;

        beforeEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();

            container = new Container({
                adapter: new EagerContainerAdapter(),
            });

            const adapter1 = new MemoryEventBusAdapter({
                eventEmitter: new EventEmitter(),
            });
            dispatch1 = vi.spyOn(adapter1, "dispatch");

            const adapter2 = new MemoryEventBusAdapter({
                eventEmitter: new EventEmitter(),
            });
            dispatch2 = vi.spyOn(adapter2, "dispatch");

            resolverToken = container.registerFactory({
                label: "eventBusResolver",
                factory: () => {
                    return new EventBusResolver<Adapters>({
                        adapters: {
                            adapter1,
                            adapter2,
                        },
                        defaultAdapter: "adapter1",
                    });
                },
                onAfterInit: (resolver) => {
                    resolver.init();
                },
                deps: {},
            });
            eventBus = new ProxyEventBusResolver<Adapters>({
                get: () => {
                    return container.resolveOrFail(resolverToken);
                },
                onAfterInit: (listener) => {
                    container.onAfterInit(
                        { resolver: resolverToken },
                        async () => {
                            await listener();
                        },
                    );
                },
            });
        });

        test("Default adapter:", async () => {
            await container.init();

            const event = { userId: "user-1" };
            await eventBus.use().dispatch(userCreatedToken, event);

            expect(dispatch1).toHaveBeenCalledExactlyOnceWith(
                "userCreated",
                event,
            );
            expect(dispatch2).not.toHaveBeenCalled();
        });
        test("Adapter 1:", async () => {
            await container.init();

            const event = { userId: "user-1" };
            await eventBus.use("adapter1").dispatch(userCreatedToken, event);

            expect(dispatch1).toHaveBeenCalledExactlyOnceWith(
                "userCreated",
                event,
            );
            expect(dispatch2).not.toHaveBeenCalled();
        });
        test("Adapter 2:", async () => {
            await container.init();

            const event = { userId: "user-2" };
            await eventBus.use("adapter2").dispatch(userCreatedToken, event);

            expect(dispatch2).toHaveBeenCalledExactlyOnceWith(
                "userCreated",
                event,
            );
            expect(dispatch1).not.toHaveBeenCalled();
        });
        test("Registers listeners before the application starts:", async () => {
            const listener = vi.fn();
            await eventBus.addListener(userCreatedToken, listener);
            await container.init();

            const event1 = { userId: "user-1" };
            await eventBus.use("adapter1").dispatch(userCreatedToken, event1);

            expect(listener).toHaveBeenCalledExactlyOnceWith(event1);

            const event2 = { userId: "user-2" };
            await eventBus.use("adapter2").dispatch(userCreatedToken, event2);

            expect(listener).toHaveBeenCalledTimes(2);
            expect(listener).toHaveBeenNthCalledWith(1, event1);
            expect(listener).toHaveBeenNthCalledWith(2, event2);
        });
        test("Throws when registering a listener after the application starts:", async () => {
            await container.init();

            await expect(
                eventBus.addListener(userCreatedToken, () => {}),
            ).rejects.toThrow(LateRegistrationDiError);
        });
        test("Validates dispatched events using the token schema:", async () => {
            const schemaToken = {
                ...userCreatedToken,
                schema: z.object({ userId: z.string().min(5) }),
            };
            await container.init();

            await expect(
                eventBus.use().dispatch(schemaToken, { userId: "a" }),
            ).rejects.toThrow(ValidationError);
        });
    },
);
