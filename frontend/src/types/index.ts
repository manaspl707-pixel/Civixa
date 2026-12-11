export interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_demo: boolean;
  demo_persona: string | null;
  created_at?: string;
}

export interface CitizenProfile {
  id: string;
  user_id: string;
  age: number | null;
  gender: string | null;
  state: string | null;
  district: string | null;
  occupation: string | null;
  education_level: string | null;
  annual_income: number | null;
  category: string | null;
  marital_status: string | null;
  disability_status: string | null;
  family_size: number | null;
  language: 'en' | 'hi';
  consent_memory: boolean;
}

export interface UserPreferences {
  id: string;
  user_id: string;
  language: 'en' | 'hi';
  email_alerts: boolean;
  deadline_reminders: boolean;
  ai_memory_enabled: boolean;
  share_analytics: boolean;
  voice_auto_speak: boolean;
}

export interface RequiredDocSpec {
  docType: string;
  label: string;
  labelHi: string;
  mandatory: boolean;
  validityMonths?: number;
  notes: string;
}

export interface Scheme {
  id: string;
  slug: string;
  name: string;
  name_hi: string;
  ministry: string;
  category: string;
  state_scope: string;
  summary: string;
  summary_hi: string;
  benefits: string[];
  eligibility_rules: {
    minAge?: number;
    maxAge?: number;
    maxIncome?: number;
    allowedOccupations?: string[];
    allowedCategories?: string[];
    allowedGenders?: string[];
    educationLevels?: string[];
    notes: string;
  };
  required_documents: RequiredDocSpec[];
  application_steps: string[];
  official_url: string;
  source_name: string;
  last_verified_at: string;
  deadline_text: string;
  popularity_score: number;
}

export interface UploadedDocument {
  id: string;
  doc_type: string;
  title: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  issue_date: string | null;
  expiry_date: string | null;
  status: 'valid' | 'expired' | 'needs_attention' | 'uploaded';
  is_sample: boolean;
  ocr_text: string | null;
  readability_score: number;
  created_at: string;
  updated_at: string;
}

export interface DoctorReport {
  id?: string;
  scheme_id: string;
  scheme_name: string;
  official_url: string;
  readiness_score: number;
  readiness_status: 'Application Ready' | 'Almost Ready' | 'Needs Attention' | 'Incomplete';
  documents_checked: Array<{
    id: string;
    title: string;
    doc_type: string;
    status: string;
    readability_score: number;
    note: string;
  }>;
  missing_documents: Array<{
    docType: string;
    label: string;
    mandatory: boolean;
    notes: string;
  }>;
  attention_documents: Array<{
    id: string;
    title: string;
    doc_type: string;
    reason: string;
  }>;
  inconsistencies: string[];
  suggestions: string[];
  disclaimer: string;
  created_at?: string;
}

export interface SimulationOutput {
  id?: string;
  scheme_id: string;
  scheme_name: string;
  scenario_id: string;
  scenario_label: string;
  current_score: number;
  projected_score: number;
  score_delta: number;
  blocking_items: string[];
  missing_requirements: string[];
  recommendations: string[];
  ai_explanation: string;
  comparison_scenarios: Array<{
    id: string;
    label: string;
    projected_score: number;
    status: string;
    blocking_count: number;
    summary: string;
  }>;
  disclaimer: string;
  created_at?: string;
}

export interface ApplicationTask {
  id: string;
  application_id: string | null;
  title: string;
  title_hi?: string | null;
  category: string;
  status: 'pending' | 'completed';
  due_date: string | null;
  priority: string;
}

export interface ApplicationRecord {
  id: string;
  scheme_id: string | null;
  scheme_name: string;
  reference_number: string | null;
  status: string;
  is_official_sync: boolean;
  journey_stage: string;
  progress_percent: number;
  notes: string | null;
  target_deadline: string | null;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
  tasks?: ApplicationTask[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  action_url: string | null;
  created_at: string;
}
