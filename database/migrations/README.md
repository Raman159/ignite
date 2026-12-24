The initial schema is database/schema.sql. Add numbered forward-only SQL migration files here for future releases; record applied versions in a migration ledger before deploying schema changes. No automatic destructive migration is implemented in this starter.

Migration 010 adds UGC creator profile links for Facebook, Instagram, TikTok, and YouTube.

Migration 004_apify_refresh.sql adds `auto_refresh_enabled`, which the influencer directory reads from each social account. Run `npm run db:migrate` against an existing database before deploying code that reads this field.

Migration 012 adds JSON category arrays for influencers and migrates existing single-category values.

Migration 014 adds an optional gender field to influencer profiles for directory filtering.

Migration 015 adds cached follower counts for creator social profile links.
