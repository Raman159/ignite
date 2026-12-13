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