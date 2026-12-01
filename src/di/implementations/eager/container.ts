/**
 * @module DI
 */
import {
    genericToken,
    CanNotRegisterServiceDiError,
    LIFETIME,
} from "@/di/contracts/_module-exports.js";
import {
    InvalidMethodCallDiError,
    CanNotResolveServiceDiError,
} from "@/di/contracts/container.errors.js";
import { INTERNAL_LIFETIME } from "@/di/implementations/eager/_shared.js";
import { eagerInitialization } from "@/di/implementations/eager/graph-algorithms.js";
import { GraphManager } from "@/di/implementations/eager/graph-manager.js";
import {
    REGISTER_ELEMENT_TYPE,
    RegistryManager,
} from "@/di/implementations/eager/registry-manager.js";
import {
    createFunctionCache,
    isOptionalToken,
    tokenToString,
} from "@/di/implementations/eager/utils.js";
import {
    callInvocable,
    isInvocable,
    UnexpectedError,
} from "@/utilities/_module-exports.js";

import type {
    DiToken,
    FactoryRegistration,
    IContainer,
    IDynamicServiceRegister,
    RunSettings,
    ValueRegistration,
    DepRecord,
    EmptyRecord,
    AliasRegistration,
    IServiceResolver,
    Lifetime,
    ServiceHooks,
    FactoryRegistrationBase,
    DepsTokens,
    ContainerListener,
    EmptyListener,
} from "@/di/contracts/_module-exports.js";
import type { CanNotResolveServiceDiErrorCreateData } from "@/di/contracts/container.errors.js";
import type { Node } from "@/di/implementations/eager/_shared.js";
import type { IExecutionContext } from "@/execution-context/contracts/_module-exports.js";
import type { InvocableFn, Promisable } from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/di"`
 * @group Implementations
 */
export type ContainerSettings = {
    /**
     * The execution context used by the container to track and propagate
     * per-scope state (such as the current run-scope depth and the dynamic
     * registration status) across asynchronous boundaries.
     */
    executionContext: IExecutionContext;
};

/**
 * @internal
 */
type TState = (typeof Container.STATE)[keyof typeof Container.STATE];

/**
 * @internal
 */
type DiHook = InvocableFn<[resolver: IServiceResolver], Promisable<void>>;

/**
 * IMPORT_PATH: `"eridu-tech/di"`
 * @group Implementations
 */
