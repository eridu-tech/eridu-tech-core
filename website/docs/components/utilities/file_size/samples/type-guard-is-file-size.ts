import { isFileSize } from "eridu-tech/file-size";

function format(value: unknown): string {
    if (isFileSize(value)) {
        // `value` is narrowed to IFileSize.
        return `${String(value.TO_BYTES())} bytes`;
    }
    return "not a file size";
}
