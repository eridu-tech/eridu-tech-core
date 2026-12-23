import { Base64CodecAdapter } from "eridu-tech/codec/base-64-codec-adapter";

const codec = new Base64CodecAdapter();

const encodedStr = codec.encode("This is base-64 encoded");

const decodedStr = codec.decode(encodedStr);
