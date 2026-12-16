/**
 * @module Infra
 */

import { QueuePool } from "@/generic-pool/implementations/_module-exports.js";
import { ftpPool } from "@/infra/ftp-pool/ftp-pool.js";

import type { Client } from "basic-ftp";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type { IGenericPool } from "@/generic-pool/contracts/_module-exports.js";
import type { FtpPoolSettings } from "@/infra/ftp-pool/ftp-pool.js";

/**
 * Settings for {@link ftpProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/ftp-provider"`
 * @group Implementations
 */
export type FtpProviderSettings = EnhancerSetting<IGenericPool<Client>> &
    FtpPoolSettings;

/**
 * The tokens exposed by {@link ftpProvider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/ftp-provider"`
 * @group Implementations
 */
export type FtpExports = {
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
 *
 * IMPORT_PATH: `"eridu-tech/infra/ftp-provider"`
 * @group Implementations
 */
export function ftpProvider(
    settings: FtpProviderSettings = {},
): ProviderFactory<FtpExports> {
    const { enhance, ...rest } = settings;
    return (container) => {
        return {
            ftp: container.registerValue({
                label: QueuePool.name,
                enhance,
                value: ftpPool(rest),
                onBeforeDeInit: async (pool) => {
                    await pool.close();
                },
            }),
        };
    };
}
