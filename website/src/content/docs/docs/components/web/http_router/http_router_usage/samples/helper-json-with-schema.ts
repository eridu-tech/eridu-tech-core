import { HttpRes } from "eridu-tech/http-router";
import { z } from "zod";

const responseSchema = z.object({ name: z.string() });

export const handler = async () => HttpRes.json({ name: "John" }, responseSchema);
