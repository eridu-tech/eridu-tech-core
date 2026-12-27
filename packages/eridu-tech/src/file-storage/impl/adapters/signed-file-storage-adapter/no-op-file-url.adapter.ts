import type {
    FileAdapterSignedDownloadUrlSettings,
    FileAdapterSignedUploadUrlSettings,
    IFileUrlAdapter,
} from "@/file-storage/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";

/**
 * @internal
 */
export class NoOpFileUrlAdapter implements IFileUrlAdapter {
    getPublicUrl(_key: string): Promisable<string> {
        return "";
    }

    getSignedDownloadUrl(
        _key: string,
        _settings: FileAdapterSignedDownloadUrlSettings,
    ): Promisable<string> {
        return "";
    }

    getSignedUploadUrl(
        _key: string,
        _settings: FileAdapterSignedUploadUrlSettings,
    ): Promisable<string> {
        return "";
    }
}
