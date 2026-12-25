import { SemaphoreFactory } from "eridu-tech/semaphore";
import { MemorySemaphoreAdapter } from "eridu-tech/semaphore/memory-semaphore-adapter";
import { TimeSpan } from "eridu-tech/time-span";

export const semaphoreFactory = new SemaphoreFactory({
    // You can provide default TTL value
    // If you set it to null it means semaphores will not expire and most be released manually by default.
    defaultTtl: TimeSpan.fromSeconds(2),

    // You can choose the adapter to use
    adapter: new MemorySemaphoreAdapter(),
});

await semaphoreFactory.init();
