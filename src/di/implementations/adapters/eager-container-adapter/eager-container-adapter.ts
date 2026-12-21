/**
 * @module DI
 */

import { ValidationDiError } from "@/di/contracts/_module-exports.js";
import {
    DiTokenMap,
    toServiceArgs,
} from "@/di/implementations/adapters/eager-container-adapter/_shared/_module.js";
import { callInvocable, UnexpectedError } from "@/utilities/_module-exports.js";

import type {
    Deps,
    DiToken,
    IContainerAdapter,
    RegisterFactoryAdapterSettings,
} from "@/di/contracts/_module-exports.js";

/**
 * Eager `IContainerAdapter` that stores factory registrations and builds every
 * service during `init()`.
 *
 * Dependencies are built before their dependents. Missing optional
 * dependencies resolve to `null`, missing required dependencies fail when
 * their placeholder service is built, and cyclic dependencies throw
 * {@link ValidationDiError}. `deInit()` clears all registrations and built
 * services, and `fork()` copies both into a new adapter.
 *
 * IMPORT_PATH: `"eridu-tech/di/eager-container-adapter"`
 * @group Adapters
 */
export class EagerContainerAdapter implements IContainerAdapter {
    readonly #factoryAdapterSettingsRegistry =
        new DiTokenMap<RegisterFactoryAdapterSettings>();

    readonly #serviceRegistry = new DiTokenMap<unknown>();

    resolve<TService>(token: DiToken<TService>): TService | null {
        if (!this.#serviceRegistry.has(token)) {
            return null;
        }
        return this.#assumeType(this.#serviceRegistry.getOrFail(token));
    }

    registerFactory<TService, TDeps extends Deps>(
        settings: RegisterFactoryAdapterSettings<TService, TDeps>,
    ): void {
        const settings_ =
            this.#assumeType<RegisterFactoryAdapterSettings>(settings);

        this.#factoryAdapterSettingsRegistry.set(settings_.token, settings_);
    }

