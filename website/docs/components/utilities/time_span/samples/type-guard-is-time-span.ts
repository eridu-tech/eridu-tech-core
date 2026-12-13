import { isTimeSpan } from "eridu-tech/time-span";

function format(value: unknown): string {
    if (isTimeSpan(value)) {
        // `value` is narrowed to ITimeSpan.
        return `${String(value.TO_MILLISECONDS())}ms`;
    }
    return "not a time span";
}
