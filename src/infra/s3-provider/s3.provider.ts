/**
 * @module Infra
 */

import { S3Client } from "@aws-sdk/client-s3";

import type { S3ClientConfig } from "@aws-sdk/client-s3";

import type {
    EnhancerSetting,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";

/**
 * Settings for {@link s3Provider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/s3-provider"`
 * @group Implementations
 */
export type S3ProviderSettings = EnhancerSetting<S3Client> &
    S3ClientConfig & {
        /**
         * Whether to destroy the client before the container is deinitialized.
         *
         * @default false
         */
        destroyOnDeInit?: boolean;
    };

/**
 * The tokens exposed by {@link s3Provider}.
 *
 * IMPORT_PATH: `"eridu-tech/infra/s3-provider"`
 * @group Implementations
 */
export type S3Exports = {
    s3: S3Client;
};

/**
 * Creates a provider factory that registers an S3 client.
 *
 * The client is destroyed before the container is deinitialized only when
 * `destroyOnDeInit` is enabled.
 *
 * @param settings - The S3 client settings.
 * @returns A provider factory exposing the `s3` token.
 *
 * IMPORT_PATH: `"eridu-tech/infra/s3-provider"`
 * @group Implementations
 */
export function s3Provider(
    settings: S3ProviderSettings,
): ProviderFactory<S3Exports> {
    const { destroyOnDeInit = false, enhance, ...clientSettings } = settings;
    return (container) => {
        return {
            s3: container.registerValue({
                label: S3Client.name,
                enhance,
                value: new S3Client(clientSettings),
                onBeforeDeInit: (client) => {
                    if (destroyOnDeInit) {
                        client.destroy();
                    }
                },
            }),
        };
    };
}
