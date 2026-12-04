import {
    CanNotResolveServiceDiError,
    LIFETIME,
} from "@/di/contracts/_module-exports.js";
import { isOptionalToken } from "@/di/implementations/eager/utils.js";
import { callInvocable, isInvocable } from "@/utilities/_module-exports.js";

import type { Promisable } from "type-fest";

import type {
    AliasRegistration,
    ContainerHook,
    DepRecord,
    DepsTokens,
    DiToken,
    DynamicRegistration,
    EmptyListener,
    EmptyRecord,
    FactoryRegistration,
    FactoryRegistrationBase,
    IContainer,
    IDynamicServiceRegister,
    IServiceRegister,
    IServiceResolver,
    Lifetime,
    RunSettings,
    ServiceFactory,
    ValueRegistration,
} from "@/di/contracts/_module-exports.js";
import type {
    IContext,
    IExecutionContext,
    IReadableContext,
} from "@/execution-context/contracts/_module-exports.js";
import type {
    IAsyncDeinitizable,
    IAsyncInitizable,
    InvocableFn,
} from "@/utilities/_module-exports.js";

export type GetDeps<TDeps extends DepRecord = DepRecord> = InvocableFn<
    [],
    TDeps
>;

export type FactoryRegistrationAdapter<
    TType = unknown,
    TDeps extends DepRecord = DepRecord,
> = {
    token: DiToken<TType>;

    factory: ServiceFactory<TType, TDeps>;

    getDeps: GetDeps<TDeps>;

    deps: DepsTokens<TDeps>;

    lifetime: Lifetime;
};

export type IServiceRegisterAdapter = {
    registerFactory<TType = unknown, TDeps extends DepRecord = EmptyRecord>(
        settings: FactoryRegistrationAdapter<TType, TDeps>,
    ): void;

    registerDynamic<TType>(token: DiToken<TType>): void;
};

export type IContainerHooksAdapter = {
    onAfterInit(hook: InvocableFn<[], void>): void;

    onBeforeDeInit(hook: InvocableFn<[], void>): void;
};

export type IServiceResolverAdapter = {
    resolve<TType>(token: DiToken<TType>): TType | null;
};

export type IContainerScope = {};

export type IContainerAdapter = IAsyncInitizable &
    IAsyncDeinitizable &
    IContainerHooksAdapter &
    IServiceResolverAdapter &
    IServiceRegisterAdapter & {
        fork(): IContainerAdapter;

        scope(context: IReadableContext): IContainerScope;
    };

export type ContainerSettings = {
    adapter: IContainerAdapter;
    executionContextFactory: InvocableFn<[], IExecutionContext>;
};

/**
 * @internal
 */
class ServiceResolver implements IServiceResolver {
    readonly #serviceResolverAdapter: IServiceResolverAdapter;

    constructor(serviceResolverAdapter: IServiceResolverAdapter) {
        this.#serviceResolverAdapter = serviceResolverAdapter;
    }

    resolve<TType>(token: DiToken<TType>): TType | null {
        return this.#serviceResolverAdapter.resolve(token);
    }

    resolveOr<TType>(token: DiToken<TType>, defaultValue: TType): TType {
        const value = this.resolve(token);
        if (value === null) {
            return defaultValue;
        }
        return value;
    }

    resolveOrFail<TType>(token: DiToken<TType>): TType {
        const value = this.#serviceResolverAdapter.resolve(token);
        if (value === null) {
            throw CanNotResolveServiceDiError.create({});
        }
        return value;
    }

    has(token: DiToken): boolean {
        return this.resolve(token) !== null;
    }

    getDeps<TDeps extends DepRecord>(deps: DepsTokens<TDeps>): TDeps {
        const resolvedDeps = {} as TDeps;
        for (const key in deps) {
            const dep = deps[key];
            const value = this.#serviceResolverAdapter.resolve(dep);
            if (value !== null) {
                resolvedDeps[key] = value;
                continue;
            }
            if (!isOptionalToken(dep)) {
                throw CanNotResolveServiceDiError.create({});
            }
        }
        return resolvedDeps;
    }
}

/**
 * @internal
 */
class ServiceRegister implements IServiceRegister {
    readonly #serviceRegisterAdapter: IServiceRegisterAdapter;
    readonly #serviceResolver: ServiceResolver;
    readonly #containerHooksAdapter: IContainerHooksAdapter;

    constructor(
        serviceRegisterAdapter: IServiceRegisterAdapter,
        serviceResolver: ServiceResolver,
        containerHooksAdapter: IContainerHooksAdapter,
    ) {
        this.#serviceRegisterAdapter = serviceRegisterAdapter;
        this.#serviceResolver = serviceResolver;
        this.#containerHooksAdapter = containerHooksAdapter;
    }

