import { Container } from "eridu-tech/di";
import { EagerContainerAdapter } from "eridu-tech/di/eager-container-adapter";
import { noOpSerdeProvider } from "eridu-tech/serde/no-op-serde-adapter";
import { superJsonSerdeProvider } from "eridu-tech/serde/super-json-serde-adapter";

const container = new Container({ adapter: new EagerContainerAdapter() });

export const { superJsonSerde } = container.registerProvider(superJsonSerdeProvider());
export const { noOpSerde } = container.registerProvider(noOpSerdeProvider<string>());

await container.init();

const serde = container.resolveOrFail(superJsonSerde);
const serialized = serde.serialize({ value: 1 });

console.log(serde.deserialize(serialized)); // { value: 1 }
