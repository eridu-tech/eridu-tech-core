import { MemoryEventBusAdapter } from "eridu-tech/event-bus/memory-event-bus-adapter";
import { EventEmitter } from "eventemitter3";

const eventEmitter = new EventEmitter();
const eventBusAdapter = new MemoryEventBusAdapter({
    eventEmitter,
});
