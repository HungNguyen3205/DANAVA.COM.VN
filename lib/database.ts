import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {initial,validateContent,siteView,type SiteData} from './content.ts';
import {normalizeContent} from './content-defaults.ts';
import {MAX_TRANSLATIONS,textHash,type ForeignLocale} from './i18n.ts';
import { WEBINAR_MAIL_TABLE, WEBINAR_SLOT_COLUMN, WEBINAR_TABLES } from './webinar-tables.ts';
import { CAMPAIGN_TABLES } from './campaign-tables.ts';
import { nextLeadState, type LeadAssignState, type LeadAssignUpdate } from './lead-assign.ts';
import { LEAD_ALIVE_SQL, LEAD_EDIT_FIELDS, LEAD_TRASH_SQL, changedFields, parseTrash, trashStatus, type LeadEditField, type LeadInfo } from './lead-edit.ts';

/*
 * Lớp lưu trữ dùng chung cho hai môi trường:
 * - MySQL/MariaDB khi có đủ biến DANAVA_DB_HOST, DANAVA_DB_NAME, DANAVA_DB_USER (production cPanel).
 * - SQLite (node:sqlite) trong DANAVA_DATA_DIR khi không cấu hình MySQL (máy local, test).
 * Mọi câu SQL bên dưới viết theo cú pháp chung chạy được trên cả hai.
 */
type Row = Record<string, unknown>;
export type Sql = {
  kind: 'mysql' | 'sqlite';
  all<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  get<T = Row>(sql: string, params?: unknown[]): Promise<T | undefined>;
  run(sql: string, params?: unknown[]): Promise<void>;
  /** Chạy fn trong một transaction có khóa ghi; fn nhận kết nối riêng của transaction. */
  tx<T>(fn: (sql: Sql) => Promise<T>): Promise<T>;
};

const usesMysql = () => !!(process.env.DANAVA_DB_HOST && process.env.DANAVA_DB_NAME && process.env.DANAVA_DB_USER);

