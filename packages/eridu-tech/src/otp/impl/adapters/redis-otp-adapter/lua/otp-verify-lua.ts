/**
 * Atomically verifies a one-time password: marks the stored otp as consumed
 * when `codeHash` matches, increments `attempts` when it does not match and the
 * limit was not reached, and returns the JSON encoded state after the attempt.
 * Returns the JSON string `null` when no otp is stored.
 *
 * @internal
 */
export const otpVerifyLua = `
local key = KEYS[1]
local codeHash = ARGV[1]

local function verify()
    local raw = redis.call("get", key)
    if raw == false then
        return nil
    end

    local stored = cjson.decode(raw)
    if stored.consumed then
        return nil
    end

    if stored.attempts < stored.maxAttempt then
        if stored.codeHash == codeHash then
            stored.consumed = true
        else
            stored.attempts = stored.attempts + 1
        end
    end

    redis.call("set", key, cjson.encode(stored))
    return stored
end

return cjson.encode(verify())
`;
