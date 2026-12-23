/**
 * Bảng của phân hệ DANAVA WEBINAR (migration 16, lib/database.ts). Chỉ THÊM bảng mới, không sửa bảng cũ.
 * - webinars: nội dung từng webinar (JSON WebinarContent, lib/webinar.ts), slug duy nhất.
 * - webinar_sessions: từng buổi; UNIQUE(webinar_id, starts_at) để tạo lịch định kỳ nhiều lần không bị trùng.
 * - webinar_registrations: người đăng ký; UNIQUE(session_id, phone) chống đăng ký trùng cùng buổi.
 * - webinar_registration_activities: nhật ký chăm sóc / đổi trạng thái.
 * - webinar_settings: bật/tắt phân hệ, khối trang chủ…
 * slot_at (migration 17): giờ gốc của buổi định kỳ khi admin dời giờ — để lịch tự tạo không sinh lại buổi cũ.
 */
const UTF8 = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';

export const WEBINAR_TABLES = {
  mysql: [
    `CREATE TABLE IF NOT EXISTS webinars (id VARCHAR(40) PRIMARY KEY, slug VARCHAR(120) NOT NULL, status VARCHAR(16) NOT NULL DEFAULT 'draft', publish_at BIGINT NULL, json MEDIUMTEXT NOT NULL, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL, UNIQUE KEY webinars_slug (slug), INDEX webinars_status (status, updated_at)) ${UTF8}`,
    `CREATE TABLE IF NOT EXISTS webinar_sessions (id VARCHAR(40) PRIMARY KEY, webinar_id VARCHAR(40) NOT NULL, starts_at BIGINT NOT NULL, ends_at BIGINT NOT NULL, capacity INT NOT NULL, status VARCHAR(16) NOT NULL DEFAULT 'open', meet_url VARCHAR(500) NULL, note VARCHAR(300) NULL, slot_at BIGINT NULL, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL, UNIQUE KEY webinar_sessions_slot (webinar_id, starts_at), INDEX webinar_sessions_start (starts_at), CONSTRAINT fk_webinar_sessions_webinar FOREIGN KEY (webinar_id) REFERENCES webinars(id) ON DELETE RESTRICT) ${UTF8}`,
    `CREATE TABLE IF NOT EXISTS webinar_registrations (id VARCHAR(40) PRIMARY KEY, code VARCHAR(16) NOT NULL, webinar_id VARCHAR(40) NOT NULL, session_id VARCHAR(40) NOT NULL, name VARCHAR(150) NOT NULL, phone VARCHAR(20) NOT NULL, email VARCHAR(200) NULL, extra TEXT NULL, utm TEXT NULL, source VARCHAR(255) NULL, status VARCHAR(20) NOT NULL DEFAULT 'registered', owner VARCHAR(150) NULL, note TEXT NULL, lead_id VARCHAR(64) NULL, crm_id VARCHAR(40) NULL, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL, UNIQUE KEY webinar_reg_code (code), UNIQUE KEY webinar_reg_once (session_id, phone), INDEX webinar_reg_webinar (webinar_id, created_at), INDEX webinar_reg_status (status, created_at), CONSTRAINT fk_webinar_reg_session FOREIGN KEY (session_id) REFERENCES webinar_sessions(id) ON DELETE RESTRICT, CONSTRAINT fk_webinar_reg_webinar FOREIGN KEY (webinar_id) REFERENCES webinars(id) ON DELETE RESTRICT) ${UTF8}`,
    `CREATE TABLE IF NOT EXISTS webinar_registration_activities (id VARCHAR(40) PRIMARY KEY, registration_id VARCHAR(40) NOT NULL, kind VARCHAR(30) NOT NULL, text TEXT NULL, actor VARCHAR(150) NULL, created_at BIGINT NOT NULL, INDEX webinar_act_reg (registration_id, created_at), CONSTRAINT fk_webinar_act_reg FOREIGN KEY (registration_id) REFERENCES webinar_registrations(id) ON DELETE CASCADE) ${UTF8}`,
    `CREATE TABLE IF NOT EXISTS webinar_settings (name VARCHAR(64) PRIMARY KEY, value TEXT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ${UTF8}`
  ],
  sqlite: [
    `CREATE TABLE IF NOT EXISTS webinars (id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, status TEXT NOT NULL DEFAULT 'draft', publish_at INTEGER, json TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)`,
    `CREATE TABLE IF NOT EXISTS webinar_sessions (id TEXT PRIMARY KEY, webinar_id TEXT NOT NULL REFERENCES webinars(id), starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL, capacity INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'open', meet_url TEXT, note TEXT, slot_at INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, UNIQUE(webinar_id, starts_at))`,
    'CREATE INDEX IF NOT EXISTS webinar_sessions_start ON webinar_sessions(starts_at)',
    `CREATE TABLE IF NOT EXISTS webinar_registrations (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, webinar_id TEXT NOT NULL REFERENCES webinars(id), session_id TEXT NOT NULL REFERENCES webinar_sessions(id), name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, extra TEXT, utm TEXT, source TEXT, status TEXT NOT NULL DEFAULT 'registered', owner TEXT, note TEXT, lead_id TEXT, crm_id TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, UNIQUE(session_id, phone))`,
    'CREATE INDEX IF NOT EXISTS webinar_reg_webinar ON webinar_registrations(webinar_id, created_at)',
    'CREATE INDEX IF NOT EXISTS webinar_reg_status ON webinar_registrations(status, created_at)',
    `CREATE TABLE IF NOT EXISTS webinar_registration_activities (id TEXT PRIMARY KEY, registration_id TEXT NOT NULL REFERENCES webinar_registrations(id) ON DELETE CASCADE, kind TEXT NOT NULL, text TEXT, actor TEXT, created_at INTEGER NOT NULL)`,
    'CREATE INDEX IF NOT EXISTS webinar_act_reg ON webinar_registration_activities(registration_id, created_at)',
    'CREATE TABLE IF NOT EXISTS webinar_settings (name TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)'
  ]
};

