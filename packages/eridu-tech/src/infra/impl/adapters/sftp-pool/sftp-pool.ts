/**
 * @module Infra
 */

import { QueuePool } from "@/generic-pool/impl/core/_module-exports.js";
import { SftpFactory } from "@/infra/impl/adapters/sftp-pool/sftp-factory.js";
import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type SftpClient from "ssh2-sftp-client";

import type { IGenericPool, IResourceFactory } from "@/generic-pool/contracts/_module-exports.js";
import type { SftpFactorySettings } from "@/infra/impl/adapters/sftp-pool/sftp-factory.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";

/**
 * Settings for `sftpPool`.
 *
 * Combines the connection settings of `SftpFactorySettings` with an optional
 * `poolFactory` that controls how clients are pooled.
 *
 * IMPORT_PATH: `"eridu-tech/infra/sftp-pool"`
 * @group Implementations
 */
export type SftpPoolSettings = SftpFactorySettings & {
    /**
     * Builds the pool that holds the SFTP clients.
     *
     * @default
     * ```ts
     * import { QueuePool } from "eridu-tech/generic-pool";
     *
     * (resourceFactory) => new QueuePool(resourceFactory)
     * ```
     */
    poolFactory?: Invocable<
        [resourceFactory: IResourceFactory<SftpClient>],
        IGenericPool<SftpClient>
    >;
};

/**
 * Creates a pool of SFTP clients that all share the given connection settings.
 *
 * @param settings - Connection settings plus an optional `poolFactory`.
 * @returns A pool of connected `SftpClient` instances.
 *
 * IMPORT_PATH: `"eridu-tech/infra/sftp-pool"`
 * @group Implementations
 */
export function sftpPool(settings: SftpPoolSettings): IGenericPool<SftpClient> {
    const { poolFactory = (resourceFactory) => new QueuePool(resourceFactory), ...rest } = settings;
    return callInvocable(poolFactory, new SftpFactory(rest));
}
