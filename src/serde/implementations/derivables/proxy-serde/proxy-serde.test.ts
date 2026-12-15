import { beforeEach, describe, expect, test, vi } from "vitest";

import { LateRegistrationDiError } from "@/di/contracts/_module-exports.js";
import { EagerContainerAdapter } from "@/di/implementations/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/implementations/derivables/_module-exports.js";
import { NoOpSerde } from "@/serde/implementations/adapters/no-op-serde/_module-exports.js";
import { ProxySerde } from "@/serde/implementations/derivables/proxy-serde/_module.js";

import type { ISerdeTransformer } from "@/serde/contracts/_module-exports.js";

type SerializedMoney = {
    version: "1";
    amount: number;
};

const moneyTransformer: ISerdeTransformer<number, SerializedMoney> = {
    name: "money",
    isApplicable: (value): value is number => {
        return typeof value === "number";
    },
    serialize: (value) => {
        return { version: "1", amount: value };
    },
    deserialize: (serialized) => {
        return serialized.amount;
    },
};

describe(
    "class: ProxySerde",
    { tags: ["Memory", "Implementations", "Serde"] },
    () => {
        let serde: NoOpSerde<string>;
        let scheduledListeners: Array<() => void | PromiseLike<void>>;
        let proxy: ProxySerde<string>;

        beforeEach(() => {
            serde = new NoOpSerde<string>();
            scheduledListeners = [];
            proxy = new ProxySerde<string>({
                get: () => serde,
                onAfterInit: (listener) => {
                    scheduledListeners.push(listener);
                },
            });
        });

        test("Should serialize and deserialize through the resolved serde", () => {
            expect(proxy.serialize("value")).toBe("value");
            expect(proxy.deserialize<string>("value")).toBe("value");
        });

        test("Should defer registerCustom until onAfterInit runs the listener", async () => {
            const registerCustomSpy = vi.spyOn(serde, "registerCustom");

            expect(proxy.registerCustom(moneyTransformer, "prefix")).toBe(
                proxy,
            );
            expect(registerCustomSpy).not.toHaveBeenCalled();
            expect(scheduledListeners).toHaveLength(1);

            await scheduledListeners[0]?.();

            expect(registerCustomSpy).toHaveBeenCalledExactlyOnceWith(
                moneyTransformer,
                "prefix",
            );
        });

        test("Throws when registering a serde transformer after the application starts", async () => {
            const container = new Container({
                adapter: new EagerContainerAdapter(),
            });
            const containerSerde = new NoOpSerde<string>();
            const containerProxy = new ProxySerde<string>({
                get: () => containerSerde,
                onAfterInit: (listener) => {
                    container.onAfterInit(async () => {
                        await listener();
                    });
                },
            });
            await container.init();

            expect(() => {
                containerProxy.registerCustom(moneyTransformer);
            }).toThrow(LateRegistrationDiError);

            await container.deInit();
        });
    },
);
