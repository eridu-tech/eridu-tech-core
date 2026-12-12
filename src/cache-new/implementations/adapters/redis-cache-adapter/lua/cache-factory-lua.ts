/**
 * @module Cache
 */
import { cacheLua } from "@/cache-new/implementations/adapters/redis-cache-adapter/lua/cache-lua.js";
import { cacheStorageLua } from "@/cache-new/implementations/adapters/redis-cache-adapter/lua/cache-storage-lua.js";

/**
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
