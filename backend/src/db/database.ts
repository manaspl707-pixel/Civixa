import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config.js';

fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });
fs.mkdirSync(config.uploadDir, { recursive: true });

export const db = new DatabaseSync(config.databasePath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'citizen',
      is_demo INTEGER NOT NULL DEFAULT 0,
      demo_persona TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS citizen_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      age INTEGER,
      gender TEXT,
      state TEXT,
      district TEXT,
      occupation TEXT,
      education_level TEXT,
      annual_income INTEGER,
      category TEXT,
      marital_status TEXT,
      disability_status TEXT DEFAULT 'No',
      family_size INTEGER,
      language TEXT NOT NULL DEFAULT 'en',
      consent_memory INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS government_schemes (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      name_hi TEXT NOT NULL,
      ministry TEXT NOT NULL,
      category TEXT NOT NULL,
      state_scope TEXT NOT NULL DEFAULT 'All India',
      summary TEXT NOT NULL,
      summary_hi TEXT NOT NULL,
      benefits_json TEXT NOT NULL,
      eligibility_rules_json TEXT NOT NULL,
      required_documents_json TEXT NOT NULL,
      application_steps_json TEXT NOT NULL,
      official_url TEXT NOT NULL,
      source_name TEXT NOT NULL,
      last_verified_at TEXT NOT NULL,
      deadline_text TEXT NOT NULL,
      popularity_score INTEGER NOT NULL DEFAULT 80
    );

    CREATE TABLE IF NOT EXISTS eligibility_results (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scheme_id TEXT NOT NULL REFERENCES government_schemes(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      confidence_score INTEGER NOT NULL,
      answers_json TEXT NOT NULL,
      matching_criteria_json TEXT NOT NULL,
      missing_requirements_json TEXT NOT NULL,
      required_documents_json TEXT NOT NULL,
      next_steps_json TEXT NOT NULL,
      explanation TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uploaded_documents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      doc_type TEXT NOT NULL,
      title TEXT NOT NULL,
      original_filename TEXT NOT NULL,
      stored_filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      file_hash TEXT NOT NULL,
      issue_date TEXT,
      expiry_date TEXT,
      status TEXT NOT NULL DEFAULT 'uploaded',
      is_sample INTEGER NOT NULL DEFAULT 0,
      ocr_text TEXT,
      readability_score INTEGER NOT NULL DEFAULT 85,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS document_analyses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scheme_id TEXT REFERENCES government_schemes(id) ON DELETE SET NULL,
      readiness_score INTEGER NOT NULL,
      readiness_status TEXT NOT NULL,
      documents_checked_json TEXT NOT NULL,
      missing_documents_json TEXT NOT NULL,
      attention_documents_json TEXT NOT NULL,
      inconsistencies_json TEXT NOT NULL,
      suggestions_json TEXT NOT NULL,
      disclaimer TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS application_records (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scheme_id TEXT REFERENCES government_schemes(id) ON DELETE SET NULL,
      scheme_name TEXT NOT NULL,
      reference_number TEXT,
      status TEXT NOT NULL DEFAULT 'Preparation',
      is_official_sync INTEGER NOT NULL DEFAULT 0,
      journey_stage TEXT NOT NULL DEFAULT 'GOAL_SELECTED',
      progress_percent INTEGER NOT NULL DEFAULT 15,
      notes TEXT,
      target_deadline TEXT,
      submitted_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS application_tasks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      application_id TEXT REFERENCES application_records(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      title_hi TEXT,
      category TEXT NOT NULL DEFAULT 'document',
      status TEXT NOT NULL DEFAULT 'pending',
      due_date TEXT,
      priority TEXT NOT NULL DEFAULT 'medium',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS simulation_results (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scheme_id TEXT NOT NULL REFERENCES government_schemes(id) ON DELETE CASCADE,
      scenario_id TEXT NOT NULL,
      scenario_label TEXT NOT NULL,
      current_score INTEGER NOT NULL,
      projected_score INTEGER NOT NULL,
      blocking_items_json TEXT NOT NULL,
      missing_requirements_json TEXT NOT NULL,
      recommendations_json TEXT NOT NULL,
      ai_explanation TEXT NOT NULL,
      parameters_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_conversations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL,
      message TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'en',
      context_meta_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_schemes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scheme_id TEXT NOT NULL REFERENCES government_schemes(id) ON DELETE CASCADE,
      notes TEXT,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, scheme_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      is_read INTEGER NOT NULL DEFAULT 0,
      action_url TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      language TEXT NOT NULL DEFAULT 'en',
      email_alerts INTEGER NOT NULL DEFAULT 1,
      deadline_reminders INTEGER NOT NULL DEFAULT 1,
      ai_memory_enabled INTEGER NOT NULL DEFAULT 1,
      share_analytics INTEGER NOT NULL DEFAULT 0,
      voice_auto_speak INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );
  `);
}
