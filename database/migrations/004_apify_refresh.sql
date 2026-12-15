-- Add auto_refresh_enabled flag to influencer_social_accounts
-- Uses a procedure to safely skip if column already exists
DROP PROCEDURE IF EXISTS add_auto_refresh_col;
DELIMITER $$
CREATE PROCEDURE add_auto_refresh_col()
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'influencer_social_accounts'
      AND COLUMN_NAME = 'auto_refresh_enabled'
  ) THEN
    ALTER TABLE influencer_social_accounts
      ADD COLUMN auto_refresh_enabled BOOLEAN NOT NULL DEFAULT TRUE;
  END IF;
END$$
DELIMITER ;
CALL add_auto_refresh_col();
DROP PROCEDURE IF EXISTS add_auto_refresh_col;