    #registerService<TType = unknown, TDeps extends DepRecord = EmptyRecord>(
        lifetime: Lifetime,
        settings: FactoryRegistrationBase<TType, TDeps>,
    ): void {
        const { token, factory, deps, enhance } = settings;

        const enhancedFactory: ServiceFactory<TType, TDeps> = (...args) => {
            const value = callInvocable(factory, ...args);
            if (enhance === undefined) {
                return value;
            }
            return callInvocable(enhance, value);
        };

        this.#serviceRegisterAdapter.registerFactory({
            token,
            factory: enhancedFactory,
            getDeps: () => this.#serviceResolver.getDeps(deps),
            deps,
            lifetime,
        });
    }

    registerFactory<TType = unknown, TDeps extends DepRecord = EmptyRecord>(
        settings: FactoryRegistration<TType, TDeps>,
    ): void {
        this.#registerService(settings.lifetime, settings);
        if (settings.lifetime !== LIFETIME.SINGLETON) {
            return;
        }

        const { onBeforeDeInit, onAfterInit, token } = settings;

        if (onBeforeDeInit !== undefined) {
            this.#containerHooksAdapter.onBeforeDeInit(() => {
                const value = this.#serviceResolver.resolveOrFail(token);
                return callInvocable(onBeforeDeInit, value);
            });
        }

        if (onAfterInit !== undefined) {
            this.#containerHooksAdapter.onAfterInit(() => {
                const value = this.#serviceResolver.resolveOrFail(token);
                return callInvocable(onAfterInit, value);
            });
        }
    }

    registerValue<TType = unknown>(settings: ValueRegistration<TType>): void {
        const { token, value, onAfterInit, onBeforeDeInit, enhance } = settings;
        this.registerFactory({
            deps: {},
            token,
            factory: () => value,
            lifetime: LIFETIME.SINGLETON,
            onAfterInit,
            onBeforeDeInit,
            enhance,
        });
    }

    registerDynamic(token: DiToken): void {
        this.#serviceRegisterAdapter.registerDynamic(token);
    }

    registerAlias<TType>(settings: AliasRegistration<TType>): void {
        const { alias: aliasToken, target: targetToken, enhance } = settings;

        this.registerFactory({
            token: aliasToken,
            factory: ({ target }) => {
                return target;
            },
            deps: {
                target: targetToken,
            },
            lifetime: LIFETIME.SINGLETON,
            enhance,
        });
    }
}

/**
 * @internal
 */
class ContainerHooks {
    readonly #containerHooksAdapter: IContainerHooksAdapter;
    readonly #serviceResolver: ServiceResolver;

    constructor(
        containerHooksAdapter: IContainerHooksAdapter,
        serviceResolver: ServiceResolver,
    ) {
        this.#containerHooksAdapter = containerHooksAdapter;
        this.#serviceResolver = serviceResolver;
    }

    #createHook<TDeps extends DepRecord>(
        depsOrListener: DepsTokens<TDeps> | EmptyListener,
        hook: ContainerHook<TDeps> | undefined,
    ): InvocableFn<[], Promisable<void>> {
        return () => {
            if (isInvocable(depsOrListener)) {
                callInvocable(depsOrListener);
                return;
            }
            if (hook) {
                callInvocable(
                    hook,
                    this.#serviceResolver.getDeps(depsOrListener),
                );
            }
        };
    }

    onAfterInit<TDeps extends DepRecord>(
        depsOrListener: DepsTokens<TDeps> | EmptyListener,
        hook?: ContainerHook<TDeps>,
    ): void {
        this.#containerHooksAdapter.onAfterInit(
            this.#createHook(depsOrListener, hook),
        );
    }

    onBeforeDeInit<TDeps extends DepRecord>(
        depsOrListener: DepsTokens<TDeps> | EmptyListener,
        hook?: ContainerHook<TDeps>,
    ): void {
        this.#containerHooksAdapter.onBeforeDeInit(
            this.#createHook(depsOrListener, hook),
        );
    }
}

/**
 * @internal
 */
class DynamicServiceRegister implements IDynamicServiceRegister {
    readonly #context: IContext;

    constructor(context: IContext) {
        this.#context = context;
    }

    set<TType = unknown>(args: DynamicRegistration<TType>): void {
        const { token, value } = args;
        this.#context.put(token, value);
    }

    get<TType>(token: DiToken<TType>): TType | null {
        return this.#context.get(token);
    }

    getOrFail<TType>(token: DiToken<TType>): TType {
        const value = this.get(token);
        if (value === null) {
            throw CanNotResolveServiceDiError.create({});
        }
        return value;
    }

    has(token: DiToken): boolean {
        return this.get(token) !== null;
    }
}

