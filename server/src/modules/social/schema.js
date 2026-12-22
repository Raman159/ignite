import { z } from "zod";
export const controllerInput1 = z.object({
  business: z.boolean().optional(),
});

const profileLink = (hosts) =>
  z
    .string()
    .trim()
    .max(500)
    .refine((value) => {
      if (!value) return true;
      try {
        const url = new URL(value);
        return (
          ["http:", "https:"].includes(url.protocol) &&
          hosts.some(
            (host) =>
              url.hostname === host || url.hostname.endsWith("." + host),
          )
        );
      } catch {
        return false;
      }
    }, "Enter a valid link for this social platform.");

export const creatorSocialLinksBody = z.object({
  facebook: profileLink(["facebook.com", "fb.com"]),
  instagram: profileLink(["instagram.com"]),
  tiktok: profileLink(["tiktok.com"]),
  youtube: profileLink(["youtube.com", "youtu.be"]),
});
