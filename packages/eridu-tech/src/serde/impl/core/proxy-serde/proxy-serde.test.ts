import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { LateRegistrationDiError } from "@/di/contracts/_module-exports.js";
import { EagerContainerAdapter } from "@/di/impl/adapters/eager-container-adapter/_module-exports.js";
import { Container } from "@/di/impl/core/_module-exports.js";
import { NoOpSerdeAdapter } from "@/serde/impl/adapters/no-op-serde-adapter/_module-exports.js";
import { ProxySerde } from "@/serde/impl/core/proxy-serde/_module.js";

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

describe("class: ProxySerde", { tags: ["Memory", "Impl", "Serde"] }, () => {
    let serde: NoOpSerdeAdapter<string>;
    let scheduledListeners: Array<() => void | PromiseLike<void>>;
    let proxy: ProxySerde<string>;

    beforeEach(() => {
        serde = new NoOpSerdeAdapter<string>();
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

        expect(proxy.registerCustom(moneyTransformer, "prefix")).toBe(proxy);
        expect(registerCustomSpy).not.toHaveBeenCalled();
        expect(scheduledListeners).toHaveLength(1);

        await scheduledListeners[0]?.();

        expect(registerCustomSpy).toHaveBeenCalledExactlyOnceWith(moneyTransformer, "prefix");
    });

    test("Throws when registering a serde transformer after the application starts", async () => {
        const container = new Container({
            adapter: new EagerContainerAdapter(),
        });
        const containerSerde = new NoOpSerdeAdapter<string>();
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
});
