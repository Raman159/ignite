SET @profile_image_provider_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'influencers'
      AND COLUMN_NAME = 'profile_image_provider'
);
SET @profile_image_provider_sql = IF(
    @profile_image_provider_exists = 0,
    'ALTER TABLE influencers ADD COLUMN profile_image_provider ENUM (''facebook'', ''instagram'', ''tiktok'', ''youtube'') NULL AFTER work_url',
    'SELECT 1'
);
PREPARE profile_image_provider_statement FROM @profile_image_provider_sql;
EXECUTE profile_image_provider_statement;
DEALLOCATE PREPARE profile_image_provider_statement;
