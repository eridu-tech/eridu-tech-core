import { FileSize } from "eridu-tech/file-size";

const size = FileSize.fromMegaBytes(10);

// `multiply` and `divide` return a new FileSize rounded to whole bytes.
size.multiply(2.5);
size.divide(4);
