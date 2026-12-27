import type {
    ISignedFileStorageAdapter,
    FileAdapterMetadata,
    FileAdapterStream,
    WritableFileAdapterContent,
    WritableFileAdapterStream,
    FileAdapterSignedDownloadUrlSettings,
    FileAdapterSignedUploadUrlSettings,
} from "@/file-storage/contracts/_module-exports.js";
import type { Promisable } from "@/utilities/contracts/_module-exports.js";

/**
 * The `NoOpFileStorageAdapter` will do nothing and is used for easily mocking {@link ISignedFileStorageAdapter | `ISignedFileStorageAdapter`} for testing.
 */
export class NoOpFileStorageAdapter implements ISignedFileStorageAdapter {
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

    exists(_key: string): Promise<boolean> {
        return Promise.resolve(false);
    }

    getStream(_key: string): Promise<FileAdapterStream | null> {
        return Promise.resolve(null);
    }

    getBytes(_key: string): Promise<Uint8Array | null> {
        return Promise.resolve(null);
    }

    getMetaData(_key: string): Promise<FileAdapterMetadata | null> {
        return Promise.resolve(null);
    }

    put(_key: string, _content: WritableFileAdapterContent): Promise<void> {
        return Promise.resolve();
    }

    putStream(_key: string, _stream: WritableFileAdapterStream): Promise<void> {
        return Promise.resolve();
    }

    copy(_source: string, _destination: string): Promise<boolean> {
        return Promise.resolve(true);
    }

    move(_source: string, _destination: string): Promise<boolean> {
        return Promise.resolve(true);
    }

    removeMany(_keys: Array<string>): Promise<void> {
        return Promise.resolve();
    }

    removeByPrefix(_prefix: string): Promise<void> {
        return Promise.resolve();
    }
}
