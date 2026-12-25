import { Base64UrlCodecAdapter } from "eridu-tech/codec/base-64-url-codec-adapter";

const codec = new Base64UrlCodecAdapter();

const encodedStr = codec.encode("This is base-64-url encoded");

const decodedStr = codec.decode(encodedStr);
