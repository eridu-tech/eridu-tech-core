/**
 * @module DI
 */

// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { ValidationDiError } from "@/di/contracts/container.errors.js";
import {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    use,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    withPlugin,
} from "@/middleware/implementations/_module-exports.js";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
import type { LateRegistrationDiError } from "@/di/contracts/container.errors.js";
import type {
    EmptyObj,
    IAsyncDeinitizable,
    IAsyncInitizable,
    IInvocableObject,
    Invocable,
    InvocableFn,
    Lazyable,
    OneOrMore,
    Promisable,
} from "@/utilities/_module-exports.js";

/**
 * Identifies a service in the container.
 *
 * Tokens are required by default; use {@link optionalDiToken} for an optional
 * token.
 *
 * @typeParam TService - The type of the service the token resolves to.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type DiToken<TService = unknown> = {
    /**
     * The unique symbol that identifies the token.
     */
    readonly contextKey: symbol;

    /**
     * Phantom type used only for inference; never set at runtime.
     */
    readonly _type?: TService;

    /**
     * Whether the token may resolve to `null`.
     *
     * Set to `true` by {@link optionalDiToken}.
     */
    readonly optional?: boolean;
};

/**
 * A record of dependency names mapped to their resolved service types.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type Deps = Partial<Record<string, unknown>>;

/**
 * Function-form service factory.
 *
 * Builds the service from its resolved dependencies.
 *
 * @typeParam TService - The type the factory produces.
 * @typeParam TDeps - The dependencies passed to the factory.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type ServiceFactoryFn<
    TService = unknown,
    TDeps extends Deps = Deps,
> = InvocableFn<[deps: TDeps], TService>;

/**
 * Object-form service factory with an `invoke` method.
 *
 * Use it when the factory carries state, configuration or dependencies.
 *
 * @typeParam TService - The type the factory produces.
 * @typeParam TDeps - The dependencies passed to the factory.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IServiceFactoryObject<
    TService = unknown,
    TDeps extends Deps = Deps,
> = IInvocableObject<[deps: TDeps], TService>;

/**
 * A service factory: a function ({@link ServiceFactoryFn}) or an object
 * ({@link IServiceFactoryObject}).
 *
 * Creates a service instance from its resolved dependencies.
 *
 * @typeParam TService - The type the factory produces.
 * @typeParam TDeps - The dependencies passed to the factory.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type ServiceFactory<TService = unknown, TDeps extends Deps = Deps> =
    ServiceFactoryFn<TService, TDeps> | IServiceFactoryObject<TService, TDeps>;

/**
 * Maps a dependency record to the tokens used to resolve each dependency.
 *
 * @typeParam TDeps - The dependency record.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type ToTokenDeps<TDeps extends Deps = Deps> = {
    [K in keyof TDeps]: DiToken<TDeps[K]>;
};

/**
 * Creates an optional variant of `token` that may resolve to `null`.
 *
 * @typeParam TService - The type of the service the token resolves to.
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
 * @typeParam TService - The type of the service the token resolves to.
 * @param label - Human-readable name used in error messages.
 * @returns A new token with `optional` set to `false`.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export function diToken<TService>(label: string): DiToken<TService> {
    return {
        contextKey: Symbol(label),
        optional: false,
    };
}

/**
 * Callback invoked with the resolved service instance during the container
 * lifecycle.
 *
 * `TService` is awaited, so async services are unwrapped before the call.
 *
 * @typeParam TService - The type of the service passed to the listener.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type ServiceListener<TService = unknown> = Invocable<
    [service: Awaited<TService>],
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
 * Identifies a service by a human-readable label.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type ServiceLabel = {
    /**
     * Human-readable name for the service, used in error messages.
     */
    label: string;
};

