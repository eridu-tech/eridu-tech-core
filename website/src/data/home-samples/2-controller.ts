import { HttpRes } from "eridu-tech/http-router";
import { HttpError } from "eridu-tech/http-router/contracts";
import { z } from "zod";

import { UserService } from "./3-service.js";

import type { HttpHandlerFn } from "eridu-tech/http-router/contracts";

export class UserController {
    private static paramsSchema = z.object({ id: z.string().nonempty() });

    constructor(private readonly userService: UserService) {}

    get: HttpHandlerFn = async (args) => {
        const params = args.req.params(UserController.paramsSchema);
        const user = await this.userService.get(params.id);
        if (user === null) {
            throw HttpError.create({
                message: "User not found",
                status: "404",
            });
        }
        return HttpRes.json(user).setStatus(200);
    };

    delete: HttpHandlerFn = async (args) => {
        const params = args.req.params(UserController.paramsSchema);
        await this.userService.delete(params.id);
        return HttpRes.json({ message: "User removed" }).setStatus(200);
    };
}
