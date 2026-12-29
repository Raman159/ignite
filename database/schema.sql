CREATE TABLE
    IF NOT EXISTS users (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        role ENUM ('super_admin', 'admin', 'company', 'ugc_creator') NOT NULL,
        name VARCHAR(160) NOT NULL,
        email VARCHAR(254) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        phone VARCHAR(30),
        gender ENUM ('m', 'f', 'other') NOT NULL DEFAULT 'other',
        bio TEXT,
        province VARCHAR(80),
        district VARCHAR(80),
        active BOOLEAN NOT NULL DEFAULT TRUE,
        email_verified_at DATETIME NULL,
        approved_at DATETIME NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX discovery_idx (role, active, approved_at, name)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS sessions (
        id CHAR(36) PRIMARY KEY,
        user_id BIGINT UNSIGNED NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        INDEX (user_id, expires_at)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS auth_tokens (
        token_hash CHAR(64) PRIMARY KEY,
        user_id BIGINT UNSIGNED NOT NULL,
        purpose ENUM ('verify', 'reset') NOT NULL,
        expires_at DATETIME NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        INDEX (user_id, purpose)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS industries (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS user_industries (
        user_id BIGINT UNSIGNED NOT NULL,
        industry_id INT UNSIGNED NOT NULL,
        PRIMARY KEY (user_id, industry_id),
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        FOREIGN KEY (industry_id) REFERENCES industries (id) ON DELETE CASCADE
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS conversations (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        brand_id BIGINT UNSIGNED NOT NULL,
        creator_id BIGINT UNSIGNED NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (brand_id, creator_id),
        FOREIGN KEY (brand_id) REFERENCES users (id) ON DELETE CASCADE,
        FOREIGN KEY (creator_id) REFERENCES users (id) ON DELETE CASCADE,
        INDEX (creator_id)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS messages (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        conversation_id BIGINT UNSIGNED NOT NULL,
        sender_id BIGINT UNSIGNED NOT NULL,
        client_id CHAR(36) NOT NULL,
        body TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        read_at DATETIME NULL,
        UNIQUE (sender_id, client_id),
        INDEX (conversation_id, id),
        FOREIGN KEY (conversation_id) REFERENCES conversations (id) ON DELETE CASCADE,
        FOREIGN KEY (sender_id) REFERENCES users (id) ON DELETE CASCADE
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS notifications (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id BIGINT UNSIGNED NOT NULL,
        type VARCHAR(50) NOT NULL,
        body VARCHAR(500) NOT NULL,
        entity_id BIGINT UNSIGNED NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        read_at DATETIME NULL,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        INDEX (user_id, read_at, id)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS quote_requests (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        brand_id BIGINT UNSIGNED NOT NULL,
        creator_id BIGINT UNSIGNED NOT NULL,
        message TEXT NOT NULL,
        status ENUM ('pending', 'accepted', 'declined') DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (brand_id) REFERENCES users (id) ON DELETE CASCADE,
        FOREIGN KEY (creator_id) REFERENCES users (id) ON DELETE CASCADE,
        INDEX (brand_id, id),
        INDEX (creator_id, id)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS campaigns (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        brand_id BIGINT UNSIGNED NOT NULL,
        title VARCHAR(160) NOT NULL,
        description TEXT NOT NULL,
        budget DECIMAL(12, 2) NOT NULL,
        deadline DATE NOT NULL,
        status ENUM (
            'draft',
            'published',
            'in_progress',
            'completed',
            'cancelled'
        ) DEFAULT 'draft',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (brand_id) REFERENCES users (id) ON DELETE CASCADE,
        INDEX (status, deadline),
        INDEX (brand_id, id)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS campaign_applications (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        campaign_id BIGINT UNSIGNED NOT NULL,
        creator_id BIGINT UNSIGNED NOT NULL,
        pitch TEXT NOT NULL,
        status ENUM ('pending', 'accepted', 'declined') DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (campaign_id, creator_id),
        FOREIGN KEY (campaign_id) REFERENCES campaigns (id) ON DELETE CASCADE,
        FOREIGN KEY (creator_id) REFERENCES users (id) ON DELETE CASCADE
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS support_tickets (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id BIGINT UNSIGNED NOT NULL,
        subject VARCHAR(160) NOT NULL,
        message TEXT NOT NULL,
        status ENUM ('open', 'closed') DEFAULT 'open',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        INDEX (user_id, id)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS ideas (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id BIGINT UNSIGNED NOT NULL,
        body TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        INDEX (user_id, id)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- v0.2.0 social integration tables
CREATE TABLE
    IF NOT EXISTS social_accounts (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id BIGINT UNSIGNED NOT NULL,
        provider ENUM ('facebook', 'instagram', 'tiktok', 'youtube') NOT NULL,
        open_id VARCHAR(191) CHARACTER
        SET
            ascii COLLATE ascii_bin NOT NULL,
            access_token TEXT NOT NULL,
            refresh_token TEXT NULL,
            expires_at DATETIME NULL,
            metrics JSON NOT NULL,
            status ENUM ('connected', 'reconnect', 'error') NOT NULL DEFAULT 'connected',
            synced_at DATETIME NULL,
            attempted_at DATETIME NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE (user_id, provider),
            UNIQUE (provider, open_id),
            INDEX (attempted_at),
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS creator_social_links (
        user_id BIGINT UNSIGNED PRIMARY KEY,
        facebook_url VARCHAR(500) NULL,
        instagram_url VARCHAR(500) NULL,
        tiktok_url VARCHAR(500) NULL,
        youtube_url VARCHAR(500) NULL,
        facebook_followers BIGINT UNSIGNED NULL,
        instagram_followers BIGINT UNSIGNED NULL,
        tiktok_followers BIGINT UNSIGNED NULL,
        youtube_followers BIGINT UNSIGNED NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS social_metrics_history (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        account_id BIGINT UNSIGNED NOT NULL,
        metrics JSON NOT NULL,
        captured_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (account_id, captured_at),
        FOREIGN KEY (account_id) REFERENCES social_accounts (id) ON DELETE CASCADE
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS oauth_states (
        state_hash CHAR(64) PRIMARY KEY,
        user_id BIGINT UNSIGNED NOT NULL,
        session_id CHAR(36) NOT NULL,
        provider ENUM ('facebook', 'instagram', 'tiktok', 'youtube') NOT NULL,
        verifier VARCHAR(128) NULL,
        expires_at DATETIME NOT NULL,
        INDEX (expires_at),
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS social_sync_logs (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        account_id BIGINT UNSIGNED NOT NULL,
        outcome ENUM ('success', 'error', 'reconnect') NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (account_id, created_at),
        FOREIGN KEY (account_id) REFERENCES social_accounts (id) ON DELETE CASCADE
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE
    IF NOT EXISTS influencers (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(160) NOT NULL,
        gender ENUM ('m', 'f', 'other') NULL,
        bio TEXT NULL,
        category VARCHAR(100) NULL,
        categories JSON NULL,
        location VARCHAR(160) NULL,
        pr_package_available BOOLEAN NOT NULL DEFAULT FALSE,
        pr_package_location VARCHAR(160) NULL,
        tiktok_work_url VARCHAR(500) NULL,
        instagram_reels_url VARCHAR(500) NULL,
        work_url VARCHAR(500) NULL,
        profile_image_provider ENUM ('facebook', 'instagram', 'tiktok', 'youtube') NULL,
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
        display_name VARCHAR(160) NULL,
            profile_url VARCHAR(500) NULL,
            profile_image_url VARCHAR(500) NULL,
            followers BIGINT UNSIGNED NULL,
            source ENUM ('manual', 'api') NOT NULL DEFAULT 'manual',
            scraping_source VARCHAR(191) NULL,
            fetched_at DATETIME NULL,
            auto_refresh_enabled BOOLEAN NOT NULL DEFAULT TRUE,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE (provider, external_id),
            UNIQUE (provider, handle),
            UNIQUE (influencer_id, provider),
            FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE,
            INDEX (provider, followers)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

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