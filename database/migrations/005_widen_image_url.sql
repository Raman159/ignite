-- Widen profile_image_url to handle long CDN URLs during download window
ALTER TABLE influencer_social_accounts
  MODIFY COLUMN profile_image_url TEXT NULL;
