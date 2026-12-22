import { fileStorage } from "./file-storage-initial-config.js";

await fileStorage.put("avatar.png", { data: new Uint8Array() });

const bytes = await fileStorage.getBytes("avatar.png");
const metadata = await fileStorage.getMetadataOrFail("avatar.png");
const exists = await fileStorage.exists("avatar.png");

await fileStorage.removeMany(["avatar.png", "banner.png"]);
