import { MemoryCacheAdapter } from "eridu-tech/cache/memory-cache-adapter";
import { Cache } from "eridu-tech/cache";
import { cacheToken } from "eridu-tech/cache/contracts";
import { z } from "zod";

const userSchema = z.object({
    name: z.string(),
    email: z.string().email(),
    age: z.number(),
});

const cache = new Cache({
    adapter: new MemoryCacheAdapter(),
});

const validUserToken = cacheToken("user1", { schema: userSchema });
const invalidUserToken = cacheToken("user2", { schema: userSchema });

await cache.put(validUserToken, {
    name: "John",
    email: "john@example.com",
    age: 30,
});

// `put` does not validate, so the invalid value is stored as given
await cache.put(invalidUserToken, {
    name: "Jane",
    email: "not-an-email",
    age: 25,
});

// Reading through the token validates the value and throws a ValidationError
// because the email is not valid
await cache.get(invalidUserToken);
