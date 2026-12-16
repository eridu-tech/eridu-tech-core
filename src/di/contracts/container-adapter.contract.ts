/**
 * @module DI
 */

// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { ValidationDiError } from "@/di/contracts/container.errors.js";

import type {
    Deps,
    DiToken,
    ServiceFactory,
    ToTokenDeps,
} from "@/di/contracts/container.contract.js";
import type {
    IDeinitizable,
    IInitizable,
} from "@/utilities/_module-exports.js";

/**
 * Resolves services from the container.
 *
 * Any method may throw {@link ValidationDiError} when validation fails.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IServiceResolverAdapter = {
    /**
     * Returns the service for `token`, or `null` when it is not registered.
     *
     * @param token - The service token.
     * @throws {ValidationDiError} When a validation error occurs; each adapter
     * implementation decides what it validates.
     */
    resolve<TService>(token: DiToken<TService>): TService | null;
};

/**
 * Settings for registering a service built by a factory.
 *
 * @typeParam TService - The type the factory produces.
 * @typeParam TDeps - The dependencies passed to the factory.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type RegisterFactoryAdapterSettings<
    TService = unknown,
    TDeps extends Deps = Deps,
> = {
    /**
     * The service token.
     */
    token: DiToken<TService>;

    /**
     * Tokens of the dependencies passed to the factory.
     */
    deps: ToTokenDeps<TDeps>;

    /**
     * Creates the service instance from its resolved dependencies.
     */
    factory: ServiceFactory<TService, TDeps>;
};

/**
 * Registers services in the container.
 *
 * Any method may throw {@link ValidationDiError} when validation fails.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IServiceRegisterAdapter = {
    /**
     * Registers the service created by `settings.factory` under
     * `settings.token`. An existing registration for the same token is
     * overridden.
     *
     * @param settings - The registration settings.
     * @throws {ValidationDiError} When a validation error occurs; each adapter
     * implementation decides what it validates.
     */
    registerFactory<TService, TDeps extends Deps>(
        settings: RegisterFactoryAdapterSettings<TService, TDeps>,
    ): void;
};

/**
 * Creates isolated copies of a container adapter.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IContainerAdapterFork = {
    /**
     * Creates an isolated copy of this adapter with its current registrations
     * and built services.
     *
     * @returns The forked adapter.
     */
    fork(): IContainerAdapter;
};

/**
 * The container adapter: service registration, resolution, and lifecycle.
 *
 * `init` is optional; `deInit` is always available.
 *
 * Any method may throw {@link ValidationDiError} when validation fails.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IContainerAdapter = IServiceResolverAdapter &
    IServiceRegisterAdapter &
    IContainerAdapterFork &
    Partial<IInitizable> &
    IDeinitizable;
