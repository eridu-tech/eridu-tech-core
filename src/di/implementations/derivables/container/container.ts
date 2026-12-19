/**
 * @module DI
 */

import {
    diToken,
    ForbiddenDepDiError,
    LateRegistrationDiError,
    ServiceNotFoundDiError,
} from "@/di/contracts/_module-exports.js";
import {
    callInvocable,
    isPromiseLike,
    resolveLazyable,
    resolveOneOrMore,
} from "@/utilities/_module-exports.js";

import type {
    Deps,
    DiToken,
    IContainer,
    IContainerListener,
    RegisterFactorySettings,
    RegisterValueSettings,
    ToTokenDeps,
    IContainerAdapter,
    OverrideFactorySettings,
    OverrideValueSettings,
    ServiceListener,
    IContainerListeners,
    ServiceFactory,
    AwaitedDeps,
    ServiceEnhancer,
    ProviderFactory,
} from "@/di/contracts/_module-exports.js";
import type {
    EmptyObj,
    Lazyable,
    OneOrMore,
} from "@/utilities/_module-exports.js";

/**
 * Settings for creating a {@link Container}.
 *
 * IMPORT_PATH: `"eridu-tech/di"`
 * @group Derivables
 */
export type ContainerSettings = {
    /**
     * The adapter that stores registrations and creates services.
     */
    adapter: IContainerAdapter;
};

/**
 * @internal
 */
type ContainerListenerEntry = {
    deps: ToTokenDeps;
    listener: IContainerListener;
};

/**
 * Adapter-based DI container.
 *
 * Registers services with fresh tokens, delegates storage and instantiation to
 * the configured adapter, and manages lifecycle listeners and forbidden
 * dependencies. `init()` and `deInit()` are idempotent.
 *
 * IMPORT_PATH: `"eridu-tech/di"`
 * @group Derivables
 */
export class Container implements IContainer {
    readonly #adapter: IContainerAdapter;
    readonly #onAfterInitListeners = new Set<ContainerListenerEntry>();
    readonly #onBeforeDeInitListeners = new Set<ContainerListenerEntry>();
    readonly #forbiddenTokens = new Set<DiToken>();

    #hasInitialized = false;

    #hasDeInitialized = false;

    constructor(settings: ContainerSettings) {
        const { adapter } = settings;
        this.#adapter = adapter;
    }

