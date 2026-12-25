import { createReadStream } from "node:fs";

import { fileStorage } from "./file-storage-initial-config.js";

await fileStorage.create("file.txt").putStream({ data: createReadStream("./file.txt") });
await fileStorage.create("file.txt").putStream({ data: createReadStream("./file.txt") });
