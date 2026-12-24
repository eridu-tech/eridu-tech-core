/**
 * Thrown when a value cannot be serialized.
 */
export class UnableToSerializeSerdeError extends Error {
    static create(error: unknown): UnableToSerializeSerdeError {
        return new UnableToSerializeSerdeError(
            `Serialization error "${String(error)}" occurred`,
            error,
        );
    }

    /**
     * Use {@link UnableToSerializeSerdeError.create} instead.
     *
     * @internal
     */
    constructor(message: string, cause?: unknown) {
        super(message, { cause });
        this.name = UnableToSerializeSerdeError.name;
    }
}

/**
 * Thrown when a value cannot be deserialized.
 */
export class UnableToDeserializeSerdeError extends Error {
    static create(error: unknown): UnableToDeserializeSerdeError {
        return new UnableToDeserializeSerdeError(
            `Deserialization error "${String(error)}" occurred`,
            error,
        );
    }

    /**
     * Use {@link UnableToDeserializeSerdeError.create} instead.
     *
     * @internal
     */
    constructor(message: string, cause?: unknown) {
        super(message, { cause });
        this.name = UnableToDeserializeSerdeError.name;
    }
}

/**
 * All serde error classes.
 */
export const SERDE_ERRORS = {
    UnableToSerialize: UnableToSerializeSerdeError,
    UnableToDeserialize: UnableToDeserializeSerdeError,
} as const;

/**
 * Union of all serde errors.
 */
export type AllSerdeErrors = UnableToSerializeSerdeError | UnableToDeserializeSerdeError;

/**
 * Checks whether a value is a serde error.
 */
export function isSerdeError(value: unknown): value is AllSerdeErrors {
    for (const errorClass of Object.values(SERDE_ERRORS)) {
        if (value instanceof errorClass) {
            return true;
        }
    }
    return false;
}
