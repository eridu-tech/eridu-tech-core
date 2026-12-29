import type { SessionTokenAware } from "@/session/contracts/_module-exports.js";

/**
 * @internal
 */
export function sessionTokenToString(token: SessionTokenAware): string {
    return typeof token === "string" ? token : token.sessionKey;
}
