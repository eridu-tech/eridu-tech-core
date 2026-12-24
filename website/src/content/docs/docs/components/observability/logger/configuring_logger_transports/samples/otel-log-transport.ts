import { logs } from "@opentelemetry/api";
import { OtelLogAdapter } from "eridu-tech/log/otel-log-adapter";

export const otelLogAdapter = new OtelLogAdapter({
    log: logs.getLogger("my-service"),
});
