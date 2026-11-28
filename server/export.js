import * as XLSX from 'xlsx';
import db from './db.js';
import { calculateDomainScores, getMunicipalityConsolidatedAnswers } from './scoring.js';

export function generateCompleteDatasetExcel() {
  const municipalities = db.prepare('SELECT * FROM municipalities WHERE active = 1 ORDER BY name_en').all();
  const data = [];

  for (const m of municipalities) {
    const answers = getMunicipalityConsolidatedAnswers(m.id, db);
    for (const a of answers) {
      data.push({
        'Assessment Cycle': 'LOSI Jordan 2026',
        'Municipality': m.name_en,
        'Municipality (Arabic)': m.name_ar,
        'Official Website': m.website_url,
        'Evaluator Status': a.is_approved ? 'Admin Approved' : (a.is_conflict ? 'Conflicting (Under Review)' : 'Evaluator Submission'),
        'Indicator Code': a.indicator_code,
        'Category': a.category_name,
        'Question': a.question_text,
        'Scoring Guide': a.scoring_guide,
        'Response (Yes/No/Unanswered)': a.choice ? a.choice.toUpperCase() : 'UNANSWERED',
        'Binary Score (0/1)': a.score !== null ? a.score : 0,
        'Evidence URL': a.evidence_url || '',
        'Comments / Notes': a.comments || '',
        'Assessment Status': a.is_approved ? 'Approved' : (a.choice === 'unanswered' ? 'Not Started' : 'Under Review')
      });
    }
  }

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, ws, 'Complete Assessment Dataset');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

export function generateMunicipalitySummaryExcel() {
  const municipalities = db.prepare('SELECT * FROM municipalities WHERE active = 1 ORDER BY name_en').all();
  const categories = db.prepare('SELECT * FROM categories ORDER BY display_order').all();
  const totalQuestions = 100;

  const summaryData = municipalities.map((m, idx) => {
    // Consolidated answers for this municipality (exactly 100 questions, no duplication)
    const answers = getMunicipalityConsolidatedAnswers(m.id, db);
    const domainScores = calculateDomainScores(answers, categories);

    let totalYes = 0;
    let totalAnswered = 0;
    for (const a of answers) {
      if (a.choice === 'yes' || a.score === 1) {
        totalYes++;
        totalAnswered++;
      } else if (a.choice === 'no' || a.score === 0) {
        totalAnswered++;
      }
    }

    const pct = totalQuestions > 0 ? (totalYes / totalQuestions) * 100 : 0;
    const completionPct = totalQuestions > 0 ? (totalAnswered / totalQuestions) * 100 : 0;

    const row = {
      'Rank': idx + 1,
      'Municipality / Entity (EN)': m.name_en,
      'Municipality / Entity (AR)': m.name_ar,
      'Official Website': m.website_url,
      '2022 Study Status': m.status_2022,
      'Overall LOSI Raw Score': totalYes,
      'Overall LOSI Percentage': `${pct.toFixed(2)}%`,
      'Assessment Completion': `${completionPct.toFixed(1)}%`
    };

    // Add each domain
    for (const d of domainScores) {
      row[`Domain: ${d.name_en} (%)`] = `${d.scorePercentage.toFixed(2)}%`;
    }

    return row;
  });

  // Sort by raw score descending for accurate ranking
  summaryData.sort((a, b) => b['Overall LOSI Raw Score'] - a['Overall LOSI Raw Score']);
  summaryData.forEach((r, i) => { r['Rank'] = i + 1; });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, ws, 'Municipality Summary');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