export class Container implements IContainer {
    static readonly STATE = {
        ACTIVE: Symbol("Container is active."),
        UNINITIALIZED: Symbol("Container is uninitialized."),
        TERMINATED: Symbol("Container is terminated."),
    } as const;
    readonly #SCOPE_DEPTH_COUNT_KEY = genericToken<number>(
        "The depth level associated with current scope",
    );

    readonly #INSIDE_DYNAMIC_SERVICE_PROVIDER_STATUS_KEY =
        genericToken<boolean>(
            "Boolean indicator if container is inside DynamicServiceProvider",
        );
    #graphManager: GraphManager;
    readonly #afterInitHandlers: Array<DiHook> = [];
    readonly #afterDeInitHandlers: Array<EmptyListener> = [];
    readonly #beforeDeInitHandlers: Array<DiHook> = [];
    readonly #beforeInitHandlers: Array<EmptyListener> = [];
    readonly #registryManager: RegistryManager;
    #currentState: TState = Container.STATE.UNINITIALIZED;

    readonly #settings: ContainerSettings;

    constructor(settings: ContainerSettings) {
        this.#settings = settings;
        this.#registryManager = RegistryManager.withExecutionContext(
            this.#settings.executionContext,
        );
        this.#graphManager = new GraphManager({
            maxCyclesInError: 10,
            maxInvalidEdgeInError: 100,
            maxUndeclaredDependenciesInError: 100,
        });
    }

    #throwIfContainerAlreadyInitialized(methodName: string) {
        if (this.#currentState !== Container.STATE.UNINITIALIZED) {
            throw InvalidMethodCallDiError.create({
                methodName,
                flag: InvalidMethodCallDiError.FLAG.ALREADY_INITIALIZED,
            });
        }
    }

    #throwIfContainerNotActive(methodName: string) {
        if (this.#currentState !== Container.STATE.ACTIVE) {
            throw InvalidMethodCallDiError.create({
                methodName,
                flag: InvalidMethodCallDiError.FLAG.NOT_ACTIVE,
            });
        }
    }

    #throwIfTokenAlreadyRegistered(token: DiToken) {
        if (this.#graphManager.hasNodeProperty(token)) {
            throw CanNotRegisterServiceDiError.create({
                flag: CanNotRegisterServiceDiError.FLAG.ALREADY_REGISTERED,
                token,
            });
        }
    }

    #throwIfInsideRunScope(methodName: string) {
        if (this.#isInsideRunScope()) {
            throw InvalidMethodCallDiError.create({
                methodName,
                flag: InvalidMethodCallDiError.FLAG.INSIDE_RUN,
            });
        }
    }

    #throwIfInsideDynamicServiceProvider(methodName: string) {
        if (this.#isInsideDynamicServiceProvider()) {
            throw InvalidMethodCallDiError.create({
                methodName,
                flag: InvalidMethodCallDiError.FLAG.INSIDE_DYNAMIC_REGISTRATION,
            });
        }
    }

    #transformArrayDepToRecordDep<T>(
        entries: Array<{ key: string | number; value: T }>,
    ): Partial<Record<string, T>> {
        return Object.fromEntries(
            entries.map(({ key, value }) => [key, value]),
        );
    }

    #incOrInitScopeDepthCounter(): void {
        this.#settings.executionContext.putIncrement(
            this.#SCOPE_DEPTH_COUNT_KEY,
        );
    }

    #isInsideRunScope(): boolean {
        return (
            this.#settings.executionContext.get(this.#SCOPE_DEPTH_COUNT_KEY) !==
            null
        );
    }

    #isInsideDynamicServiceProvider(): boolean {
        return (
            this.#settings.executionContext.get(
                this.#INSIDE_DYNAMIC_SERVICE_PROVIDER_STATUS_KEY,
            ) ?? false
        );
    }

    #setInsideDynamicServiceProviderStatusTo(status: boolean): void {
        this.#settings.executionContext.put(
            this.#INSIDE_DYNAMIC_SERVICE_PROVIDER_STATUS_KEY,
            status,
        );
    }

    #isOutsideRunScope(): boolean {
        return !this.#isInsideRunScope();
    }

    async #initSingletonsValues(): Promise<void> {
        const singletons = this.#graphManager
            .declaredNodes()
            .filter((node) => this.#graphManager.isSingleton(node));

        const getSingletonNeighbors = (node: Node) =>
            this.#graphManager
                .dependencyOf(node)
                .filter(() => this.#graphManager.isSingleton(node));

        const getSingletonPredecessor = (nodeId: Node) =>
            this.#graphManager
                .getPredecessorsOf(nodeId)
                .filter((node) => this.#graphManager.isSingleton(node));

        await eagerInitialization<Node>({
            getSuccessors: getSingletonNeighbors,
            getPredecessors: getSingletonPredecessor,
            initNode: async (nodeId) => {
                const factoryArrayArgs = this.#graphManager
                    .dependencyOf(nodeId)
                    .map((dep) => ({
                        key: this.#graphManager.getArgKey([nodeId, dep]),
                        value: this.#registryManager.getAsValueOrThrow({
                            token: dep,
                            type: this.#graphManager.getLifespan(dep),
                        }),
                    }));

                const factoryArgs =
                    this.#transformArrayDepToRecordDep(factoryArrayArgs);

                const serviceFactory =
                    this.#graphManager.getSingletonNodeOrThrow(nodeId).service;

                const value = await callInvocable(
                    serviceFactory,
                    factoryArgs,
                    this.#settings.executionContext,
                );

                this.#registryManager.save({
                    type: INTERNAL_LIFETIME.SINGLETON,
                    token: nodeId,
                    value: {
                        value,
                        type: REGISTER_ELEMENT_TYPE.DIRECT,
                    },
                });
            },
            nodeIds: singletons,
        });
    }

    async #initTransientFactories(): Promise<void> {
        const transients = this.#graphManager
            .declaredNodes()
            .filter((node) => this.#graphManager.isTransient(node));

        const getTransientNeighbors = (node: Node) =>
            this.#graphManager.dependencyOf(node).filter((dep) => {
                return this.#graphManager.isTransient(dep);
            });

        const getTransientPredecessors = (nodeId: Node) =>
            this.#graphManager
                .getPredecessorsOf(nodeId)
                .filter((node) => this.#graphManager.isTransient(node));

        const reuse = createFunctionCache();

        await eagerInitialization<Node>({
            getSuccessors: getTransientNeighbors,
            getPredecessors: getTransientPredecessors,
            initNode: (nodeId) => {
                const factoryArrayArgs: Array<{
                    key: string | number;
                    value: () => unknown;
                }> = this.#graphManager.dependencyOf(nodeId).map((dep) => {
                    if (
                        this.#graphManager.isSingleton(dep) ||
                        this.#graphManager.isScoped(dep)
                    ) {
                        const getValueLazy = () =>
                            this.#registryManager.getAsValueOrThrow({
                                token: dep,
                                type: this.#graphManager.getLifespan(dep),
                            });

                        const cachedFunction = reuse({
                            func: getValueLazy,
                            nodeId: dep,
                        });

                        return {
                            key: this.#graphManager.getArgKey([nodeId, dep]),
                            value: cachedFunction,
                        };
                    } else if (this.#graphManager.isTransient(dep)) {
                        const valueAsFunc =
                            this.#registryManager.getAsFunctionOrThrow({
                                token: dep,
                                type: this.#graphManager.getLifespan(dep),
                            });
                        return {
                            key: this.#graphManager.getArgKey([nodeId, dep]),
                            value: valueAsFunc,
                        };
                    }

                    throw UnexpectedError.create(
                        `Dependency "${tokenToString(dep)}" of transient node "${tokenToString(nodeId)}" is neither singleton, scoped, nor transient.`,
                        {
                            token: dep,
                        },
                    );
                });

                const serviceFactory =
                    this.#graphManager.getTransientNodeOrThrow(nodeId).service;

                const zeroArgsServiceFactory = () => {
                    const resolvedInputs = factoryArrayArgs.map((entry) => ({
                        key: entry.key,
                        value: entry.value(),
                    }));

                    const resolvedFactoryArgs =
                        this.#transformArrayDepToRecordDep(resolvedInputs);

                    return callInvocable(
                        serviceFactory,
                        resolvedFactoryArgs,
                        this.#settings.executionContext,
                    );
                };

                this.#registryManager.save({
                    type: INTERNAL_LIFETIME.TRANSIENT,
                    token: nodeId,
                    value: {
                        value: zeroArgsServiceFactory,
                        type: REGISTER_ELEMENT_TYPE.FUNC,
                    },
                });
            },
            nodeIds: transients,
        });
    }

    async #initScopedValues(): Promise<void> {
        const scoped = this.#graphManager
            .declaredNodes()
            .filter((node) => this.#graphManager.isScoped(node));

        const getScopedNeighbors = (nodeId: Node) =>
            this.#graphManager
                .dependencyOf(nodeId)
                .filter((node) => this.#graphManager.isScoped(node));

        const getScopedPredecessor = (nodeId: Node) =>
            this.#graphManager
                .getPredecessorsOf(nodeId)
                .filter((node) => this.#graphManager.isScoped(node));

        await eagerInitialization<Node>({
            getSuccessors: getScopedNeighbors,
            getPredecessors: getScopedPredecessor,
            initNode: async (nodeId) => {
                const factoryArrayArgs = this.#graphManager
                    .dependencyOf(nodeId)
                    .map((dep) => ({
                        key: this.#graphManager.getArgKey([nodeId, dep]),
                        value: this.#registryManager.getAsValueOrThrow({
                            token: dep,
                            type: this.#graphManager.getLifespan(dep),
                        }),
                    }));

                const factoryArgs =
                    this.#transformArrayDepToRecordDep(factoryArrayArgs);

                const serviceFactory =
                    this.#graphManager.getScopedNodeOrThrow(nodeId).service;

                const value = await callInvocable(
                    serviceFactory,
                    factoryArgs,
                    this.#settings.executionContext,
                );

                this.#registryManager.save({
                    type: INTERNAL_LIFETIME.SCOPED,
                    token: nodeId,
                    value: {
                        value,
                        type: REGISTER_ELEMENT_TYPE.DIRECT,
                    },
                });
            },
            nodeIds: scoped,
        });
    }

    async #runHooks(hooks: Array<DiHook>, allSettled = false): Promise<void> {
        const handlers = hooks.map(async (hanlder) => {
            await callInvocable(hanlder, this);
        });
        if (allSettled) {
            const results = await Promise.allSettled(handlers);
            const firstRejected = results.find(
                (result): result is PromiseRejectedResult =>
                    result.status === "rejected",
            );
            if (firstRejected !== undefined) {
                throw firstRejected.reason;
            }
            return;
        }
        await Promise.all(handlers);
    }

    async init(): Promise<void> {
        this.#throwIfContainerAlreadyInitialized(this.init.name);
        this.#throwIfInsideRunScope(this.init.name);

        const status = this.#graphManager.validateGraph();
        if (!status.valid) {
            throw status.error;
        }

        await this.#initSingletonsValues();
        await this.#initTransientFactories();

        this.#currentState = Container.STATE.ACTIVE;
        try {
            await this.#runHooks(this.#afterInitHandlers);
        } catch (error) {
            // A failed init hook means initialization is incomplete. Move to a
            // non-active state so retries and resolve calls cannot use the
            // partially initialized container.
            this.#currentState = Container.STATE.TERMINATED;
            throw error;
        }
    }

    async deInit(): Promise<void> {
        this.#throwIfContainerNotActive(this.deInit.name);
        this.#throwIfInsideRunScope(this.deInit.name);

        try {
            // Run every deInit handler even if one rejects, so all cleanup
            // hooks get a chance to execute.
            await this.#runHooks(this.#beforeDeInitHandlers, true);
        } finally {
            this.#registryManager.clear();
            this.#currentState = Container.STATE.TERMINATED;
        }
    }

    async #resolveContainerHookDeps(
        container: IServiceResolver,
        deps: DepsTokens,
    ): Promise<DepRecord> {
        const resolvedEntries = await Promise.all(
            Object.entries(deps).map<Promise<[string, unknown] | null>>(
                async ([key, value]) => {
                    const resolved = await container.resolve(value);
                    if (isOptionalToken(value)) {
                        return [key, resolved ?? undefined];
                    }

                    if (resolved === null) {
                        return null;
                    }
                    return [key, resolved];
                },
            ),
        );
        return Object.fromEntries(
            resolvedEntries.filter((resolved) => resolved !== null),
        );
    }

    #basicAfterOnInit(handler: DiHook): void {
        this.#throwIfContainerAlreadyInitialized(this.#basicAfterOnInit.name);
        this.#throwIfInsideRunScope(this.#basicAfterOnInit.name);

        this.#afterInitHandlers.push(handler);
    }

    #depsAfterOnInit(deps: DepsTokens, listener: ContainerListener): void {
        this.#basicAfterOnInit(async (container) => {
            const resolvedDeps = await this.#resolveContainerHookDeps(
                container,
                deps,
            );
            await callInvocable(listener, resolvedDeps);
        });
    }

    onBeforeInit(listener: EmptyListener): void {
        this.#throwIfContainerAlreadyInitialized(this.#basicAfterOnInit.name);
        this.#throwIfInsideRunScope(this.#basicAfterOnInit.name);

        this.#beforeInitHandlers.push(listener);
    }

    onAfterDeInit(listener: EmptyListener): void {
        this.#throwIfContainerAlreadyInitialized(this.#basicAfterOnInit.name);
        this.#throwIfInsideRunScope(this.#basicAfterOnInit.name);

        this.#afterDeInitHandlers.push(listener);
    }

    onAfterInit<TDeps extends DepRecord>(
        deps: DepsTokens<TDeps>,
        listener: ContainerListener<TDeps>,
    ): void;
    onAfterInit(listener: EmptyListener): void;
    onAfterInit(
        depsOrListener: DepsTokens | EmptyListener,
        listener?: ContainerListener,
    ): void {
        if (isInvocable(depsOrListener)) {
            this.#depsAfterOnInit({}, depsOrListener);
            return;
        }
        if (!isInvocable(depsOrListener) && listener !== undefined) {
            this.#depsAfterOnInit(depsOrListener, listener);
            return;
        }
        throw UnexpectedError.create(
            "The onInit method expects a listener, or a deps record together with a listener.",
        );
    }

    #basicOnBeforeDeInit(handler: DiHook): void {
        this.#throwIfContainerAlreadyInitialized(
            this.#basicOnBeforeDeInit.name,
        );
        this.#throwIfInsideRunScope(this.#basicOnBeforeDeInit.name);

        this.#beforeDeInitHandlers.push(handler);
    }

    #depBeforeOnDeInit(deps: DepsTokens, listener: ContainerListener): void {
        this.#basicOnBeforeDeInit(async (container) => {
            const resolvedDeps = await this.#resolveContainerHookDeps(
                container,
                deps,
            );
            await callInvocable(listener, resolvedDeps);
        });
    }

    onBeforeDeInit<TDeps extends DepRecord>(
        deps: DepsTokens<TDeps>,
        listener: ContainerListener<TDeps>,
    ): void;
    onBeforeDeInit(listener: EmptyListener): void;
    onBeforeDeInit(
        depsOrListener: DepsTokens | EmptyListener,
        listener?: ContainerListener,
    ): void {
        if (isInvocable(depsOrListener)) {
            this.#depBeforeOnDeInit({}, depsOrListener);
            return;
        }
        if (!isInvocable(depsOrListener) && listener !== undefined) {
            this.#depBeforeOnDeInit(depsOrListener, listener);
            return;
        }
        throw UnexpectedError.create(
            "The onDeInit method expects a listener, or a deps record together with a listener.",
        );
    }

    #createDynamicServiceRegister(): IDynamicServiceRegister {
        const exists = <T>(token: DiToken<T>) => {
            return this.#graphManager.hasNodeProperty(token);
        };

        const isDynamic = <T>(token: DiToken<T>) => {
            return (
                this.#graphManager.getNodePropertyOrThrow(token).lifetime ===
                INTERNAL_LIFETIME.DYNAMIC
            );
        };

        const has = <T>(token: DiToken<T>) => {
            if (!exists(token)) {
                return false;
            }
            if (!isDynamic(token)) {
                return false;
            }

            return this.#_has(token);
        };

        const get = <T>(token: DiToken<T>) => {
            if (!exists(token)) {
                return null;
            }
            if (!isDynamic(token)) {
                return null;
            }

            return this.#_resolve(token);
        };

        const getOrFail = <T>(token: DiToken<T>) => {
            if (!exists(token)) {
                throw CanNotResolveServiceDiError.create({
                    flag: CanNotResolveServiceDiError.FLAG.NOT_REGISTERED_TOKEN,
                    token,
                });
            }

            if (!isDynamic(token)) {
                throw CanNotResolveServiceDiError.create({
                    flag: CanNotResolveServiceDiError.FLAG
                        .DYNAMIC_SERVICE_PROVIDER_NOT_DYNAMIC_TOKEN,
                    token,
                });
            }

            return this.#_resolveOrFail(token);
        };

        const set = <T>(args: { token: DiToken<T>; value: T }) => {
            if (!exists(args.token)) {
                throw CanNotRegisterServiceDiError.create({
                    flag: CanNotRegisterServiceDiError.FLAG
                        .DYNAMIC_SERVICE_PROVIDER_REGISTRATION_TOKEN_DO_NOT_EXIST,
                    token: args.token,
                });
            }

            if (!isDynamic(args.token)) {
                throw CanNotRegisterServiceDiError.create({
                    flag: CanNotRegisterServiceDiError.FLAG
                        .DYNAMIC_SERVICE_PROVIDER_REGISTRATION_TOKEN_IS_NOT_DYNAMIC,
                    token: args.token,
                });
            }

            this.#registryManager.save({
                token: args.token,
                type: INTERNAL_LIFETIME.DYNAMIC,
                value: {
                    type: REGISTER_ELEMENT_TYPE.DIRECT,
                    value: args.value,
                },
            });
        };

        return {
            get,
            getOrFail,
            has,
            set,
        };
    }

    async run<TValue = void>(settings: RunSettings<TValue>): Promise<TValue> {
        this.#throwIfContainerNotActive(this.run.name);
        this.#throwIfInsideDynamicServiceProvider(this.run.name);

        return this.#settings.executionContext.run(async () => {
            const dynamicServiceRegister: IDynamicServiceRegister =
                this.#createDynamicServiceRegister();

            this.#incOrInitScopeDepthCounter();
            this.#registryManager.initNewScopedRegistry();

            if (settings.registration !== undefined) {
                this.#setInsideDynamicServiceProviderStatusTo(true);
                await callInvocable(
                    settings.registration,
                    dynamicServiceRegister,
                );
                this.#setInsideDynamicServiceProviderStatusTo(false);
            }
            await this.#initScopedValues();

            const value = await callInvocable(settings.scope);
            return value;
        });
    }

    registerFactory<
        TDeps extends DepRecord = EmptyRecord,
        TRegisteredType = unknown,
    >(settings: FactoryRegistration<TDeps, TRegisteredType>): void {
        this.#throwIfContainerAlreadyInitialized(this.registerFactory.name);
        this.#throwIfInsideRunScope(this.registerFactory.name);
        this.#throwIfTokenAlreadyRegistered(settings.token);
        this.#graphManager.registerFactory(settings);
        this.#registerServiceHooks(settings);
    }

    #registerServiceHooks<
        TDeps extends DepRecord = EmptyRecord,
        TRegisteredType = unknown,
    >(
        settings: ServiceHooks<TRegisteredType> &
            FactoryRegistrationBase<TDeps, TRegisteredType> & {
                lifetime: Lifetime;
            },
    ): void {
        if (
            settings.lifetime !== LIFETIME.SINGLETON &&
            (settings.onBeforeDeInit !== undefined ||
                settings.onAfterInit !== undefined)
        ) {
            throw UnexpectedError.create(
                `Service hooks (onAfterInit/onBeforeDeInit) are only supported for singleton services, but token "${tokenToString(settings.token)}" was registered with the "${settings.lifetime}" lifetime.`,
            );
        }

        if (settings.onAfterInit !== undefined) {
            this.onAfterInit(
                { service: settings.token },
                async ({ service }) => {
                    if (settings.onAfterInit === undefined) {
                        return;
                    }
                    await callInvocable(settings.onAfterInit, service);
                },
            );
        }

        if (settings.onBeforeDeInit !== undefined) {
            this.onBeforeDeInit(
                { service: settings.token },
                async ({ service }) => {
                    if (settings.onBeforeDeInit === undefined) {
                        return;
                    }
                    await callInvocable(settings.onBeforeDeInit, service);
                },
            );
        }
    }

    registerValue<TRegisteredType = unknown>(
        settings: ValueRegistration<TRegisteredType>,
    ): void {
        this.#throwIfContainerAlreadyInitialized(this.registerValue.name);
        this.#throwIfInsideRunScope(this.registerValue.name);

        this.registerFactory({
            deps: {},
            token: settings.token,
            factory: () => settings.value,
            lifetime: INTERNAL_LIFETIME.SINGLETON,
            onAfterInit: settings.onAfterInit,
            onBeforeDeInit: settings.onBeforeDeInit,
            enhance: settings.enhance,
        });
    }

    registerDynamic(token: DiToken): void {
        this.#throwIfContainerAlreadyInitialized(this.registerDynamic.name);
        this.#throwIfInsideRunScope(this.registerDynamic.name);
        this.#throwIfTokenAlreadyRegistered(token);
        this.#graphManager.registerDynamic(token);
    }

    registerAlias<TRegisteredType>(
        settings: AliasRegistration<TRegisteredType>,
    ): void {
        const { alias: aliasToken, target: targetToken } = settings;

        this.registerFactory({
            token: aliasToken,
            factory: ({ target }) => {
                return target;
            },
            deps: {
                target: targetToken,
            },
            lifetime: LIFETIME.SINGLETON,
            enhance: settings.enhance,
        });
    }

    #resolveOrGiveExplanation<TType>(token: DiToken<TType>):
        | { success: true; value: TType }
        | {
              success: false;
              explanation: CanNotResolveServiceDiErrorCreateData;
          } {
        const tokenExistInIsolatedRegistry =
            this.#registryManager.existInIsolatedRegistry(token);

        const tokenExistInGraph = this.#graphManager.hasNodeProperty(token);

        if (!tokenExistInGraph && !tokenExistInIsolatedRegistry) {
            return {
                success: false,
                explanation: {
                    flag: CanNotResolveServiceDiError.FLAG.NOT_REGISTERED_TOKEN,
                    token,
                },
            };
        }

        if (tokenExistInIsolatedRegistry && !tokenExistInGraph) {
            throw UnexpectedError.create(
                `Non Dynamic Token "${tokenToString(token)}" exists in the registry but is missing from the graph. This indicates an internal inconsistency: the graph should always contain every registered non dynamic token.`,
                { token },
            );
        }

        if (this.#graphManager.isSingleton(token)) {
            return this.#resolveSingleton(token);
        }
        if (this.#graphManager.isTransient(token)) {
            return this.#resolveTransient(token);
        }
        if (this.#graphManager.isScoped(token)) {
            return this.#resolveScoped(token);
        }
        if (this.#graphManager.isDynamic(token)) {
            return this.#resolveDynamic(token);
        }
        throw UnexpectedError.create("unknown type");
    }

    // internal resolver. Do not care if called inside DynamicServiceProvider unlike public
    #_resolve<TType>(token: DiToken<TType>): TType | null {
        const res = this.#resolveOrGiveExplanation(token);
        if (res.success) {
            return res.value;
        }
        return null;
    }

    // internal resolveOrFail. Do not care if called inside DynamicServiceProvider unlike public
    #_resolveOrFail<TType>(token: DiToken<TType>): TType {
        const result = this.#resolveOrGiveExplanation(token);
        if (!result.success) {
            throw CanNotResolveServiceDiError.create(result.explanation);
        }
        return result.value;
    }

    resolve<TType>(token: DiToken<TType>): TType | null {
        this.#throwIfContainerNotActive(this.resolve.name);
        this.#throwIfInsideDynamicServiceProvider(this.resolve.name);

        return this.#_resolve(token);
    }

    #assumeType<TType>(value: unknown): TType {
        return value as TType;
    }

    #resolveSingleton<TType>(token: DiToken<TType>):
        | { success: true; value: TType }
        | {
              success: false;
              explanation: CanNotResolveServiceDiErrorCreateData;
          } {
        if (!this.#graphManager.isSingleton(token)) {
            throw UnexpectedError.create(
                `Excepted token to exist in graph and be singleton`,
                {
                    token,
                },
            );
        }
        const value = this.#registryManager.getAsValueOrThrow({
            token,
            type: INTERNAL_LIFETIME.SINGLETON,
        });

        if (value === null) {
            return {
                success: false,
                explanation: {
                    flag: CanNotResolveServiceDiError.FLAG
                        .RESOLVED_VALUE_IS_NULL,
                    token,
                },
            };
        }

        return { success: true, value: this.#assumeType<TType>(value) };
    }

    #resolveTransient<TType>(token: DiToken<TType>):
        | { success: true; value: TType }
        | {
              success: false;
              explanation: CanNotResolveServiceDiErrorCreateData;
          } {
        if (!this.#graphManager.isTransient(token)) {
            throw UnexpectedError.create(
                `Excepted token to exist in graph and be transient`,
                {
                    token,
                },
            );
        }
        const includeScopedNodes =
            this.#graphManager.ancestorOfTransientNodeIncludeScopedNodes(token);

        const canNotResolve =
            includeScopedNodes.status && this.#isOutsideRunScope();

        if (canNotResolve) {
            return {
                success: false,
                explanation: {
                    flag: CanNotResolveServiceDiError.FLAG
                        .TRANSIENT_SERVICE_DEPEND_ON_SCOPED_WHO_CALLED_OUTSIDE_RUN,
                    scopedTokens: includeScopedNodes.nodes,
                    transientToken: token,
                },
            };
        }

        const factory = this.#registryManager.getAsFunctionOrThrow({
            token,
            type: INTERNAL_LIFETIME.TRANSIENT,
        });
        const value = factory();

        if (value === null) {
            return {
                success: false,
                explanation: {
                    flag: CanNotResolveServiceDiError.FLAG
                        .RESOLVED_VALUE_IS_NULL,
                    token,
                },
            };
        }
        return { success: true, value: this.#assumeType<TType>(value) };
    }

    #resolveScoped<TType>(token: DiToken<TType>):
        | { success: true; value: TType }
        | {
              success: false;
              explanation: CanNotResolveServiceDiErrorCreateData;
          } {
        if (!this.#graphManager.isScoped(token)) {
            throw UnexpectedError.create(
                `Excepted token to exist in graph and be scoped`,
                {
                    token,
                },
            );
        }

        const outsideRun = !this.#isInsideRunScope();

        if (outsideRun) {
            return {
                success: false,
                explanation: {
                    flag: CanNotResolveServiceDiError.FLAG
                        .SCOPED_SERVICE_OUTSIDE_RUN,
                    token,
                },
            };
        }

        const dynamicNodes =
            this.#graphManager.getDynamicAncestralNodesOfScopedNode(token);
        const dynamicTokensWithoutValue = dynamicNodes.filter(
            (node) =>
                !this.#registryManager.has({
                    token: node,
                    type: INTERNAL_LIFETIME.DYNAMIC,
                }),
        );

        if (dynamicTokensWithoutValue.length > 0) {
            return {
                success: false,
                explanation: {
                    flag: CanNotResolveServiceDiError.FLAG
                        .NO_DYNAMIC_VALUE_SET_FOR_TOKENS,
                    dynamicTokens: dynamicTokensWithoutValue,
                },
            };
        }

        const value = this.#registryManager.getAsValueOrThrow({
            token,
            type: INTERNAL_LIFETIME.SCOPED,
        });
        if (value === null) {
            return {
                success: false,
                explanation: {
                    flag: CanNotResolveServiceDiError.FLAG
                        .RESOLVED_VALUE_IS_NULL,
                    token,
                },
            };
        }
        return { success: true, value: this.#assumeType<TType>(value) };
    }

    #resolveDynamic<TType>(token: DiToken<TType>):
        | { success: true; value: TType }
        | {
              success: false;
              explanation: CanNotResolveServiceDiErrorCreateData;
          } {
        if (!this.#graphManager.isDynamic(token)) {
            throw UnexpectedError.create(
                `Excepted token to exist in graph and be dynamic`,
                {
                    token,
                },
            );
        }
        const outsideRun = !this.#isInsideRunScope();

        if (outsideRun) {
            return {
                success: false,
                explanation: {
                    flag: CanNotResolveServiceDiError.FLAG
                        .DYNAMIC_SERVICE_OUTSIDE_RUN,
                    token,
                },
            };
        }

        if (
            !this.#registryManager.has({
                token,
                type: INTERNAL_LIFETIME.DYNAMIC,
            })
        ) {
            return {
                success: false,
                explanation: {
                    flag: CanNotResolveServiceDiError.FLAG
                        .NO_DYNAMIC_VALUE_SET_FOR_TOKENS,
                    dynamicTokens: [token],
                },
            };
        }

        const value = this.#registryManager.getAsValueOrThrow({
            token,
            type: INTERNAL_LIFETIME.DYNAMIC,
        });

        if (value === null) {
            return {
                success: false,
                explanation: {
                    flag: CanNotResolveServiceDiError.FLAG
                        .RESOLVED_VALUE_IS_NULL,
                    token,
                },
            };
        }
        return { success: true, value: this.#assumeType<TType>(value) };
    }

    resolveOr<TType>(
        token: DiToken<TType>,
        defaultValue: NoInfer<TType>,
    ): TType {
        this.#throwIfContainerNotActive(this.resolveOr.name);
        this.#throwIfInsideDynamicServiceProvider(this.resolveOr.name);

        const result = this.#resolveOrGiveExplanation(token);
        if (result.success) {
            return result.value;
        }
        return defaultValue;
    }

    resolveOrFail<TType>(token: DiToken<TType>): TType {
        this.#throwIfContainerNotActive(this.resolveOrFail.name);
        this.#throwIfInsideDynamicServiceProvider(this.resolveOrFail.name);

        return this.#_resolveOrFail(token);
    }

    // internal has. Do not care if called inside DynamicServiceProvider unlike public
    #_has(token: DiToken): boolean {
        const res = this.#_resolve(token);
        return res !== null;
    }

    has(token: DiToken): boolean {
        this.#throwIfContainerNotActive(this.resolve.name);
        this.#throwIfInsideDynamicServiceProvider(this.resolve.name);
        return this.#_has(token);
    }

    overrideFactory<
        TDeps extends DepRecord = EmptyRecord,
        TRegisteredType = unknown,
    >(settings: FactoryRegistrationBase<TDeps, TRegisteredType>): void {
        this.#throwIfContainerAlreadyInitialized(this.overrideFactory.name);
        this.#throwIfInsideRunScope(this.overrideFactory.name);

        const status = this.#graphManager.overrideFactory(settings);
        if (!status.success) {
            throw status.error;
        }
    }

    overrideValue<TRegisteredType = unknown>(
        settings: ValueRegistration<TRegisteredType>,
    ): void {
        this.#throwIfContainerAlreadyInitialized(this.overrideValue.name);
        this.#throwIfInsideRunScope(this.overrideValue.name);

        this.overrideFactory({
            deps: {},
            token: settings.token,
            factory: () => settings.value,
        });
    }

    fork(): IContainer {
        this.#throwIfContainerAlreadyInitialized(this.fork.name);
        this.#throwIfInsideRunScope(this.fork.name);

        const forked = new Container(this.#settings);
        this.#afterInitHandlers.forEach((hook) => {
            forked.#basicAfterOnInit(hook);
        });
        this.#beforeDeInitHandlers.forEach((hook) => {
            forked.#basicOnBeforeDeInit(hook);
        });
        forked.#graphManager = this.#graphManager.copy();
        return forked;
    }
}
