import { EventBus } from "eridu-tech/event-bus";
import { eventToken } from "eridu-tech/event-bus/contracts";
import { RedisEventBusAdapter } from "eridu-tech/event-bus/redis-event-bus-adapter";
import { FileStorage } from "eridu-tech/file-storage";
import { MemoryFileStorageAdapter } from "eridu-tech/file-storage/memory-file-storage-adapter";
import { SignedFileStorageAdapter } from "eridu-tech/file-storage/signed-file-storage-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Redis } from "ioredis";

import type { IFile } from "eridu-tech/file-storage/contracts";

const serde = new SuperJsonSerdeAdapter();
const redis = new Redis("YOUR_REDIS_CONNECTION", {
    lazyConnect: true,
});
await redis.connect();

const fileSentEvent = eventToken<{ file: IFile }>("sending-file-over-network");
const eventBus = new EventBus({
    adapter: new RedisEventBusAdapter({
        client: redis,
        serde,
    }),
});

const fileStorage = new FileStorage({
    serde,
    adapter: new SignedFileStorageAdapter({
        adapter: new MemoryFileStorageAdapter(),
        urlAdapter: {},
    }),
});
const file = fileStorage.create("file.txt");

// We are sending the file over the network to other servers.
await eventBus.dispatch(fileSentEvent, {
    file,
});

// The other servers will recieve the serialized file and automattically deserialize it.
await eventBus.addListener(fileSentEvent, ({ file }) => {
    // The file is deserialized and can be used
    console.log("file:", file);
});
