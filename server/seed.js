import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import db, { initSchema, generateUUID, hashPassword } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

export function runSeed(options = { preserveAnswers: false }) {
  console.log('--- Initializing LOSI Jordan 2026 Database ---');
  initSchema();

  // Check if categories already exist
  const existingCats = db.prepare('SELECT COUNT(*) as count FROM categories').get();
  
  // 1. Categories
  const categoryDefs = [
    { code: 'Services', name_en: 'Services', name_ar: 'الخدمات', order: 1, desc: 'Digital public services, e-permits, certificates, online utility payments, e-procurement' },
    { code: 'Content', name_en: 'Content', name_ar: 'المحتوى', order: 2, desc: 'Municipal information, emergency notices, budgets, open data, news, health & environment' },
    { code: 'Participation', name_en: 'Participation', name_ar: 'المشاركة الإلكترونية', order: 3, desc: 'E-deliberation, citizen feedback, social media, participatory budgeting, council meetings' },
    { code: 'E-Government Literacy', name_en: 'E-Government Literacy', name_ar: 'محو الأمية الرقمية والوعي الحكومي', order: 4, desc: 'Search tools, digital ID auth, AI chat, digital literacy training, FAQs and helpdesks' },
    { code: 'Technical', name_en: 'Technical', name_ar: 'الجانب التقني', order: 5, desc: 'Browser compatibility, search engine visibility, responsive design, sitemaps, portal domain' },
    { code: 'Institutional Framework', name_en: 'Institutional Framework', name_ar: 'الإطار المؤسسي', order: 6, desc: 'Organizational chart, leadership directory, open government policy, access to information rights' },
  ];

  const catMap = {}; // code -> id
  for (const c of categoryDefs) {
    let existing = db.prepare('SELECT id FROM categories WHERE code = ?').get(c.code);
    if (!existing) {
      const id = generateUUID();
      db.prepare(`
        INSERT INTO categories (id, code, name_en, name_ar, description, display_order)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(id, c.code, c.name_en, c.name_ar, c.desc, c.order);
      catMap[c.code] = id;
    } else {
      catMap[c.code] = existing.id;
    }
  }

  // 2. Questionnaire Version
  let qVersion = db.prepare("SELECT id FROM questionnaire_versions WHERE version_code = 'v1.0.0'").get();
  let qVersionId;
  if (!qVersion) {
    qVersionId = generateUUID();
    db.prepare(`
      INSERT INTO questionnaire_versions (id, version_code, title, description, status, is_frozen)
      VALUES (?, 'v1.0.0', 'LOSI Jordan 2026 Baseline Questionnaire (100 Indicators)', 'Official United Nations Local Online Service Index Adapted for Hashemite Kingdom of Jordan', 'published', 1)
    `).run(qVersionId);
  } else {
    qVersionId = qVersion.id;
  }

  // 3. Assessment Cycle
  let cycle = db.prepare("SELECT id FROM assessment_cycles WHERE code = 'LOSI-JO-2026'").get();
  let cycleId;
  if (!cycle) {
    cycleId = generateUUID();
    db.prepare(`
      INSERT INTO assessment_cycles (id, code, name, year, questionnaire_version_id, status, scoring_method)
      VALUES (?, 'LOSI-JO-2026', 'LOSI Jordan Municipal Assessment 2026', 2026, ?, 'active', 'binary_unweighted')
    `).run(cycleId, qVersionId);
  } else {
    cycleId = cycle.id;
  }

  // 4. Questions
  const questionsPath = path.join(ROOT_DIR, 'data', 'questions.json');
  if (fs.existsSync(questionsPath)) {
    const questionsRaw = JSON.parse(fs.readFileSync(questionsPath, 'utf8'));
    console.log(`Loading ${questionsRaw.length} questions from data/questions.json...`);

    const insertQ = db.prepare(`
      INSERT INTO questions (id, indicator_code, question_text, scoring_guide, category_id, max_score, binary_scoring, active)
      VALUES (?, ?, ?, ?, ?, 1, 1, 1)
      ON CONFLICT(indicator_code) DO UPDATE SET
        question_text = excluded.question_text,
        scoring_guide = excluded.scoring_guide,
        category_id = excluded.category_id
    `);

    const insertVQ = db.prepare(`
      INSERT INTO questionnaire_version_questions (id, questionnaire_version_id, question_id, order_index, indicator_code, question_text_snapshot, scoring_guide_snapshot, category_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(questionnaire_version_id, question_id) DO UPDATE SET
        order_index = excluded.order_index,
        question_text_snapshot = excluded.question_text_snapshot,
        scoring_guide_snapshot = excluded.scoring_guide_snapshot
    `);

    for (const q of questionsRaw) {
      let catId = catMap[q.category] || catMap['Services'];
      let existingQ = db.prepare('SELECT id FROM questions WHERE indicator_code = ?').get(q.indicator_code);
      let qId = existingQ ? existingQ.id : generateUUID();
      insertQ.run(qId, q.indicator_code, q.question_text, q.scoring_guide, catId);
      insertVQ.run(generateUUID(), qVersionId, qId, q.order_index, q.indicator_code, q.question_text, q.scoring_guide, catId);
    }
  }

  // 5. Municipalities
  const munPath = path.join(ROOT_DIR, 'data', 'municipalities.json');
  if (fs.existsSync(munPath)) {
    const munRaw = JSON.parse(fs.readFileSync(munPath, 'utf8'));
    console.log(`Loading ${munRaw.length} municipalities from data/municipalities.json...`);

    const insertMun = db.prepare(`
      INSERT INTO municipalities (id, name_en, name_ar, website_url, included_in_2022, status_2022, entity_type, governorate, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
      ON CONFLICT(id) DO UPDATE SET
        name_en = excluded.name_en,
        name_ar = excluded.name_ar,
        website_url = excluded.website_url,
        included_in_2022 = excluded.included_in_2022,
        status_2022 = excluded.status_2022,
        entity_type = excluded.entity_type
    `);

    for (const m of munRaw) {
      insertMun.run(
        m.id,
        m.name_en,
        m.name_ar,
        m.website_url,
        m.included_in_2022 ? 1 : 0,
        m.status_2022,
        m.entity_type,
        m.name_en === 'Amman' ? 'Amman' : 'Jordan'
      );
    }
  }

  // 6. Administrator Accounts
  const admins = [
    {
      id: 'user-admin-01',
      email: 'admin@losijordan.gov.jo',
      fullName: 'Prof. Ibrahim Al-Jarrah (Lead Admin)',
      phone: '00962778238714'
    },
    {
      id: 'user-admin-02',
      email: 'ayman.arabiat@bau.edu.jo',
      fullName: 'Dr. Ayman Alarabiat (Admin)',
      phone: ''
    }
  ];

  for (const adm of admins) {
    const existingAdmin = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(adm.email.toLowerCase());
    if (!existingAdmin) {
      db.prepare(`
        INSERT INTO users (id, email, password_hash, full_name, role, phone, active)
        VALUES (?, ?, ?, ?, 'admin', ?, 1)
      `).run(adm.id, adm.email.toLowerCase(), hashPassword('Admin@2026'), adm.fullName, adm.phone);
      console.log(`Created Admin user: ${adm.email} (Password: Admin@2026)`);
    } else {
      db.prepare("UPDATE users SET role = 'admin', active = 1 WHERE id = ?").run(existingAdmin.id);
    }
  }

  // 7. Evaluators
  const accPath = path.join(ROOT_DIR, 'data', 'assessors.json');
  if (fs.existsSync(accPath)) {
    const accRaw = JSON.parse(fs.readFileSync(accPath, 'utf8'));
    console.log(`Loading ${accRaw.length} assessors from data/assessors.json...`);

    const insertEval = db.prepare(`
      INSERT INTO evaluators (id, user_id, full_name, email, phone, is_email_valid, needs_review, review_reason, account_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        full_name = excluded.full_name,
        email = excluded.email,
        phone = excluded.phone,
        is_email_valid = excluded.is_email_valid,
        needs_review = excluded.needs_review,
        review_reason = excluded.review_reason,
        account_status = excluded.account_status,
        user_id = excluded.user_id
    `);

    for (const a of accRaw) {
      let userId = null;
      // If email is valid, ensure user credential account exists
      if (a.is_email_valid && a.email) {
        let existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(a.email.toLowerCase());
        if (!existingUser) {
          userId = generateUUID();
          db.prepare(`
            INSERT INTO users (id, email, password_hash, full_name, role, phone, active)
            VALUES (?, ?, ?, ?, 'evaluator', ?, 1)
          `).run(userId, a.email.toLowerCase(), hashPassword('Evaluator@2026'), a.name, a.phone);
        } else {
          userId = existingUser.id;
        }
      }

      insertEval.run(
        a.id,
        userId,
        a.name,
        a.email,
        a.phone,
        a.is_email_valid ? 1 : 0,
        a.needs_review ? 1 : 0,
        a.review_reason,
        a.needs_review ? 'Action Required' : (userId ? 'Active' : 'Pending Invitation')
      );
    }
  }

  // 8. Application Settings
  const settings = [
    { key: 'platform_name_en', value: 'LOSI Jordan 2026 — Local Online Service Index', desc: 'Platform English Title' },
    { key: 'platform_name_ar', value: 'مؤشر الخدمات الإلكترونية المحلية للأردن 2026', desc: 'Platform Arabic Title' },
    { key: 'scoring_unweighted', value: 'true', desc: 'Standard binary unweighted scoring' },
    { key: 'allow_not_applicable', value: 'false', desc: 'Allow N/A indicator responses' },
    { key: 'require_evidence_url_for_yes', value: 'true', desc: 'Warn or require evidence URL when marking Yes' },
    { key: 'autosave_interval_seconds', value: '3', desc: 'Client autosave debounce seconds' }
  ];

  for (const s of settings) {
    db.prepare(`
      INSERT INTO application_settings (key, value, description)
      VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `).run(s.key, s.value, s.desc);
  }

  // 9. Initial assignments & evaluation data to showcase multi-evaluator conflict reconciliation
  seedMultiEvaluatorDemo(cycleId);

  console.log('--- Database Seed Finished Successfully ---');
}

function seedMultiEvaluatorDemo(cycleId) {
  // Check if assignments already exist
  const count = db.prepare('SELECT COUNT(*) as c FROM assignments').get().c;
  if (count > 0) {
    console.log('Assignments already exist, skipping demo assignments.');
    return;
  }

  console.log('Creating initial realistic assignments & evaluations for multi-evaluator review demonstration...');

  // Let's assign:
  // Municipality: As-Salt (mun-01) -> Evaluator 1: Mohammad Al-Hadidi (eval-01), Evaluator 2: Dr. Fawwaz Al-Hammad (eval-06)
  // Municipality: Irbid (mun-02) -> Evaluator: Dr. Ibrahim Al-Jarrah (eval-09)
  // Municipality: Amman (mun-09) -> Evaluator: Dr. Omar Al-Hujran (eval-04)
  // Municipality: Petra Authority (mun-14) -> Evaluator: Shrouq Al-Farajat (eval-07)
  
  const assignmentsToCreate = [
    { munId: 'mun-01', evalId: 'eval-01', status: 'completed' },
    { munId: 'mun-01', evalId: 'eval-06', status: 'completed' },
    { munId: 'mun-02', evalId: 'eval-09', status: 'in_progress' },
    { munId: 'mun-09', evalId: 'eval-04', status: 'completed' },
    { munId: 'mun-14', evalId: 'eval-07', status: 'assigned' },
  ];

  const questions = db.prepare('SELECT id, indicator_code, category_id FROM questions ORDER BY indicator_code').all();

  for (const item of assignmentsToCreate) {
    const assignmentId = generateUUID();
    db.prepare(`
      INSERT INTO assignments (id, cycle_id, municipality_id, evaluator_id, status)
      VALUES (?, ?, ?, ?, ?)
    `).run(assignmentId, cycleId, item.munId, item.evalId, item.status);

    const assessmentId = generateUUID();
    const assessStatus = item.status === 'completed' ? 'submitted' : (item.status === 'in_progress' ? 'in_progress' : 'not_started');

    db.prepare(`
      INSERT INTO assessments (id, assignment_id, cycle_id, municipality_id, evaluator_id, status, raw_score, percentage_score, total_applicable, total_yes, total_no, total_unanswered, submitted_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, 0, 100, 0, 0, 100, ?)
    `).run(assessmentId, assignmentId, cycleId, item.munId, item.evalId, assessStatus, assessStatus === 'submitted' ? new Date().toISOString() : null);

    // If completed or in progress, populate realistic answers
    if (assessStatus === 'submitted' || assessStatus === 'in_progress') {
      let yesCount = 0;
      let noCount = 0;
      let unCount = 0;

      const numQuestionsToAnswer = assessStatus === 'submitted' ? questions.length : 35;

      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        if (i < numQuestionsToAnswer) {
          // Provide realistic answers
          // For As-Salt:
          // Eval 1 (Mohammad Al-Hadidi) says YES to #201, #202, #204, #205, #214, #217, etc.
          // Eval 6 (Dr. Fawwaz) also agrees on most, but has 2 conflicting indicators (e.g. #207, #218) to demonstrate administrator conflict resolution!
          let isYes = false;
          let evidence = '';
          let comments = '';

          if (item.evalId === 'eval-01') {
            // Evaluator 1 logic
            isYes = (i % 3 !== 0 && i % 5 !== 0) || i === 0 || i === 1;
            if (q.indicator_code === '#207') isYes = true; // Conflict on #207!
            if (q.indicator_code === '#218') isYes = false; // Conflict on #218!
          } else if (item.evalId === 'eval-06') {
            // Evaluator 2 logic
            isYes = (i % 3 !== 0 && i % 5 !== 0) || i === 0 || i === 1;
            if (q.indicator_code === '#207') isYes = false; // Disagrees on #207
            if (q.indicator_code === '#218') isYes = true; // Disagrees on #218
          } else {
            isYes = i % 2 === 0;
          }

          if (isYes) {
            yesCount++;
            evidence = 'http://www.salt.gov.jo/services';
            comments = 'Verified on official municipal portal';
          } else {
            noCount++;
            comments = 'Service or feature not identified on municipal website';
          }

          db.prepare(`
            INSERT INTO assessment_answers (id, assessment_id, question_id, score, answer_choice, evidence_url, comments)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `).run(generateUUID(), assessmentId, q.id, isYes ? 1 : 0, isYes ? 'yes' : 'no', evidence, comments);
        } else {
          unCount++;
        }
      }

      const raw = yesCount;
      const pct = (yesCount / questions.length) * 100;
      db.prepare(`
        UPDATE assessments
        SET raw_score = ?, percentage_score = ?, total_yes = ?, total_no = ?, total_unanswered = ?
        WHERE id = ?
      `).run(raw, pct, yesCount, noCount, unCount, assessmentId);
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runSeed();
}
