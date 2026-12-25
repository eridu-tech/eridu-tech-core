import { FileSize } from "eridu-tech/file-size";

const oneMegabyte = FileSize.fromMegaBytes(1);

// Every add helper returns a new FileSize.
oneMegabyte.addBytes(500);
oneMegabyte.addKiloBytes(2);
oneMegabyte.addMegaBytes(3);
oneMegabyte.addGigaBytes(1);
oneMegabyte.addTeraBytes(1);
oneMegabyte.addPetaBytes(1);
oneMegabyte.addFileSize(FileSize.fromGigaBytes(1));
