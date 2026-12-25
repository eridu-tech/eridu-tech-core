import { withCacheFactory, withInvalidationFactory } from "eridu-tech/cache/middlewares";

import { container } from "./container.js";
import { cacheResolverToken } from "./resolvers.js";

const cache = container.resolveOrFail(cacheResolverToken);

export const withCache = withCacheFactory(cache);
export const withInvalidation = withInvalidationFactory(cache);
