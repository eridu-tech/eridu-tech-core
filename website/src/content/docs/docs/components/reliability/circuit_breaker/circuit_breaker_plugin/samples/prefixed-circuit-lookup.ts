import { MemoryCircuitBreakerAdapter } from "eridu-tech/circuit-breaker/memory-circuit-breaker-adapter";
import { withCircuitBreakerPrefix } from "eridu-tech/circuit-breaker/plugins";
import { withPlugin } from "eridu-tech/middleware";

const adapter = new MemoryCircuitBreakerAdapter();

// Apply the prefix plugin to the adapter
const prefixedAdapter = withPlugin(adapter, withCircuitBreakerPrefix("service-a:"));

await prefixedAdapter.getState("api:users");
// -> looks up circuit "service-a:api:users"
