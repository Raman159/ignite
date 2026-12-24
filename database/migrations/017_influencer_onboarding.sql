-- Influencer onboarding extended tables. Safe to retry.

-- Form tokens for registration and edit links
CREATE TABLE IF NOT EXISTS influencer_form_tokens (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    token_hash CHAR(64) NOT NULL UNIQUE,
    token_type ENUM('registration', 'edit') NOT NULL DEFAULT 'registration',
    influencer_id BIGINT UNSIGNED NULL,
    status ENUM('active', 'submitted', 'expired', 'revoked') NOT NULL DEFAULT 'active',
    expires_at DATETIME NOT NULL,
    submitted_at DATETIME NULL,
    created_by BIGINT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
    INDEX (token_hash),
    INDEX (status, expires_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Extended onboarding profile (one row per influencer)
CREATE TABLE IF NOT EXISTS influencer_onboarding (
    influencer_id BIGINT UNSIGNED PRIMARY KEY,
    -- Profile
    display_name VARCHAR(160) NULL,
    legal_name VARCHAR(160) NULL,
    email VARCHAR(254) NULL,
    phone VARCHAR(30) NULL,
    whatsapp VARCHAR(30) NULL,
    contact_preference ENUM('email', 'phone', 'whatsapp') NULL,
    country VARCHAR(100) NULL,
    province VARCHAR(80) NULL,
    district VARCHAR(80) NULL,
    city VARCHAR(80) NULL,
    languages JSON NULL,
    niches JSON NULL,
    creator_types JSON NULL,
    age_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    -- Representation
    representation ENUM('self', 'manager', 'agency') NULL,
    manager_name VARCHAR(160) NULL,
    manager_email VARCHAR(254) NULL,
    manager_phone VARCHAR(30) NULL,
    agency_name VARCHAR(160) NULL,
    -- PR delivery
    pr_dispatch_requested BOOLEAN NOT NULL DEFAULT FALSE,
    pr_delivery_address TEXT NULL,
    pr_delivery_notes TEXT NULL,
    -- Consent & permissions
    terms_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    terms_accepted_at DATETIME NULL,
    privacy_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    marketing_consent BOOLEAN NOT NULL DEFAULT FALSE,
    public_profile_permission BOOLEAN NOT NULL DEFAULT FALSE,
    portfolio_display_permission BOOLEAN NOT NULL DEFAULT FALSE,
    advertising_disclosure_agreed BOOLEAN NOT NULL DEFAULT FALSE,
    -- Review status
    review_status ENUM('draft','submitted','in_review','verified','needs_update','suspended') NOT NULL DEFAULT 'draft',
    submitted_at DATETIME NULL,
    reviewed_at DATETIME NULL,
    reviewed_by BIGINT UNSIGNED NULL,
    -- Timestamps
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Rate cards / services & rates
CREATE TABLE IF NOT EXISTS influencer_rate_cards (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    influencer_id BIGINT UNSIGNED NOT NULL,
    service_type VARCHAR(100) NULL,
    platform VARCHAR(50) NULL,
    deliverable_format VARCHAR(100) NULL,
    quantity SMALLINT UNSIGNED NULL,
    duration_seconds INT UNSIGNED NULL,
    pricing_unit VARCHAR(50) NULL,
    currency CHAR(3) NULL,
    pricing_method ENUM('fixed','negotiable','package') NULL,
    production_mode VARCHAR(50) NULL,
    production_tier VARCHAR(50) NULL,
    package_price DECIMAL(12,2) NULL,
    production_fee DECIMAL(12,2) NULL,
    publishing_fee DECIMAL(12,2) NULL,
    talent_fee DECIMAL(12,2) NULL,
    cross_posting BOOLEAN NULL,
    stories_included BOOLEAN NULL,
    collaboration_fee DECIMAL(12,2) NULL,
    permanence VARCHAR(50) NULL,
    rights_package VARCHAR(100) NULL,
    tax_treatment VARCHAR(50) NULL,
    valid_until DATE NULL,
    notes TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE,
    INDEX (influencer_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Production packages
CREATE TABLE IF NOT EXISTS influencer_production_packages (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    influencer_id BIGINT UNSIGNED NOT NULL,
    package_name VARCHAR(160) NULL,
    tier VARCHAR(50) NULL,
    camera_equipment TEXT NULL,
    resolution VARCHAR(50) NULL,
    aspect_ratios JSON NULL,
    audio VARCHAR(100) NULL,
    lighting VARCHAR(100) NULL,
    crew VARCHAR(100) NULL,
    editing VARCHAR(100) NULL,
    scriptwriting BOOLEAN NULL,
    voiceover BOOLEAN NULL,
    subtitles BOOLEAN NULL,
    graphics BOOLEAN NULL,
    licensed_music BOOLEAN NULL,
    location VARCHAR(160) NULL,
    props BOOLEAN NULL,
    talent VARCHAR(100) NULL,
    raw_footage BOOLEAN NULL,
    delivery_formats JSON NULL,
    revisions SMALLINT UNSIGNED NULL,
    turnaround_days SMALLINT UNSIGNED NULL,
    sample_urls JSON NULL,
    addons JSON NULL,
    quality_review_status VARCHAR(50) NULL,
    notes TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE,
    INDEX (influencer_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Brand relationships
CREATE TABLE IF NOT EXISTS influencer_brand_relationships (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    influencer_id BIGINT UNSIGNED NOT NULL,
    brand_name VARCHAR(160) NULL,
    parent_company VARCHAR(160) NULL,
    category VARCHAR(100) NULL,
    status ENUM('current','past','pending') NULL,
    exclusivity ENUM('yes','no','uncertain') NULL,
    restrictions TEXT NULL,
    territories JSON NULL,
    notes TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE,
    INDEX (influencer_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Portfolio works
CREATE TABLE IF NOT EXISTS influencer_portfolio_works (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    influencer_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(160) NULL,
    client_name VARCHAR(160) NULL,
    work_url VARCHAR(500) NULL,
    creator_role VARCHAR(100) NULL,
    disclosure_permitted BOOLEAN NULL,
    notes TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE,
    INDEX (influencer_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Ventures (businesses, podcasts, shows, other)
CREATE TABLE IF NOT EXISTS influencer_ventures (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    influencer_id BIGINT UNSIGNED NOT NULL,
    venture_type ENUM('business','podcast','show','other') NOT NULL DEFAULT 'other',
    name VARCHAR(160) NULL,
    description TEXT NULL,
    url VARCHAR(500) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE,
    INDEX (influencer_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Rights & terms
CREATE TABLE IF NOT EXISTS influencer_rights_terms (
    influencer_id BIGINT UNSIGNED PRIMARY KEY,
    organic_reposting ENUM('yes','no','ask') NULL,
    paid_advertising ENUM('yes','no','ask') NULL,
    creator_handle_ads ENUM('yes','no','ask') NULL,
    usage_duration VARCHAR(100) NULL,
    usage_territory VARCHAR(160) NULL,
    usage_channels JSON NULL,
    editing_permitted ENUM('yes','no','minor_only') NULL,
    ai_likeness ENUM('yes','no','ask') NULL,
    raw_footage_rights ENUM('yes','no','ask') NULL,
    exclusivity_pricing DECIMAL(12,2) NULL,
    exclusivity_currency CHAR(3) NULL,
    revision_terms TEXT NULL,
    reshoot_terms TEXT NULL,
    cancellation_policy TEXT NULL,
    payment_terms TEXT NULL,
    advance_percentage SMALLINT UNSIGNED NULL,
    tax_registered BOOLEAN NULL,
    tax_number VARCHAR(50) NULL,
    currency CHAR(3) NULL,
    travel_policy TEXT NULL,
    barter_accepted BOOLEAN NULL,
    barter_preferences TEXT NULL,
    pr_gifting_accepted BOOLEAN NULL,
    pr_gifting_preferences TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Availability
CREATE TABLE IF NOT EXISTS influencer_availability (
    influencer_id BIGINT UNSIGNED PRIMARY KEY,
    availability_status ENUM('available','unavailable','limited') NULL,
    next_available_date DATE NULL,
    notice_period_days SMALLINT UNSIGNED NULL,
    monthly_capacity SMALLINT UNSIGNED NULL,
    available_days JSON NULL,
    timezone VARCHAR(60) NULL,
    travel_willing BOOLEAN NULL,
    remote_production BOOLEAN NULL,
    preferred_industries JSON NULL,
    excluded_industries JSON NULL,
    campaign_preferences TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Blackout periods
CREATE TABLE IF NOT EXISTS influencer_blackout_periods (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    influencer_id BIGINT UNSIGNED NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason VARCHAR(255) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE,
    INDEX (influencer_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Consent events log
CREATE TABLE IF NOT EXISTS influencer_consent_events (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    influencer_id BIGINT UNSIGNED NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    consent_version VARCHAR(20) NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    details JSON NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (influencer_id) REFERENCES influencers (id) ON DELETE CASCADE,
    INDEX (influencer_id, created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
