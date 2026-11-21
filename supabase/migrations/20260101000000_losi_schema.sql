-- ======================================================================
-- LOSI Jordan 2026 — Municipal Digital Assessment Platform
-- Supabase / PostgreSQL Production Schema with Row Level Security (RLS)
-- ======================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users & Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'evaluator')),
    phone TEXT,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Evaluator Contact Records (separate from auth credentials)
CREATE TABLE IF NOT EXISTS public.evaluators (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    full_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    is_email_valid BOOLEAN DEFAULT FALSE,
    needs_review BOOLEAN DEFAULT FALSE,
    review_reason TEXT,
    account_status TEXT DEFAULT 'Pending Invitation' CHECK (account_status IN ('Pending Invitation', 'Active', 'Action Required', 'Deactivated')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Municipalities & Entities
CREATE TABLE IF NOT EXISTS public.municipalities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name_en TEXT NOT NULL,
    name_ar TEXT NOT NULL,
    website_url TEXT NOT NULL,
    included_in_2022 BOOLEAN DEFAULT FALSE,
    status_2022 TEXT DEFAULT 'New' CHECK (status_2022 IN ('Yes', 'New')),
    entity_type TEXT DEFAULT 'Municipality' CHECK (entity_type IN ('Municipality', 'Authority')),
    governorate TEXT,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Categories (6 LOSI Domains)
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    name_en TEXT NOT NULL,
    name_ar TEXT NOT NULL,
    description TEXT,
    display_order INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Questionnaire Versions (Immutable freeze snapshots per cycle)
CREATE TABLE IF NOT EXISTS public.questionnaire_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    version_code TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    is_frozen BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Master Questions Definition
CREATE TABLE IF NOT EXISTS public.questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    indicator_code TEXT UNIQUE NOT NULL,
    question_text TEXT NOT NULL,
    scoring_guide TEXT NOT NULL,
    category_id UUID NOT NULL REFERENCES public.categories(id),
    max_score INTEGER DEFAULT 1,
    binary_scoring BOOLEAN DEFAULT TRUE,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Version Questions (Frozen snapshot for specific questionnaire version)
CREATE TABLE IF NOT EXISTS public.questionnaire_version_questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    questionnaire_version_id UUID NOT NULL REFERENCES public.questionnaire_versions(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
    order_index INTEGER NOT NULL,
    indicator_code TEXT NOT NULL,
    question_text_snapshot TEXT NOT NULL,
    scoring_guide_snapshot TEXT NOT NULL,
    category_id UUID NOT NULL REFERENCES public.categories(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_version_question UNIQUE (questionnaire_version_id, question_id)
);

-- 8. Assessment Cycles
CREATE TABLE IF NOT EXISTS public.assessment_cycles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    year INTEGER NOT NULL,
    questionnaire_version_id UUID NOT NULL REFERENCES public.questionnaire_versions(id),
    status TEXT DEFAULT 'active' CHECK (status IN ('draft', 'active', 'closed')),
    scoring_method TEXT DEFAULT 'binary_unweighted',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Municipality Assignments
CREATE TABLE IF NOT EXISTS public.assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cycle_id UUID NOT NULL REFERENCES public.assessment_cycles(id) ON DELETE CASCADE,
    municipality_id UUID NOT NULL REFERENCES public.municipalities(id) ON DELETE CASCADE,
    evaluator_id UUID NOT NULL REFERENCES public.evaluators(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_cycle_muni_eval UNIQUE (cycle_id, municipality_id, evaluator_id)
);

-- 10. Assessments
CREATE TABLE IF NOT EXISTS public.assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assignment_id UUID NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
    cycle_id UUID NOT NULL REFERENCES public.assessment_cycles(id) ON DELETE CASCADE,
    municipality_id UUID NOT NULL REFERENCES public.municipalities(id) ON DELETE CASCADE,
    evaluator_id UUID NOT NULL REFERENCES public.evaluators(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'submitted', 'under_review', 'approved', 'reopened')),
    reopen_reason TEXT,
    raw_score NUMERIC(5, 2) DEFAULT 0,
    percentage_score NUMERIC(5, 2) DEFAULT 0,
    total_applicable INTEGER DEFAULT 100,
    total_yes INTEGER DEFAULT 0,
    total_no INTEGER DEFAULT 0,
    total_unanswered INTEGER DEFAULT 100,
    submitted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_assessment_assignment UNIQUE (assignment_id)
);

-- 11. Individual Evaluator Assessment Answers
CREATE TABLE IF NOT EXISTS public.assessment_answers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
    score INTEGER CHECK (score IN (0, 1)),
    answer_choice TEXT CHECK (answer_choice IN ('yes', 'no')),
    evidence_url TEXT,
    comments TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_assessment_question UNIQUE (assessment_id, question_id)
);

