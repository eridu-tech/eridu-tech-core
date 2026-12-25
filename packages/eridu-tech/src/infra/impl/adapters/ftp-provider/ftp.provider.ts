import { QueuePool } from "@/generic-pool/impl/core/_module-exports.js";
import { ftpPool } from "@/infra/impl/adapters/ftp-pool/ftp-pool.js";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { IGenericPool } from "@/generic-pool/contracts/_module-exports.js";
import type { FtpPoolSettings } from "@/infra/impl/adapters/ftp-pool/ftp-pool.js";
import type { Client } from "basic-ftp";

/**
 * The tokens exposed by {@link ftpProvider}.
 */
export type FtpExports = {
    /**
     * Pool of FTP clients created on demand by {@link ftpPool}.
     *
     * The pool is closed before the container is deinitialized.
     */
    ftp: IGenericPool<Client>;
};

/**
 * Creates a provider factory that registers a pool of FTP clients.
 *
 * Clients are created on demand and closed when the pool is closed, which
 * happens before the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `ftp` token.
 */
export function ftpProvider(settings: FtpPoolSettings = {}): ProviderFactory<FtpExports> {
    return (container) => {
        return {
            ftp: container.registerValue({
                label: QueuePool.name,
                value: ftpPool(settings),
                onBeforeDeInit: async (pool) => {
                    await pool.close();
                },
            }),
        };
    };
}
