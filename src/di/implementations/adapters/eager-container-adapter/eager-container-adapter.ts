/**
 * @module DI
 */

import type {
    Deps,
    DiToken,
    IContainerAdapter,
    RegisterFactoryAdapterSettings,
} from "@/di/contracts/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/di/eager-container-adapter"`
 * @group Adapters
 */
export type EagerContainerAdapterSettings = {
    /**
     * @default true
     */
    checkCircularDeps?: boolean;
};

/**
 * IMPORT_PATH: `"eridu-tech/di/eager-container-adapter"`
 * @group Adapters
 */
export class EagerContainerAdapter implements IContainerAdapter {
    constructor(settings: EagerContainerAdapterSettings) {}

    resolve<TService>(token: DiToken<TService>): TService | null {
        throw new Error("Method not implemented.");
    }

    registerFactory<TService, TDeps extends Deps>(
        settings: RegisterFactoryAdapterSettings<TService, TDeps>,
    ): void {
        throw new Error("Method not implemented.");
    }

    init(): void {
        throw new Error("Method not implemented.");
    }

    deInit(): void {
        throw new Error("Method not implemented.");
    }
}
