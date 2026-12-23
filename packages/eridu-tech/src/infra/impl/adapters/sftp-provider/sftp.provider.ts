/**
 * @module Infra
 */

import { QueuePool } from "@/generic-pool/impl/core/_module-exports.js";
import { sftpPool } from "@/infra/impl/adapters/sftp-pool/sftp-pool.js";

import type SftpClient from "ssh2-sftp-client";

import type { ProviderFactory } from "@/di/contracts/_module-exports.js";
import type { IGenericPool } from "@/generic-pool/contracts/_module-exports.js";
import type { SftpPoolSettings } from "@/infra/impl/adapters/sftp-pool/sftp-pool.js";

/**
 * The tokens exposed by {@link sftpProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/sftp-provider"`
 * @group Implementations
 */
export type SftpExports = {
    sftp: IGenericPool<SftpClient>;
};

/**
 * Creates a provider factory that registers a pool of SFTP clients.
 *
 * Clients are created on demand and closed when the pool is closed, which
 * happens before the container is deinitialized.
 *
 * @param settings - The provider settings.
 * @returns A provider factory exposing the `sftp` token.
 *
 * IMPORT_PATH: `"eridu-tech/infra/sftp-provider"`
 * @group Implementations
 */
export function sftpProvider(settings: SftpPoolSettings = {}): ProviderFactory<SftpExports> {
    return (container) => {
        return {
            sftp: container.registerValue({
                label: QueuePool.name,
                value: sftpPool(settings),
                onBeforeDeInit: async (pool) => {
                    await pool.close();
                },
            }),
        };
    };
}
