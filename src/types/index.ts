export type Role = 'admin' | 'evaluator';

export interface User {
  id: string;
  email: string;
  fullName: string;
  fullNameAr?: string;
  role: Role;
  phone?: string;
  avatar?: string;
  bio?: string;
  jobTitle?: string;
  organization?: string;
  department?: string;
  governorate?: string;
  website?: string;
  linkedinUrl?: string;
  active?: boolean;
}

export interface Evaluator {
  id: string;
  user_id?: string;
  full_name: string;
  full_name_ar?: string;
  email?: string;
  phone?: string;
  avatar?: string;
  bio?: string;
  job_title?: string;
  organization?: string;
  department?: string;
  governorate?: string;
  website?: string;
  linkedin_url?: string;
  is_email_valid: boolean;
  needs_review: boolean;
  review_reason?: string;
  account_status: 'Pending Invitation' | 'Active' | 'Action Required' | 'Deactivated';
  assigned_count?: number;
  completed_count?: number;
  pending_count?: number;
}

export interface Municipality {
  id: string;
  name_en: string;
  name_ar: string;
  website_url: string;
  included_in_2022: boolean;
  status_2022: 'Yes' | 'New';
  entity_type: 'Municipality' | 'Authority';
  governorate?: string;
  active: boolean;
  assigned_evaluators?: string[];
  assigned_evaluators_count?: number;
  assessment_status?: string;
  latest_score?: number | null;
  completion_percentage?: number;
}

export interface Category {
  id: string;
  code: string;
  name_en: string;
  name_ar: string;
  description?: string;
  display_order: number;
  question_count?: number;
}

export interface Question {
  id: string;
  indicator_code: string;
  question_text: string;
  scoring_guide: string;
  category_id: string;
  category_name?: string;
  category_name_ar?: string;
  category_code?: string;
  max_score: number;
  binary_scoring: boolean;
  active: boolean;
}

export interface AssessmentAnswer {
  score: number | null;
  answer_choice: 'yes' | 'no' | null;
  evidence_url?: string;
  comments?: string;
  updated_at?: string;
}

export interface AssessmentStats {
  rawScore: number;
  percentageScore: number;
  completionPercentage: number;
  totalApplicable: number;
  totalYes: number;
  totalNo: number;
  totalUnanswered: number;
}

export interface Assessment {
  id: string;
  assignment_id: string;
  cycle_id: string;
  municipality_id: string;
  evaluator_id: string;
  municipality_name?: string;
  municipality_name_ar?: string;
  website_url?: string;
  evaluator_name?: string;
  evaluator_email?: string;
  cycle_name?: string;
  status: 'not_started' | 'in_progress' | 'submitted' | 'under_review' | 'approved' | 'reopened';
  reopen_reason?: string;
  raw_score: number;
  percentage_score: number;
  total_applicable: number;
  total_yes: number;
  total_no: number;
  total_unanswered: number;
  submitted_at?: string;
}

export interface DomainScore {
  categoryId: string;
  categoryCode: string;
  name_en: string;
  name_ar: string;
  totalIndicators: number;
  yesCount: number;
  noCount: number;
  unansweredCount: number;
  scorePercentage: number;
}

export interface MunicipalityResult {
  rank: number;
  municipalityId: string;
  name_en: string;
  name_ar: string;
  website_url: string;
  included_in_2022: boolean;
  status_2022: 'Yes' | 'New';
  rawScore: number;
  percentageScore: number;
  completionPercentage: number;
  isFinalized: boolean;
  status: string;
  domainScores: DomainScore[];
}

export interface AuditLog {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  performed_by_name: string;
  old_values?: string;
  new_values?: string;
  ip_address?: string;
  created_at: string;
}
