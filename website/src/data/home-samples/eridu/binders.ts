import { bindHttpFactory } from "eridu-tech/http-router";

import { container } from "./container.js";

export const bindHttp = bindHttpFactory(container);
