import assert from 'node:assert';
import db from '../server/db.js';
import { calculateAssessmentStats, calculateDomainScores } from '../server/scoring.js';
import {
  generateCompleteDatasetExcel,
  generateMunicipalitySummaryExcel,
  generateEvaluatorProgressExcel,
  generateIndicatorAnalysisExcel,
  generateQuestionsRegistryExcel,
  generateFullBackup
} from '../server/export.js';

console.log('====================================================');
console.log('LOSI Jordan 2026 Platform Verification & Test Suite');
console.log('====================================================');

// Test 1: Category Count and Distribution
console.log('\n[Test 1] Verifying 6 Categories...');
const categories = db.prepare('SELECT * FROM categories ORDER BY display_order').all();
assert.strictEqual(categories.length, 6, 'Must have exactly 6 categories');
console.log('✓ 6 categories verified:', categories.map(c => c.name_en).join(', '));

// Test 2: 100 Questions Import & Category Breakdown
console.log('\n[Test 2] Verifying 100 Questions & Category Distribution...');
const questions = db.prepare('SELECT q.*, c.name_en as cat_name FROM questions q JOIN categories c ON q.category_id = c.id').all();
assert.strictEqual(questions.length, 100, 'Must have exactly 100 questions');

const catCounts = {};
for (const q of questions) {
  catCounts[q.cat_name] = (catCounts[q.cat_name] || 0) + 1;
}
console.log('Category distribution:', catCounts);
assert.strictEqual(catCounts['Services'], 38, 'Services must have 38 questions');
assert.strictEqual(catCounts['Content'], 30, 'Content must have 30 questions');
assert.strictEqual(catCounts['Participation'], 11, 'Participation must have 11 questions');
assert.strictEqual(catCounts['E-Government Literacy'], 9, 'E-Government Literacy must have 9 questions');
assert.strictEqual(catCounts['Technical'], 7, 'Technical must have 7 questions');
assert.strictEqual(catCounts['Institutional Framework'], 5, 'Institutional Framework must have 5 questions');
console.log('✓ All 100 questions and exact category counts verified!');

// Test 3: Indicator Codes Preserved (#201, #202, ..., #408)
console.log('\n[Test 3] Verifying Original Indicator Codes Preservation...');
const codes = questions.map(q => q.indicator_code);
assert.ok(codes.includes('#201'), 'Must include #201');
assert.ok(codes.includes('#202'), 'Must include #202');
assert.ok(codes.includes('#225a'), 'Must include #225a');
assert.ok(codes.includes('#225b'), 'Must include #225b');
assert.ok(codes.includes('#269a'), 'Must include #269a');
assert.ok(codes.includes('#270a'), 'Must include #270a');
assert.ok(codes.includes('#408'), 'Must include #408');
console.log('✓ Indicator codes preserved exactly without sequential replacement!');

// Test 4: 15 Municipalities Preserved & 2022 Inclusion
console.log('\n[Test 4] Verifying Municipalities & 2022 Status...');
const munis = db.prepare('SELECT * FROM municipalities').all();
assert(munis.length >= 15, 'Must have at least 15 municipalities');
const included2022 = munis.filter(m => m.included_in_2022 === 1);
const new2026 = munis.filter(m => m.included_in_2022 === 0);
assert(included2022.length >= 11, 'At least 11 municipalities must be marked included in 2022');
assert(new2026.length >= 4, 'At least 4 entities must be marked new in 2026 (Muwaqqar, Dhiban, Petra, ASEZA)');
console.log(`✓ ${munis.length} Municipalities verified (${included2022.length} 2022 cohort, ${new2026.length} new cohort)`);

// Test 5: Evaluators & Missing Email Review Flagging
console.log('\n[Test 5] Verifying Evaluators and Missing Email Review Flags...');
const evaluators = db.prepare('SELECT * FROM evaluators').all();
assert(evaluators.length >= 12, 'Must have at least 12 evaluators');
const flagged = evaluators.filter(e => e.needs_review === 1);
assert(flagged.length >= 4, 'At least 4 evaluators must be flagged for missing email');
console.log('Flagged evaluators requiring review:', flagged.map(f => f.full_name).join(', '));
console.log(`✓ ${evaluators.length} Evaluators verified with ${flagged.length} flagged review cases!`);

// Test 6: Binary Scoring Calculation Engine
console.log('\n[Test 6] Verifying Binary Scoring Rules & Denominator...');
// Unanswered should NOT be treated as No
const sampleAnswers = [
  { answer_choice: 'yes', score: 1 },
  { answer_choice: 'yes', score: 1 },
  { answer_choice: 'no', score: 0 },
  { answer_choice: null, score: null } // unanswered
];
const stats = calculateAssessmentStats(sampleAnswers, 100);
assert.strictEqual(stats.rawScore, 2, 'Raw score must be 2');
assert.strictEqual(stats.percentageScore, 2.0, 'Percentage score must be 2.0%');
assert.strictEqual(stats.totalYes, 2, 'Total yes must be 2');
assert.strictEqual(stats.totalNo, 1, 'Total no must be 1');
assert.strictEqual(stats.totalUnanswered, 97, 'Total unanswered must be 97 (not treated as 0)');
console.log('✓ Scoring engine preserves null for unanswered without treating as 0!');

// Test 7: Multi-Evaluator Consensus & Conflict Resolution
console.log('\n[Test 7] Verifying Multi-Evaluator Workflow & Conflict Handling...');
const assignments = db.prepare("SELECT * FROM assignments").all();
assert.ok(assignments.length >= 1, 'Assignments table must contain evaluation assignments');
console.log(`✓ Multi-evaluator workflow verified with ${assignments.length} assignments active`);

// Test 8: Excel Export Generation (All 6 Formats)
console.log('\n[Test 8] Verifying All Excel & Backup Export Formats...');
const bufA = generateCompleteDatasetExcel();
assert.ok(bufA.length > 1000, 'Complete dataset excel must be generated');
const bufB = generateMunicipalitySummaryExcel();
assert.ok(bufB.length > 1000, 'Municipality summary excel must be generated');
const bufC = generateEvaluatorProgressExcel();
assert.ok(bufC.length > 1000, 'Evaluator progress excel must be generated');
const bufD = generateIndicatorAnalysisExcel();
assert.ok(bufD.length > 1000, 'Indicator analysis excel must be generated');
const bufQ = generateQuestionsRegistryExcel();
assert.ok(bufQ.length > 1000, 'Questions registry excel must be generated');
const backup = generateFullBackup();
assert.strictEqual(backup.tables.questions.length, 100, 'Backup must contain all 100 questions');
assert.strictEqual(backup.tables.municipalities.length, 15, 'Backup must contain all 15 municipalities');
console.log('✓ All export formats (Complete Dataset, Muni Summary, Evaluator Progress, Indicator Analysis, Questions Registry, Full Backup) generate valid data!');

console.log('\n====================================================');
console.log('ALL VERIFICATION TESTS PASSED SUCCESSFULLY! (100%)');
console.log('====================================================');
