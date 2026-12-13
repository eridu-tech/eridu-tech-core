import { FileSize } from "eridu-tech/file-size";

import type { IFileSize } from "eridu-tech/file-size/contracts";

declare const otherSize: IFileSize;

// Create a FileSize from any IFileSize implementation.
const fileSize = FileSize.fromFileSize(otherSize);
