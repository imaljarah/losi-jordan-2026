// LOSI Jordan 2026 Scoring Engine
// Source of truth: Binary Scoring (0 for No, 1 for Yes, null for Unanswered)
// Calculates Domain percentages and Overall LOSI Percentage

export function calculateAssessmentStats(answers, totalQuestions = 100) {
  let totalYes = 0;
  let totalNo = 0;
  let totalUnanswered = 0;

  for (const a of answers) {
    if (a.answer_choice === 'yes' || a.score === 1) {
      totalYes++;
    } else if (a.answer_choice === 'no' || a.score === 0) {
      totalNo++;
    } else {
      totalUnanswered++;
    }
  }

  // Any question in the questionnaire without an answer record is also unanswered
  const recordedCount = totalYes + totalNo + totalUnanswered;
  if (recordedCount < totalQuestions) {
    totalUnanswered += (totalQuestions - recordedCount);
  }

  const rawScore = totalYes;
  const percentageScore = totalQuestions > 0 ? (totalYes / totalQuestions) * 100 : 0;
  const completionPercentage = totalQuestions > 0 ? ((totalYes + totalNo) / totalQuestions) * 100 : 0;

  return {
    rawScore,
    percentageScore: Math.round(percentageScore * 100) / 100,
    completionPercentage: Math.round(completionPercentage * 100) / 100,
    totalApplicable: totalQuestions,
    totalYes,
    totalNo,
    totalUnanswered
  };
}

export function calculateDomainScores(answersWithCategories, categories) {
  // categories: list of { id, code, name_en, name_ar }
  const domainMap = {};

  for (const cat of categories) {
    domainMap[cat.id] = {
      categoryId: cat.id,
      categoryCode: cat.code,
      name_en: cat.name_en,
      name_ar: cat.name_ar,
      totalIndicators: 0,
      yesCount: 0,
      noCount: 0,
      unansweredCount: 0,
      scorePercentage: 0
    };
  }

  for (const item of answersWithCategories) {
    const cat = domainMap[item.category_id];
    if (cat) {
      cat.totalIndicators++;
      if (item.answer_choice === 'yes' || item.score === 1 || item.approved_choice === 'yes' || item.choice === 'yes') {
        cat.yesCount++;
      } else if (item.answer_choice === 'no' || item.score === 0 || item.approved_choice === 'no' || item.choice === 'no') {
        cat.noCount++;
      } else {
        cat.unansweredCount++;
      }
    }
  }

  // Calculate percentages
  const results = Object.values(domainMap).map(d => {
    const scorePct = d.totalIndicators > 0 ? (d.yesCount / d.totalIndicators) * 100 : 0;
    return {
      ...d,
      scorePercentage: Math.round(scorePct * 100) / 100
    };
  });

  return results;
}

/**
 * Returns consolidated answers for exactly the 100 indicators of a municipality.
 * Guarantees exactly 1 row per indicator (no row duplication).
 * - Priority 1: Admin approved final answer (from final_answers)
 * - Priority 2: Unanimous consensus from submitted evaluator assessments
 * - Priority 3: Conflict flag if evaluators disagree (pending admin review)
 * - Priority 4: In-progress assessment answer if only 1 exists
 * - Priority 5: Unanswered
 */
