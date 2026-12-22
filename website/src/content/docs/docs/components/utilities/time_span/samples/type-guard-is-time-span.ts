import { isTimeSpan } from "eridu-tech/time-span";
import { TO_MILLISECONDS } from "eridu-tech/time-span/contracts";

function format(value: unknown): string {
    if (isTimeSpan(value)) {
        // `value` is narrowed to ITimeSpan.
        return `${String(value[TO_MILLISECONDS]())}ms`;
    }
    return "not a time span";
}
