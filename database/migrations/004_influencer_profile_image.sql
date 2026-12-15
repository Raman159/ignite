SET @profile_image_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'influencer_social_accounts'
      AND COLUMN_NAME = 'profile_image_url'
);
SET @profile_image_sql = IF(
    @profile_image_exists = 0,
    'ALTER TABLE influencer_social_accounts ADD COLUMN profile_image_url VARCHAR(500) NULL AFTER profile_url',
    'SELECT 1'
);
PREPARE profile_image_statement FROM @profile_image_sql;
EXECUTE profile_image_statement;
DEALLOCATE PREPARE profile_image_statement;