export class Container implements IContainer {
    readonly #adapter: IContainerAdapter;
    readonly #executionContext: IExecutionContext;
    readonly #serviceResolver: ServiceResolver;
    readonly #containerHooks: ContainerHooks;
    readonly #serviceRegister: ServiceRegister;
    readonly #executionContextFactory: InvocableFn<[], IExecutionContext>;
    #hasInitialized = false;
    #hasDeinitialized = false;

    constructor(settings: ContainerSettings) {
        const { adapter, executionContextFactory } = settings;
        this.#adapter = adapter;
        this.#executionContextFactory = executionContextFactory;
        this.#executionContext = this.#executionContextFactory();
        this.#serviceResolver = new ServiceResolver(this.#adapter);
        this.#containerHooks = new ContainerHooks(
            this.#adapter,
            this.#serviceResolver,
        );
        this.#serviceRegister = new ServiceRegister(
            this.#adapter,
            this.#serviceResolver,
            this.#containerHooks,
        );
    }

    async init(): Promise<void> {
        if (this.#hasInitialized) {
            return;
        }
        this.#hasInitialized = true;

        await this.#adapter.init();
    }

    async deInit(): Promise<void> {
        if (!this.#hasInitialized) {
            return;
        }
        if (this.#hasDeinitialized) {
            return;
        }
        this.#hasDeinitialized = true;

        await this.#adapter.deInit();
    }

    onAfterInit<TDeps extends DepRecord>(
        deps: DepsTokens<TDeps>,
        hook: ContainerHook<TDeps>,
    ): void;
    onAfterInit(hook: EmptyListener): void;
    onAfterInit<TDeps extends DepRecord>(
        depsOrListener: DepsTokens<TDeps> | EmptyListener,
        hook?: ContainerHook<TDeps>,
    ): void {
        this.#containerHooks.onAfterInit(depsOrListener, hook);
    }

    onBeforeDeInit<TDeps extends DepRecord>(
        deps: DepsTokens<TDeps>,
        listener: ContainerHook<TDeps>,
    ): void;
    onBeforeDeInit(listener: EmptyListener): void;
    onBeforeDeInit<TDeps extends DepRecord>(
        depsOrListener: DepsTokens<TDeps> | EmptyListener,
        hook?: ContainerHook<TDeps>,
    ): void {
        this.#containerHooks.onBeforeDeInit(depsOrListener, hook);
    }

    run<TValue = void>(settings: RunSettings<TValue>): Promise<TValue> {
        const { registration, scope } = settings;
        return this.#executionContext.run(async () => {
            if (registration !== undefined) {
                await callInvocable(
                    registration,
                    new DynamicServiceRegister(this.#executionContext),
                );
            }

            // const parentScopeObj = this.#executionContext.get(scopeToken);
            // const scopeObj = this.#adapter.createScope(
            //     this.#executionContext,
            //     parentScopeObj,
            // );

            // this.#executionContext.put(scopeToken, scopeObj);

            return await callInvocable(scope);
        });
    }

    fork(): IContainer {
        return new Container({
            adapter: this.#adapter.fork(),
            executionContextFactory: this.#executionContextFactory,
        });
    }

    registerFactory<TType = unknown, TDeps extends DepRecord = EmptyRecord>(
        settings: FactoryRegistration<TType, TDeps>,
    ): void {
        this.#serviceRegister.registerFactory(settings);
    }

    registerValue<TType = unknown>(settings: ValueRegistration<TType>): void {
        this.#serviceRegister.registerValue(settings);
    }

    registerDynamic(token: DiToken): void {
        this.#serviceRegister.registerDynamic(token);
    }

    registerAlias<TType>(settings: AliasRegistration<TType>): void {
        this.#serviceRegister.registerAlias(settings);
    }

    resolve<TType>(token: DiToken<TType>): TType | null {
        return this.#serviceResolver.resolve(token);
    }

    resolveOr<TType>(token: DiToken<TType>, defaultValue: TType): TType {
        return this.#serviceResolver.resolveOr(token, defaultValue);
    }

    resolveOrFail<TType>(token: DiToken<TType>): TType {
        return this.#serviceResolver.resolveOrFail(token);
    }

    has(token: DiToken): boolean {
        return this.#serviceResolver.has(token);
    }

    overrideFactory<TType = unknown, TDeps extends DepRecord = EmptyRecord>(
        settings: FactoryRegistrationBase<TType, TDeps>,
    ): void {
        throw new Error("Method not implemented.");
    }

    overrideValue<TType = unknown>(settings: ValueRegistration<TType>): void {
        this.overrideFactory({
            deps: {},
            token: settings.token,
            factory: () => settings.value,
        });
    }
}
