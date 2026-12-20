import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { reviewScene } from "./nebius.server";

const input = z.object({
  scene: z.string().max(20),
  flow: z.enum(["peak", "off"]),
  params: z.record(z.string().max(20), z.string().max(20)).refine((p) => Object.keys(p).length <= 12),
  lang: z.enum(["en", "zh"]),
});

// Public by design (the simulator has no accounts): the prompt is built on the server from
// the scene's own settings, so a caller cannot send free text to the model.
export const reviewSceneWithNebius = createServerFn({ method: "POST" })
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data }) => reviewScene(data, process.env["NEBIUS_API_KEY"]));
