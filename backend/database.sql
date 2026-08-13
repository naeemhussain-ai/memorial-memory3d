-- Memorial Platform — MySQL Schema
-- Run in cPanel phpMyAdmin

SET NAMES utf8mb4;
SET foreign_key_checks = 0;

CREATE TABLE IF NOT EXISTS users (
    id            CHAR(36)     NOT NULL PRIMARY KEY,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS memorials (
    id            CHAR(36)     NOT NULL PRIMARY KEY,
    slug          VARCHAR(100) NOT NULL UNIQUE,
    owner_id      CHAR(36)     NOT NULL,
    name          VARCHAR(255) NOT NULL,
    birth_date    DATE,
    death_date    DATE,
    bio           TEXT,
    cover_photo   VARCHAR(500),
    profile_photo VARCHAR(500),
    is_private    TINYINT(1)   NOT NULL DEFAULT 0,
    share_token   VARCHAR(60)  NOT NULL UNIQUE,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS memorial_media (
    id           CHAR(36)              NOT NULL PRIMARY KEY,
    memorial_id  CHAR(36)              NOT NULL,
    uploader_id  CHAR(36),
    type         ENUM('photo','video') NOT NULL,
    url          VARCHAR(500)          NOT NULL,
    caption      VARCHAR(500),
    uploaded_at  TIMESTAMP             NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (memorial_id) REFERENCES memorials(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS memorial_stories (
    id           CHAR(36)     NOT NULL PRIMARY KEY,
    memorial_id  CHAR(36)     NOT NULL,
    author_id    CHAR(36),
    author_name  VARCHAR(255) NOT NULL,
    relationship VARCHAR(255),
    title        VARCHAR(500),
    content      TEXT         NOT NULL,
    is_approved  TINYINT(1)   NOT NULL DEFAULT 1,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (memorial_id) REFERENCES memorials(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS memorial_dates (
    id           CHAR(36)     NOT NULL PRIMARY KEY,
    memorial_id  CHAR(36)     NOT NULL,
    label        VARCHAR(255) NOT NULL,
    date         DATE         NOT NULL,
    note         TEXT,
    FOREIGN KEY (memorial_id) REFERENCES memorials(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Add display_name to users
ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name VARCHAR(255) DEFAULT NULL;

-- Add photo_url to memorial_stories (tribute photos)
ALTER TABLE memorial_stories ADD COLUMN IF NOT EXISTS photo_url VARCHAR(500) DEFAULT NULL;

-- Allow owner to explicitly share a story to Discover
ALTER TABLE memorial_stories ADD COLUMN IF NOT EXISTS shared_to_discover TINYINT(1) NOT NULL DEFAULT 0;

-- Story likes table
CREATE TABLE IF NOT EXISTS story_likes (
    id          CHAR(36) NOT NULL PRIMARY KEY,
    story_id    CHAR(36) NOT NULL,
    ip_hash     VARCHAR(64) NOT NULL,
    user_id     CHAR(36) DEFAULT NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_like (story_id, ip_hash),
    FOREIGN KEY (story_id) REFERENCES memorial_stories(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Rate limiting table
CREATE TABLE IF NOT EXISTS rate_limits (
    id         CHAR(36) NOT NULL PRIMARY KEY,
    action     VARCHAR(50) NOT NULL,
    ip_hash    VARCHAR(64) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_rate (action, ip_hash, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Story comments
CREATE TABLE IF NOT EXISTS story_comments (
    id           CHAR(36)     NOT NULL PRIMARY KEY,
    story_id     CHAR(36)     NOT NULL,
    author_name  VARCHAR(255) NOT NULL,
    author_id    CHAR(36)     DEFAULT NULL,
    content      TEXT         NOT NULL,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (story_id) REFERENCES memorial_stories(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- In-app notifications
CREATE TABLE IF NOT EXISTS notifications (
    id         CHAR(36)     NOT NULL PRIMARY KEY,
    user_id    CHAR(36)     NOT NULL,
    type       VARCHAR(50)  NOT NULL,
    message    TEXT         NOT NULL,
    link       VARCHAR(500) DEFAULT NULL,
    is_read    TINYINT(1)   NOT NULL DEFAULT 0,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Memorial view tracking
CREATE TABLE IF NOT EXISTS memorial_views (
    id          CHAR(36)    NOT NULL PRIMARY KEY,
    memorial_id CHAR(36)    NOT NULL,
    ip_hash     VARCHAR(64) NOT NULL,
    viewed_at   TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_views (memorial_id, ip_hash, viewed_at),
    FOREIGN KEY (memorial_id) REFERENCES memorials(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Memorial follows
CREATE TABLE IF NOT EXISTS memorial_follows (
    id          CHAR(36)  NOT NULL PRIMARY KEY,
    user_id     CHAR(36)  NOT NULL,
    memorial_id CHAR(36)  NOT NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_follow (user_id, memorial_id),
    FOREIGN KEY (user_id)     REFERENCES users(id)     ON DELETE CASCADE,
    FOREIGN KEY (memorial_id) REFERENCES memorials(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET foreign_key_checks = 1;