/**
 * Transforms a service before it is stored.
 *
 * Receives the service instance and returns the value to keep, so it can
 * decorate or wrap the service, for example with `withPlugin` or `use`.
 *
 * @typeParam TService - The type of the service being enhanced.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type ServiceEnhancer<TService = unknown> = InvocableFn<
    [service: TService],
    TService
>;

/**
 * Adds an optional `enhance` setting to a registration's settings.
 *
 * Combine it with a provider's settings type, for example
 * `MongodbProvider & EnhancerSetting<MongodbAdapter>`.
 *
 * @typeParam TService - The type of the service being enhanced.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type EnhancerSetting<TService = unknown> = {
    /**
     * Optionally transforms the service before it is stored, for example to
     * wrap it with plugins or middleware.
     */
    enhance?: ServiceEnhancer<TService>;
};

/**
 * The factory part of a registration: the dependency tokens and the factory
 * that builds the service.
 *
 * @typeParam TService - The type the factory produces.
 * @typeParam TDeps - The dependencies passed to the factory.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type RegisterFactorySettingsBase<
    TService = unknown,
    TDeps extends Deps = Deps,
> = {
    /**
     * Tokens of the dependencies passed to the factory.
     */
    deps?: ToTokenDeps<TDeps>;

    /**
     * Creates the service instance.
     */
    factory: ServiceFactory<TService, TDeps>;

    /**
     * Optionally transforms the value before it is stored, for example to wrap it.
     *
     * Use {@link withPlugin | `withPlugin`} to apply plugins to the value, or
     * {@link use | `use`} to wrap a single function with middleware.
     */
    enhance?: ServiceEnhancer<TService>;
};

/**
 * Settings for registering a service built by a factory.
 *
 * Combines the service label, optional lifecycle listeners, and the factory
 * settings.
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
> = ServiceLabel &
    ServiceListeners<TService> &
    RegisterFactorySettingsBase<TService, TDeps>;

/**
 * The value part of a registration: the pre-constructed service.
 *
 * @typeParam TService - The type of the registered value.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type RegisterValueSettingsBase<TService = unknown> = {
    /**
     * The value to register.
     */
    value: TService;

    /**
     * Optionally transforms the value before it is stored, for example to wrap it.
     *
     * Use {@link withPlugin | `withPlugin`} to apply plugins to the value, or
     * {@link use | `use`} to wrap a single function with middleware.
     */
    enhance?: ServiceEnhancer<TService>;
};