const MYSQL_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS content (
    id INT PRIMARY KEY,
    json LONGTEXT NOT NULL,
    revision INT NOT NULL DEFAULT 1,
    published_revision INT NOT NULL DEFAULT 1,
    draft_json LONGTEXT NULL,
    draft_revision INT NOT NULL DEFAULT 1
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS leads (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(64) NULL,
    service VARCHAR(255) NULL,
    message TEXT NOT NULL,
    created_at BIGINT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'new',
    business_type VARCHAR(255) NULL,
    source VARCHAR(255) NULL,
    assigned_to VARCHAR(255) NULL,
    assigned_note TEXT NULL,
    INDEX leads_created (created_at),
    INDEX leads_phone (phone)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token VARCHAR(128) PRIMARY KEY,
    csrf VARCHAR(64) NOT NULL,
    expires BIGINT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS attempts (
    id VARCHAR(64) PRIMARY KEY,
    count INT NOT NULL,
    until BIGINT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS visits (
    id VARCHAR(64) PRIMARY KEY,
    visitor VARCHAR(64) NOT NULL,
    session VARCHAR(64) NOT NULL,
    path VARCHAR(255) NOT NULL,
    source VARCHAR(255) NOT NULL,
    started BIGINT NOT NULL,
    last BIGINT NOT NULL,
    seconds INT NOT NULL DEFAULT 0,
    INDEX visits_started (started),
    INDEX visits_visitor (visitor, started)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
];

const SQLITE_SCHEMA = `PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS content (id INTEGER PRIMARY KEY CHECK(id=1), json TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1, published_revision INTEGER NOT NULL DEFAULT 1, draft_json TEXT, draft_revision INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS leads (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT, service TEXT, message TEXT NOT NULL, created_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new');
CREATE INDEX IF NOT EXISTS leads_created ON leads(created_at);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, csrf TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS attempts (id TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS visits (id TEXT PRIMARY KEY, visitor TEXT NOT NULL, session TEXT NOT NULL, path TEXT NOT NULL, source TEXT NOT NULL, started INTEGER NOT NULL, last INTEGER NOT NULL, seconds INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS visits_started ON visits(started);`;

/*
 * Migration có phiên bản (bảng schema_migrations). Mỗi bước chạy lại an toàn:
 *  - chỉ TẠO bảng/cột mới (IF NOT EXISTS; cột đã có thì bỏ qua lỗi trùng), không xóa, không đổi kiểu dữ liệu cũ;
 *  - bản build cũ vẫn chạy được trên database đã nâng cấp (bỏ qua bảng/cột mới).
 * Khôi phục: xem docs/NANG-CAP-ADMIN-2026-11.md (sao lưu trước khi triển khai; quay về bản cũ không cần đổi database).
 */
const UTF8 = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
/** Bảng của DANAVA Web Builder (migration 6); lib/builder/store.ts tạo lại khi server chạy từ trước khi có migration. */
export const BUILDER_SCHEMA = {
  mysql: [
    `CREATE TABLE IF NOT EXISTS bw_workspaces (id VARCHAR(40) PRIMARY KEY, name VARCHAR(150) NOT NULL, created_at BIGINT NOT NULL, created_by VARCHAR(150) NULL) ${UTF8}`,
    `CREATE TABLE IF NOT EXISTS bw_members (workspace_id VARCHAR(40) NOT NULL, user_id VARCHAR(64) NOT NULL, role VARCHAR(16) NOT NULL, created_at BIGINT NOT NULL, PRIMARY KEY (workspace_id, user_id), INDEX bw_members_user (user_id)) ${UTF8}`,
    `CREATE TABLE IF NOT EXISTS bw_sites (id VARCHAR(40) PRIMARY KEY, workspace_id VARCHAR(40) NOT NULL, name VARCHAR(150) NOT NULL, slug VARCHAR(60) NOT NULL, kind VARCHAR(16) NOT NULL, template VARCHAR(40) NOT NULL, draft_json LONGTEXT NOT NULL, draft_rev INT NOT NULL DEFAULT 1, published_version INT NULL, published_rev INT NULL, published_at BIGINT NULL, settings_json TEXT NULL, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL, trashed_at BIGINT NULL, UNIQUE KEY bw_sites_slug (slug), INDEX bw_sites_ws (workspace_id, updated_at)) ${UTF8}`,
    `CREATE TABLE IF NOT EXISTS bw_versions (id VARCHAR(40) PRIMARY KEY, site_id VARCHAR(40) NOT NULL, version INT NOT NULL, json LONGTEXT NOT NULL, created_at BIGINT NOT NULL, author VARCHAR(150) NULL, note VARCHAR(300) NULL, UNIQUE KEY bw_versions_site (site_id, version)) ${UTF8}`,
    `CREATE TABLE IF NOT EXISTS bw_assets (id VARCHAR(40) PRIMARY KEY, workspace_id VARCHAR(40) NOT NULL, file VARCHAR(80) NOT NULL, name VARCHAR(200) NOT NULL, alt VARCHAR(300) NULL, bytes INT NOT NULL, width INT NULL, height INT NULL, created_at BIGINT NOT NULL, created_by VARCHAR(150) NULL, INDEX bw_assets_ws (workspace_id, created_at)) ${UTF8}`,
    `CREATE TABLE IF NOT EXISTS bw_leads (id VARCHAR(40) PRIMARY KEY, site_id VARCHAR(40) NOT NULL, workspace_id VARCHAR(40) NOT NULL, page_path VARCHAR(120) NULL, name VARCHAR(150) NOT NULL, phone VARCHAR(40) NOT NULL, email VARCHAR(200) NULL, message TEXT NULL, status VARCHAR(16) NOT NULL DEFAULT 'new', created_at BIGINT NOT NULL, updated_at BIGINT NULL, updated_by VARCHAR(150) NULL, INDEX bw_leads_ws (workspace_id, created_at), INDEX bw_leads_site (site_id, created_at)) ${UTF8}`
  ],
  sqlite: [
    'CREATE TABLE IF NOT EXISTS bw_workspaces (id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at INTEGER NOT NULL, created_by TEXT)',
    'CREATE TABLE IF NOT EXISTS bw_members (workspace_id TEXT NOT NULL, user_id TEXT NOT NULL, role TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (workspace_id, user_id))',
    'CREATE TABLE IF NOT EXISTS bw_sites (id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, template TEXT NOT NULL, draft_json TEXT NOT NULL, draft_rev INTEGER NOT NULL DEFAULT 1, published_version INTEGER, published_rev INTEGER, published_at INTEGER, settings_json TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT, trashed_at INTEGER)',
    'CREATE INDEX IF NOT EXISTS bw_sites_ws ON bw_sites(workspace_id, updated_at)',
    'CREATE TABLE IF NOT EXISTS bw_versions (id TEXT PRIMARY KEY, site_id TEXT NOT NULL, version INTEGER NOT NULL, json TEXT NOT NULL, created_at INTEGER NOT NULL, author TEXT, note TEXT, UNIQUE(site_id, version))',
    'CREATE TABLE IF NOT EXISTS bw_assets (id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, file TEXT NOT NULL, name TEXT NOT NULL, alt TEXT, bytes INTEGER NOT NULL, width INTEGER, height INTEGER, created_at INTEGER NOT NULL, created_by TEXT)',
    'CREATE INDEX IF NOT EXISTS bw_assets_ws ON bw_assets(workspace_id, created_at)',
    "CREATE TABLE IF NOT EXISTS bw_leads (id TEXT PRIMARY KEY, site_id TEXT NOT NULL, workspace_id TEXT NOT NULL, page_path TEXT, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, message TEXT, status TEXT NOT NULL DEFAULT 'new', created_at INTEGER NOT NULL, updated_at INTEGER, updated_by TEXT)",
    'CREATE INDEX IF NOT EXISTS bw_leads_ws ON bw_leads(workspace_id, created_at)'
  ]
};

type Migration = { version: number; name: string; mysql: string[]; sqlite: string[]; data?: (sql: Sql) => Promise<void> };
const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'phien-ban-noi-dung-tai-khoan-nhat-ky',
    mysql: [
      `CREATE TABLE IF NOT EXISTS content_revisions (
        id VARCHAR(64) PRIMARY KEY,
        revision INT NOT NULL,
        kind VARCHAR(16) NOT NULL,
        json LONGTEXT NOT NULL,
        created_at BIGINT NOT NULL,
        author_id VARCHAR(64) NULL,
        author_name VARCHAR(150) NULL,
        note VARCHAR(500) NULL,
        INDEX content_revisions_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(64) PRIMARY KEY,
        username VARCHAR(64) NOT NULL,
        name VARCHAR(150) NOT NULL,
        role VARCHAR(16) NOT NULL,
        password_hash VARCHAR(300) NOT NULL,
        active TINYINT NOT NULL DEFAULT 1,
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL,
        last_login BIGINT NULL,
        UNIQUE KEY users_username (username)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE IF NOT EXISTS audit_log (
        id VARCHAR(64) PRIMARY KEY,
        at BIGINT NOT NULL,
        actor_id VARCHAR(64) NULL,
        actor_name VARCHAR(150) NULL,
        action VARCHAR(64) NOT NULL,
        target VARCHAR(255) NULL,
        detail TEXT NULL,
        INDEX audit_log_at (at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      'ALTER TABLE sessions ADD COLUMN user_id VARCHAR(64) NULL',
      'ALTER TABLE sessions ADD COLUMN role VARCHAR(16) NULL',
      'ALTER TABLE sessions ADD COLUMN name VARCHAR(150) NULL',
      'ALTER TABLE content ADD COLUMN draft_updated_at BIGINT NULL',
      'ALTER TABLE content ADD COLUMN draft_author VARCHAR(150) NULL'
    ],
    sqlite: [
      'CREATE TABLE IF NOT EXISTS content_revisions (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, kind TEXT NOT NULL, json TEXT NOT NULL, created_at INTEGER NOT NULL, author_id TEXT, author_name TEXT, note TEXT)',
      'CREATE INDEX IF NOT EXISTS content_revisions_created ON content_revisions(created_at)',
      'CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, name TEXT NOT NULL, role TEXT NOT NULL, password_hash TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, last_login INTEGER)',
      'CREATE TABLE IF NOT EXISTS audit_log (id TEXT PRIMARY KEY, at INTEGER NOT NULL, actor_id TEXT, actor_name TEXT, action TEXT NOT NULL, target TEXT, detail TEXT)',
      'CREATE INDEX IF NOT EXISTS audit_log_at ON audit_log(at)',
      'ALTER TABLE sessions ADD COLUMN user_id TEXT',
      'ALTER TABLE sessions ADD COLUMN role TEXT',
      'ALTER TABLE sessions ADD COLUMN name TEXT',
      'ALTER TABLE content ADD COLUMN draft_updated_at INTEGER',
      'ALTER TABLE content ADD COLUMN draft_author TEXT'
    ],
    // Dữ liệu đang công khai trở thành phiên bản published ban đầu; mã chỉnh sửa không nhỏ hơn revision công khai.
    data: async sql => {
      const row = await sql.get<{ json: string; revision: number }>('SELECT json, revision FROM content WHERE id=1');
      if (!row) return;
      await sql.run('UPDATE content SET draft_revision=revision WHERE id=1 AND draft_revision<revision');
      const has = await sql.get('SELECT id FROM content_revisions LIMIT 1');
      if (!has) {
        await sql.run('INSERT INTO content_revisions(id, revision, kind, json, created_at, author_id, author_name, note) VALUES(?, ?, ?, ?, ?, ?, ?, ?)',
          ['rev_baseline_' + Number(row.revision), Number(row.revision), 'baseline', row.json, Date.now(), 'system', 'Hệ thống', 'Phiên bản công khai tại thời điểm nâng cấp hệ quản trị']);
      }
    }
  },
  {
    // Phương án thiết kế phòng tập do khách lưu / gửi (phòng lab /bao-gia-setup-phong-gym/, lib/gym-designs.ts)
    version: 2,
    name: 'phuong-an-phong-tap',
    mysql: [
      `CREATE TABLE IF NOT EXISTS gym_designs (
        code VARCHAR(16) PRIMARY KEY,
        token_hash VARCHAR(64) NOT NULL,
        version INT NOT NULL,
        json LONGTEXT NOT NULL,
        preview MEDIUMTEXT NULL,
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL,
        INDEX gym_designs_updated (updated_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    ],
    sqlite: [
      'CREATE TABLE IF NOT EXISTS gym_designs (code TEXT PRIMARY KEY, token_hash TEXT NOT NULL, version INTEGER NOT NULL, json TEXT NOT NULL, preview TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)',
      'CREATE INDEX IF NOT EXISTS gym_designs_updated ON gym_designs(updated_at)'
    ]
  },
  {
    // Hồ sơ năng lực từng thành viên (lib/staff-page.ts) + tài khoản gắn với một người trong Đội ngũ (SiteData.staff[].id)
    version: 3,
    name: 'ho-so-nang-luc-nhan-vien',
    mysql: [
      `CREATE TABLE IF NOT EXISTS staff_pages (
        staff_id VARCHAR(100) PRIMARY KEY,
        json MEDIUMTEXT NOT NULL,
        published TINYINT NOT NULL DEFAULT 0,
        updated_at BIGINT NOT NULL,
        updated_by VARCHAR(150) NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      'ALTER TABLE users ADD COLUMN staff_id VARCHAR(100) NULL'
    ],
    sqlite: [
      'CREATE TABLE IF NOT EXISTS staff_pages (staff_id TEXT PRIMARY KEY, json TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL, updated_by TEXT)',
      'ALTER TABLE users ADD COLUMN staff_id TEXT'
    ]
  },
  {
    // Thông tin nội bộ của thành viên (ngày sinh) — không nằm trong nội dung website công khai (lib/staff-private.ts)
    version: 4,
    name: 'thong-tin-noi-bo-nhan-su',
    mysql: ['CREATE TABLE IF NOT EXISTS staff_private (staff_id VARCHAR(100) PRIMARY KEY, birthday VARCHAR(5) NULL, updated_at BIGINT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'],
    sqlite: ['CREATE TABLE IF NOT EXISTS staff_private (staff_id TEXT PRIMARY KEY, birthday TEXT, updated_at INTEGER NOT NULL)']
  },
  {
    // Sổ landing LadiPage: link + mật khẩu xem trước, khách hàng, trạng thái (lib/ladi-sites-db.ts) — nội bộ, chỉ admin
    version: 5,
    name: 'so-landing-ladipage',
    mysql: ['CREATE TABLE IF NOT EXISTS ladi_sites (id VARCHAR(40) PRIMARY KEY, json TEXT NOT NULL, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'],
    sqlite: ['CREATE TABLE IF NOT EXISTS ladi_sites (id TEXT PRIMARY KEY, json TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)']
  },
  {
    // DANAVA Web Builder (lib/builder/store.ts): không gian làm việc, thành viên, website khách, phiên bản xuất bản, ảnh, khách liên hệ.
    // Tách hẳn khỏi bảng content của website DANAVA: website khách không bao giờ ghi đè lên nhau hay lên danava.com.vn.
    version: 6,
    name: 'web-builder',
    mysql: BUILDER_SCHEMA.mysql,
    sqlite: BUILDER_SCHEMA.sqlite
  },
  {
    // Kho tri thức ANNA (lib/anna-kb-db.ts — giữ câu lệnh giống KB_TABLE ở đó): bản đang soạn + bản đã duyệt mỗi bài
    version: 7,
    name: 'kho-tri-thuc-anna',
    mysql: ['CREATE TABLE IF NOT EXISTS anna_articles (id VARCHAR(40) PRIMARY KEY, draft_json MEDIUMTEXT NOT NULL, live_json MEDIUMTEXT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'],
    sqlite: ['CREATE TABLE IF NOT EXISTS anna_articles (id TEXT PRIMARY KEY, draft_json TEXT NOT NULL, live_json TEXT, updated_at INTEGER NOT NULL, updated_by TEXT)']
  },
  {
    // Kho tài liệu ANNA (lib/anna-docs-db.ts — giữ câu lệnh giống DOCS_TABLE ở đó): chữ đọc từ file + nhãn công khai / cần duyệt
    version: 8,
    name: 'kho-tai-lieu-anna',
    mysql: ['CREATE TABLE IF NOT EXISTS anna_docs (id VARCHAR(40) PRIMARY KEY, name VARCHAR(200) NOT NULL, ext VARCHAR(8) NOT NULL, size BIGINT NOT NULL, label VARCHAR(10) NOT NULL, active TINYINT NOT NULL DEFAULT 1, chars INT NOT NULL, truncated TINYINT NOT NULL DEFAULT 0, body MEDIUMTEXT NOT NULL, created_at BIGINT NOT NULL, created_by VARCHAR(150) NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL, drafted_at BIGINT NULL, drafted INT NOT NULL DEFAULT 0) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'],
    sqlite: ['CREATE TABLE IF NOT EXISTS anna_docs (id TEXT PRIMARY KEY, name TEXT NOT NULL, ext TEXT NOT NULL, size INTEGER NOT NULL, label TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, chars INTEGER NOT NULL, truncated INTEGER NOT NULL DEFAULT 0, body TEXT NOT NULL, created_at INTEGER NOT NULL, created_by TEXT, updated_at INTEGER NOT NULL, updated_by TEXT, drafted_at INTEGER, drafted INTEGER NOT NULL DEFAULT 0)']
  },
  {
    // Vector ý nghĩa (Gemini Embedding) của bài và đoạn tài liệu (lib/gemini-embed.ts — giữ câu lệnh giống VECTORS_TABLE ở đó)
    version: 9,
    name: 'vector-anna',
    mysql: ['CREATE TABLE IF NOT EXISTS anna_vectors (k CHAR(40) PRIMARY KEY, vec MEDIUMTEXT NOT NULL, created_at BIGINT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=ascii'],
    sqlite: ['CREATE TABLE IF NOT EXISTS anna_vectors (k TEXT PRIMARY KEY, vec TEXT NOT NULL, created_at INTEGER NOT NULL)']
  },
  {
    // Vòng học ANNA: câu chưa trả lời được / bị khách chê (lib/anna-gaps-db.ts — giữ câu lệnh giống GAPS_TABLE ở đó)
    version: 10,
    name: 'vong-hoc-anna',
    mysql: ['CREATE TABLE IF NOT EXISTS anna_gaps (k CHAR(40) PRIMARY KEY, question TEXT NOT NULL, context TEXT NULL, answer TEXT NULL, gaps INT NOT NULL DEFAULT 0, unhelpful INT NOT NULL DEFAULT 0, first_at BIGINT NOT NULL, last_at BIGINT NOT NULL, status VARCHAR(10) NOT NULL, article_id VARCHAR(40) NULL, handled_by VARCHAR(150) NULL, handled_at BIGINT NULL, INDEX anna_gaps_last (last_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'],
    sqlite: ['CREATE TABLE IF NOT EXISTS anna_gaps (k TEXT PRIMARY KEY, question TEXT NOT NULL, context TEXT, answer TEXT, gaps INTEGER NOT NULL DEFAULT 0, unhelpful INTEGER NOT NULL DEFAULT 0, first_at INTEGER NOT NULL, last_at INTEGER NOT NULL, status TEXT NOT NULL, article_id TEXT, handled_by TEXT, handled_at INTEGER)', 'CREATE INDEX IF NOT EXISTS anna_gaps_last ON anna_gaps(last_at)']
  },
  {
    // CRM khách hàng: thông tin, sản phẩm đã mua + thời hạn, hợp đồng, nhật ký chăm sóc (lib/crm-db.ts — giữ câu lệnh giống CRM_TABLE ở đó)
    version: 11,
    name: 'crm-khach-hang',
    mysql: ['CREATE TABLE IF NOT EXISTS crm_customers (id VARCHAR(40) PRIMARY KEY, json MEDIUMTEXT NOT NULL, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'],
    sqlite: ['CREATE TABLE IF NOT EXISTS crm_customers (id TEXT PRIMARY KEY, json TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)']
  },
  {
    // Hộp thư gửi email nhắc gia hạn (nhiều Gmail; mật khẩu ứng dụng mã hoá) — lib/crm-mailbox-db.ts, giữ câu lệnh giống MAILBOX_TABLE ở đó
    version: 12,
    name: 'crm-hop-thu-gui',
    mysql: ['CREATE TABLE IF NOT EXISTS crm_mailboxes (id VARCHAR(40) PRIMARY KEY, json TEXT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'],
    sqlite: ['CREATE TABLE IF NOT EXISTS crm_mailboxes (id TEXT PRIMARY KEY, json TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)']
  },
  {
    // Hồ sơ nhân sự nội bộ: cấp bậc, phòng ban, SĐT, email, trạng thái (lib/staff-hr.ts — giữ câu lệnh giống HR_TABLE ở đó)
    version: 13,
    name: 'ho-so-nhan-su-noi-bo',
    mysql: ['CREATE TABLE IF NOT EXISTS staff_hr (staff_id VARCHAR(100) PRIMARY KEY, json TEXT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'],
    sqlite: ['CREATE TABLE IF NOT EXISTS staff_hr (staff_id TEXT PRIMARY KEY, json TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)']
  },
  {
    // Khóa API AI nhập trong quản trị, mã hoá (lib/ai-keys.ts — giữ câu lệnh giống SECRETS_TABLE ở đó)
    version: 14,
    name: 'khoa-api-ai',
    mysql: ['CREATE TABLE IF NOT EXISTS app_secrets (name VARCHAR(64) PRIMARY KEY, value TEXT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'],
    sqlite: ['CREATE TABLE IF NOT EXISTS app_secrets (name TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)']
  },
  {
    // Soạn bài viết: tự lưu + brief, phiên bản nháp, hẹn giờ, kết quả audit (lib/posts-db.ts — giữ câu lệnh giống POST_TABLES ở đó)
    version: 15,
    name: 'soan-bai-viet',
    mysql: [
      `CREATE TABLE IF NOT EXISTS post_work (post_id VARCHAR(100) PRIMARY KEY, json MEDIUMTEXT NULL, brief MEDIUMTEXT NULL, rev INT NOT NULL DEFAULT 0, base VARCHAR(40) NULL, session VARCHAR(40) NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ${UTF8}`,
      `CREATE TABLE IF NOT EXISTS post_versions (id VARCHAR(40) PRIMARY KEY, post_id VARCHAR(100) NOT NULL, json MEDIUMTEXT NOT NULL, created_at BIGINT NOT NULL, author VARCHAR(150) NULL, INDEX post_versions_post (post_id, created_at)) ${UTF8}`,
      `CREATE TABLE IF NOT EXISTS post_schedule (post_id VARCHAR(100) PRIMARY KEY, json MEDIUMTEXT NOT NULL, run_at BIGINT NOT NULL, status VARCHAR(10) NOT NULL, error VARCHAR(500) NULL, actor_id VARCHAR(64) NULL, actor_name VARCHAR(150) NULL, updated_at BIGINT NOT NULL, INDEX post_schedule_due (status, run_at)) ${UTF8}`,
      `CREATE TABLE IF NOT EXISTS post_audits (id VARCHAR(40) PRIMARY KEY, url VARCHAR(300) NOT NULL, tool VARCHAR(20) NOT NULL, status VARCHAR(10) NOT NULL, requested_at BIGINT NOT NULL, requested_by VARCHAR(150) NULL, started_at BIGINT NULL, finished_at BIGINT NULL, result MEDIUMTEXT NULL, error VARCHAR(500) NULL, INDEX post_audits_url (url, requested_at), INDEX post_audits_status (status, requested_at)) ${UTF8}`
    ],
    sqlite: [
      'CREATE TABLE IF NOT EXISTS post_work (post_id TEXT PRIMARY KEY, json TEXT, brief TEXT, rev INTEGER NOT NULL DEFAULT 0, base TEXT, session TEXT, updated_at INTEGER NOT NULL, updated_by TEXT)',
      'CREATE TABLE IF NOT EXISTS post_versions (id TEXT PRIMARY KEY, post_id TEXT NOT NULL, json TEXT NOT NULL, created_at INTEGER NOT NULL, author TEXT)',
      'CREATE INDEX IF NOT EXISTS post_versions_post ON post_versions(post_id, created_at)',
      'CREATE TABLE IF NOT EXISTS post_schedule (post_id TEXT PRIMARY KEY, json TEXT NOT NULL, run_at INTEGER NOT NULL, status TEXT NOT NULL, error TEXT, actor_id TEXT, actor_name TEXT, updated_at INTEGER NOT NULL)',
      'CREATE TABLE IF NOT EXISTS post_audits (id TEXT PRIMARY KEY, url TEXT NOT NULL, tool TEXT NOT NULL, status TEXT NOT NULL, requested_at INTEGER NOT NULL, requested_by TEXT, started_at INTEGER, finished_at INTEGER, result TEXT, error TEXT)',
      'CREATE INDEX IF NOT EXISTS post_audits_url ON post_audits(url, requested_at)'
    ]
  },
  {
    // DANAVA WEBINAR: webinar, buổi, người đăng ký, nhật ký, cài đặt (lib/webinar-db.ts — giữ câu lệnh giống WEBINAR_TABLES ở đó)
    version: 16,
    name: 'webinar',
    mysql: WEBINAR_TABLES.mysql,
    sqlite: WEBINAR_TABLES.sqlite
  },
  {
    // Buổi webinar dời giờ: nhớ giờ gốc của lịch định kỳ (lib/webinar-tables.ts WEBINAR_SLOT_COLUMN)
    version: 17,
    name: 'webinar-slot-goc',
    mysql: WEBINAR_SLOT_COLUMN.mysql,
    sqlite: WEBINAR_SLOT_COLUMN.sqlite
  },
  {
    // Email tự động của webinar: nhớ thư đã gửi để không gửi trùng (lib/webinar-tables.ts WEBINAR_MAIL_TABLE)
    version: 18,
    name: 'webinar-email-tu-dong',
    mysql: WEBINAR_MAIL_TABLE.mysql,
    sqlite: WEBINAR_MAIL_TABLE.sqlite
  },
  {
    // DANAVA CAMPAIGN PLATFORM: chiến dịch (nháp / xuất bản tách nhau), lịch sử phiên bản, cài đặt (lib/campaign-tables.ts)
    version: 19,
    name: 'campaign-platform',
    mysql: CAMPAIGN_TABLES.mysql,
    sqlite: CAMPAIGN_TABLES.sqlite
  },
  {
    // Thả cảm xúc bài blog (lib/post-reactions-db.ts): mỗi khách ẩn danh (mã băm) một cảm xúc cho mỗi bài.
    // Chỉ thêm bảng mới; gỡ bỏ: DROP TABLE post_reactions (không bảng nào khác phụ thuộc).
    version: 20,
    name: 'cam-xuc-bai-viet',
    mysql: [`CREATE TABLE IF NOT EXISTS post_reactions (post_id VARCHAR(100) NOT NULL, visitor CHAR(64) NOT NULL, reaction VARCHAR(10) NOT NULL, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL, PRIMARY KEY (post_id, visitor)) ${UTF8}`],
    sqlite: ['CREATE TABLE IF NOT EXISTS post_reactions (post_id TEXT NOT NULL, visitor TEXT NOT NULL, reaction TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (post_id, visitor))']
  }
];

const DUPLICATE = /duplicate column|already exists|ER_DUP_FIELDNAME|ER_TABLE_EXISTS/i;

async function migrate(sql: Sql) {
  if (sql.kind === 'mysql') {
    await sql.run(`CREATE TABLE IF NOT EXISTS schema_migrations (version INT PRIMARY KEY, name VARCHAR(200) NOT NULL, applied_at BIGINT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  } else {
    await sql.run('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at INTEGER NOT NULL)');
  }
  const done = new Set((await sql.all<{ version: number }>('SELECT version FROM schema_migrations')).map(r => Number(r.version)));
  for (const m of MIGRATIONS) {
    if (done.has(m.version)) continue;
    for (const statement of sql.kind === 'mysql' ? m.mysql : m.sqlite) {
      try { await sql.run(statement); } catch (e) { if (!DUPLICATE.test(String((e as Error)?.message || e))) throw e; }
    }
    if (m.data) await m.data(sql);
    try { await sql.run('INSERT INTO schema_migrations(version, name, applied_at) VALUES(?, ?, ?)', [m.version, m.name, Date.now()]); } catch {} // tiến trình khác vừa ghi
  }
}

/** Các bước migration đã chạy (hiển thị ở Nhật ký & sao lưu). */
export async function migrationStatus() {
  const sql = await db();
  const rows = await sql.all<{ version: number; name: string; applied_at: number }>('SELECT version, name, applied_at FROM schema_migrations ORDER BY version');
  return { latest: MIGRATIONS[MIGRATIONS.length - 1].version, applied: rows.map(r => ({ version: Number(r.version), name: r.name, appliedAt: Number(r.applied_at) })) };
}

const g = globalThis as typeof globalThis & { __danavaDb?: Promise<Sql>; __danavaClose?: () => Promise<void> };

async function openMysql(): Promise<Sql> {
  const mysql = await import('mysql2/promise');
  const pool = mysql.createPool({
    host: process.env.DANAVA_DB_HOST,
    port: Number(process.env.DANAVA_DB_PORT || 3306),
    database: process.env.DANAVA_DB_NAME,
    user: process.env.DANAVA_DB_USER,
    password: process.env.DANAVA_DB_PASSWORD || '',
    charset: 'utf8mb4_unicode_ci',
    connectionLimit: 5,
    decimalNumbers: true,
    supportBigNumbers: true,
    bigNumberStrings: false
  });
  // Ngày thống kê tính theo giờ Việt Nam.
  pool.on('connection', c => { c.query("SET time_zone='+07:00'"); });
  type Q = { query: (sql: string, params?: unknown[]) => Promise<[unknown, unknown]> };
  const wrap = (c: Q, tx: Sql['tx']): Sql => ({
    kind: 'mysql',
    all: async (sql, params = []) => (await c.query(sql, params))[0] as never,
    get: async (sql, params = []) => ((await c.query(sql, params))[0] as never[])[0],
    run: async (sql, params = []) => { await c.query(sql, params); },
    tx
  });
  const tx: Sql['tx'] = async fn => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const out = await fn(wrap(conn as unknown as Q, () => { throw Error('Nested transaction'); }));
      await conn.commit();
      return out;
    } catch (e) {
      try { await conn.rollback(); } catch {}
      throw e;
    } finally { conn.release(); }
  };
  const sql = wrap(pool as unknown as Q, tx);
  g.__danavaClose = () => pool.end();
  for (const statement of MYSQL_SCHEMA) await sql.run(statement);
  // Lần chạy đầu trên database trống: nhập sẵn toàn bộ nội dung mặc định (30 bài blog, dự án, dịch vụ...).
  if (!(await sql.get('SELECT id FROM content WHERE id=1'))) {
    try {
      await sql.run('INSERT INTO content(id, json, revision, published_revision, draft_revision) VALUES(1, ?, 1, 1, 1)', [JSON.stringify(normalizeContent(initial)).normalize('NFC')]);
    } catch {} // tiến trình khác vừa nhập trước: bỏ qua
  }
  await migrate(sql);
  return sql;
}

async function openSqlite(): Promise<Sql> {
  const {DatabaseSync} = await import('node:sqlite');
  const dir = process.env.VERCEL
    ? (process.env.DANAVA_DATA_DIR && process.env.DANAVA_DATA_DIR.startsWith('/tmp') ? process.env.DANAVA_DATA_DIR : '/tmp/.data')
    : resolve(/* turbopackIgnore: true */ process.env.DANAVA_DATA_DIR||'.data');
  mkdirSync(dir,{recursive:true,mode:0o700});
  const d = new DatabaseSync(resolve(dir,'danava.sqlite'), { timeout: 5000 });
  d.exec(SQLITE_SCHEMA);
  for (const alter of [
    'ALTER TABLE content ADD COLUMN published_revision INTEGER NOT NULL DEFAULT 1',
    'ALTER TABLE content ADD COLUMN draft_json TEXT',
    'ALTER TABLE content ADD COLUMN draft_revision INTEGER NOT NULL DEFAULT 1',
    'ALTER TABLE leads ADD COLUMN business_type TEXT',
    'ALTER TABLE leads ADD COLUMN source TEXT',
    'ALTER TABLE leads ADD COLUMN assigned_to TEXT',
    'ALTER TABLE leads ADD COLUMN assigned_note TEXT'
  ]) { try { d.exec(alter); } catch {} }
  type P = Parameters<ReturnType<typeof d.prepare>['all']>;
  let txQueue: Promise<void> = Promise.resolve();
  const sql: Sql = {
    kind: 'sqlite',
    all: async (s, params = []) => d.prepare(s).all(...(params as P)) as never,
    get: async (s, params = []) => d.prepare(s).get(...(params as P)) as never,
    run: async (s, params = []) => { d.prepare(s).run(...(params as P)); },
    // Một kết nối dùng chung: transaction xếp hàng lần lượt (hai yêu cầu cùng lúc không lồng BEGIN vào nhau)
    tx: fn => {
      const run = txQueue.then(async () => {
        d.exec('BEGIN IMMEDIATE');
        try { const out = await fn(sql); d.exec('COMMIT'); return out; }
        catch (e) { try { d.exec('ROLLBACK'); } catch {} throw e; }
      });
      txQueue = run.then(() => undefined, () => undefined);
      return run;
    }
  };
  g.__danavaClose = async () => d.close();
  await migrate(sql);
  return sql;
}

export function db(): Promise<Sql> {
  if (!g.__danavaDb) {
    g.__danavaDb = (usesMysql() ? openMysql() : openSqlite()).catch(e => { g.__danavaDb = undefined; throw e; });
  }
  return g.__danavaDb;
}

/** Đóng kết nối (dùng cho script và test). */
export async function closeDb() {
  const close = g.__danavaClose;
  g.__danavaDb = undefined; g.__danavaClose = undefined;
  if (close) await close();
}

export type ContentEnvelope = {
  data: SiteData;
  /**
   * Mã chỉnh sửa để chống ghi đè: gửi kèm khi lưu nháp/xuất bản; tăng sau MỖI lần ghi (nháp hoặc xuất bản).
   * Ai đó vừa lưu trước bạn → mã bạn đang giữ đã cũ → máy chủ trả 409.
   */
  revision: number;
  publishedRevision?: number;
  draftRevision?: number;
  hasDraft?: boolean;
  draftUpdatedAt?: number | null;
  draftAuthor?: string | null;
};

/** Người thực hiện thao tác (ghi vào lịch sử phiên bản và nhật ký). */
export type Actor = { id: string; name: string };
const SYSTEM: Actor = { id: 'system', name: 'Hệ thống' };

type ContentRow = { json: string; revision: number; published_revision?: number; draft_json?: string | null; draft_revision?: number; draft_updated_at?: number | null; draft_author?: string | null };

function parseContent(json: string): SiteData {
  const data: unknown = JSON.parse(json);
  if(!validateContent(data)) throw Error('Nội dung lưu trữ không hợp lệ');
  // Điền các trường mới cho dữ liệu lưu từ phiên bản trước. Chỉ ghi xuống database khi quản trị viên lưu.
  return normalizeContent(data);
}

async function readRow(sql: Sql, lock = false) {
  return sql.get<ContentRow>(
    'SELECT json, revision, published_revision, draft_json, draft_revision, draft_updated_at, draft_author FROM content WHERE id=1' + (lock && sql.kind === 'mysql' ? ' FOR UPDATE' : '')
  );
}

const tokenOf = (row: ContentRow) => Math.max(Number(row.revision), Number(row.draft_revision || 0));

/** Bản công khai (draft = false) hoặc bản đang soạn: nháp nếu có, không thì bản công khai (draft = true). */
async function readContent(sql: Sql, lock = false, draft = false): Promise<ContentEnvelope & { exists: boolean }> {
  const row = await readRow(sql, lock);
  if(!row) return { data: normalizeContent(initial), revision: 0, publishedRevision: 0, draftRevision: 0, hasDraft: false, exists: false };
  return {
    data: parseContent(draft && row.draft_json ? row.draft_json : row.json),
    revision: tokenOf(row),
    publishedRevision: Number(row.published_revision || row.revision),
    draftRevision: Number(row.draft_revision || row.revision),
    hasDraft: !!row.draft_json,
    draftUpdatedAt: row.draft_updated_at ? Number(row.draft_updated_at) : null,
    draftAuthor: row.draft_author || null,
    exists: true
  };
}

/** Nội dung ĐÃ XUẤT BẢN. Website công khai chỉ đọc hàm này, không bao giờ thấy bản nháp. */
export async function getContent(): Promise<ContentEnvelope> {
  const { exists: _exists, ...envelope } = await readContent(await db());
  return envelope;
}

/**
 * Nội dung cho WEBSITE CÔNG KHAI: bản đã xuất bản, bỏ thêm các hồ sơ đang ẩn
 * (sản phẩm chưa xuất bản và trang con của nó). Không dùng để đọc–sửa–ghi lại (sẽ mất bản ghi bị ẩn).
 */
export async function getSiteContent(): Promise<ContentEnvelope> {
  // Trình chỉnh trực tiếp của admin (iframe ?cms=1, đã đăng nhập, có quyền xem nội dung): hiển thị BẢN NHÁP bằng đúng component công khai
  const envelope = (await cmsDraftRequested()) ? await getWorkingContent() : await getContent();
  // Ngôn ngữ đang xem (/en/, /ja/ — proxy.ts đặt header): bản hiển thị đã áp bản dịch (lib/i18n-server.ts)
  const loc = await requestLocale();
  let data = siteView(envelope.data);
  if (loc !== 'vi') { const { localizeSite } = await import('./i18n-server.ts'); data = localizeSite(data, loc); }
  // Chữ đã sửa + bản dịch cho các khối dùng chung và seo() (lib/request-texts.ts); ngoài React Server Components thì bỏ qua
  try { const { requestTexts } = await import('./request-texts.ts'); const store = requestTexts(); store.texts = data.texts; store.view = data.localeView; store.phone = data.phone; } catch {}
  return { ...envelope, data };
}

/** Ngôn ngữ của yêu cầu hiện tại (header do proxy.ts đặt từ đường dẫn /en/, /ja/). Ngoài yêu cầu web → tiếng Việt. */
export async function requestLocale(): Promise<'vi' | 'en' | 'ja'> {
  try {
    const { headers } = await import('next/headers');
    const v = (await headers()).get('x-danava-locale');
    return v === 'en' || v === 'ja' ? v : 'vi';
  } catch {
    return 'vi';
  }
}

/** Yêu cầu hiện tại đến từ trình chỉnh trực tiếp của người có quyền xem nội dung? Ngoài yêu cầu web (script, test) → không. */
async function cmsDraftRequested(): Promise<boolean> {
  try {
    const { headers } = await import('next/headers');
    if ((await headers()).get('x-danava-cms') !== '1') return false;
    const { canPreview } = await import('./auth.ts');
    return await canPreview();
  } catch {
    return false;
  }
}

/** Bản đang soạn cho admin: bản nháp phía máy chủ nếu có, không thì bản công khai. */
export async function getWorkingContent(): Promise<ContentEnvelope> {
  const { exists: _exists, ...envelope } = await readContent(await db(), false, true);
  return envelope;
}

/** Dữ liệu công khai (đã loại bản nháp) — xem lib/site-queries.ts. */
export { publicContent } from './site-queries.ts';

/** Giữ tối đa chừng này phiên bản (cộng bản gốc khi nâng cấp) để database không phình. */
const KEEP_REVISIONS = 40;

async function snapshot(sql: Sql, revision: number, kind: string, json: string, actor: Actor, note = '') {
  const id = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  await sql.run('INSERT INTO content_revisions(id, revision, kind, json, created_at, author_id, author_name, note) VALUES(?, ?, ?, ?, ?, ?, ?, ?)',
    [id, revision, kind, json, Date.now(), actor.id, actor.name.slice(0, 150), note.slice(0, 500)]);
  const old = await sql.all<{ id: string }>("SELECT id FROM content_revisions WHERE kind<>'baseline' ORDER BY created_at DESC LIMIT 1000 OFFSET " + KEEP_REVISIONS);
  for (const r of old) await sql.run('DELETE FROM content_revisions WHERE id=?', [r.id]);
  return id;
}

/**
 * Ghi nội dung. Mặc định XUẤT BẢN (website cập nhật ngay) và lưu một phiên bản vào lịch sử;
 * `draftOnly` = chỉ lưu bản nháp phía máy chủ (website không đổi).
 * Trả về mã chỉnh sửa mới, hoặc null nếu `revision` đã cũ (người khác vừa lưu).
 */
export async function writeContent(
  data: SiteData,
  revision: number,
  options?: { draftOnly?: boolean; publish?: boolean; actor?: Actor; note?: string; kind?: 'publish' | 'restore' | 'import';
    /** Xuất bản một phần (một bài viết): bản nháp chung còn lại được giữ. Trống = xuất bản toàn bộ, bỏ bản nháp như trước. */
    keepDraft?: SiteData | null }
): Promise<number | null> {
  if(!validateContent(data)) throw Error('Invalid content');
  const actor = options?.actor || SYSTEM;
  return (await db()).tx(async sql => {
    const row = await readRow(sql, true);
    const current = row ? tokenOf(row) : 0;
    if(current !== revision) return null;
    const next = current + 1;
    const json = JSON.stringify(data).normalize('NFC');

    if(options?.draftOnly) {
      if (row) await sql.run('UPDATE content SET draft_json=?, draft_revision=?, draft_updated_at=?, draft_author=? WHERE id=1', [json, next, Date.now(), actor.name.slice(0, 150)]);
      else await sql.run('INSERT INTO content(id, json, revision, published_revision, draft_json, draft_revision, draft_updated_at, draft_author) VALUES(1, ?, ?, ?, ?, ?, ?, ?)',
        [JSON.stringify(normalizeContent(initial)).normalize('NFC'), 0, 0, json, next, Date.now(), actor.name.slice(0, 150)]);
      return next;
    }

    const published = Number(row?.published_revision || row?.revision || 0) + 1;
    if (row && options?.keepDraft) await sql.run('UPDATE content SET json=?, revision=?, published_revision=?, draft_json=?, draft_revision=? WHERE id=1', [json, next, published, JSON.stringify(options.keepDraft).normalize('NFC'), next]);
    else if (row) await sql.run('UPDATE content SET json=?, revision=?, published_revision=?, draft_json=NULL, draft_revision=?, draft_updated_at=NULL, draft_author=NULL WHERE id=1', [json, next, published, next]);
    else await sql.run('INSERT INTO content(id, json, revision, published_revision, draft_json, draft_revision) VALUES(1, ?, ?, ?, NULL, ?)', [json, next, published, next]);
    await snapshot(sql, next, options?.kind || 'publish', json, actor, options?.note || '');
    return next;
  });
}

/**
 * Thêm bản dịch tự động vào bản ĐÃ XUẤT BẢN (lib/i18n-fill.ts: khách mở trang /en/, /ja/ còn câu chưa dịch).
 * Không tạo phiên bản lịch sử và không tăng mã chỉnh sửa (admin đang soạn không bị báo xung đột); bản nháp giữ nguyên —
 * khi xuất bản, lib/i18n-auto.ts giữ lại các bản dịch đang công khai mà bản nháp thiếu.
 * Chỉ ghi bản dịch còn khớp câu tiếng Việt đang công khai (dấu câu); không ghi đè bản dịch còn đúng. Trả số bản dịch đã thêm.
 */
export async function addPublishedTranslations(loc: ForeignLocale, entries: Record<string, { t: string; h: string }>): Promise<number> {
  const { readCms } = await import('./cms-paths.ts');
  return (await db()).tx(async sql => {
    const row = await readRow(sql, true);
    if (!row) return 0;
    const data = parseContent(row.json);
    const map = { ...(data.i18n?.[loc] || {}) };
    let added = 0;
    for (const [key, tr] of Object.entries(entries)) {
      if (Object.keys(map).length >= MAX_TRANSLATIONS && !map[key]) break;
      if (textHash(readCms(data, key)) !== tr.h) continue; // câu tiếng Việt vừa đổi trong lúc dịch
      if (map[key]?.h === tr.h && map[key].t.trim()) continue;
      map[key] = tr;
      added++;
    }
    if (!added) return 0;
    const next: SiteData = { ...data, i18n: { ...(data.i18n || {}), [loc]: map } };
    if (!validateContent(next)) return 0;
    await sql.run('UPDATE content SET json=? WHERE id=1', [JSON.stringify(next).normalize('NFC')]);
    return added;
  });
}

/** Bỏ bản nháp, quay về bản đang công khai. */
export async function discardDraft(revision: number): Promise<number | null> {
  return (await db()).tx(async sql => {
    const row = await readRow(sql, true);
    if (!row || tokenOf(row) !== revision) return null;
    const next = tokenOf(row) + 1;
    await sql.run('UPDATE content SET draft_json=NULL, draft_revision=?, draft_updated_at=NULL, draft_author=NULL WHERE id=1', [next]);
    return next;
  });
}

export type RevisionInfo = { id: string; revision: number; kind: string; createdAt: number; authorName: string; note: string; size: number };

export async function listRevisions(limit = 50): Promise<RevisionInfo[]> {
  const rows = await (await db()).all<{ id: string; revision: number; kind: string; created_at: number; author_name: string | null; note: string | null; size: number }>(
    'SELECT id, revision, kind, created_at, author_name, note, LENGTH(json) size FROM content_revisions ORDER BY created_at DESC LIMIT ?', [Math.min(200, Math.max(1, limit))]
  );
  return rows.map(r => ({ id: r.id, revision: Number(r.revision), kind: r.kind, createdAt: Number(r.created_at), authorName: r.author_name || '', note: r.note || '', size: Number(r.size) }));
}

/** Nội dung của một phiên bản (đã chuẩn hóa), hoặc null. */
export async function getRevision(id: string): Promise<{ info: RevisionInfo; data: SiteData } | null> {
  const r = await (await db()).get<{ id: string; revision: number; kind: string; created_at: number; author_name: string | null; note: string | null; json: string }>(
    'SELECT id, revision, kind, created_at, author_name, note, json FROM content_revisions WHERE id=?', [id]
  );
  if (!r) return null;
  return {
    info: { id: r.id, revision: Number(r.revision), kind: r.kind, createdAt: Number(r.created_at), authorName: r.author_name || '', note: r.note || '', size: r.json.length },
    data: parseContent(r.json)
  };
}

/** Các bộ sưu tập có lịch sử theo bản ghi (tab Lịch sử của hồ sơ). */
export const HISTORY_KEYS = ['services', 'posts', 'projects', 'showcase', 'landings', 'productGroups'] as const;
export type HistoryKey = typeof HISTORY_KEYS[number];
export type RecordChange = { revisionId: string; createdAt: number; authorName: string; kind: string; note: string; change: 'them' | 'sua' | 'xoa' };

/**
 * Những lần xuất bản đã thay đổi một bản ghi (so sánh phiên bản liên tiếp, 20 phiên bản gần nhất).
 */
export async function recordHistory(key: HistoryKey, id: string, depth = 20): Promise<RecordChange[]> {
  const rows = await (await db()).all<{ id: string; created_at: number; author_name: string | null; kind: string; note: string | null; json: string }>(
    'SELECT id, created_at, author_name, kind, note, json FROM content_revisions ORDER BY created_at DESC LIMIT ?', [depth + 1]
  );
  const pick = (json: string) => {
    try { const list = (JSON.parse(json) as Record<string, unknown>)[key]; return Array.isArray(list) ? JSON.stringify(list.find((x: { id?: string }) => x?.id === id) ?? null) : 'null'; }
    catch { return 'null'; }
  };
  const values = rows.map(r => pick(r.json));
  const out: RecordChange[] = [];
  for (let i = 0; i < rows.length; i++) {
    const now = values[i], before = i + 1 < rows.length ? values[i + 1] : undefined;
    // Phiên bản cũ nhất trong cửa sổ: chỉ tính khi đó là bản gốc và có bản ghi
    if (before === undefined) { if (rows[i].kind === 'baseline' && now !== 'null') out.push(entry(rows[i], 'them')); continue; }
    if (now === before) continue;
    out.push(entry(rows[i], before === 'null' ? 'them' : now === 'null' ? 'xoa' : 'sua'));
  }
  return out;
  function entry(r: typeof rows[number], change: RecordChange['change']): RecordChange {
    return { revisionId: r.id, createdAt: Number(r.created_at), authorName: r.author_name || '', kind: r.kind, note: r.note || '', change };
  }
}

/* ------------------------------------------------------------ Nhật ký thao tác */
export type AuditEntry = { id: string; at: number; actorName: string; action: string; target: string; detail: string };

/** Ghi nhật ký. Không làm hỏng thao tác chính nếu ghi nhật ký lỗi. */
export async function logAction(actor: Actor, action: string, target = '', detail = '') {
  try {
    await (await db()).run('INSERT INTO audit_log(id, at, actor_id, actor_name, action, target, detail) VALUES(?, ?, ?, ?, ?, ?, ?)',
      [`log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, Date.now(), actor.id, actor.name.slice(0, 150), action.slice(0, 64), target.slice(0, 255), detail.slice(0, 2000)]);
  } catch {}
}

export async function listAudit(limit = 100): Promise<AuditEntry[]> {
  const rows = await (await db()).all<{ id: string; at: number; actor_name: string | null; action: string; target: string | null; detail: string | null }>(
    'SELECT id, at, actor_name, action, target, detail FROM audit_log ORDER BY at DESC LIMIT ?', [Math.min(500, Math.max(1, limit))]
  );
  return rows.map(r => ({ id: r.id, at: Number(r.at), actorName: r.actor_name || '', action: r.action, target: r.target || '', detail: r.detail || '' }));
}

export type LeadRecord = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  business_type?: string;
  service?: string;
  source?: string;
  message: string;
  created_at: number;
  status: string;
  assigned_to?: string;
  assigned_note?: string;
  /** Chỉ có ở danh sách Thùng rác: thời điểm xóa (status khi đó là trạng thái trước khi xóa). */
  deleted_at?: number;
};

export async function checkRecentDuplicateLead(phone: string, windowMs = 45000): Promise<boolean> {
  if (!phone || !phone.trim()) return false;
  const cutoff = Date.now() - windowMs;
  const row = await (await db()).get<{ id: string }>(
    `SELECT id FROM leads WHERE phone = ? AND created_at > ? AND ${LEAD_ALIVE_SQL} LIMIT 1`, [phone.trim(), cutoff]
  );
  return !!row;
}

export async function saveLead(lead: {
  name: string;
  email?: string;
  phone?: string;
  business_type?: string;
  service?: string;
  source?: string;
  message: string;
}): Promise<string> {
  const id = 'lead_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  await (await db()).run(
    'INSERT INTO leads (id, name, email, phone, business_type, service, source, message, created_at, status, assigned_to, assigned_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      id,
      lead.name.trim(),
      (lead.email || '').trim().toLowerCase(),
      lead.phone ? lead.phone.trim() : '',
      lead.business_type ? lead.business_type.trim() : '',
      lead.service ? lead.service.trim() : '',
      lead.source ? lead.source.trim() : '',
      lead.message.trim(),
      Date.now(),
      'new',
      '',
      ''
    ]
  );
  // Báo ngay tới điện thoại / máy tính đã bật thông báo trong admin (lib/admin-push.ts); chạy nền, lỗi không ảnh hưởng việc lưu khách
  void import('./admin-push.ts').then(m => m.notifyNewLead()).catch(error => console.warn('[push] lead notify', (error as Error)?.name));
  return id;
}

export async function updateLeadAssignment(id: string, update: LeadAssignUpdate): Promise<boolean> {
  return !!(await saveLeadAssignment(id, update));
}

/**
 * Lưu phân công / trạng thái / ghi chú của một yêu cầu tư vấn. Trạng thái tính lại theo quy tắc phân công
 * (lib/lead-assign.ts → nextLeadState). Trả về trạng thái trước và sau khi lưu; không tìm thấy → null.
 */
export async function saveLeadAssignment(id: string, update: LeadAssignUpdate): Promise<{ before: LeadAssignState; after: LeadAssignState } | null> {
  const sql = await db();
  // Yêu cầu trong Thùng rác: không sửa được (khôi phục trước)
  const current = await sql.get<{ id: string; status: string; assigned_to?: string; assigned_note?: string }>(
    `SELECT id, status, assigned_to, assigned_note FROM leads WHERE id = ? AND ${LEAD_ALIVE_SQL}`, [id]
  );
  if (!current) return null;
  const before: LeadAssignState = { assigned_to: current.assigned_to || '', status: current.status || 'new', assigned_note: current.assigned_note || '' };
  const after = nextLeadState(before, update);
  await sql.run('UPDATE leads SET assigned_to = ?, status = ?, assigned_note = ? WHERE id = ?', [after.assigned_to, after.status, after.assigned_note, id]);
  return { before, after };
}

/** Người đang phụ trách một yêu cầu tư vấn; không tìm thấy → null. */
export async function getLeadAssignee(id: string): Promise<string | null> {
  const row = await (await db()).get<{ assigned_to?: string }>(`SELECT assigned_to FROM leads WHERE id = ? AND ${LEAD_ALIVE_SQL}`, [id]);
  return row ? row.assigned_to || '' : null;
}

/**
 * Danh sách yêu cầu tư vấn, mới nhất trước. Mặc định BỎ yêu cầu trong Thùng rác (mọi màn đếm / báo cáo dùng danh sách này).
 * trash = true: chỉ yêu cầu trong Thùng rác, status trả về là trạng thái trước khi xóa, kèm deleted_at.
 */
export async function getLeads(limit = 50, opts: { trash?: boolean } = {}): Promise<LeadRecord[]> {
  const rows = await (await db()).all<LeadRecord>(
    `SELECT id, name, email, phone, business_type, service, source, message, created_at, status, assigned_to, assigned_note FROM leads WHERE ${opts.trash ? LEAD_TRASH_SQL : LEAD_ALIVE_SQL} ORDER BY created_at DESC LIMIT ?`, [limit]
  );
  return rows.map(r => {
    const t = opts.trash ? parseTrash(r.status) : null;
    return t ? { ...r, created_at: Number(r.created_at), status: t.prev, deleted_at: t.at } : { ...r, created_at: Number(r.created_at) };
  });
}

/** Một yêu cầu tư vấn còn hoạt động (không tính Thùng rác); không có → null. */
export async function getLead(id: string): Promise<LeadRecord | null> {
  const r = await (await db()).get<LeadRecord>(
    `SELECT id, name, email, phone, business_type, service, source, message, created_at, status, assigned_to, assigned_note FROM leads WHERE id = ? AND ${LEAD_ALIVE_SQL}`, [id]
  );
  return r ? { ...r, created_at: Number(r.created_at) } : null;
}

/**
 * Sửa thông tin khách của một yêu cầu (dữ liệu đã kiểm tra bằng lib/lead-edit.ts → cleanLeadInfo).
 * Trả về tên các trường đã đổi; không tìm thấy / đang trong Thùng rác → null.
 */
export async function updateLeadInfo(id: string, info: LeadInfo): Promise<{ changed: LeadEditField[]; lead: LeadRecord } | null> {
  return (await db()).tx(async sql => {
    const cur = await sql.get<LeadRecord>(
      `SELECT id, name, email, phone, business_type, service, source, message, created_at, status, assigned_to, assigned_note FROM leads WHERE id = ? AND ${LEAD_ALIVE_SQL}`, [id]
    );
    if (!cur) return null;
    const changed = changedFields(cur as unknown as Record<LeadEditField, string>, info);
    if (changed.length) {
      await sql.run(`UPDATE leads SET ${changed.map(f => `${f} = ?`).join(', ')} WHERE id = ?`, [...changed.map(f => info[f]), id]);
    }
    return { changed, lead: { ...cur, ...info, created_at: Number(cur.created_at) } };
  });
}

/**
 * Thêm yêu cầu nhập tay trong admin (khách gọi điện…). KHÔNG gửi thông báo "khách mới" (người nhập đã biết).
 * Có người chăm sóc → trạng thái "Đã phân công".
 */
export async function createLeadManual(info: LeadInfo, source: string, assigned_to = ''): Promise<LeadRecord> {
  const id = 'lead_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  const created_at = Date.now();
  const st = nextLeadState({ status: 'new', assigned_to: '', assigned_note: '' }, { assigned_to });
  const cols = [...LEAD_EDIT_FIELDS];
  await (await db()).run(
    `INSERT INTO leads (id, ${cols.join(', ')}, source, created_at, status, assigned_to, assigned_note) VALUES (?, ${cols.map(() => '?').join(', ')}, ?, ?, ?, ?, ?)`,
    [id, ...cols.map(f => info[f]), source, created_at, st.status, st.assigned_to, '']
  );
  return { id, ...info, source, created_at, status: st.status, assigned_to: st.assigned_to, assigned_note: '' };
}

/** Đưa vào Thùng rác (xóa mềm, nhớ trạng thái cũ). false nếu không tìm thấy hoặc đã ở Thùng rác. */
export async function trashLead(id: string, at = Date.now()): Promise<boolean> {
  return (await db()).tx(async sql => {
    const cur = await sql.get<{ status: string | null }>(`SELECT status FROM leads WHERE id = ? AND ${LEAD_ALIVE_SQL}`, [id]);
    if (!cur) return false;
    await sql.run('UPDATE leads SET status = ? WHERE id = ?', [trashStatus(cur.status, at), id]);
    return true;
  });
}

/** Khôi phục từ Thùng rác về đúng trạng thái trước khi xóa. Trả về trạng thái đó; không có trong Thùng rác → null. */
export async function restoreLead(id: string): Promise<string | null> {
  return (await db()).tx(async sql => {
    const cur = await sql.get<{ status: string }>(`SELECT status FROM leads WHERE id = ? AND ${LEAD_TRASH_SQL}`, [id]);
    const t = cur && parseTrash(cur.status);
    if (!t) return null;
    await sql.run('UPDATE leads SET status = ? WHERE id = ?', [t.prev, id]);
    return t.prev;
  });
}

/** Xóa vĩnh viễn — CHỈ yêu cầu đã nằm trong Thùng rác. false nếu không có trong Thùng rác. */
export async function purgeLead(id: string): Promise<boolean> {
  return (await db()).tx(async sql => {
    const cur = await sql.get<{ id: string }>(`SELECT id FROM leads WHERE id = ? AND ${LEAD_TRASH_SQL}`, [id]);
    if (!cur) return false;
    await sql.run(`DELETE FROM leads WHERE id = ? AND ${LEAD_TRASH_SQL}`, [id]);
    return true;
  });
}

/**
 * Đổi ảnh đại diện (và vùng cắt) của MỘT thành viên trong Đội ngũ, trên cả bản công khai lẫn bản nháp nếu có.
 * Dùng cho Hồ sơ năng lực: nhân viên tự tải ảnh của mình mà không cần quyền sửa nội dung website.
 * Tăng mã phiên bản để trình soạn đang mở không ghi đè mất ảnh mới (sẽ báo "đã có người lưu").
 */
/**
 * Thông tin trên danh thiếp do thành viên tự sửa (admin → Hồ sơ năng lực): số điện thoại / email công khai (Đội ngũ)
 * + giới thiệu / chuyên môn (hồ sơ nhân sự, khối staff). Ghi thẳng vào bản đang xuất bản (và bản nháp nếu có) → website đổi ngay.
 * Trường undefined = giữ nguyên; chuỗi rỗng = xóa (số / email rỗng → dùng hotline / email công ty).
 */
export async function updateStaffCard(staffId: string, v: { phone?: string; email?: string; bio?: string; skills?: string[] }, actor: Actor): Promise<boolean> {
  const { block, withBlock } = await import('./blocks.ts');
  return (await db()).tx(async sql => {
    const row = await readRow(sql, true);
    if (!row) return false;
    const patch = (json: string) => {
      let d = parseContent(json);
      const p = d.staff.find(x => x.id === staffId);
      if (!p) return null;
      if (v.phone !== undefined) { if (v.phone) p.phone = v.phone; else delete p.phone; }
      if (v.email !== undefined) { if (v.email) p.email = v.email; else delete p.email; }
      if (v.bio !== undefined || v.skills !== undefined) {
        const list = block(d, 'staff').map(b => (b.id !== staffId ? b : {
          ...b, ...(v.bio !== undefined ? { bio: v.bio } : {}), ...(v.skills !== undefined ? { expertise: v.skills } : {})
        }));
        d = withBlock(d, 'staff', list);
      }
      if (!validateContent(d)) throw Error('Invalid content');
      return JSON.stringify(d).normalize('NFC');
    };
    const pub = patch(row.json);
    if (!pub) return false;
    const draft = row.draft_json ? patch(row.draft_json) : null;
    const next = tokenOf(row) + 1;
    const published = Number(row.published_revision || row.revision || 0) + 1;
    await sql.run('UPDATE content SET json=?, revision=?, published_revision=?, draft_json=?, draft_revision=? WHERE id=1', [pub, next, published, draft, next]);
    await snapshot(sql, next, 'publish', pub, actor, `Danh thiếp: ${staffId}`);
    return true;
  });
}

export async function updateStaffPhoto(staffId: string, image: string, crop: string, actor: Actor): Promise<boolean> {
  return (await db()).tx(async sql => {
    const row = await readRow(sql, true);
    if (!row) return false;
    const patch = (json: string) => {
      const d = parseContent(json);
      const p = d.staff.find(x => x.id === staffId);
      if (!p) return null;
      p.image = image;
      if (crop) p.crop = crop; else delete p.crop;
      if (!validateContent(d)) throw Error('Invalid content');
      return JSON.stringify(d).normalize('NFC');
    };
    const pub = patch(row.json);
    if (!pub) return false;
    const draft = row.draft_json ? patch(row.draft_json) : null;
    const next = tokenOf(row) + 1;
    const published = Number(row.published_revision || row.revision || 0) + 1;
    await sql.run('UPDATE content SET json=?, revision=?, published_revision=?, draft_json=?, draft_revision=? WHERE id=1', [pub, next, published, draft, next]);
    await snapshot(sql, next, 'publish', pub, actor, `Ảnh đại diện: ${staffId}`);
    return true;
  });
}
