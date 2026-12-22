import { isFileSize } from "eridu-tech/file-size";
import { TO_BYTES } from "eridu-tech/file-size/contracts";

function format(value: unknown): string {
    if (isFileSize(value)) {
        // `value` is narrowed to IFileSize.
        return `${String(value[TO_BYTES]())} bytes`;
    }
    return "not a file size";
}
