import { z } from "zod";
export const controllerInput1 = z.object({
  business: z.boolean().optional(),
});
