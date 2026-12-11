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
 * Settings used to construct a {@link LazyContainerAdapter}.
 *
 * IMPORT_PATH: `"eridu-tech/di/lazy-container-adapter"`
 * @group Adapters
 */
export type LazyContainerAdapterSettings = {
    /**
     * Whether the dependency graph is checked for circular dependencies.
     *
     * @default true
     */
    checkCircularDeps?: boolean;
};

/**
 * A {@link IContainerAdapter} that creates each service when it is first
 * resolved, instead of creating every service up front.
 *
 * IMPORT_PATH: `"eridu-tech/di/lazy-container-adapter"`
 * @group Adapters
 */
export class LazyContainerAdapter implements IContainerAdapter {
    readonly #checkCircularDeps: boolean;

    constructor(settings: LazyContainerAdapterSettings = {}) {
        const { checkCircularDeps = true } = settings;
        this.#checkCircularDeps = checkCircularDeps;
    }

    resolve<TService>(token: DiToken<TService>): TService | null {
        throw new Error("Method not implemented.");
    }

    registerFactory<TService, TDeps extends Deps>(
        settings: RegisterFactoryAdapterSettings<TService, TDeps>,
    ): void {
        throw new Error("Method not implemented.");
    }

    deInit(): void {
        throw new Error("Method not implemented.");
    }
}
