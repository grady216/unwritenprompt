-- Import this file once through Hostinger phpMyAdmin or run pnpm db:setup.
CREATE TABLE IF NOT EXISTS users (
 id VARCHAR(36) PRIMARY KEY,
 email VARCHAR(254) NOT NULL UNIQUE,
 google_sub VARCHAR(255) NULL UNIQUE,
 username VARCHAR(30) NULL UNIQUE,
 avatar MEDIUMTEXT NULL,
 password_hash VARCHAR(200) NOT NULL,
 role VARCHAR(10) NOT NULL DEFAULT 'user',
 banned TINYINT NOT NULL DEFAULT 0,
 quota INT NOT NULL DEFAULT 50,
 created DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS sessions (
 token_hash CHAR(64) PRIMARY KEY,
 owner VARCHAR(36) NOT NULL,
 expires DATETIME NOT NULL,
 INDEX idx_sessions_owner(owner),
 INDEX idx_sessions_expires(expires),
 FOREIGN KEY(owner) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS prompts (
 id VARCHAR(36) PRIMARY KEY,
 owner VARCHAR(36) NOT NULL,
 title VARCHAR(120) NOT NULL,
 content MEDIUMTEXT NOT NULL,
 category VARCHAR(40) NOT NULL DEFAULT 'General',
 media VARCHAR(36),
 media_data MEDIUMBLOB,
 published TINYINT NOT NULL DEFAULT 0,
 featured TINYINT NOT NULL DEFAULT 0,
 created DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX idx_prompts_owner_created(owner,created),
 INDEX idx_prompts_published(published),
 FOREIGN KEY(owner) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS activity (
 id VARCHAR(36) PRIMARY KEY,
 owner VARCHAR(36) NOT NULL,
 action VARCHAR(80) NOT NULL,
 status VARCHAR(20) NOT NULL,
 created DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX idx_activity_owner_created(owner,created),
 INDEX idx_activity_generation_capacity(action,status,created),
 FOREIGN KEY(owner) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS rate_limits (
 bucket CHAR(64) PRIMARY KEY,
 count INT NOT NULL DEFAULT 0,
 window_start DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS settings (
 name VARCHAR(60) PRIMARY KEY,
 value VARCHAR(255) NOT NULL DEFAULT ''
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO settings(name,value) VALUES('admin_bootstrap','pending');
