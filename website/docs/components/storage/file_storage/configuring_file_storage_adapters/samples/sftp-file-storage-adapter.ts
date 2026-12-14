import { SftpFileStorageAdapter } from "eridu-tech/file-storage/sftp-file-storage-adapter";
import { sftpPool } from "eridu-tech/infra/sftp-pool";

const sftpFileStorageAdapter = new SftpFileStorageAdapter({
    pool: sftpPool({
        connectionSettings: {
            host: "sftp.example.com",
            port: 22,
            username: "user",
            password: "password",
        },
    }),
});
