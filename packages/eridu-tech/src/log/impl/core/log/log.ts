import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { LOG_LEVEL, UnableToLogError } from "@/log/contracts/_module-exports.js";
import { TimeSpan } from "@/time-span/impl/core/time-span.js";
import {
    callInvocable,
    getConstructorName,
    isObjectEmpty,
} from "@/utilities/impl/core/_module-exports.js";

import type {
    ContextToken,
    IExecutionContext,
} from "@/execution-context/contracts/_module-exports.js";
import type {
    AllLogLevels,
    FailureLogExtraInfo,
    ILog,
    ILogAdapter,
    LogData,
    LogExtraInfo,
    LogMetadata,
    RunLogSettings,
} from "@/log/contracts/_module-exports.js";
import type { Lazy } from "@/utilities/impl/core/_module-exports.js";

/**
 * Settings shared by {@link Log} instances, without the adapter.
 */
export type LogSettingsBase = {
    /**
     * Holds the spans, scoped metadata, and group name of the active scope, so
     * entries logged inside a scope carry them and entries logged outside do not.
     */
    executionContext: IExecutionContext;
};

/**
 * Settings for {@link Log}.
 */
export type LogSettings = LogSettingsBase & {
    /**
     * One adapter or an iterable of adapters. Multiple adapters are
     * merged, and every entry is forwarded to each of them in order.
     */
    adapter: ILogAdapter;

    /**
     * Execution context token that stores the stack of open span frames.
     *
     * @default
     * ```ts
     * contextToken(`Log.${getConstructorName(adapter)}.spans`)
     * ```
     */
    spansToken?: ContextToken<Array<Frame>>;

    /**
     * Execution context token that stores the metadata of the active scope.
     *
     * @default
     * ```ts
     * contextToken(`Log.${getConstructorName(adapter)}.metadata`)
     * ```
     */
    metadataToken?: ContextToken<LogMetadata>;

    /**
     * Execution context token that stores the group name of the active scope.
     *
     * @default
     * ```ts
     * contextToken(`Log.${getConstructorName(adapter)}.groupName`)
     * ```
     */
    groupNameToken?: ContextToken<string>;
};

/**
 * @internal
 */
type Frame = {
    name: string;
    /**
     * Monotonic timestamp in ms (`performance.now()`); used only for deltas.
     */
    startedAt: number;
};

/**
 * Backend-agnostic log that forwards entries to its adapters.
 *
 * The configured adapters are merged, so every entry reaches each of them in
 * order.
 *
 * `span`, `scopedMetadata`, and `putMetadata` read and write through the
 * execution context, so entries logged inside a scope carry its data and
 * entries logged afterwards do not.
 */
export class Log implements ILog {
    readonly #adapter: ILogAdapter;
    readonly #executionContext: IExecutionContext;
    readonly #spansToken: ContextToken<Array<Frame>>;
    readonly #metadataToken: ContextToken<LogMetadata>;
    readonly #groupNameToken: ContextToken<string>;

    constructor(settings: LogSettings) {
        const {
            adapter,
            executionContext,
            spansToken = contextToken(`Log.${getConstructorName(adapter)}.spans`),
            metadataToken = contextToken(`Log.${getConstructorName(adapter)}.metadata`),
            groupNameToken = contextToken(`Log.${getConstructorName(adapter)}.groupName`),
        } = settings;

        this.#spansToken = spansToken;
        this.#metadataToken = metadataToken;
        this.#groupNameToken = groupNameToken;
        this.#adapter = adapter;
        this.#executionContext = executionContext;
    }

    #getSpans(): Partial<Record<string, TimeSpan>> {
        const frames = this.#executionContext.getOr(this.#spansToken, []);
        const now = performance.now();
        return Object.fromEntries(
            [...frames]
                .reverse()
                .map((frame): [string, TimeSpan] => [
                    frame.name,
                    TimeSpan.fromMilliseconds(now - frame.startedAt),
                ]),
        );
    }

    #getMetadata(): Required<Pick<LogData, "metadata" | "spans">> {
        return {
            spans: this.#getSpans(),
            metadata: this.#executionContext.getOr(this.#metadataToken, {}),
        };
    }

    static #getCurrentDateAsUnixTimestampInMs(): number {
        return performance.timeOrigin + performance.now();
    }

    #getGroupName(): string | undefined {
        return this.#executionContext.get(this.#groupNameToken) ?? undefined;
    }

    #log(level: AllLogLevels, messages: Array<unknown>, extraInfo: FailureLogExtraInfo = {}): void {
        try {
            const { group = this.#getGroupName(), metadata, error } = extraInfo;
            const { metadata: scopedMetadata, spans } = this.#getMetadata();

            const combinedMetadata = {
                ...scopedMetadata,
                ...metadata,
            };
            this.#adapter.log({
                level,
                loggedAt: Log.#getCurrentDateAsUnixTimestampInMs(),
                messages,
                metadata: isObjectEmpty(combinedMetadata) ? undefined : combinedMetadata,
                spans: isObjectEmpty(spans) ? undefined : spans,
                group,
                error,
            });
        } catch (error: unknown) {
            throw UnableToLogError.create(error);
        }
    }

    debug(messages: Array<unknown>, extraInfo?: LogExtraInfo): void {
        this.#log(LOG_LEVEL.DEBUG, messages, extraInfo);
    }

    verbose(messages: Array<unknown>, extraInfo?: LogExtraInfo): void {
        this.#log(LOG_LEVEL.VERBOSE, messages, extraInfo);
    }

    info(messages: Array<unknown>, extraInfo?: LogExtraInfo): void {
        this.#log(LOG_LEVEL.INFO, messages, extraInfo);
    }

    warn(messages: Array<unknown>, extraInfo?: FailureLogExtraInfo): void {
        this.#log(LOG_LEVEL.WARN, messages, extraInfo);
    }

    error(messages: Array<unknown>, extraInfo?: FailureLogExtraInfo): void {
        this.#log(LOG_LEVEL.ERROR, messages, extraInfo);
    }

    fatal(messages: Array<unknown>, extraInfo?: FailureLogExtraInfo): void {
        this.#log(LOG_LEVEL.FATAL, messages, extraInfo);
    }

    #openSpan(name: string): void {
        this.#executionContext.putPush(this.#spansToken, {
            name,
            startedAt: performance.now(),
        });
    }

    #saveMetadata(values: LogMetadata): void {
        const metadata = this.#executionContext.getOr(this.#metadataToken, {});
        this.#executionContext.put(this.#metadataToken, {
            ...metadata,
            ...values,
        });
    }

    #setGroupName(name: string): void {
        this.#executionContext.put(this.#groupNameToken, name);
    }

    run<TValue = void>(invocable: Lazy<TValue>, settings: RunLogSettings = {}): TValue {
        const { group, metadata, span } = settings;
        return this.#executionContext.run(() => {
            if (group !== undefined) {
                this.#setGroupName(group);
            }
            if (metadata !== undefined) {
                this.#saveMetadata(metadata);
            }
            if (span !== undefined) {
                this.#openSpan(span);
            }
            return callInvocable(invocable);
        });
    }

    putMetadata(key: string, value: unknown): void;
    putMetadata(values: LogMetadata): void;
    putMetadata(keyOrValues: string | LogMetadata, value?: unknown): void {
        if (typeof keyOrValues === "string") {
            this.#saveMetadata({
                [keyOrValues]: value,
            });
            return;
        }
        this.#saveMetadata(keyOrValues);
    }
}
