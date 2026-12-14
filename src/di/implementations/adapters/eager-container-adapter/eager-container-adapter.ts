/**
 * @module DI
 */

import { ValidationDiError } from "@/di/contracts/_module-exports.js";
import { contextToken } from "@/execution-context/contracts/execution-context.contract.js";
import { Context } from "@/execution-context/implementations/derivables/execution-context/context.js";
import { TokenMap } from "@/execution-context/implementations/derivables/execution-context/token-map.js";
import { callInvocable, UnexpectedError } from "@/utilities/_module-exports.js";

import type {
    Deps,
    DiToken,
    IContainerAdapter,
    RegisterFactoryAdapterSettings,
} from "@/di/contracts/_module-exports.js";
import type { ContextToken } from "@/execution-context/contracts/execution-context.contract.js";

/**
 * IMPORT_PATH: `"eridu-tech/di/eager-container-adapter"`
 * @group Adapters
 */
type TValue = {
    factoryAdapter: RegisterFactoryAdapterSettings;
    optional: boolean;
};
export class EagerContainerAdapter implements IContainerAdapter {
    readonly #registeredFactories = new Context();
    readonly #values = new Map<ContextToken<TValue>, unknown>();

    readonly #diTokenToArgMap = new Map<
        ContextToken,
        Map<ContextToken, string>
    >();

    resolve<TService>(token: ContextToken<TService>): TService | null {
        if (!this.#hasValue(token)) {
            return null;
        }
        return this.#unsafeConvert(this.#getValue(token));
    }

