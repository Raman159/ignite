SET @scraping_source_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'influencer_social_accounts'
      AND COLUMN_NAME = 'scraping_source'
);
SET @scraping_source_sql = IF(
    @scraping_source_exists = 0,
    'ALTER TABLE influencer_social_accounts ADD COLUMN scraping_source VARCHAR(191) NULL AFTER source',
    'SELECT 1'
);
PREPARE scraping_source_statement FROM @scraping_source_sql;
EXECUTE scraping_source_statement;
DEALLOCATE PREPARE scraping_source_statement;
