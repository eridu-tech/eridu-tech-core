import type { SessionToken } from "@/session/contracts/_module-exports.js";

/**
 * @internal
 */
export function sessionTokenToString(token: SessionToken): string {
    return token.sessionKey;
}
