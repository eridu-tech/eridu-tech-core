import type {
    BaseEvent,
    EventListenerFn,
    IEventBusAdapter,
    // oxlint-disable-next-line @typescript-eslint/no-unused-vars
    IEventBus,
} from "@/event-bus/contracts/_module-exports.js";

/**
 * The `NoOpEventBusAdapter` will do nothing and is used for easily mocking {@link IEventBus | `IEventBus`} for testing.
 */
export class NoOpEventBusAdapter implements IEventBusAdapter {
    addListener(_eventName: string, _listener: EventListenerFn<BaseEvent>): Promise<void> {
        return Promise.resolve();
    }

    removeListener(_eventName: string, _listener: EventListenerFn<BaseEvent>): Promise<void> {
        return Promise.resolve();
    }

    dispatch(_eventName: string, _eventData: BaseEvent): Promise<void> {
        return Promise.resolve();
    }
}
