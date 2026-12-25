import { MemoryFileStorageAdapter } from "eridu-tech/file-storage/memory-file-storage-adapter";
import { ToTempFileStorageAdapter } from "eridu-tech/http-router/to-temp-file-storage-adapter";

export const tempFileStorageAdapter = new ToTempFileStorageAdapter(new MemoryFileStorageAdapter());
