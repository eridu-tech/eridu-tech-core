/**
 * @module FileStorage
 */
import { NoOpFileUrlAdapter } from "@/file-storage/implementations/adapters/signed-file-storage-adapter/no-op-file-url-adapter.js";

import type {
    FileAdapterSignedDownloadUrlSettings,
    FileAdapterSignedUploadUrlSettings,
    IFileUrlAdapter,
} from "@/file-storage/contracts/_module-exports.js";

/**
 * @internal
 */
export class MergedFileUrlAdapter implements IFileUrlAdapter {
    readonly #noOpUrlAdapter = new NoOpFileUrlAdapter();

    readonly #adapter: Partial<IFileUrlAdapter>;

    constructor(adapter: Partial<IFileUrlAdapter>) {
        this.#adapter = adapter;
    }

    async getPublicUrl(key: string): Promise<string> {
        if (this.#adapter.getPublicUrl === undefined) {
            return this.#noOpUrlAdapter.getPublicUrl(key);
        }
        return this.#adapter.getPublicUrl(key);
    }

    async getSignedDownloadUrl(
        key: string,
        settings: FileAdapterSignedDownloadUrlSettings,
    ): Promise<string> {
        if (this.#adapter.getSignedDownloadUrl === undefined) {
            return this.#noOpUrlAdapter.getSignedDownloadUrl(key, settings);
        }
        return this.#adapter.getSignedDownloadUrl(key, settings);
    }

    async getSignedUploadUrl(
        key: string,
        settings: FileAdapterSignedUploadUrlSettings,
    ): Promise<string> {
        if (this.#adapter.getSignedUploadUrl === undefined) {
            return this.#noOpUrlAdapter.getSignedUploadUrl(key, settings);
        }
        return this.#adapter.getSignedUploadUrl(key, settings);
    }
}
