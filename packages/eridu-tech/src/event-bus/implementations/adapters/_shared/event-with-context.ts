/**
 * @module EventBus
 */

import type { BaseEvent } from "@/event-bus/contracts/_module-exports.js";
import type { ContextEntry } from "@/execution-context/contracts/_module-exports.js";

/**
 * An event payload paired with serialized execution context entries.
 *
 * @internal
 */
export type EventWithContext = {
    event: BaseEvent;
    context: Array<ContextEntry>;
};
