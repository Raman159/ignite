-- Cache follower counts fetched for public creator social links. Safe to retry.
SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'creator_social_links'
      AND COLUMN_NAME = 'facebook_followers'
);
SET @migration_sql = IF(
    @column_exists = 0,
    'ALTER TABLE creator_social_links ADD COLUMN facebook_followers BIGINT UNSIGNED NULL',
    'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'creator_social_links'
      AND COLUMN_NAME = 'instagram_followers'
);
SET @migration_sql = IF(
    @column_exists = 0,
    'ALTER TABLE creator_social_links ADD COLUMN instagram_followers BIGINT UNSIGNED NULL',
    'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'creator_social_links'
      AND COLUMN_NAME = 'tiktok_followers'
);
SET @migration_sql = IF(
    @column_exists = 0,
    'ALTER TABLE creator_social_links ADD COLUMN tiktok_followers BIGINT UNSIGNED NULL',
    'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'creator_social_links'
      AND COLUMN_NAME = 'youtube_followers'
);
SET @migration_sql = IF(
    @column_exists = 0,
    'ALTER TABLE creator_social_links ADD COLUMN youtube_followers BIGINT UNSIGNED NULL',
    'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;