export function generateEvaluatorProgressExcel() {
  const query = `
    SELECT 
      e.full_name as evaluator_name,
      e.email as evaluator_email,
      e.phone as evaluator_phone,
      m.name_en as municipality_name,
      m.website_url,
      a.status as assessment_status,
      COALESCE(a.percentage_score, 0) as score_percentage,
      COALESCE(a.raw_score, 0) as yes_count,
      COALESCE(a.total_unanswered, 100) as unanswered_count,
      COALESCE(a.submitted_at, 'Not Submitted') as submitted_at,
      asg.created_at as assigned_date
    FROM assignments asg
    JOIN evaluators e ON asg.evaluator_id = e.id
    JOIN municipalities m ON asg.municipality_id = m.id
    LEFT JOIN assessments a ON a.assignment_id = asg.id
    ORDER BY e.full_name, m.name_en
  `;

  const rows = db.prepare(query).all();
  const data = rows.map(r => ({
    'Evaluator Name': r.evaluator_name,
    'Evaluator Email': r.evaluator_email || 'Requires Review',
    'Phone': r.evaluator_phone || '',
    'Assigned Municipality': r.municipality_name,
    'Website': r.website_url,
    'Status': r.assessment_status || 'assigned',
    'Yes Indicators': r.yes_count,
    'Unanswered Indicators': r.unanswered_count,
    'Provisional Score %': `${Number(r.score_percentage).toFixed(2)}%`,
    'Submitted At': r.submitted_at,
    'Assignment Date': r.assigned_date
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, ws, 'Evaluator Progress');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

export function generateIndicatorAnalysisExcel() {
  const query = `
    SELECT 
      q.indicator_code,
      cat.name_en as category_name,
      q.question_text,
      q.scoring_guide,
      COUNT(DISTINCT CASE WHEN ans.answer_choice = 'yes' OR fa.approved_choice = 'yes' THEN a.municipality_id END) as municipalities_yes,
      COUNT(DISTINCT m.id) as total_municipalities
    FROM questions q
    JOIN categories cat ON q.category_id = cat.id
    CROSS JOIN municipalities m
    LEFT JOIN assessments a ON a.municipality_id = m.id AND a.status IN ('submitted', 'approved', 'under_review')
    LEFT JOIN assessment_answers ans ON ans.assessment_id = a.id AND ans.question_id = q.id
    LEFT JOIN final_answers fa ON fa.municipality_id = m.id AND fa.question_id = q.id
    GROUP BY q.id, q.indicator_code, cat.name_en, q.question_text, q.scoring_guide
    ORDER BY q.indicator_code
  `;

  const rows = db.prepare(query).all();
  const totalMuni = db.prepare('SELECT COUNT(*) as c FROM municipalities WHERE active = 1').get().c;

  const data = rows.map(r => {
    const yesCount = Number(r.municipalities_yes);
    const complianceRate = totalMuni > 0 ? (yesCount / totalMuni) * 100 : 0;
    return {
      'Indicator Code': r.indicator_code,
      'Domain / Category': r.category_name,
      'Question Text': r.question_text,
      'Scoring Guide': r.scoring_guide,
      'Compliant Municipalities (Yes)': yesCount,
      'Total Municipalities Assessed': totalMuni,
      'Compliance Rate (%)': `${complianceRate.toFixed(1)}%`
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, ws, 'Indicator-Level Analysis');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

export function generateQuestionsRegistryExcel() {
  const query = `
    SELECT 
      q.indicator_code,
      cat.code as category_code,
      cat.name_en as category_name_en,
      cat.name_ar as category_name_ar,
      q.question_text,
      q.scoring_guide,
      q.binary_scoring,
      q.max_score,
      q.active,
      cat.display_order
    FROM questions q
    JOIN categories cat ON q.category_id = cat.id
    WHERE q.active = 1
    ORDER BY cat.display_order ASC, q.indicator_code ASC
  `;

  const rows = db.prepare(query).all();

  const data = rows.map((r, idx) => ({
    '#': idx + 1,
    'Indicator Code': r.indicator_code,
    'Domain / Category (EN)': r.category_name_en,
    'Domain / Category (AR)': r.category_name_ar,
    'Assessment Question': r.question_text,
    'Scoring Guide & Instructions': r.scoring_guide,
    'Scoring Model': r.binary_scoring === 1 ? 'Binary (Yes = 1, No = 0)' : 'Standard',
    'Max Score': r.max_score || 1,
    '2026 Evidence URL': 'Mandatory (Required)',
    'Status': r.active === 1 ? 'Active' : 'Inactive'
  }));

  // Categories Summary Sheet
  const catSummary = db.prepare(`
    SELECT 
      c.display_order,
      c.code,
      c.name_en,
      c.name_ar,
      COUNT(q.id) as indicator_count,
      c.description
    FROM categories c
    LEFT JOIN questions q ON q.category_id = c.id AND q.active = 1
    GROUP BY c.id
    ORDER BY c.display_order ASC
  `).all().map(c => ({
    'Order': c.display_order,
    'Domain Code': c.code,
    'Domain Name (English)': c.name_en,
    'Domain Name (Arabic)': c.name_ar,
    'Total Indicators': c.indicator_count,
    'Scope & Description': c.description
  }));

  const wb = XLSX.utils.book_new();

  // Sheet 1: Questions Registry
  const wsQuestions = XLSX.utils.json_to_sheet(data);
  wsQuestions['!cols'] = [
    { wch: 6 },   // #
    { wch: 16 },  // Indicator Code
    { wch: 24 },  // Category EN
    { wch: 24 },  // Category AR
    { wch: 60 },  // Question
    { wch: 80 },  // Scoring Guide
    { wch: 26 },  // Scoring Model
    { wch: 12 },  // Max Score
    { wch: 22 },  // Evidence URL
    { wch: 12 }   // Status
  ];
  XLSX.utils.book_append_sheet(wb, wsQuestions, 'LOSI Questions Registry');

  // Sheet 2: Category Summary
  const wsSummary = XLSX.utils.json_to_sheet(catSummary);
  wsSummary['!cols'] = [
    { wch: 8 },
    { wch: 20 },
    { wch: 28 },
    { wch: 28 },
    { wch: 16 },
    { wch: 65 }
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Categories Summary');

  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

export function generateFullBackup() {
  return {
    exported_at: new Date().toISOString(),
    version: '1.0.0',
    platform: 'LOSI Jordan 2026',
    tables: {
      categories: db.prepare('SELECT * FROM categories').all(),
      questionnaire_versions: db.prepare('SELECT * FROM questionnaire_versions').all(),
      questions: db.prepare('SELECT * FROM questions').all(),
      municipalities: db.prepare('SELECT * FROM municipalities').all(),
      evaluators: db.prepare('SELECT id, full_name, email, phone, is_email_valid, needs_review, review_reason, account_status, created_at FROM evaluators').all(),
      assessment_cycles: db.prepare('SELECT * FROM assessment_cycles').all(),
      assignments: db.prepare('SELECT * FROM assignments').all(),
      assessments: db.prepare('SELECT * FROM assessments').all(),
      assessment_answers: db.prepare('SELECT * FROM assessment_answers').all(),
      final_answers: db.prepare('SELECT * FROM final_answers').all(),
      review_decisions: db.prepare('SELECT * FROM review_decisions').all(),
      audit_logs: db.prepare('SELECT * FROM audit_logs').all(),
      application_settings: db.prepare('SELECT * FROM application_settings').all()
    }
  };
}
