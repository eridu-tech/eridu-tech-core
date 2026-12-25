import { HttpRes } from "eridu-tech/http-router";

import { container } from "./container.js";

import type { HttpHandlerFn } from "eridu-tech/http-router/contracts";

export class UsersController {
    getUser: HttpHandlerFn = ({ req }) => {
        const { id } = req.params();
        return HttpRes.json({ id });
    };
}

export const usersControllerToken = container.registerValue({
    label: "UsersController",
    value: new UsersController(),
});

await container.init();