    #assertNoForbiddenDep(dep: DiToken): void {
        if (this.#forbiddenTokens.has(dep)) {
            throw ForbiddenDepDiError.create(dep);
        }
    }

    resolve<TService>(token: DiToken<TService>): TService | null {
        this.#assertNoForbiddenDep(token);
        return this.#adapter.resolve(token);
    }

    resolveOr<TService>(
        token: DiToken<TService>,
        defaultService: Lazyable<TService>,
    ): TService {
        const service = this.resolve(token);
        if (service === null) {
            return resolveLazyable(defaultService);
        }
        return service;
    }

    resolveOrFail<TService>(token: DiToken<TService>): TService {
        const service = this.resolve(token);
        if (service === null) {
            throw ServiceNotFoundDiError.create(token);
        }
        return service;
    }

    has<TService>(token: DiToken<TService>): boolean {
        return this.resolve(token) !== null;
    }

    async #getDeps<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps>,
    ): Promise<AwaitedDeps<TDeps>> {
        const depRec = deps as Partial<Record<string, DiToken>>;
        const pendingDeps = Object.entries(depRec)
            .filter((item): item is [string, DiToken] => {
                const [_key, token] = item;
                return token !== undefined;
            })
            .map(([key, token]) => {
                return [
                    key,
                    {
                        token,
                        value: this.resolve(token),
                    },
                ] as const;
            })
            .filter(([_key, { value, token }]) => {
                return !((token.optional ?? false) && value === null);
            })
            // Can be promise stored inside the container
            .map(async ([key, { value, token }]) => {
                if (value === null) {
                    throw ServiceNotFoundDiError.create(token);
                }
                if (isPromiseLike(value)) {
                    return [key, await value] as const;
                }
                return [key, value] as const;
            });

        return Object.fromEntries(
            await Promise.all(pendingDeps),
        ) as AwaitedDeps<TDeps>;
    }

    #hasAtLeastOneForbiddenDeps(deps: ToTokenDeps): boolean {
        for (const dep of Object.values(deps)) {
            if (this.#forbiddenTokens.has(dep)) {
                return true;
            }
        }
        return false;
    }

    async #callListeners(
        listeners: Set<ContainerListenerEntry>,
    ): Promise<void> {
        for (const { deps, listener } of listeners) {
            if (this.#hasAtLeastOneForbiddenDeps(deps)) {
                continue;
            }
            await callInvocable(listener, await this.#getDeps(deps));
        }
    }

    #onAfterInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps>,
        listeners: OneOrMore<IContainerListener<TDeps>>,
    ): void {
        for (const listener of resolveOneOrMore(listeners)) {
            this.#onAfterInitListeners.add({
                deps,
                listener: listener as IContainerListener,
            });
        }
    }

    onAfterInit(listeners: OneOrMore<IContainerListener<EmptyObj>>): void;
    onAfterInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps>,
        listeners: OneOrMore<IContainerListener<TDeps>>,
    ): void;
    onAfterInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps> | OneOrMore<IContainerListener<EmptyObj>>,
        listeners?: OneOrMore<IContainerListener<TDeps>>,
    ): void {
        if (this.#hasInitialized) {
            throw LateRegistrationDiError.create("onAfterInit");
        }

        if (listeners !== undefined) {
            this.#onAfterInit(deps as ToTokenDeps<TDeps>, listeners);
            return;
        }
        this.#onAfterInit({}, deps as OneOrMore<IContainerListener<EmptyObj>>);
    }

    #onBeforeDeInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps>,
        listeners: OneOrMore<IContainerListener<TDeps>>,
    ): void {
        for (const listener of resolveOneOrMore(listeners)) {
            this.#onBeforeDeInitListeners.add({
                deps,
                listener: listener as IContainerListener,
            });
        }
    }

    onBeforeDeInit(listeners: OneOrMore<IContainerListener<EmptyObj>>): void;
    onBeforeDeInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps>,
        listeners: OneOrMore<IContainerListener<TDeps>>,
    ): void;
    onBeforeDeInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps> | OneOrMore<IContainerListener<EmptyObj>>,
        listeners?: OneOrMore<IContainerListener<TDeps>>,
    ): void {
        if (this.#hasInitialized) {
            throw LateRegistrationDiError.create("onBeforeDeInit");
        }

        if (listeners !== undefined) {
            this.#onBeforeDeInit(deps as ToTokenDeps<TDeps>, listeners);
            return;
        }
        this.#onBeforeDeInit(
            {},
            deps as OneOrMore<IContainerListener<EmptyObj>>,
        );
    }

    #registerServiceListener<TService>(
        type: keyof IContainerListeners,
        token: DiToken<TService>,
        listeners: OneOrMore<ServiceListener<TService>> | undefined,
    ): void {
        if (listeners == undefined) {
            return;
        }

        for (const listener of resolveOneOrMore(listeners)) {
            this[type]({ service: token }, ({ service }) => {
                return callInvocable(listener, service);
            });
        }
    }

    #assertNoForbiddenDeps(deps: ToTokenDeps): void {
        for (const dep of Object.values(deps)) {
            this.#assertNoForbiddenDep(dep);
        }
    }

    #wrapFactory<TService, TDeps extends Deps>(
        factory: ServiceFactory<TService, TDeps>,
        inputDeps: ToTokenDeps<TDeps>,
        serviceEnhancer: ServiceEnhancer<TService>,
    ): ServiceFactory<TService, TDeps> {
        return (deps) => {
            this.#assertNoForbiddenDeps(inputDeps);
            return serviceEnhancer(callInvocable(factory, deps));
        };
    }

    registerFactory<TService, TDeps extends Deps = EmptyObj>(
        settings: RegisterFactorySettings<TService, TDeps>,
    ): DiToken<TService> {
        const {
            label,
            factory,
            onAfterInit,
            onBeforeDeInit,
            deps = {} as ToTokenDeps<TDeps>,
            enhance = (service) => service,
        } = settings;
        const token = diToken<TService>(label);
        this.#adapter.registerFactory<TService, TDeps>({
            token,
            factory: this.#wrapFactory(factory, deps, enhance),
            deps,
        });

        this.#registerServiceListener("onAfterInit", token, onAfterInit);

        this.#registerServiceListener("onBeforeDeInit", token, onBeforeDeInit);

        return token;
    }

    registerValue<TService>(
        settings: RegisterValueSettings<TService>,
    ): DiToken<TService> {
        const { label, value, onAfterInit, onBeforeDeInit } = settings;
        return this.registerFactory({
            label,
            factory: () => value,
            onAfterInit,
            onBeforeDeInit,
        });
    }

    registerProvider<TExportDeps extends Deps>(
        provider: ProviderFactory<TExportDeps>,
    ): ToTokenDeps<TExportDeps> {
        return callInvocable(provider, this);
    }

    alias<TService, TAliasService extends TService = TService>(
        label: string,
        service: DiToken<TService>,
    ): DiToken<TAliasService> {
        return this.registerFactory({
            label,
            deps: {
                service,
            },
            factory: (deps) => {
                return deps.service;
            },
        }) as DiToken<TAliasService>;
    }

    forbid<TServices>(tokens: OneOrMore<DiToken<TServices>>): void {
        for (const token of resolveOneOrMore(tokens)) {
            this.#forbiddenTokens.add(token);
        }
    }

    overrideFactory<TService, TDeps extends Deps = EmptyObj>(
        settings: OverrideFactorySettings<TService, TDeps>,
    ): void {
        const {
            token,
            factory,
            onAfterInit,
            onBeforeDeInit,
            deps = {} as ToTokenDeps<TDeps>,
            enhance = (service) => service,
        } = settings;
        this.#adapter.registerFactory<TService, TDeps>({
            token,
            factory: this.#wrapFactory(factory, deps, enhance),
            deps,
        });

        this.#registerServiceListener("onAfterInit", token, onAfterInit);

        this.#registerServiceListener("onBeforeDeInit", token, onBeforeDeInit);
    }

    overrideValue<TService>(settings: OverrideValueSettings<TService>): void {
        const { token, onAfterInit, onBeforeDeInit, value } = settings;
        this.overrideFactory({
            token,
            factory: () => value,
            onAfterInit,
            onBeforeDeInit,
        });
    }

    fork(): IContainer {
        if (this.#hasInitialized) {
            throw LateRegistrationDiError.create("fork");
        }

        const forked = new Container({
            adapter: this.#adapter.fork(),
        });
        for (const entry of this.#onAfterInitListeners) {
            forked.#onAfterInitListeners.add(entry);
        }
        for (const entry of this.#onBeforeDeInitListeners) {
            forked.#onBeforeDeInitListeners.add(entry);
        }
        for (const token of this.#forbiddenTokens) {
            forked.#forbiddenTokens.add(token);
        }
        return forked;
    }

    async init(): Promise<void> {
        if (this.#hasInitialized) {
            return;
        }
        this.#hasInitialized = true;

        this.#adapter.init?.();

        await this.#callListeners(this.#onAfterInitListeners);
        this.#onAfterInitListeners.clear();
    }

    async deInit(): Promise<void> {
        if (!this.#hasInitialized) {
            return;
        }

        if (this.#hasDeInitialized) {
            return;
        }
        this.#hasDeInitialized = true;

        await this.#callListeners(this.#onBeforeDeInitListeners);

        this.#adapter.deInit();
        this.#onBeforeDeInitListeners.clear();
    }
}
