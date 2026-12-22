CREATE TABLE
    IF NOT EXISTS creator_social_links (
        user_id BIGINT UNSIGNED PRIMARY KEY,
        facebook_url VARCHAR(500) NULL,
        instagram_url VARCHAR(500) NULL,
        tiktok_url VARCHAR(500) NULL,
        youtube_url VARCHAR(500) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
