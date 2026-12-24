import { Router } from "express";
import { requireAuth, approved } from "../auth/middleware.js";
import profile from "../modules/profile/profile.routes.js";
import industries from "../modules/industries/industries.routes.js";
import creators from "../modules/creators/creators.routes.js";
import dashboard from "../modules/dashboard/dashboard.routes.js";
import conversations from "../modules/conversations/conversations.routes.js";
import notifications from "../modules/notifications/notifications.routes.js";
import quotes from "../modules/quotes/quotes.routes.js";
import campaigns from "../modules/campaigns/campaigns.routes.js";
import support from "../modules/support/support.routes.js";
import ideas from "../modules/ideas/ideas.routes.js";
import admin from "../modules/admin/admin.routes.js";
import influencers from "../modules/influencers/influencers.routes.js";
import youtube from "../modules/youtube/youtube.routes.js";
import { adminRouter as onboarding } from "../modules/onboarding/onboarding.routes.js";
export const api = Router();
api.use(requireAuth);
api.use(profile, industries);
api.use(approved);
api.use(
  creators,
  dashboard,
  conversations,
  notifications,
  quotes,
  campaigns,
  support,
  ideas,
  admin,
  influencers,
  youtube,
  onboarding,
);
