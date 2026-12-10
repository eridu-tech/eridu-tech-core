/**
 * @module DI
 */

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
} from "@/di/contracts/_module-exports.js";
import type { EmptyObj, Lazyable } from "@/utilities/_module-exports.js";

/**
 * IMPORT_PATH: `"eridu-tech/di"`
 * @group Derivables
 */
export type ContainerSettings = {
    adapter: IContainerAdapter;
};

/**
 * IMPORT_PATH: `"eridu-tech/di"`
 * @group Derivables
 */
export class Container implements IContainer {
    readonly #adapter: IContainerAdapter;

    constructor(settings: ContainerSettings) {
        const { adapter } = settings;
        this.#adapter = adapter;
    }

    resolve<TService>(token: DiToken<TService>): TService | null {
        throw new Error("Method not implemented.");
    }

    resolveOr<TService>(
        token: DiToken<TService>,
        defaultSerivce: Lazyable<TService>,
    ): TService {
        throw new Error("Method not implemented.");
    }

    resolveOrFail<TService>(token: DiToken<TService>): TService {
        throw new Error("Method not implemented.");
    }

    has<TService>(token: DiToken<TService>): boolean {
        throw new Error("Method not implemented.");
    }

    registerFactory<TService, TDeps extends Deps = EmptyObj>(
        settings: RegisterFactorySettings<TService, TDeps>,
    ): DiToken<TService> {
        throw new Error("Method not implemented.");
    }

    registerValue<TService>(
        settings: RegisterValueSettings<TService>,
    ): DiToken<TService> {
        const { value, onAfterInit, onBeforeDeInit } = settings;
        return this.registerFactory({
            factory: () => value,
            onAfterInit,
            onBeforeDeInit,
        });
    }

    alias<TService>(service: DiToken<TService>): DiToken<TService> {
        return this.registerFactory({
            deps: {
                service,
            },
            factory: (deps) => {
                return deps.service;
            },
        });
    }

    overrideFactory<TService, TDeps extends Deps = EmptyObj>(
        settings: OverrideFactorySettings<TService, TDeps>,
    ): void {
        throw new Error("Method not implemented.");
    }

    overrideValue<TService>(settings: OverrideValueSettings<TService>): void {
        throw new Error("Method not implemented.");
    }

    onAfterInit(callback: IContainerListener<EmptyObj>): void;
    onAfterInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps>,
        callback: IContainerListener<TDeps>,
    ): void;
    onAfterInit(deps: unknown, callback?: unknown): void {
        throw new Error("Method not implemented.");
    }

    onBeforeDeInit(callback: IContainerListener<EmptyObj>): void;
    onBeforeDeInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps>,
        callback: IContainerListener<TDeps>,
    ): void;
    onBeforeDeInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps> | IContainerListener<EmptyObj>,
        callback?: IContainerListener<TDeps>,
    ): void {
        throw new Error("Method not implemented.");
    }

    init(): Promise<void> {
        throw new Error("Method not implemented.");
    }

    deInit(): Promise<void> {
        throw new Error("Method not implemented.");
    }
}
