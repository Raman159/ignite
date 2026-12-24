-- Add an optional gender field for influencer profiles. Safe to retry.
SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'influencers'
      AND COLUMN_NAME = 'gender'
);
SET @migration_sql = IF(
    @column_exists = 0,
    "ALTER TABLE influencers ADD COLUMN gender ENUM ('m', 'f', 'other') NULL AFTER name",
    'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;
