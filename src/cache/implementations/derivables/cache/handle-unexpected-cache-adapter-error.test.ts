import { beforeEach, describe, expect, test, vi } from "vitest";

import {
    UnableToGetCacheError,
    UnableToPutCacheError,
    UnableToRemoveByPrefixCacheError,
    UnableToRemoveManyCacheError,
} from "@/cache/contracts/_module-exports.js";
import { NoOpCacheAdapter } from "@/cache/implementations/adapters/no-op-cache-adapter/_module-exports.js";
import { handleUnexpectedCacheAdapterError } from "@/cache/implementations/derivables/cache/handle-unexpected-cache-adapter-error.js";
import { enhanceFactory } from "@/middleware/implementations/enhance-factory/_module.js";
import { useFactory } from "@/middleware/implementations/use-factory/_module.js";
import { withPluginFactory } from "@/middleware/implementations/with-plugin-factory/_module.js";
import { ValidationError } from "@/utilities/_module-exports.js";

describe(
    "function: handleUnexpectedCacheAdapterError",
    { tags: ["Derivables", "Implementations", "Cache"] },
    () => {
        const adapter = new NoOpCacheAdapter();
        const withPlugin = withPluginFactory(enhanceFactory(useFactory()));
        const unexpectedError = new Error("Unexpected adapter error");
        const key = "myKey";
        const value = "myValue";
        const ttl = null;

        beforeEach(() => {
            vi.restoreAllMocks();
            vi.clearAllMocks();
        });

        describe("method: get", () => {
            test("Should return adapter result when adapter succeeds", async () => {
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                await expect(enhanced.get(key)).resolves.toBeNull();
            });
            test("Should throw UnableToGetCacheError when adapter rejects", async () => {
                vi.spyOn(adapter, "get").mockRejectedValue(unexpectedError);
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                const promise = enhanced.get(key);

                await expect(promise).rejects.toThrow(UnableToGetCacheError);
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should throw UnableToGetCacheError when adapter throws synchronously", async () => {
                vi.spyOn(adapter, "get").mockImplementation(() => {
                    throw unexpectedError;
                });
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                const promise = enhanced.get(key);

                await expect(promise).rejects.toThrow(UnableToGetCacheError);
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should rethrow ValidationError unchanged when adapter rejects", async () => {
                const validationError = ValidationError.create([
                    { message: "Invalid value" },
                ]);
                vi.spyOn(adapter, "get").mockRejectedValue(validationError);
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                const promise = enhanced.get(key);

                await expect(promise).rejects.toBe(validationError);
            });
        });

        describe("method: getAndRemove", () => {
            test("Should return adapter result when adapter succeeds", async () => {
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                await expect(enhanced.getAndRemove(key)).resolves.toBeNull();
            });
            test("Should throw UnableToGetCacheError when adapter rejects", async () => {
                vi.spyOn(adapter, "getAndRemove").mockRejectedValue(
                    unexpectedError,
                );
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                const promise = enhanced.getAndRemove(key);

                await expect(promise).rejects.toThrow(UnableToGetCacheError);
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
        });

        describe("method: getOrPut", () => {
            test("Should return adapter result when adapter succeeds", async () => {
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                await expect(enhanced.getOrPut(key, value, ttl)).resolves.toBe(
                    value,
                );
            });
            test("Should throw UnableToGetCacheError when adapter rejects", async () => {
                vi.spyOn(adapter, "getOrPut").mockRejectedValue(
                    unexpectedError,
                );
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                const promise = enhanced.getOrPut(key, value, ttl);

                await expect(promise).rejects.toThrow(UnableToGetCacheError);
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
        });

        describe("method: put", () => {
            test("Should return adapter result when adapter succeeds", async () => {
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                await expect(
                    enhanced.put(key, value, ttl),
                ).resolves.toBeUndefined();
            });
            test("Should throw UnableToPutCacheError when adapter rejects", async () => {
                vi.spyOn(adapter, "put").mockRejectedValue(unexpectedError);
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                const promise = enhanced.put(key, value, ttl);

                await expect(promise).rejects.toThrow(UnableToPutCacheError);
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
            test("Should rethrow ValidationError unchanged when adapter rejects", async () => {
                const validationError = ValidationError.create([
                    { message: "Invalid value" },
                ]);
                vi.spyOn(adapter, "put").mockRejectedValue(validationError);
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                const promise = enhanced.put(key, value, ttl);

                await expect(promise).rejects.toBe(validationError);
            });
        });

        describe("method: removeMany", () => {
            test("Should return adapter result when adapter succeeds", async () => {
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                await expect(
                    enhanced.removeMany([key]),
                ).resolves.toBeUndefined();
            });
            test("Should throw UnableToRemoveManyCacheError when adapter rejects", async () => {
                vi.spyOn(adapter, "removeMany").mockRejectedValue(
                    unexpectedError,
                );
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                const promise = enhanced.removeMany([key]);

                await expect(promise).rejects.toThrow(
                    UnableToRemoveManyCacheError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
        });

        describe("method: removeByPrefix", () => {
            test("Should return adapter result when adapter succeeds", async () => {
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                await expect(
                    enhanced.removeByPrefix(key),
                ).resolves.toBeUndefined();
            });
            test("Should throw UnableToRemoveByPrefixCacheError when adapter rejects", async () => {
                vi.spyOn(adapter, "removeByPrefix").mockRejectedValue(
                    unexpectedError,
                );
                const enhanced = withPlugin(
                    adapter,
                    handleUnexpectedCacheAdapterError(),
                );

                const promise = enhanced.removeByPrefix(key);

                await expect(promise).rejects.toThrow(
                    UnableToRemoveByPrefixCacheError,
                );
                await expect(promise).rejects.toHaveProperty(
                    "cause",
                    unexpectedError,
                );
            });
        });
    },
);
