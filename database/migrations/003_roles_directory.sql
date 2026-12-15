-- Stop application and back up database before applying. DDL commits implicitly.
-- Transitional enum preserves existing IDs and foreign keys. Safe to retry if interrupted.
ALTER TABLE users MODIFY role ENUM (
    'super_admin',
    'admin',
    'brand',
    'creator',
    'company',
    'ugc_creator'
) NOT NULL;

UPDATE users
SET
    role = 'company'
WHERE
    role = 'brand';

UPDATE users
SET
    role = 'ugc_creator'
WHERE
    role = 'creator';

ALTER TABLE users MODIFY role ENUM ('super_admin', 'admin', 'company', 'ugc_creator') NOT NULL;

CREATE TABLE
    IF NOT EXISTS influencers (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(160) NOT NULL,
        bio TEXT NULL,
        category VARCHAR(100) NULL,
        location VARCHAR(160) NULL,
        active BOOLEAN NOT NULL DEFAULT TRUE,
        created_by BIGINT UNSIGNED NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
        INDEX directory_idx (active, name)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS influencer_social_accounts (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        influencer_id BIGINT UNSIGNED NOT NULL,
        provider ENUM ('facebook', 'instagram', 'tiktok', 'youtube') NOT NULL,
        external_id VARCHAR(191) CHARACTER
        SET
            ascii COLLATE ascii_bin NULL,
            handle VARCHAR(100) NULL,
            profile_url VARCHAR(500) NULL,
            profile_image_url VARCHAR(500) NULL,
            followers BIGINT UNSIGNED NULL,
            source ENUM ('manual', 'api') NOT NULL DEFAULT 'manual',
            fetched_at DATETIME NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE (provider, external_id),
            UNIQUE (provider, handle),
            UNIQUE (influencer_id, provider),
            FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE,
            INDEX (provider, followers)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;