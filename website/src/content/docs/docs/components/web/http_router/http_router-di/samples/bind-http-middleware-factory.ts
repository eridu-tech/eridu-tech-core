import { requestLogToken } from "./middleware.js";
import { bindHttpMiddleware, router } from "./proxy-http-router.js";

router.use(bindHttpMiddleware(requestLogToken));