/**
 * Settings for registering a pre-constructed value.
 *
 * Combines the service label, optional lifecycle listeners, and the value.
 *
 * @typeParam TService - The type of the value.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type RegisterValueSettings<TService = unknown> = ServiceLabel &
    ServiceListeners<TService> &
    RegisterValueSettingsBase<TService>;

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
     * @typeParam TService - The type the factory produces.
     * @typeParam TDeps - The dependencies passed to the factory.
     * @param settings - The registration settings.
     * @returns The token for the registered service.
     * @throws {LateRegistrationDiError} When called after the container is
     * initialized.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    registerFactory<TService, TDeps extends Deps = EmptyObj>(
        settings: RegisterFactorySettings<TService, TDeps>,
    ): DiToken<TService>;

    /**
     * Registers a pre-constructed value.
     *
     * @typeParam TService - The type of the value.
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
     * Creates an alias token: a new token with `label` that resolves the same
     * service instance as `service`.
     *
     * @typeParam TService - The type of the aliased service.
     * @typeParam TAliasService - The type exposed through the alias token; it
     * must extend `TService`.
     * @param label - Human-readable name for the alias, used in error
     * messages.
     * @param service - The token of a registered service.
     * @returns The new alias token.
     * @throws {LateRegistrationDiError} When called after the container is
     * initialized.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    alias<TService, TAliasService extends TService = TService>(
        label: string,
        service: DiToken<TService>,
    ): DiToken<TAliasService>;
};

/**
 * Registration API handed to a service provider factory.
 *
 * Combines service registration with nested provider registration, so a
 * provider can register services and further providers.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type ProviderFactoryRegister = IServiceRegister &
    IProviderRegister &
    IContainerListeners;

/**
 * Function-form service provider factory.
 *
 * Receives the registration API and returns the tokens of the services it
 * registered, so they can be used as dependencies.
 *
 * @typeParam TOutputDeps - The dependency record the factory exposes.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type ProviderFactoryFn<TOutputDeps extends Deps = Deps> = InvocableFn<
    [register: ProviderFactoryRegister],
    ToTokenDeps<TOutputDeps>
>;

/**
 * Object-form service provider factory with an `invoke` method.
 *
 * Use it when the provider carries state, configuration or dependencies.
 *
 * @typeParam TOutputDeps - The dependency record the factory exposes.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IProviderFactoryObject<TOutputDeps extends Deps = Deps> =
    IInvocableObject<
        [register: ProviderFactoryRegister],
        ToTokenDeps<TOutputDeps>
    >;

/**
 * A service provider factory: a function ({@link ProviderFactoryFn})
 * or an object ({@link IProviderFactoryObject}).
 *
 * @typeParam TOutputDeps - The dependency record the factory exposes.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type ProviderFactory<TOutputDeps extends Deps = Deps> =
    ProviderFactoryFn<TOutputDeps> | IProviderFactoryObject<TOutputDeps>;

/**
 * Types a {@link ProviderFactory} and returns it unchanged.
 *
 * The exported dependency record is inferred from the returned token record,
 * so inline function and object providers keep their value types when passed
 * to {@link IProviderRegister.registerProvider}.
 *
 * @typeParam TOutputDeps - The dependency record the factory exposes.
 * @param factory - The provider factory implementation.
 * @returns The same provider factory.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export function defineProviderFactory<TOutputDeps extends Deps = Deps>(
    factory: ProviderFactory<TOutputDeps>,
): ProviderFactory<TOutputDeps> {
    return factory;
}

/**
 * Registers services through provider factories.
 *
 * A provider receives {@link ProviderFactoryRegister}, registers its
 * own services, and returns their tokens so they can be used as dependencies
 * elsewhere.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IProviderRegister = {
    /**
     * Registers the services of `provider` and returns their tokens.
     *
     * @typeParam TOutputDeps - The dependency record the provider exposes.
     * @param provider - The provider factory to run.
     * @returns The tokens of the services the provider registered.
     *
     * @throws {LateRegistrationDiError} When called after the container is
     * initialized.
     */
    registerProvider<TOutputDeps extends Deps>(
        provider: ProviderFactory<TOutputDeps>,
    ): ToTokenDeps<TOutputDeps>;
};

/**
 * Settings common to all override operations.
 *
 * @typeParam TService - The type of the overridden service.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type OverrideSettingsBase<TService = unknown> = {
    /**
     * Token of the service to override.
     */
    token: DiToken<TService>;
};

