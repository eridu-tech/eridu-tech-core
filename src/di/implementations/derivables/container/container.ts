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
    ServiceFactory,
    ServiceListeners,
    ToTokenDeps,
    IContainerAdapter,
    OverrideFactorySettings,
    OverrideValueSettings,
} from "@/di/contracts/_module-exports.js";
import type { Lazyable } from "@/utilities/_module-exports.js";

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
    constructor(settings: ContainerSettings) {}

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

    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    registerFactory<TService, TDeps extends Deps = {}>(
        settings: RegisterFactorySettings<TService, TDeps>,
    ): DiToken<TService> {
        throw new Error("Method not implemented.");
    }

    registerValue<TService>(
        settings: RegisterValueSettings<TService>,
    ): DiToken<TService> {
        throw new Error("Method not implemented.");
    }

    alias<
        TRegisteredService,
        TServiceAlias extends TRegisteredService = TRegisteredService,
    >(service: DiToken<TRegisteredService>): DiToken<TServiceAlias> {
        throw new Error("Method not implemented.");
    }

    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    overrideFactory<TService, TDeps extends Deps = {}>(
        settings: OverrideFactorySettings<TService, TDeps>,
    ): void {
        throw new Error("Method not implemented.");
    }

    overrideValue<TService>(settings: OverrideValueSettings<TService>): void {
        throw new Error("Method not implemented.");
    }

    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    onAfterInit(callback: IContainerListener<{}>): void;
    onAfterInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps>,
        callback: IContainerListener<TDeps>,
    ): void;
    onAfterInit(deps: unknown, callback?: unknown): void {
        throw new Error("Method not implemented.");
    }

    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    onBeforeDeInit(callback: IContainerListener<{}>): void;
    onBeforeDeInit<TDeps extends Deps>(
        deps: ToTokenDeps<TDeps>,
        callback: IContainerListener<TDeps>,
    ): void;
    onBeforeDeInit(deps: unknown, callback?: unknown): void {
        throw new Error("Method not implemented.");
    }

    init(): Promise<void> {
        throw new Error("Method not implemented.");
    }

    deInit(): Promise<void> {
        throw new Error("Method not implemented.");
    }
}
