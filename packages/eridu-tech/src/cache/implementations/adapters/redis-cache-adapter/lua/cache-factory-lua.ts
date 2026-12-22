/**
 * @module Cache
 */
import { cacheLua } from "@/cache/implementations/adapters/redis-cache-adapter/lua/cache-lua.js";
import { cacheStorageLua } from "@/cache/implementations/adapters/redis-cache-adapter/lua/cache-storage-lua.js";

/**
 * Lua source that combines the cache storage and cache implementations and
 * exposes the `cacheFactory` helper.
 *
 * @internal
 */
export const cacheFactoryLua = `
${cacheStorageLua}
${cacheLua}

-- Mirrors the MemoryCacheAdapter constructor.
-- @param currentDate number
-- @return ICacheAdapter
local function cacheFactory(currentDate)
    return Cache(CacheStorage(currentDate))
end
`;
