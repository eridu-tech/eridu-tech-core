import { MemoryFileStorageAdapter } from "eridu-tech/file-storage/memory-file-storage-adapter";
import { withFileStoragePrefix } from "eridu-tech/file-storage/plugins";
import { withPlugin } from "eridu-tech/middleware";

const adapter = new MemoryFileStorageAdapter();

// Apply the prefix plugin to the adapter
const prefixedAdapter = withPlugin(adapter, withFileStoragePrefix("tenant-42/"));

await prefixedAdapter.getBytes("uploads/report.pdf");
// -> retrieves "tenant-42/uploads/report.pdf"
