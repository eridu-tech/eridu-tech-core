/**
 * @module BackoffPolicy
 */

import {
    resolveConstantBackoffSettings,
    serializeConstantBackoffSettings,
} from "@/backoff-policies/impl/core/constant-backoff/_module.js";
import {
    resolveExponentialBackoffSettings,
    serializeExponentialBackoffSettings,
} from "@/backoff-policies/impl/core/exponential-backoff/_module.js";
import {
    resolveLinearBackoffSettings,
    serializeLinearBackoffSettings,
} from "@/backoff-policies/impl/core/linear-backoff/_module.js";
import {
    resolvePolynomialBackoffSettings,
    serializePolynomialBackoffSettings,
} from "@/backoff-policies/impl/core/polynomial-backoff/_module.js";
import { BACKOFFS } from "@/backoff-policies/impl/core/types.js";

import type {
    BackoffSettingsEnum,
    SerializedBackoffSettingsEnum,
} from "@/backoff-policies/impl/core/types.js";

/**
 * @internal
 */
export function resolveBackoffSettingsEnum(
    settings: BackoffSettingsEnum,
): Required<BackoffSettingsEnum> {
    if (settings.type === BACKOFFS.CONSTANT) {
        return {
            type: BACKOFFS.CONSTANT,
            ...resolveConstantBackoffSettings(settings),
        };
    }
    if (settings.type === BACKOFFS.EXPONENTIAL) {
        return {
            type: BACKOFFS.EXPONENTIAL,
            ...resolveExponentialBackoffSettings(settings),
        };
    }
    if (settings.type === BACKOFFS.LINEAR) {
        return {
            type: BACKOFFS.LINEAR,
            ...resolveLinearBackoffSettings(settings),
        };
    }
    return {
        type: BACKOFFS.POLYNOMIAL,
        ...resolvePolynomialBackoffSettings(settings),
    };
}

/**
 * @internal
 */
export function serializeBackoffSettingsEnum(
    settings: BackoffSettingsEnum,
): Required<SerializedBackoffSettingsEnum> {
    if (settings.type === BACKOFFS.CONSTANT) {
        return {
            type: BACKOFFS.CONSTANT,
            ...serializeConstantBackoffSettings(settings),
        };
    }
    if (settings.type === BACKOFFS.EXPONENTIAL) {
        return {
            type: BACKOFFS.EXPONENTIAL,
            ...serializeExponentialBackoffSettings(settings),
        };
    }
    if (settings.type === BACKOFFS.LINEAR) {
        return {
            type: BACKOFFS.LINEAR,
            ...serializeLinearBackoffSettings(settings),
        };
    }
    return {
        type: BACKOFFS.POLYNOMIAL,
        ...serializePolynomialBackoffSettings(settings),
    };
}
