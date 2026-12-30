import { makeSerializableFactory } from "eridu-tech/execution-context";
import { contextToken } from "eridu-tech/execution-context/contracts";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";

const serde = new SuperJsonSerdeAdapter();
const makeSerializable = makeSerializableFactory(serde);
const requestIdToken = makeSerializable(contextToken<string>("REQUEST_ID"));

const serialized = serde.serialize(requestIdToken);
const restored = serde.deserialize<typeof requestIdToken>(serialized);

console.log(restored === requestIdToken); // true
