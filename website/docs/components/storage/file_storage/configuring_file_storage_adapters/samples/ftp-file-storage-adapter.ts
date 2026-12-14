import { FtpFileStorageAdapter } from "eridu-tech/file-storage/ftp-file-storage-adapter";
import { ftpPool } from "eridu-tech/infra/ftp-pool";

const ftpFileStorageAdapter = new FtpFileStorageAdapter({
    pool: ftpPool({
        accessSettings: {
            host: "ftp.example.com",
            port: 21,
            user: "user",
            password: "password",
            // Use FTPS over TLS
            secure: true,
        },
    }),
});
