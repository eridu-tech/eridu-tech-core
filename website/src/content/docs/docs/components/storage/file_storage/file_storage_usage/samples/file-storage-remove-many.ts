import { fileStorage } from "./file-storage-initial-config.js";

await fileStorage.removeMany(["file-1.txt", "file-2.txt", "file-3.txt"]);
