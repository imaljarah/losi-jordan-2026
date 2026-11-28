import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, 'losi.db');
const db = new DatabaseSync(DB_PATH);

// Enable foreign keys and WAL mode
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initSchema() {
  db.exec(`
    -- 1. Users / Profiles
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      full_name_ar TEXT,
      role TEXT NOT NULL CHECK (role IN ('admin', 'evaluator')),
      phone TEXT,
      avatar TEXT,
      bio TEXT,
      job_title TEXT,
      organization TEXT,
      department TEXT,
      governorate TEXT,
      website TEXT,
      linkedin_url TEXT,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- 2. Evaluator Contact Records (separately tracked from credentials)
    CREATE TABLE IF NOT EXISTS evaluators (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      full_name TEXT NOT NULL,
      full_name_ar TEXT,
      email TEXT,
      phone TEXT,
      avatar TEXT,
      bio TEXT,
      job_title TEXT,
      organization TEXT,
      department TEXT,
      governorate TEXT,
      website TEXT,
      linkedin_url TEXT,
      is_email_valid INTEGER DEFAULT 0,
      needs_review INTEGER DEFAULT 0,
      review_reason TEXT,
      account_status TEXT DEFAULT 'Pending Invitation' CHECK (account_status IN ('Pending Invitation', 'Active', 'Action Required', 'Deactivated')),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- 3. Municipalities & Special Authorities
    CREATE TABLE IF NOT EXISTS municipalities (
      id TEXT PRIMARY KEY,
      name_en TEXT NOT NULL,
      name_ar TEXT NOT NULL,
      website_url TEXT NOT NULL,
      included_in_2022 INTEGER DEFAULT 0,
      status_2022 TEXT DEFAULT 'New' CHECK (status_2022 IN ('Yes', 'New')),
      entity_type TEXT DEFAULT 'Municipality' CHECK (entity_type IN ('Municipality', 'Authority')),
      governorate TEXT,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- 4. Categories (6 LOSI Domains)
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name_en TEXT NOT NULL,
      name_ar TEXT NOT NULL,
      description TEXT,
      display_order INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- 5. Questionnaire Versions (Immutable freeze snapshots per cycle)
    CREATE TABLE IF NOT EXISTS questionnaire_versions (
      id TEXT PRIMARY KEY,
      version_code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
      is_frozen INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- 6. Master Questions Definition
    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      indicator_code TEXT UNIQUE NOT NULL,
      question_text TEXT NOT NULL,
      scoring_guide TEXT NOT NULL,
      category_id TEXT NOT NULL REFERENCES categories(id),
      max_score INTEGER DEFAULT 1,
      binary_scoring INTEGER DEFAULT 1,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- 7. Version Questions (Frozen snapshot for specific questionnaire version)
    CREATE TABLE IF NOT EXISTS questionnaire_version_questions (
      id TEXT PRIMARY KEY,
      questionnaire_version_id TEXT NOT NULL REFERENCES questionnaire_versions(id) ON DELETE CASCADE,
      question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE RESTRICT,
      order_index INTEGER NOT NULL,
      indicator_code TEXT NOT NULL,
      question_text_snapshot TEXT NOT NULL,
      scoring_guide_snapshot TEXT NOT NULL,
      category_id TEXT NOT NULL REFERENCES categories(id),
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(questionnaire_version_id, question_id)
    );

    -- 8. Assessment Cycles
    CREATE TABLE IF NOT EXISTS assessment_cycles (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      year INTEGER NOT NULL,
      questionnaire_version_id TEXT NOT NULL REFERENCES questionnaire_versions(id),
      status TEXT DEFAULT 'active' CHECK (status IN ('draft', 'active', 'closed')),
      scoring_method TEXT DEFAULT 'binary_unweighted',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- 9. Municipality Assignments
    CREATE TABLE IF NOT EXISTS assignments (
      id TEXT PRIMARY KEY,
      cycle_id TEXT NOT NULL REFERENCES assessment_cycles(id) ON DELETE CASCADE,
      municipality_id TEXT NOT NULL REFERENCES municipalities(id) ON DELETE CASCADE,
      evaluator_id TEXT NOT NULL REFERENCES evaluators(id) ON DELETE CASCADE,
      status TEXT DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'completed', 'cancelled')),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(cycle_id, municipality_id, evaluator_id)
    );

    -- 10. Assessments
    CREATE TABLE IF NOT EXISTS assessments (
      id TEXT PRIMARY KEY,
      assignment_id TEXT UNIQUE NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
      cycle_id TEXT NOT NULL REFERENCES assessment_cycles(id) ON DELETE CASCADE,
      municipality_id TEXT NOT NULL REFERENCES municipalities(id) ON DELETE CASCADE,
      evaluator_id TEXT NOT NULL REFERENCES evaluators(id) ON DELETE CASCADE,
      status TEXT DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'submitted', 'under_review', 'approved', 'reopened')),
      reopen_reason TEXT,
      raw_score REAL DEFAULT 0,
      percentage_score REAL DEFAULT 0,
      total_applicable INTEGER DEFAULT 100,
      total_yes INTEGER DEFAULT 0,
      total_no INTEGER DEFAULT 0,
      total_unanswered INTEGER DEFAULT 100,
      submitted_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- 11. Individual Evaluator Assessment Answers
    CREATE TABLE IF NOT EXISTS assessment_answers (
      id TEXT PRIMARY KEY,
      assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE RESTRICT,
      score INTEGER CHECK (score IN (0, 1)),
      answer_choice TEXT CHECK (answer_choice IN ('yes', 'no')),
      evidence_url TEXT,
      comments TEXT,
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(assessment_id, question_id)
    );

    -- 12. Final Consolidated Municipality Answers (Approved by Admin)
    CREATE TABLE IF NOT EXISTS final_answers (
      id TEXT PRIMARY KEY,
      cycle_id TEXT NOT NULL REFERENCES assessment_cycles(id) ON DELETE CASCADE,
      municipality_id TEXT NOT NULL REFERENCES municipalities(id) ON DELETE CASCADE,
      question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE RESTRICT,
      approved_score INTEGER CHECK (approved_score IN (0, 1)),
      approved_choice TEXT CHECK (approved_choice IN ('yes', 'no')),
      evidence_url TEXT,
      explanation TEXT,
      approved_by TEXT REFERENCES users(id),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(cycle_id, municipality_id, question_id)
    );

    -- 13. Review Decisions Audit
    CREATE TABLE IF NOT EXISTS review_decisions (
      id TEXT PRIMARY KEY,
      cycle_id TEXT NOT NULL REFERENCES assessment_cycles(id),
      municipality_id TEXT NOT NULL REFERENCES municipalities(id),
      question_id TEXT NOT NULL REFERENCES questions(id),
      decision_type TEXT NOT NULL CHECK (decision_type IN ('consensus', 'admin_override', 'unanimous')),
      approved_choice TEXT NOT NULL CHECK (approved_choice IN ('yes', 'no')),
      rational TEXT,
      reviewed_by TEXT REFERENCES users(id),
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- 14. Audit Logs
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      action TEXT NOT NULL,
      performed_by TEXT REFERENCES users(id),
      performed_by_name TEXT,
      old_values TEXT,
      new_values TEXT,
      ip_address TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- 15. Application Settings
    CREATE TABLE IF NOT EXISTS application_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      description TEXT,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Indices for performance
    CREATE INDEX IF NOT EXISTS idx_questions_category ON questions(category_id);
    CREATE INDEX IF NOT EXISTS idx_assignments_muni ON assignments(municipality_id);
    CREATE INDEX IF NOT EXISTS idx_assignments_eval ON assignments(evaluator_id);
    CREATE INDEX IF NOT EXISTS idx_assessments_status ON assessments(status);
    CREATE INDEX IF NOT EXISTS idx_answers_assessment ON assessment_answers(assessment_id);
    CREATE INDEX IF NOT EXISTS idx_final_answers_muni ON final_answers(municipality_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
  `);

  // Dynamic Migrations: ensure new profile columns exist on existing databases
  try {
    const profileColumns = [
      { name: 'avatar', type: 'TEXT' },
      { name: 'bio', type: 'TEXT' },
      { name: 'full_name_ar', type: 'TEXT' },
      { name: 'job_title', type: 'TEXT' },
      { name: 'organization', type: 'TEXT' },
      { name: 'department', type: 'TEXT' },
      { name: 'governorate', type: 'TEXT' },
      { name: 'website', type: 'TEXT' },
      { name: 'linkedin_url', type: 'TEXT' }
    ];

    const userCols = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
    for (const col of profileColumns) {
      if (!userCols.includes(col.name)) {
        db.exec(`ALTER TABLE users ADD COLUMN ${col.name} ${col.type};`);
      }
    }

    const evalCols = db.prepare("PRAGMA table_info(evaluators)").all().map(c => c.name);
    for (const col of profileColumns) {
      if (!evalCols.includes(col.name)) {
        db.exec(`ALTER TABLE evaluators ADD COLUMN ${col.name} ${col.type};`);
      }
    }
  } catch (migErr) {
    console.error('Profile columns migration notice:', migErr.message);
  }
}

export function generateUUID() {
  return crypto.randomUUID();
}

export function hashPassword(password) {
  // Simple SHA-256 with salt for lightweight zero-dependency secure hashing
  const salt = 'losi-jordan-2026-salt';
  return crypto.createHash('sha256').update(password + salt).digest('hex');
}

// Automatically ensure schema and migrations are initialized on module load
try {
  initSchema();
} catch (e) {
  console.error('Error auto-initializing database schema:', e);
}

export { db };
export default db;