/** Migration 17: thêm cột slot_at (buổi) và publish_at (hẹn giờ xuất bản) cho database đã chạy migration 16 trước khi có cột này */
export const WEBINAR_SLOT_COLUMN = {
  mysql: ['ALTER TABLE webinar_sessions ADD COLUMN slot_at BIGINT NULL', 'ALTER TABLE webinars ADD COLUMN publish_at BIGINT NULL'],
  sqlite: ['ALTER TABLE webinar_sessions ADD COLUMN slot_at INTEGER', 'ALTER TABLE webinars ADD COLUMN publish_at INTEGER']
};

/**
 * Migration 18: thư tự động đã gửi (lib/webinar-mail-run.ts). UNIQUE(registration_id, kind, channel) → mỗi loại thư
 * gửi tối đa một lần cho một người, kể cả khi cron và tiến trình web chạy cùng lúc. Không lưu nội dung thư.
 */
export const WEBINAR_MAIL_TABLE = {
  mysql: [`CREATE TABLE IF NOT EXISTS webinar_messages (id VARCHAR(40) PRIMARY KEY, registration_id VARCHAR(40) NOT NULL, kind VARCHAR(20) NOT NULL, channel VARCHAR(10) NOT NULL DEFAULT 'email', status VARCHAR(10) NOT NULL, attempts INT NOT NULL DEFAULT 1, error VARCHAR(300) NULL, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL, UNIQUE KEY webinar_msg_once (registration_id, kind, channel), INDEX webinar_msg_status (status, updated_at), CONSTRAINT fk_webinar_msg_reg FOREIGN KEY (registration_id) REFERENCES webinar_registrations(id) ON DELETE CASCADE) ${UTF8}`],
  sqlite: [
    `CREATE TABLE IF NOT EXISTS webinar_messages (id TEXT PRIMARY KEY, registration_id TEXT NOT NULL REFERENCES webinar_registrations(id) ON DELETE CASCADE, kind TEXT NOT NULL, channel TEXT NOT NULL DEFAULT 'email', status TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 1, error TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, UNIQUE(registration_id, kind, channel))`,
    'CREATE INDEX IF NOT EXISTS webinar_msg_status ON webinar_messages(status, updated_at)'
  ]
};
