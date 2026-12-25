import { cacheResolver } from "./cache-resolver-initial-config.js";

// Delegates to the default adapter (memory)
await cacheResolver.put("user/jose@gmail.com", {
    name: "Jose",
    age: 20,
});

const user = await cacheResolver.get("user/jose@gmail.com");