    init(): void {
        const missingOptionalFactories =
            this.#factoriesForMissingOptionalDependency();
        const missingNoneOptionalFactories =
            this.#factoriesForMissingNoneOptionalDependency();

        for (const [token, settings] of [
            ...missingOptionalFactories,
            ...missingNoneOptionalFactories,
        ]) {
            this.#factoryAdapterSettingsRegistry.set(token, settings);
        }

        const factoryTokens = new Set(
            this.#factoryAdapterSettingsRegistry.keys(),
        );

        while (factoryTokens.size > 0) {
            const sizeBefore = factoryTokens.size;
            for (const token of factoryTokens) {
                const factoryAdapter =
                    this.#factoryAdapterSettingsRegistry.getOrFail(token);

                const canInitialize = this.#canInitialize(factoryAdapter);

                if (canInitialize) {
                    const service = this.#buildService(token);
                    this.#serviceRegistry.addOrFail(
                        factoryAdapter.token,
                        service,
                    );
                    factoryTokens.delete(token);
                }
            }
            const sizeAfter = factoryTokens.size;
            const noProgress = sizeBefore === sizeAfter && sizeBefore !== 0;

            if (noProgress) {
                throw ValidationDiError.create(
                    "cyclic dependency detected",
                    factoryTokens,
                );
            }
        }
    }

    deInit(): void {
        this.#serviceRegistry.clear();
        this.#factoryAdapterSettingsRegistry.clear();
    }

    #assumeType<TService>(value: unknown): TService {
        return value as TService;
    }

    #buildService(token: DiToken): unknown {
        const factoryAdapter =
            this.#factoryAdapterSettingsRegistry.getOrFail(token);
        const args = this.#getServiceArgs(token);
        const service = callInvocable(factoryAdapter.factory, args);
        return service;
    }

    #getServiceArgs(token: DiToken): Record<string, unknown> {
        const factoryAdapter =
            this.#factoryAdapterSettingsRegistry.getOrFail(token);
        const dependencyValues = new DiTokenMap(
            Object.values(factoryAdapter.deps).map((depsToken) => {
                return [
                    depsToken,
                    this.#serviceRegistry.getOrFail(depsToken),
                ] as const;
            }),
        );
        const args = toServiceArgs(factoryAdapter.deps, dependencyValues);
        return args;
    }

    #canInitialize(
        factoryAdapter: RegisterFactoryAdapterSettings<
            unknown,
            Partial<Record<string, unknown>>
        >,
    ): boolean {
        const dependencyTokens = Object.values(factoryAdapter.deps);

        const serviceHaveNoArgs = dependencyTokens.length === 0;

        if (serviceHaveNoArgs) {
            return true;
        }

        const allServiceDepsHaveValue = dependencyTokens.every((token) =>
            this.#serviceRegistry.has(token),
        );

        return allServiceDepsHaveValue;
    }

    #factoriesForMissingNoneOptionalDependency(): DiTokenMap<RegisterFactoryAdapterSettings> {
        const factoryTokens = new Set(
            this.#factoryAdapterSettingsRegistry.keys(),
        );
        const factoryContextKeys = new Set(
            [...factoryTokens].map((token) => token.contextKey),
        );
        const dependencyTokens = new Set<DiToken>();

        for (const token of factoryTokens) {
            const factoryAdapter =
                this.#factoryAdapterSettingsRegistry.getOrFail(token);
            for (const dependency of Object.values(factoryAdapter.deps)) {
                dependencyTokens.add(dependency);
            }
        }

        const missingNoneOptionalTokens = [...dependencyTokens].filter(
            (token) =>
                !(token.optional ?? false) &&
                !factoryContextKeys.has(token.contextKey),
        );

        const missingFactories =
            new DiTokenMap<RegisterFactoryAdapterSettings>();
        for (const missingNoneOptionalToken of missingNoneOptionalTokens) {
            missingFactories.set(missingNoneOptionalToken, {
                deps: {},
                factory: () => {
                    throw UnexpectedError.create(
                        "non-optional dependency token is not registered",
                        missingNoneOptionalToken,
                    );
                },
                token: missingNoneOptionalToken,
            });
        }
        return missingFactories;
    }

    #factoriesForMissingOptionalDependency(): DiTokenMap<RegisterFactoryAdapterSettings> {
        const factoryTokens = new Set(
            this.#factoryAdapterSettingsRegistry.keys(),
        );
        const factoryContextKeys = new Set(
            [...factoryTokens].map((token) => token.contextKey),
        );
        const dependencyTokens = new Set<DiToken>();

        for (const token of factoryTokens) {
            const factoryAdapter =
                this.#factoryAdapterSettingsRegistry.getOrFail(token);
            for (const dependency of Object.values(factoryAdapter.deps)) {
                dependencyTokens.add(dependency);
            }
        }

        const allTokens = new Set([...dependencyTokens, ...factoryTokens]);
        const missingOptionalTokens = [...allTokens].filter(
            (token) =>
                (token.optional ?? false) &&
                !factoryContextKeys.has(token.contextKey),
        );

        const DEFAULT_VALUE_FOR_MISSING_OPTIONAL_NODE = null;

        const missingFactories =
            new DiTokenMap<RegisterFactoryAdapterSettings>();
        for (const missingOptionalToken of missingOptionalTokens) {
            missingFactories.set(missingOptionalToken, {
                deps: {},
                factory: () => DEFAULT_VALUE_FOR_MISSING_OPTIONAL_NODE,
                token: missingOptionalToken,
            });
        }
        return missingFactories;
    }

    fork(): IContainerAdapter {
        const forked = new EagerContainerAdapter();

        for (const [token, settings] of this.#factoryAdapterSettingsRegistry) {
            forked.#factoryAdapterSettingsRegistry.set(token, settings);
        }

        for (const [token, service] of this.#serviceRegistry) {
            forked.#serviceRegistry.set(token, service);
        }

        return forked;
    }
}
