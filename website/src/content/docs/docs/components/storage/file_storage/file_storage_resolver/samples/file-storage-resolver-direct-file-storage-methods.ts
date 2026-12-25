import { fileStorageResolver } from "./file-storage-resolver-initial-config.js";

// Uses the default adapter (memory)
await fileStorageResolver.put("file.txt", { data: "Text file content" });

const text = await fileStorageResolver.getTextOrFail("file.txt");

await fileStorageResolver.copy("file.txt", "file-copy.txt");
await fileStorageResolver.removeMany(["file.txt", "file-copy.txt"]);