/**
 * Settings for replacing the factory of an existing registration.
 *
 * Combines the token of the target registration, optional lifecycle
 * listeners, and the new factory settings.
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
> = OverrideSettingsBase<TService> &
    ServiceListeners<TService> &
    RegisterFactorySettingsBase<TService, TDeps>;

/**
 * Settings for replacing the value of an existing registration.
 *
 * Combines the token of the target registration, optional lifecycle
 * listeners, and the new value.
 *
 * @typeParam TService - The type of the value.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type OverrideValueSettings<TService = unknown> =
    OverrideSettingsBase<TService> &
        ServiceListeners<TService> &
        RegisterValueSettingsBase<TService>;

/**
 * Overrides existing registrations and forbids tokens, for tests.
 *
 * This is test tooling: use it in test code only, never in production.
 *
 * Any method may throw {@link ValidationDiError} when validation fails.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IServiceOverrider = {
    /**
     * Marks the given tokens as forbidden: creating a service that depends
     * on one of them throws {@link ForbiddenDepDiError}.
     *
     * @typeParam TServices - The type of the forbidden services.
     * @param tokens - The tokens to forbid.
     */
    forbid<TServices>(tokens: OneOrMore<DiToken<TServices>>): void;

    /**
     * Replaces the factory of an existing registration.
     *
     * @typeParam TService - The type the factory produces.
     * @typeParam TDeps - The dependencies passed to the factory.
     * @param settings - The override settings.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    overrideFactory<TService, TDeps extends Deps = EmptyObj>(
        settings: OverrideFactorySettings<TService, TDeps>,
    ): void;

    /**
     * Replaces the value of an existing registration.
     *
     * @typeParam TService - The type of the value.
     * @param settings - The override settings.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    overrideValue<TService>(settings: OverrideValueSettings<TService>): void;
};

/**
 * Creates isolated child containers.
 *
 * The child inherits the parent's registrations and state at the moment of
 * forking; afterward, the two containers are fully isolated.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IContainerFork = {
    /**
     * Creates an isolated child container that inherits the registrations and
     * overrides of this container.
     *
     * @returns The forked child container.
     * @throws {LateRegistrationDiError} When called after the container is
     * initialized.
     */
    fork(): IContainer;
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
     * @typeParam TService - The type of the service.
     * @param token - The service token.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    resolve<TService>(token: DiToken<TService>): TService | null;

    /**
     * Returns the service for `token`, or `defaultService` if it is not
     * registered. The default may be a value or a lazy factory.
     *
     * @typeParam TService - The type of the service.
     * @param token - The service token.
     * @param defaultService - The value or lazy factory used as the fallback.
     * @returns The registered service, or the resolved default.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    resolveOr<TService>(
        token: DiToken<TService>,
        defaultService: Lazyable<TService>,
    ): TService;

    /**
     * Returns the service for `token`, throwing a
     * {@link ServiceNotFoundDiError} if it is not registered.
     *
     * @typeParam TService - The type of the service.
     * @param token - The service token.
     * @throws {ServiceNotFoundDiError} When the service is not registered.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    resolveOrFail<TService>(token: DiToken<TService>): TService;

    /**
     * Returns whether a service is registered for `token`.
     *
     * @typeParam TService - The type of the service.
     * @param token - The service token.
     * @throws {ValidationDiError} When a validation error occurs; each
     * implementation decides what it validates.
     */
    has<TService>(token: DiToken<TService>): boolean;
};

/**
 * The resolved dependencies of a container listener: each dependency value is
 * awaited, so async dependencies are unwrapped to their result type.
 *
 * @typeParam TDeps - The dependency record to resolve.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type AwaitedDeps<TDeps extends Deps = Deps> = {
    [K in keyof TDeps]: Awaited<TDeps[K]>;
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
    [deps: AwaitedDeps<TDeps>],
    Promisable<void>
>;

/**
 * Registers container lifecycle listeners.
 *
 * Registering a listener after the container has been initialized throws
 * {@link LateRegistrationDiError}.
 *
 * IMPORT_PATH: `"eridu-tech/di/contracts"`
 * @group Contracts
 */
export type IContainerListeners = {
    /**
     * Registers listeners that run after the container is initialized.
     *
     * @throws {LateRegistrationDiError} When called after the container is
     * initialized.
     */
    onAfterInit(listeners: OneOrMore<IContainerListener<EmptyObj>>): void;

    /**
     * Registers listeners that run after initialization, receiving the
     * services resolved from `deps`.
     *
     * @typeParam TDeps - The dependency record resolved for the listener.
     * @throws {LateRegistrationDiError} When called after the container is
     * initialized.
     */
    onAfterInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps>,
        listeners: OneOrMore<IContainerListener<TDeps>>,
    ): void;

    /**
     * Registers listeners that run before the container is deinitialized.
     *
     * @throws {LateRegistrationDiError} When called after the container is
     * initialized.
     */
    onBeforeDeInit(listeners: OneOrMore<IContainerListener<EmptyObj>>): void;

    /**
     * Registers listeners that run before de-initialization, receiving the
     * services resolved from `deps`.
     *
     * @typeParam TDeps - The dependency record resolved for the listener.
     * @throws {LateRegistrationDiError} When called after the container is
     * initialized.
     */
    onBeforeDeInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps>,
        listeners: OneOrMore<IContainerListener<TDeps>>,
    ): void;
};

/**
 * The DI container: registration (services and providers), resolution,
 * overriding, and lifecycle.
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
    IProviderRegister &
    IServiceOverrider &
    IContainerListeners &
    IContainerFork &
    IAsyncInitizable &
    IAsyncDeinitizable;
