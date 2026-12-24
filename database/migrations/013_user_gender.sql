-- Add an account gender field. Safe to retry.
SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'users'
      AND COLUMN_NAME = 'gender'
);
SET @migration_sql = IF(
    @column_exists = 0,
    "ALTER TABLE users ADD COLUMN gender ENUM ('m', 'f', 'other') NOT NULL DEFAULT 'other' AFTER phone",
    'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;
