/**
 * @module Cache
 */

/**
 * Mirrors the `MemoryCacheAdapter` methods. `expiration` is a unix timestamp in
 * milliseconds and `nil` means the entry never expires.
 *
 * @internal
 */
export const cacheLua = `
-- @param cacheStorage CacheStorage
-- @return ICacheAdapter
local function Cache(cacheStorage)
    return {
        -- @param key string
        -- @return string | nil
        get = function(key)
            local state = cacheStorage.find(key)
            if state == nil then
                return nil
            end

            return state.value
        end,

        -- @param key string
        -- @return string | nil
        getAndRemove = function(key)
            local state = cacheStorage.find(key)
            cacheStorage.remove(key)
            if state == nil then
                return nil
            end

            return state.value
        end,

        -- @param key string
        -- @param value string
        -- @param expiration number | nil
        -- @return string
        getOrPut = function(key, value, expiration)
            local state = cacheStorage.find(key)
            if state ~= nil then
                return state.value
            end

            cacheStorage.save(key, {
                value = value,
                expiration = expiration,
            })
            return value
        end,

        -- @param key string
        -- @param value string
        -- @param expiration number | nil
        -- @return void
        put = function(key, value, expiration)
            cacheStorage.save(key, {
                value = value,
                expiration = expiration,
            })
        end,
    }
end
`;
