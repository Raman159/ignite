import { z } from "zod";
import { id } from "../../shared/http.js";
import * as repo from "./creators.repository.js";
const body = (req, schema) => schema.parse(req.body);
const param = (req) => id.parse(req.params.id);
const pageSchema = z.coerce.number().int().min(1).max(10000).default(1);
const page = (req) => pageSchema.parse(req.query.page);
const reply = (data, status = 200) => ({
  data,
  status,
});
export async function listCreators(req) {
  const q = z.string().max(100).default("").parse(req.query.q);
  const industry = req.query.industry ? id.parse(req.query.industry) : null;
  const platform = z
    .enum(["facebook", "instagram", "tiktok", "youtube"])
    .optional()
    .parse(req.query.platform || undefined);
  const sort = z
    .enum(["name", "followers"])
    .default("name")
    .parse(req.query.sort);
  const p = page(req);
  const { data, total } = await repo.searchCreators({
    q,
    industry,
    platform,
    sort,
    p,
  });
  if (data.length) {
    const ids = data.map((x) => x.id);
    const [social, socialLinks] = await Promise.all([
      repo.findSocialAccounts(ids),
      repo.findCreatorSocialLinks(ids),
    ]);
    for (const c of data) {
      const accounts = social
        .filter((a) => String(a.user_id) === String(c.id))
        .map((a) => {
          const m =
            typeof a.metrics === "string" ? JSON.parse(a.metrics) : a.metrics;
          return {
            provider: a.provider,
            followers:
              a.provider === "youtube"
                ? m.subscriber_count
                : a.provider === "tiktok"
                  ? m.follower_count
                  : m.followers_count,
            synced_at: a.synced_at,
          };
        });
      const links = socialLinks.find(
        (item) => String(item.user_id) === String(c.id),
      );
      c.social = ["facebook", "instagram", "tiktok", "youtube"]
        .map((provider) => {
          const account = accounts.find((item) => item.provider === provider);
          const url = links?.[provider + "_url"];
          if (!account && !url) return null;
          return {
            provider,
            url: url || null,
            followers:
              account?.followers ?? links?.[provider + "_followers"] ?? null,
            synced_at: account?.synced_at ?? null,
          };
        })
        .filter(Boolean);
    }
  }
  return reply({
    items: data,
    total: Number(total.total),
    page: p,
  });
}
