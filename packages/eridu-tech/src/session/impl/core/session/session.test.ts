import { beforeEach, describe, expect, test } from "vite-plus/test";

import { MemoryCacheAdapter } from "@/cache/impl/adapters/memory-cache-adapter/_module-exports.js";
import { UnableDecryptError } from "@/cipher/contracts/_module-exports.js";
import { AesCipherAdapter } from "@/cipher/impl/adapters/aes-cipher-adapter/_module-exports.js";
import { CacheSessionAdapter } from "@/session/impl/adapters/cache-session-adapter/_module-exports.js";
import { Session } from "@/session/impl/core/session/_module.js";
import { sessionTestSuite } from "@/session/impl/test-utilities/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";

const CIPHER_KEY = "0123456789abcdef0123456789abcdef";
const TTL = TimeSpan.fromMinutes(5);

describe("class: Session", { tags: ["Core", "Impl", "Session"] }, () => {
    sessionTestSuite({
        createSession: () =>
            new Session({
                adapter: new CacheSessionAdapter({
                    adapter: new MemoryCacheAdapter(),
                }),
            }),
        test,
        beforeEach,
        expect,
        describe,
    });

    describe("cipher:", () => {
        let adapter: CacheSessionAdapter;
        let cipher: AesCipherAdapter;
        let session: Session;

        beforeEach(() => {
            adapter = new CacheSessionAdapter({
                adapter: new MemoryCacheAdapter(),
            });
            cipher = new AesCipherAdapter({ key: CIPHER_KEY });
            session = new Session({ adapter, cipher });
        });

        test("Should encrypt session data when persisting and decrypt it when loading", async () => {
            await session.put("a", { userId: "secret-user" }, TTL);

            const storedData = await adapter.get("a");
            expect(typeof storedData).toBe("string");
            if (typeof storedData !== "string") {
                throw new Error("Expected encrypted session data");
            }
            expect(storedData).not.toContain("secret-user");
            expect(await cipher.decrypt(storedData)).toBe('{"userId":"secret-user"}');
            await expect(session.get("a")).resolves.toStrictEqual({ userId: "secret-user" });
        });

        test("Should return null when the session does not exist", async () => {
            await expect(session.get("missing")).resolves.toBeNull();
            await expect(session.exists("missing")).resolves.toBe(false);
            await expect(session.missing("missing")).resolves.toBe(true);
        });

        test("Should throw UnableDecryptError when stored session data is not encrypted", async () => {
            await adapter.put("a", { userId: "1" }, TTL);

            await expect(session.get("a")).rejects.toThrow(UnableDecryptError);
        });
    });
});
