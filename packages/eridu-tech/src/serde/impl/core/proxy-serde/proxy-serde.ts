import type {
    IFlexibleSerde,
    ISerdeTransformer,
    SerializedValueBase,
} from "@/serde/contracts/_module-exports.js";
import type { Promisable, ProxyResolverSettings } from "@/utilities/contracts/_module-exports.js";
import type { InvocableFn, OneOrMore } from "@/utilities/impl/core/_module-exports.js";

/**
 * Settings used to construct a {@link ProxySerde}.
 *
 * `get` is invoked to obtain the underlying serde on every operation.
 * `onAfterInit` schedules work to run when the container initializes.
 *
 * @typeParam TSerializedValue - The type of the serialized values.
 *
 *
 */
export type ProxySerdeSettings<TSerializedValue = unknown> = ProxyResolverSettings<
    IFlexibleSerde<TSerializedValue>
> & {
    /**
     * Schedules a listener to run when the container initializes.
     * {@link ProxySerde.registerCustom} uses it to defer transformer
     * registration until the serde returned by `get` is ready.
     */
    onAfterInit: InvocableFn<[listener: InvocableFn<[], Promisable<void>>], void>;
};

/**
 * An {@link IFlexibleSerde} that delegates to a serde resolved through the
 * `get` callback.
 *
 * Register custom transformers with `registerCustom()` before the container
 * initializes; they are applied when `onAfterInit` runs the scheduled
 * registration.
 *
 * @typeParam TSerializedValue - The type of the serialized values.
 *
 *
 */
export class ProxySerde<TSerializedValue = unknown> implements IFlexibleSerde<TSerializedValue> {
    readonly #settings: ProxySerdeSettings<TSerializedValue>;

    constructor(settings: ProxySerdeSettings<TSerializedValue>) {
        this.#settings = settings;
    }

    serialize<TValue>(value: TValue): TSerializedValue {
        return this.#settings.get().serialize(value);
    }

    deserialize<TValue>(serializedValue: TSerializedValue): TValue {
        return this.#settings.get().deserialize(serializedValue);
    }

    registerCustom<TCustomDeserialized, TCustomSerialized extends SerializedValueBase>(
        transformer: ISerdeTransformer<TCustomDeserialized, TCustomSerialized>,
        prefix?: OneOrMore<string>,
    ): this {
        this.#settings.onAfterInit(() => {
            this.#settings.get().registerCustom(transformer, prefix);
        });
        return this;
    }
}
