import { cache } from "./cache-resolver-di-factory.js";

// Uses the adapter configured as the default (memory)
await cache.put("user/jose@gmail.com", {
    name: "Jose",
    age: 20,
});
