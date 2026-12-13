import { z } from "zod";
import { HttpRes } from "eridu-tech/http-router";

const responseSchema = z.object({ name: z.string() });

export const handler = async () =>
    HttpRes.json({ name: "John" }, responseSchema);