-- 12. Final Consolidated Municipality Answers (Approved by Admin)
CREATE TABLE IF NOT EXISTS public.final_answers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cycle_id UUID NOT NULL REFERENCES public.assessment_cycles(id) ON DELETE CASCADE,
    municipality_id UUID NOT NULL REFERENCES public.municipalities(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
    approved_score INTEGER CHECK (approved_score IN (0, 1)),
    approved_choice TEXT CHECK (approved_choice IN ('yes', 'no')),
    evidence_url TEXT,
    explanation TEXT,
    approved_by UUID REFERENCES public.profiles(id),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_final_answer UNIQUE (cycle_id, municipality_id, question_id)
);

-- 13. Review Decisions Audit
CREATE TABLE IF NOT EXISTS public.review_decisions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cycle_id UUID NOT NULL REFERENCES public.assessment_cycles(id),
    municipality_id UUID NOT NULL REFERENCES public.municipalities(id),
    question_id UUID NOT NULL REFERENCES public.questions(id),
    decision_type TEXT NOT NULL CHECK (decision_type IN ('consensus', 'admin_override', 'unanimous')),
    approved_choice TEXT NOT NULL CHECK (approved_choice IN ('yes', 'no')),
    rational TEXT,
    reviewed_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    action TEXT NOT NULL,
    performed_by UUID REFERENCES public.profiles(id),
    performed_by_name TEXT,
    old_values JSONB,
    new_values JSONB,
    ip_address TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. Application Settings
CREATE TABLE IF NOT EXISTS public.application_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================================================================
-- Row Level Security (RLS) Policies
-- ======================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.municipalities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaire_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaire_version_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.final_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_settings ENABLE ROW LEVEL SECURITY;

-- Helper security function: is_admin()
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles: Users can read their own profile; admins can read all
CREATE POLICY "Profiles view policy" ON public.profiles
    FOR SELECT USING (auth.uid() = id OR public.is_admin());

-- Municipalities & Categories & Questions: readable by authenticated users
CREATE POLICY "Public read for authenticated users" ON public.municipalities
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin write municipalities" ON public.municipalities
    FOR ALL TO authenticated USING (public.is_admin());

CREATE POLICY "Public read categories" ON public.categories
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin write categories" ON public.categories
    FOR ALL TO authenticated USING (public.is_admin());

CREATE POLICY "Public read questions" ON public.questions
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin write questions" ON public.questions
    FOR ALL TO authenticated USING (public.is_admin());

-- Evaluators: Admin can read/write; Evaluator can read their own evaluator record
CREATE POLICY "Evaluator view policy" ON public.evaluators
    FOR SELECT TO authenticated USING (profile_id = auth.uid() OR public.is_admin());
CREATE POLICY "Admin write evaluators" ON public.evaluators
    FOR ALL TO authenticated USING (public.is_admin());

-- Assignments: Evaluators see their own; Admins see all
CREATE POLICY "Assignments view policy" ON public.assignments
    FOR SELECT TO authenticated USING (
        evaluator_id IN (SELECT id FROM public.evaluators WHERE profile_id = auth.uid()) 
        OR public.is_admin()
    );
CREATE POLICY "Admin write assignments" ON public.assignments
    FOR ALL TO authenticated USING (public.is_admin());

-- Assessments: Evaluators can read/write only their assigned assessments when not locked (not submitted)
CREATE POLICY "Assessments select policy" ON public.assessments
    FOR SELECT TO authenticated USING (
        evaluator_id IN (SELECT id FROM public.evaluators WHERE profile_id = auth.uid())
        OR public.is_admin()
    );
CREATE POLICY "Assessments update policy" ON public.assessments
    FOR UPDATE TO authenticated USING (
        (evaluator_id IN (SELECT id FROM public.evaluators WHERE profile_id = auth.uid()) AND status IN ('not_started', 'in_progress', 'reopened'))
        OR public.is_admin()
    );

-- Assessment Answers: Evaluators can read and update only their own answers before submission
CREATE POLICY "Answers select policy" ON public.assessment_answers
    FOR SELECT TO authenticated USING (
        assessment_id IN (
            SELECT a.id FROM public.assessments a 
            JOIN public.evaluators e ON a.evaluator_id = e.id 
            WHERE e.profile_id = auth.uid()
        ) OR public.is_admin()
    );
CREATE POLICY "Answers insert/update policy" ON public.assessment_answers
    FOR ALL TO authenticated USING (
        assessment_id IN (
            SELECT a.id FROM public.assessments a 
            JOIN public.evaluators e ON a.evaluator_id = e.id 
            WHERE e.profile_id = auth.uid() AND a.status IN ('not_started', 'in_progress', 'reopened')
        ) OR public.is_admin()
    );

-- Final Answers: Readable by authenticated; modifiable only by admins
CREATE POLICY "Final answers select policy" ON public.final_answers
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Final answers write policy" ON public.final_answers
    FOR ALL TO authenticated USING (public.is_admin());

-- Audit logs: Read/write by admin
CREATE POLICY "Admin audit logs" ON public.audit_logs
    FOR ALL TO authenticated USING (public.is_admin());