    registerFactory<TService, TDeps extends Deps>(
        settings: RegisterFactoryAdapterSettings<TService, TDeps>,
    ): void {
        const _settings = settings as RegisterFactoryAdapterSettings;

        const token: ContextToken<TValue> = this.convertToContextToken<TValue>(
            _settings.token,
        );

        this.#registeredFactories.put(token, {
            factoryAdapter: _settings,
            optional: settings.token.optional,
        });

        this.#registerDiTokenToArgsMap(_settings);
    }

    convertToContextToken<T1>(token: ContextToken): ContextToken<T1> {
        const _token: ContextToken<T1> = token as ContextToken<T1>;

        return _token;
    }

    #registerDiTokenToArgsMap(settings: RegisterFactoryAdapterSettings) {
        const args: Array<[string, ContextToken]> = Object.entries(
            settings.deps,
        );
        const reversedArgs = new Map<ContextToken, string>();

        for (const [currentKey, diToken] of args) {
            const isDiTokenUsedByPreviousKey = reversedArgs.has(diToken);

            if (isDiTokenUsedByPreviousKey) {
                const previousKey = reversedArgs.get(diToken);
                throw UnexpectedError.create(
                    "Dependency token is used by more than one argument name",
                    {
                        token: diToken,
                        argumentNames: [previousKey, currentKey],
                    },
                );
            }
            reversedArgs.set(diToken, currentKey);
        }

        this.#diTokenToArgMap.set(settings.token, reversedArgs);
    }

    #addFactoriesForMissingNoneOptionalDependency() {
        const factoryTokens = new Set(this.#registeredFactories.keys());
        const dependencyTokens = new Set<ContextToken>();

        for (const token of factoryTokens) {
            const factoryAdapter = this.#getFactoryAdapterSetting(token);
            for (const dependency of this.#getDependencies(factoryAdapter)) {
                dependencyTokens.add(dependency);
            }
        }

        const missingNoneOptionalTokens = [...dependencyTokens].filter(
            (token) =>
                !this.#registeredFactories.getOrFail<TValue>(
                    this.convertToContextToken<TValue>(token),
                ).optional && !factoryTokens.has(token),
        );

        missingNoneOptionalTokens.forEach((missingOptionalToken) => {
            this.#registeredFactories.put<TValue>(
                this.convertToContextToken<TValue>(missingOptionalToken),
                {
                    factoryAdapter: {
                        deps: {},
                        factory: () => {
                            throw UnexpectedError.create(
                                "non-optional dependency token is not registered",
                                missingOptionalToken,
                            );
                        },
                        token: missingOptionalToken,
                    },
                },
            );
        });
    }

    #addFactoriesForMissingOptionalDependency() {
        const factoryTokens = new Set(this.#registeredFactories.keys());
        const dependencyTokens = new Set<ContextToken>();

        for (const token of factoryTokens) {
            const factoryAdapter = this.#getFactoryAdapterSetting(token);
            for (const dependency of this.#getDependencies(factoryAdapter)) {
                dependencyTokens.add(dependency);
            }
        }

        const allTokens = new Set([...dependencyTokens, ...factoryTokens]);
        const missingOptionalTokens = [...allTokens].filter(
            (token) => token.optional && !factoryTokens.has(token),
        );

        const DEFAULT_VALUE_FOR_MISSING_OPTIONAL_NODE = null;

        missingOptionalTokens.forEach((missingOptionalToken) => {
            this.#registeredFactories.set(missingOptionalToken, {
                deps: {},
                factory: () => DEFAULT_VALUE_FOR_MISSING_OPTIONAL_NODE,
                token: missingOptionalToken,
            });
        });
    }

    /**
     * Note: Not handled properly:
     * - J: an optional dependency created with `optionalDiToken(...)` at the
     *   dependency site is a different token reference than the registered
     *   token, so it resolves to `null` even when a same-label service is
     *   registered.
     */
    init(): void {
        this.#addFactoriesForMissingOptionalDependency();
        this.#addFactoriesForMissingNoneOptionalDependency();

        const factoryTokens = new Set(this.#registeredFactories.keys());

        while (factoryTokens.size > 0) {
            const sizeBefore = factoryTokens.size;
            for (const token of factoryTokens) {
                const factoryAdapter = this.#getFactoryAdapterSetting(token);

                const isReadyForInit = this.#isReadyForInit(factoryAdapter);

                if (isReadyForInit) {
                    const value = this.#createNode(factoryAdapter);
                    this.#setValue(factoryAdapter.token, value);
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
        this.#values.clear();
        this.#registeredFactories.clear();
        this.#diTokenToArgMap.clear();
    }

    #unsafeConvert<TService>(value: unknown): TService {
        return value as TService;
    }

    #getFactoryAdapterSetting(
        factoryToken: ContextToken,
    ): RegisterFactoryAdapterSettings<
        unknown,
        Partial<Record<string, unknown>>
    > {
        if (!this.#registeredFactories.has(factoryToken)) {
            throw UnexpectedError.create(
                "factory is not registered",
                factoryToken,
            );
        }

        const factoryAdapterSetting =
            this.#registeredFactories.get(factoryToken);
        if (factoryAdapterSetting === undefined) {
            throw UnexpectedError.create(
                "registered factory is missing",
                factoryToken,
            );
        }
        return factoryAdapterSetting;
    }

    #getDependencies(
        factoryAdapter: RegisterFactoryAdapterSettings<
            unknown,
            Partial<Record<string, unknown>>
        >,
    ): Array<ContextToken> {
        return Object.values(factoryAdapter.deps);
    }

    #getValue(token: ContextToken): unknown {
        if (!this.#values.has(token)) {
            throw UnexpectedError.create("uninitialized value", token);
        }
        return this.#values.get(token);
    }

    #setValue(factoryToken: ContextToken, value: unknown) {
        if (this.#values.has(factoryToken)) {
            throw UnexpectedError.create(
                "value is already initialized",
                factoryToken,
            );
        }

        this.#values.set(factoryToken, value);
    }

    #getArgStr(
        factoryAdapter: RegisterFactoryAdapterSettings<
            unknown,
            Partial<Record<string, unknown>>
        >,
        depsToken: ContextToken,
    ): string {
        if (!this.#diTokenToArgMap.has(factoryAdapter.token)) {
            throw UnexpectedError.create(
                "argument map is missing for factory",
                factoryAdapter.token,
            );
        }
        const factoryDiToArgsMap = this.#diTokenToArgMap.get(
            factoryAdapter.token,
        );

        if (!(factoryDiToArgsMap instanceof Map)) {
            throw UnexpectedError.create(
                "argument map for factory is invalid",
                factoryAdapter.token,
            );
        }

        if (!factoryDiToArgsMap.has(depsToken)) {
            throw UnexpectedError.create(
                "argument name is missing for dependency",
                depsToken,
            );
        }

        const argStr = factoryDiToArgsMap.get(depsToken);

        if (typeof argStr !== "string") {
            throw UnexpectedError.create(
                "argument name for dependency is not a string",
                depsToken,
            );
        }

        return argStr;
    }

    #getArgs(
        factoryAdapter: RegisterFactoryAdapterSettings<
            unknown,
            Partial<Record<string, unknown>>
        >,
    ): Record<string, unknown> {
        const values = this.#getDependencies(factoryAdapter).map(
            (depsToken) => {
                const argStr = this.#getArgStr(factoryAdapter, depsToken);
                return [argStr, this.#getValue(depsToken)] as const;
            },
        );

        const args = Object.fromEntries(values);
        return args;
    }

    #hasValue(token: ContextToken): boolean {
        return this.#values.has(token);
    }

    #isReadyForInit(
        factoryAdapter: RegisterFactoryAdapterSettings<
            unknown,
            Partial<Record<string, unknown>>
        >,
    ): boolean {
        const dependencyTokens = this.#getDependencies(factoryAdapter);

        if (dependencyTokens.length === 0) {
            return true;
        }

        const allDepsInitialized = dependencyTokens.every((token) =>
            this.#hasValue(token),
        );

        return allDepsInitialized;
    }

    #createNode(
        factoryAdapter: RegisterFactoryAdapterSettings<
            unknown,
            Partial<Record<string, unknown>>
        >,
    ): unknown {
        const args = this.#getArgs(factoryAdapter);
        const result = callInvocable(factoryAdapter.factory, args);
        return result;
    }
}
