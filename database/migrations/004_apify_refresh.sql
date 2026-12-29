-- Add auto_refresh_enabled flag to influencer_social_accounts
SET @auto_refresh_column_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'influencer_social_accounts'
    AND COLUMN_NAME = 'auto_refresh_enabled'
);
SET @auto_refresh_migration_sql = IF(
  @auto_refresh_column_exists = 0,
  'ALTER TABLE influencer_social_accounts ADD COLUMN auto_refresh_enabled BOOLEAN NOT NULL DEFAULT TRUE',
  'SELECT 1'
);
PREPARE auto_refresh_migration_statement FROM @auto_refresh_migration_sql;
EXECUTE auto_refresh_migration_statement;
DEALLOCATE PREPARE auto_refresh_migration_statement;
