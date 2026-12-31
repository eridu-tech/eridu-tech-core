import { Container } from "eridu-tech/di";
import { EagerContainerAdapter } from "eridu-tech/di/eager-container-adapter";
import { ProxySerde } from "eridu-tech/serde";
import { superJsonSerdeProvider } from "eridu-tech/serde/super-json-serde-adapter";

const container = new Container({ adapter: new EagerContainerAdapter() });
const { superJsonSerde } = container.registerProvider(superJsonSerdeProvider());

const serde = new ProxySerde<string>({
    get: () => container.resolveOrFail(superJsonSerde),
    onAfterInit: (listener) => {
        container.onAfterInit(async () => {
            await listener();
        });
    },
});

serde.registerCustom({
    name: "date",
    isApplicable(value): value is Date {
        return value instanceof Date;
    },
    serialize(value: Date) {
        return { version: "1" as const, iso: value.toISOString() };
    },
    deserialize(value: { version: "1"; iso: string }) {
        return new Date(value.iso);
    },
});

await container.init();

const serialized = serde.serialize(new Date("2026-01-01T00:00:00.000Z"));
const deserialized = serde.deserialize<Date>(serialized);

console.log(deserialized.toISOString());
