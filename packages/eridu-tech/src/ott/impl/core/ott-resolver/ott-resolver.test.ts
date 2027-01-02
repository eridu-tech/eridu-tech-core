import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { OTT_STATE } from "@/ott/contracts/_module-exports.js";
import { MemoryOttAdapter } from "@/ott/impl/adapters/memory-ott-adapter/_module-exports.js";
import { Ott, NbrCodeGenerator, OttResolver } from "@/ott/impl/core/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import {
    DefaultAdapterNotDefinedError,
    UnregisteredAdapterError,
} from "@/utilities/impl/core/_module-exports.js";

const SECRET = "secret";
const RECIPIENT = "recipient";
const PURPOSE = "purpose";

describe("class: OttResolver", { tags: ["Memory", "Core", "Impl", "Ott"] }, () => {
    type Adapters = "adapter1" | "adapter2" | "adapter3";

    let adapter1: MemoryOttAdapter;
    let adapter2: MemoryOttAdapter;
    let codeGenerator: NbrCodeGenerator;
    let resolver: OttResolver<Adapters>;

    beforeEach(() => {
        vi.restoreAllMocks();
        vi.clearAllMocks();

        adapter1 = new MemoryOttAdapter();
        adapter2 = new MemoryOttAdapter();
        codeGenerator = new NbrCodeGenerator({ secret: SECRET });
        resolver = new OttResolver<Adapters>({
            adapters: {
                adapter1,
                adapter2,
            },
            codeGenerator,
            defaultAdapter: "adapter1",
        });
        resolver.init();
    });

    describe("Method: use", () => {
        test("Should throw DefaultAdapterNotDefinedError when called without arguments and no default adapter is configured", () => {
            const resolverWithoutDefaultAdapter = new OttResolver<Adapters>({
                adapters: {
                    adapter1,
                    adapter2,
                },
                codeGenerator,
            });

            expect(() => {
                resolverWithoutDefaultAdapter.use();
            }).toThrow(DefaultAdapterNotDefinedError);
        });

        test("Should throw UnregisteredAdapterError when called with an adapter name that is not registered", () => {
            expect(() => {
                resolver.use("adapter3");
            }).toThrow(UnregisteredAdapterError);
        });

        test("Should return an Ott for each registered adapter", () => {
            expect(resolver.use("adapter1")).toBeInstanceOf(Ott);
            expect(resolver.use("adapter2")).not.toBe(resolver.use("adapter1"));
        });

        test("Should use the default adapter when called without arguments", async () => {
            const adapter1Spy = vi.spyOn(adapter1, "create");
            const adapter2Spy = vi.spyOn(adapter2, "create");

            await resolver.use().create({ recipient: RECIPIENT, purpose: PURPOSE });

            expect(adapter1Spy).toHaveBeenCalledOnce();
            expect(adapter2Spy).not.toHaveBeenCalled();
        });

        test("Should use the explicitly selected adapter", async () => {
            const adapter1Spy = vi.spyOn(adapter1, "create");
            const adapter2Spy = vi.spyOn(adapter2, "create");

            await resolver.use("adapter2").create({ recipient: RECIPIENT, purpose: PURPOSE });

            expect(adapter2Spy).toHaveBeenCalledOnce();
            expect(adapter1Spy).not.toHaveBeenCalled();
        });
    });

    describe("Direct ott methods", () => {
        test("Should create and verify through the default adapter", async () => {
            const adapter1Spy = vi.spyOn(adapter1, "create");
            const adapter2Spy = vi.spyOn(adapter2, "create");

            const { code } = await resolver.create({ recipient: RECIPIENT, purpose: PURPOSE });
            const state = await resolver.verify({ recipient: RECIPIENT, purpose: PURPOSE, code });

            expect(state).toEqual({ type: OTT_STATE.SUCCESS });
            expect(adapter1Spy).toHaveBeenCalledOnce();
            expect(adapter2Spy).not.toHaveBeenCalled();
        });

        test("Should delegate verifyOrFail to the default adapter", async () => {
            const { code } = await resolver.create({ recipient: RECIPIENT, purpose: PURPOSE });
            const verifySpy = vi.spyOn(adapter1, "verify");

            await resolver.verifyOrFail({ recipient: RECIPIENT, purpose: PURPOSE, code });

            expect(verifySpy).toHaveBeenCalledOnce();
        });

        test("Should delegate runOrFail to the default adapter and return the callback value", async () => {
            const { code } = await resolver.create({ recipient: RECIPIENT, purpose: PURPOSE });
            const callback = vi.fn<() => string>(() => "value");

            const result = await resolver.runOrFail(
                { recipient: RECIPIENT, purpose: PURPOSE, code },
                callback,
            );

            expect(result).toBe("value");
            expect(callback).toHaveBeenCalledOnce();
        });
    });

    describe("setting: ttl", () => {
        test("Should pass the configured ttl to each ott", async () => {
            const ttl = TimeSpan.fromMinutes(10);
            resolver = new OttResolver<Adapters>({
                adapters: {
                    adapter1,
                    adapter2,
                },
                codeGenerator,
                ttl,
            });
            resolver.init();

            const result = await resolver.use("adapter1").create({
                recipient: RECIPIENT,
                purpose: PURPOSE,
            });

            expect(result.ttl.equals(ttl)).toBe(true);
        });
    });
});
