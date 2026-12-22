import { rows, one } from "../../config/database.js";
export const listCampaignsQuery1 = (sql, args = [], db) => rows(sql, args, db);
export const createCampaignQuery1 = (args = [], db) =>
  rows(
    "INSERT INTO campaigns(brand_id,title,description,budget,deadline) VALUES(?,?,?,?,?)",
    args,
    db,
  );
export const updateCampaignQuery1 = (args = [], db) =>
  one("SELECT * FROM campaigns WHERE id=? AND brand_id=? FOR UPDATE", args, db);
export const updateCampaignQuery2 = (args = [], db) =>
  rows("UPDATE campaigns SET status=? WHERE id=?", args, db);
export const campaignRecipientsQuery1 = (args = [], db) =>
  rows(
    "SELECT id FROM users WHERE role='ugc_creator' AND active=1 AND approved_at IS NOT NULL AND email_verified_at IS NOT NULL",
    args,
    db,
  );
export const campaignRecipientsQuery2 = (args = [], db) =>
  rows(
    "SELECT DISTINCT creator_id id FROM campaign_applications WHERE campaign_id=?",
    args,
    db,
  );
export const applyToCampaignQuery1 = (args = [], db) =>
  one(
    "SELECT * FROM campaigns WHERE id=? AND status='published' AND deadline>=UTC_DATE() FOR UPDATE",
    args,
    db,
  );
export const applyToCampaignQuery2 = (args = [], db) =>
  rows(
    "INSERT INTO campaign_applications(campaign_id,creator_id,pitch) VALUES(?,?,?)",
    args,
    db,
  );
export const listApplicationsQuery1 = (args = [], db) =>
  one("SELECT * FROM campaigns WHERE id=?", args, db);
export const listApplicationsQuery2 = (args = [], db) =>
  rows(
    "SELECT * FROM campaign_applications WHERE campaign_id=? AND creator_id=?",
    args,
    db,
  );
export const listApplicationsQuery3 = (args = [], db) =>
  rows(
    "SELECT a.*,u.name creator_name FROM campaign_applications a JOIN users u ON u.id=a.creator_id WHERE a.campaign_id=? ORDER BY a.id DESC",
    args,
    db,
  );
export const answerApplicationQuery1 = (args = [], db) =>
  one(
    "SELECT a.* FROM campaign_applications a JOIN campaigns c ON c.id=a.campaign_id WHERE a.id=? AND c.brand_id=? FOR UPDATE",
    args,
    db,
  );
export const answerApplicationQuery2 = (args = [], db) =>
  rows("UPDATE campaign_applications SET status=? WHERE id=?", args, db);
