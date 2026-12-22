SET @display_name_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'influencer_social_accounts'
      AND COLUMN_NAME = 'display_name'
);
SET @display_name_sql = IF(
    @display_name_exists = 0,
    'ALTER TABLE influencer_social_accounts ADD COLUMN display_name VARCHAR(160) NULL AFTER handle',
    'SELECT 1'
);
PREPARE display_name_statement FROM @display_name_sql;
EXECUTE display_name_statement;
DEALLOCATE PREPARE display_name_statement;
