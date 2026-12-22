SET @column_exists = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'influencers'
      AND COLUMN_NAME = 'pr_package_available'
);
SET @migration_sql = IF(
    @column_exists = 0,
    'ALTER TABLE influencers ADD COLUMN pr_package_available BOOLEAN NOT NULL DEFAULT FALSE',
    'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @column_exists = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'influencers'
      AND COLUMN_NAME = 'pr_package_location'
);
SET @migration_sql = IF(
    @column_exists = 0,
    'ALTER TABLE influencers ADD COLUMN pr_package_location VARCHAR(160) NULL',
    'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @column_exists = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'influencers'
      AND COLUMN_NAME = 'tiktok_work_url'
);
SET @migration_sql = IF(
    @column_exists = 0,
    'ALTER TABLE influencers ADD COLUMN tiktok_work_url VARCHAR(500) NULL',
    'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @column_exists = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'influencers'
      AND COLUMN_NAME = 'instagram_reels_url'
);
SET @migration_sql = IF(
    @column_exists = 0,
    'ALTER TABLE influencers ADD COLUMN instagram_reels_url VARCHAR(500) NULL',
    'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @column_exists = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'influencers'
      AND COLUMN_NAME = 'work_url'
);
SET @migration_sql = IF(
    @column_exists = 0,
    'ALTER TABLE influencers ADD COLUMN work_url VARCHAR(500) NULL',
    'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;
