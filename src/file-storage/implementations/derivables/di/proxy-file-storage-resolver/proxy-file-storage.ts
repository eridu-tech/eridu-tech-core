/**
 * @module FileStorage
 */

import { ProxyFile } from "@/file-storage/implementations/derivables/di/proxy-file-storage-resolver/proxy-file.js";

import type {
    DiToken,
    IServiceResolver,
} from "@/di/contracts/_module-exports.js";
import type {
    IFile,
    IFileStorage,
    IFileStorageResolver,
} from "@/file-storage/contracts/_module-exports.js";
import type { IHttpFile } from "@/http-router/contracts/http-file.contract.js";
import type { OneOrMore } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
export class ProxyFileStorage<
    TAdapters extends string = string,
> implements IFileStorage {
    readonly #container: Pick<IServiceResolver, "resolveOrFail">;
    readonly #resolverToken: DiToken<IFileStorageResolver<TAdapters>>;
    readonly #adapterName: TAdapters | undefined;

    constructor(
        container: Pick<IServiceResolver, "resolveOrFail">,
        resolverToken: DiToken<IFileStorageResolver<TAdapters>>,
        adapterName: TAdapters | undefined,
    ) {
        this.#container = container;
        this.#resolverToken = resolverToken;
        this.#adapterName = adapterName;
    }

    #getFileStorage(): IFileStorage {
        const fileStorageResolver = this.#container.resolveOrFail(
            this.#resolverToken,
        );
        return fileStorageResolver.use(this.#adapterName);
    }

    create(key: string): IFile {
        return new ProxyFile(
            this.#container,
            this.#resolverToken,
            this.#adapterName,
            key,
        );
    }

    async clear(): Promise<void> {
        return this.#getFileStorage().clear();
    }

    async removeMany(files: Array<IFile>): Promise<void> {
        return this.#getFileStorage().removeMany(files);
    }

    async saveHttpFiles(httpFiles: OneOrMore<IHttpFile>): Promise<void> {
        return this.#getFileStorage().saveHttpFiles(httpFiles);
    }
}
