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
} from "@/di/contracts/_shared.js";
import type {
    IAsyncDeinitizable,
    IAsyncInitizable,
    Invocable,
    Lazyable,
    OneOrMore,
    Promisable,
} from "@/utilities/_module-exports.js";

/**
 * Creates an optional variant of `token` that may resolve to `null`.
 *
 * @param token - The token to make optional.
 * @returns A new token whose service type includes `null`.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export function optionalDiToken<TService>(
    token: DiToken<TService>,
): DiToken<TService | null> {
    return {
        ...token,
        optional: true,
    };
}

/**
 * Creates a required token identified by `label`.
 *
 * @param label - Human-readable name used in error messages.
 * @returns A new token with `optional` set to `false`.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export function diToken<TService>(label: string): DiToken<TService> {
    return {
        label,
        optional: false,
    } as DiToken<TService>;
}

/**
 * Callback invoked with a service instance during the container lifecycle.
 *
 * @typeParam TService - The type of the service passed to the listener.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type ServiceListener<TService = unknown> = Invocable<
    [service: TService],
    Promisable<void>
>;

/**
 * Optional lifecycle listeners for a service registration.
 *
 * @typeParam TService - The type of the registered service.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type ServiceListeners<TService = unknown> = {
    /**
     * Called after the container is initialized.
     */
    onAfterInit?: OneOrMore<ServiceListener<TService>>;

    /**
     * Called before the container is deinitialized.
     */
    onBeforeDeInit?: OneOrMore<ServiceListener<TService>>;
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
export type RegisterFactorySettings<
    TService = unknown,
    TDeps extends Deps = Deps,
> = ServiceListeners<TService> & {
    /**
     * Tokens of the dependencies passed to the factory.
     */
    deps?: ToTokenDeps<TDeps>;

    /**
     * Creates the service instance.
     */
    factory: ServiceFactory<TService, TDeps>;
};

/**
 * Settings for registering a pre-constructed value.
 *
 * @typeParam TService - The type of the value.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type RegisterValueSettings<TService = unknown> =
    ServiceListeners<TService> & {
        /**
         * The value to register.
         */
        value: TService;
    };

/**
 * Registers services in a container.
 *
 * The container creates and returns the token for each registration, so a
 * service cannot be registered twice.
 *
 * Any method may throw {@link ValidationDiError} when validation fails.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IServiceRegister = {
    /**
     * Registers a factory-based service.
     *
     * @param settings - The registration settings.
     * @returns The token for the registered service.
     * @throws {LateRegistrationDiError} When called after the container is
     * initialized.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    registerFactory<TService, TDeps extends Deps = {}>(
        settings: RegisterFactorySettings<TService, TDeps>,
    ): DiToken<TService>;

    /**
     * Registers a pre-constructed value.
     *
     * @param settings - The registration settings.
     * @returns The token for the registered service.
     * @throws {LateRegistrationDiError} When called after the container is
     * initialized.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    registerValue<TService>(
        settings: RegisterValueSettings<TService>,
    ): DiToken<TService>;

    /**
     * Creates a token that resolves the same service as `service`.
     *
     * @param service - The token of a registered service.
     * @returns A new alias token.
     * @throws {LateRegistrationDiError} When called after the container is
     * initialized.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    alias<
        TRegisteredService,
        TServiceAlias extends TRegisteredService = TRegisteredService,
    >(
        service: DiToken<TRegisteredService>,
    ): DiToken<TServiceAlias>;
};

/**
 * Settings common to all override operations.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
type OverriderSettingsBase = {
    /**
     * Token of the service to override.
     */
    token: DiToken;
};

/**
 * Settings for replacing the factory of an existing registration.
 *
 * @typeParam TService - The type the factory produces.
 * @typeParam TDeps - The dependencies passed to the factory.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type OverrideFactorySettings<
    TService = unknown,
    TDeps extends Deps = Deps,
> = OverriderSettingsBase & RegisterFactorySettings<TService, TDeps>;

/**
 * Settings for replacing the value of an existing registration.
 *
 * @typeParam TService - The type of the value.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type OverrideValueSettings<TService = unknown> = OverriderSettingsBase &
    RegisterValueSettings<TService>;

/**
 * Replaces existing registrations, typically for tests.
 *
 * Any method may throw {@link ValidationDiError} when validation fails.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IServiceOverrider = {
    /**
     * Replaces the factory of an existing registration.
     *
     * @param settings - The override settings.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    overrideFactory<TService, TDeps extends Deps = {}>(
        settings: OverrideFactorySettings<TService, TDeps>,
    ): void;

    /**
     * Replaces the value of an existing registration.
     *
     * @param settings - The override settings.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    overrideValue<TService>(settings: OverrideValueSettings<TService>): void;
};

/**
 * Resolves services from a container.
 *
 * Any method may throw {@link ValidationDiError} when validation fails.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IServiceResolver = {
    /**
     * Returns the service for `token`, or `null` if it is not registered.
     *
     * @param token - The service token.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    resolve<TService>(token: DiToken<TService>): TService | null;

    /**
     * Returns the service for `token`, or the given default if it is not
     * registered. The default may be a value or a lazy factory.
     *
     * @param token - The service token.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    resolveOr<TService>(
        token: DiToken<TService>,
        defaultSerivce: Lazyable<TService>,
    ): TService;

    /**
     * Returns the service for `token`, throwing a
     * {@link ServiceNotFoundDiError} if it is not registered.
     *
     * @param token - The service token.
     * @throws {ServiceNotFoundDiError} When the service is not registered.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    resolveOrFail<TService>(token: DiToken<TService>): TService;

    /**
     * Returns whether a service is registered for `token`.
     *
     * @param token - The service token.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    has<TService>(token: DiToken<TService>): boolean;
};

/**
 * Callback invoked with resolved dependencies during the container lifecycle.
 *
 * @typeParam TDeps - The dependencies passed to the listener.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IContainerListener<TDeps extends Deps = Deps> = Invocable<
    [deps: TDeps],
    Promisable<void>
>;

/**
 * Registers container lifecycle listeners.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IContainerListeners = {
    /**
     * Registers a listener that runs after the container is initialized.
     */
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    onAfterInit(callback: IContainerListener<{}>): void;

    /**
     * Registers a listener that runs after initialization, receiving the
     * services resolved from `deps`.
     */
    onAfterInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps>,
        callback: IContainerListener<TDeps>,
    ): void;

    /**
     * Registers a listener that runs before the container is deinitialized.
     */
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    onBeforeDeInit(callback: IContainerListener<{}>): void;

    /**
     * Registers a listener that runs before de-initialization, receiving the
     * services resolved from `deps`.
     */
    onBeforeDeInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps>,
        callback: IContainerListener<TDeps>,
    ): void;
};

/**
 * The DI container: registration, resolution, overriding, and lifecycle.
 *
 * Everything registered in the container has a singleton lifetime.
 *
 * Any method may throw {@link ValidationDiError} when validation fails.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IContainer = IServiceResolver &
    IServiceRegister &
    IServiceOverrider &
    IContainerListeners &
    IAsyncInitizable &
    IAsyncDeinitizable;
