/**
 * Bảng của DANAVA CAMPAIGN PLATFORM (migration 19, lib/database.ts). Chỉ THÊM bảng mới, không sửa bảng cũ.
 * - campaigns: một chiến dịch; `draft` và `published` là hai bản JSON tách nhau (CampaignDoc, lib/campaign.ts):
 *   sửa nháp không đổi trang đang chạy. `version` tăng mỗi lần lưu nháp; `published_version` = bản nháp đã xuất bản.
 * - campaign_revisions: ảnh chụp mỗi lần xuất bản / khôi phục → khôi phục phiên bản trước.
 * - campaign_settings: cờ hệ thống (đã tạo chiến dịch mẫu…) và cấu hình phân hệ về sau.
 * Đăng ký webinar KHÔNG có bảng riêng: dùng webinar_registrations (utm.campaign = slug chiến dịch).
 *
 * Rollback migration (chỉ khi cần gỡ hẳn phân hệ, sau khi đã sao lưu):
 *   DROP TABLE campaign_revisions; DROP TABLE campaigns; DROP TABLE campaign_settings; DELETE FROM schema_migrations WHERE version=19;
 */
const UTF8 = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';

export const CAMPAIGN_TABLES = {
  mysql: [
    `CREATE TABLE IF NOT EXISTS campaigns (id VARCHAR(40) PRIMARY KEY, slug VARCHAR(120) NOT NULL, name VARCHAR(200) NOT NULL, category VARCHAR(80) NULL, owner VARCHAR(150) NULL, status VARCHAR(16) NOT NULL DEFAULT 'draft', starts_at BIGINT NULL, ends_at BIGINT NULL, publish_at BIGINT NULL, webinar_id VARCHAR(40) NULL, draft MEDIUMTEXT NOT NULL, published MEDIUMTEXT NULL, version INT NOT NULL DEFAULT 1, published_version INT NULL, published_at BIGINT NULL, published_by VARCHAR(150) NULL, created_at BIGINT NOT NULL, created_by VARCHAR(150) NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL, UNIQUE KEY campaigns_slug (slug), INDEX campaigns_status (status, updated_at)) ${UTF8}`,
    `CREATE TABLE IF NOT EXISTS campaign_revisions (id VARCHAR(40) PRIMARY KEY, campaign_id VARCHAR(40) NOT NULL, version INT NOT NULL, kind VARCHAR(16) NOT NULL, doc MEDIUMTEXT NOT NULL, note VARCHAR(300) NULL, created_at BIGINT NOT NULL, created_by VARCHAR(150) NULL, INDEX campaign_rev_campaign (campaign_id, created_at), CONSTRAINT fk_campaign_rev FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE) ${UTF8}`,
    `CREATE TABLE IF NOT EXISTS campaign_settings (name VARCHAR(64) PRIMARY KEY, value TEXT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ${UTF8}`
  ],
  sqlite: [
    `CREATE TABLE IF NOT EXISTS campaigns (id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, category TEXT, owner TEXT, status TEXT NOT NULL DEFAULT 'draft', starts_at INTEGER, ends_at INTEGER, publish_at INTEGER, webinar_id TEXT, draft TEXT NOT NULL, published TEXT, version INTEGER NOT NULL DEFAULT 1, published_version INTEGER, published_at INTEGER, published_by TEXT, created_at INTEGER NOT NULL, created_by TEXT, updated_at INTEGER NOT NULL, updated_by TEXT)`,
    'CREATE INDEX IF NOT EXISTS campaigns_status ON campaigns(status, updated_at)',
    `CREATE TABLE IF NOT EXISTS campaign_revisions (id TEXT PRIMARY KEY, campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE, version INTEGER NOT NULL, kind TEXT NOT NULL, doc TEXT NOT NULL, note TEXT, created_at INTEGER NOT NULL, created_by TEXT)`,
    'CREATE INDEX IF NOT EXISTS campaign_rev_campaign ON campaign_revisions(campaign_id, created_at)',
    'CREATE TABLE IF NOT EXISTS campaign_settings (name TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)'
  ]
};
