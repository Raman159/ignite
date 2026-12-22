CREATE TABLE
    IF NOT EXISTS influencer_videos (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        influencer_id BIGINT UNSIGNED NOT NULL,
        platform ENUM ('instagram', 'tiktok') NOT NULL,
        video_id VARCHAR(191) CHARACTER
        SET
            ascii COLLATE ascii_bin NOT NULL,
            video_url VARCHAR(1000) NOT NULL,
            thumbnail_url VARCHAR(1000) NULL,
            caption TEXT NULL,
            views BIGINT UNSIGNED NULL,
            likes BIGINT UNSIGNED NULL,
            published_at DATETIME NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE (influencer_id, platform, video_id),
            FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE,
            INDEX (influencer_id, platform, published_at)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS influencer_video_syncs (
        influencer_id BIGINT UNSIGNED NOT NULL,
        platform ENUM ('instagram', 'tiktok') NOT NULL,
        source_url VARCHAR(500) NULL,
        last_attempted_at DATETIME NULL,
        last_succeeded_at DATETIME NULL,
        last_error VARCHAR(500) NULL,
        PRIMARY KEY (influencer_id, platform),
        FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
