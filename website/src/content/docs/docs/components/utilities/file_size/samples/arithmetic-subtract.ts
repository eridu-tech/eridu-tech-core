import { FileSize } from "eridu-tech/file-size";

const oneMegabyte = FileSize.fromMegaBytes(1);

// Every subtract helper returns a new FileSize; results never go below zero.
oneMegabyte.subtractBytes(500);
oneMegabyte.subtractKiloBytes(2);
oneMegabyte.subtractMegaBytes(3);
oneMegabyte.subtractGigaBytes(1);
oneMegabyte.subtractTeraBytes(1);
oneMegabyte.subtractPetaBytes(1);
oneMegabyte.subtractFileSize(FileSize.fromGigaBytes(1));
