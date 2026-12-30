import { Cache } from "eridu-tech/cache";
import { cacheToken } from "eridu-tech/cache/contracts";
import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";
import { z } from "zod";

const userSchema = z.object({
    name: z.string(),
    email: z.string().email(),
    age: z.number(),
});

const cache = new Cache({
    adapter: new MemoryCacheAdapter(),
});

const userToken = cacheToken("user1", { schema: userSchema });

await cache.put(userToken, {
    name: "John",
    email: "john@example.com",
    age: 30,
});

// Reading with a token that has no schema skips the token schema validation
const user = await cache.get(cacheToken("user1"));
