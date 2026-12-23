import { Base64CodecAdapter } from "eridu-tech/codec/base-64-codec-adapter";
import {
    PATH_TYPE,
    SftpFileStorageAdapter,
} from "eridu-tech/file-storage/sftp-file-storage-adapter";
import { sftpPool } from "eridu-tech/infra/sftp-pool";

const sftpFileStorageAdapter = new SftpFileStorageAdapter({
    pool: sftpPool({
        // Forwarded to client.connect()
        connectionSettings: {
            host: "sftp.example.com",
            port: 22,
            username: "user",
            password: "password",
        },
    }),

    // Writable root folder within the SFTP user's chroot
    location: "/uploads",
    delimiter: "/",
    codec: new Base64CodecAdapter(),
    pathType: PATH_TYPE.POSIX,
});