export function getMunicipalityConsolidatedAnswers(municipalityId, db) {
  const questions = db.prepare(`
    SELECT q.*, cat.name_en as category_name, cat.name_ar as category_name_ar
    FROM questions q
    JOIN categories cat ON q.category_id = cat.id
    WHERE q.active = 1
    ORDER BY q.indicator_code
  `).all();

  // If municipality has no assignments, it is unassigned with no evaluation scores
  const hasAssignments = db.prepare('SELECT COUNT(*) as c FROM assignments WHERE municipality_id = ?').get(municipalityId).c;
  if (hasAssignments === 0) {
    return questions.map(q => ({
      ...q,
      question_id: q.id,
      choice: 'unanswered',
      score: 0,
      evidence_url: '',
      comments: '',
      is_approved: false,
      is_conflict: false
    }));
  }

  // Get submitted or under review assessments for this municipality
  let assessments = db.prepare(`
    SELECT id, evaluator_id, status FROM assessments 
    WHERE municipality_id = ? AND status IN ('submitted', 'approved', 'under_review')
  `).all(municipalityId);

  // If no submitted assessment yet, check for in-progress
  if (assessments.length === 0) {
    assessments = db.prepare(`
      SELECT id, evaluator_id, status FROM assessments 
      WHERE municipality_id = ? AND status = 'in_progress'
    `).all(municipalityId);
  }

  // Get final approved answers
  const finalAnswers = db.prepare(`
    SELECT * FROM final_answers WHERE municipality_id = ?
  `).all(municipalityId);
  const finalMap = {};
  for (const fa of finalAnswers) {
    finalMap[fa.question_id] = fa;
  }

  // Collect answers from all relevant assessments
  const assessIds = assessments.map(a => a.id);
  const answersMap = {}; // question_id -> array of { answer_choice, score, evidence_url, comments }
  if (assessIds.length > 0) {
    const placeholders = assessIds.map(() => '?').join(',');
    const rows = db.prepare(`
      SELECT * FROM assessment_answers WHERE assessment_id IN (${placeholders})
    `).all(...assessIds);
    for (const r of rows) {
      if (!answersMap[r.question_id]) answersMap[r.question_id] = [];
      answersMap[r.question_id].push(r);
    }
  }

  return questions.map(q => {
    const fa = finalMap[q.id];
    // 1. Final approved answer
    if (fa && fa.approved_choice) {
      return {
        question_id: q.id,
        indicator_code: q.indicator_code,
        question_text: q.question_text,
        scoring_guide: q.scoring_guide,
        category_id: q.category_id,
        category_name: q.category_name,
        category_name_ar: q.category_name_ar,
        choice: fa.approved_choice,
        score: fa.approved_score,
        evidence_url: fa.evidence_url || '',
        comments: fa.explanation || '',
        is_approved: true,
        is_conflict: false
      };
    }

    const evalAnswers = answersMap[q.id] || [];
    const validChoices = evalAnswers.filter(a => a.answer_choice);
    const distinctChoices = Array.from(new Set(validChoices.map(a => a.answer_choice)));

    // 2. Unanswered
    if (distinctChoices.length === 0) {
      return {
        question_id: q.id,
        indicator_code: q.indicator_code,
        question_text: q.question_text,
        scoring_guide: q.scoring_guide,
        category_id: q.category_id,
        category_name: q.category_name,
        category_name_ar: q.category_name_ar,
        choice: 'unanswered',
        score: null,
        evidence_url: '',
        comments: '',
        is_approved: false,
        is_conflict: false
      };
    }

    // 3. Single evaluator or unanimous agreement
    if (distinctChoices.length === 1) {
      const choice = distinctChoices[0];
      const evidence = validChoices.find(a => a.evidence_url)?.evidence_url || '';
      const comments = validChoices.find(a => a.comments)?.comments || '';
      return {
        question_id: q.id,
        indicator_code: q.indicator_code,
        question_text: q.question_text,
        scoring_guide: q.scoring_guide,
        category_id: q.category_id,
        category_name: q.category_name,
        category_name_ar: q.category_name_ar,
        choice,
        score: choice === 'yes' ? 1 : 0,
        evidence_url: evidence,
        comments,
        is_approved: false,
        is_conflict: false
      };
    }

    // 4. Conflicting responses between evaluators (e.g. Yes vs No)
    return {
      question_id: q.id,
      indicator_code: q.indicator_code,
      question_text: q.question_text,
      scoring_guide: q.scoring_guide,
      category_id: q.category_id,
      category_name: q.category_name,
      category_name_ar: q.category_name_ar,
      choice: 'conflict',
      score: 0,
      evidence_url: validChoices.find(a => a.evidence_url)?.evidence_url || '',
      comments: 'Conflicting assessor submissions (Pending administrative review)',
      is_approved: false,
      is_conflict: true
    };
  });
}
