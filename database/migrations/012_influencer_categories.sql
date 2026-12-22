SET @categories_column_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'influencers'
      AND COLUMN_NAME = 'categories'
);
SET @categories_migration_sql = IF(
    @categories_column_exists = 0,
    'ALTER TABLE influencers ADD COLUMN categories JSON NULL AFTER category',
    'SELECT 1'
);
PREPARE categories_migration_statement FROM @categories_migration_sql;
EXECUTE categories_migration_statement;
DEALLOCATE PREPARE categories_migration_statement;

UPDATE influencers
SET categories = JSON_ARRAY(category)
WHERE categories IS NULL
  AND category IS NOT NULL
  AND category <> '';
