import { beforeEach, describe, expect, test } from "vitest";
import { z } from "zod";

import { MemoryCacheAdapter } from "@/cache-new/implementations/adapters/memory-cache-adapter/_module-exports.js";
import { withCacheSchema } from "@/cache-new/implementations/derivables/cache/with-cache-schema.js";
import { withPlugin } from "@/middleware/implementations/_module-exports.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "function: withCacheSchema",
    { tags: ["Memory", "Derivables", "Implementations", "Cache"] },
    () => {
        let adapter = new MemoryCacheAdapter<string>();
        const passingSchema = z.string();
        const failingSchema = z.string().min(100);

        beforeEach(() => {
            adapter = new MemoryCacheAdapter();
        });

        describe("method: put", () => {
            test("Should store the value when input is valid", async () => {
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({ schema: passingSchema }),
                );

                await enhanced.put("myKey", "validValue", null);

                await expect(adapter.get("myKey")).resolves.toBe("validValue");
            });
            test("Should throw when input validation fails", async () => {
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({ schema: failingSchema }),
                );

                await expect(
                    enhanced.put("myKey", "invalidValue", null),
                ).rejects.toThrow(ValidationError);
                await expect(adapter.get("myKey")).resolves.toBeNull();
            });
            test("Should still validate input when shouldValidateOutput is false", async () => {
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({
                        schema: passingSchema,
                        shouldValidateOutput: false,
                    }),
                );

                await enhanced.put("myKey", "validValue", null);

                await expect(adapter.get("myKey")).resolves.toBe("validValue");
            });
        });
        describe("method: get", () => {
            test("Should return the stored value when output is valid", async () => {
                await adapter.put("myKey", "storedValue", null);
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({ schema: passingSchema }),
                );

                await expect(enhanced.get("myKey")).resolves.toBe(
                    "storedValue",
                );
            });
            test("Should throw when output validation fails", async () => {
                await adapter.put("myKey", "invalidValue", null);
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({ schema: failingSchema }),
                );

                await expect(enhanced.get("myKey")).rejects.toThrow(
                    ValidationError,
                );
            });
            test("Should pass null through without validation when key is not found", async () => {
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({ schema: passingSchema }),
                );

                await expect(enhanced.get("myKey")).resolves.toBeNull();
            });
            test("Should skip output validation when shouldValidateOutput is false", async () => {
                await adapter.put("myKey", "someValue", null);
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({
                        schema: failingSchema,
                        shouldValidateOutput: false,
                    }),
                );

                await expect(enhanced.get("myKey")).resolves.toBe("someValue");
            });
        });
        describe("method: getAndRemove", () => {
            test("Should return the stored value when output is valid", async () => {
                await adapter.put("myKey", "storedValue", null);
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({ schema: passingSchema }),
                );

                await expect(enhanced.getAndRemove("myKey")).resolves.toBe(
                    "storedValue",
                );
                await expect(adapter.get("myKey")).resolves.toBeNull();
            });
            test("Should throw when output validation fails", async () => {
                await adapter.put("myKey", "invalidValue", null);
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({ schema: failingSchema }),
                );

                await expect(enhanced.getAndRemove("myKey")).rejects.toThrow(
                    ValidationError,
                );
            });
            test("Should pass null through without validation when key is not found", async () => {
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({ schema: passingSchema }),
                );

                await expect(
                    enhanced.getAndRemove("myKey"),
                ).resolves.toBeNull();
            });
            test("Should skip output validation when shouldValidateOutput is false", async () => {
                await adapter.put("myKey", "someValue", null);
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({
                        schema: failingSchema,
                        shouldValidateOutput: false,
                    }),
                );

                await expect(enhanced.getAndRemove("myKey")).resolves.toBe(
                    "someValue",
                );
            });
        });
        describe("method: getOrPut", () => {
            test("Should store the value when input is valid", async () => {
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({ schema: passingSchema }),
                );

                await expect(
                    enhanced.getOrPut("myKey", "validValue", null),
                ).resolves.toBe("validValue");
                await expect(adapter.get("myKey")).resolves.toBe("validValue");
            });
            test("Should throw when input validation fails", async () => {
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({ schema: failingSchema }),
                );

                await expect(
                    enhanced.getOrPut("myKey", "invalidValue", null),
                ).rejects.toThrow(ValidationError);
                await expect(adapter.get("myKey")).resolves.toBeNull();
            });
            test("Should return the stored value when output is valid", async () => {
                await adapter.put("myKey", "storedValue", null);
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({ schema: passingSchema }),
                );

                await expect(
                    enhanced.getOrPut("myKey", "valueToAdd", null),
                ).resolves.toBe("storedValue");
            });
            test("Should throw when output validation fails", async () => {
                await adapter.put("myKey", "invalidValue", null);
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({ schema: failingSchema }),
                );

                await expect(
                    enhanced.getOrPut("myKey", "a".repeat(100), null),
                ).rejects.toThrow(ValidationError);
            });
            test("Should skip output validation when shouldValidateOutput is false", async () => {
                await adapter.put("myKey", "someValue", null);
                const enhanced = withPlugin(
                    adapter,
                    withCacheSchema({
                        schema: failingSchema,
                        shouldValidateOutput: false,
                    }),
                );

                await expect(
                    enhanced.getOrPut("myKey", "a".repeat(100), null),
                ).resolves.toBe("someValue");
            });
        });
    },
);
