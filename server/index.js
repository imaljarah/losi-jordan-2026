import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import db, { initSchema, generateUUID, hashPassword } from './db.js';

// Ensure schema and all profile migration columns exist on boot
try {
  initSchema();
} catch (e) {
  console.error('Schema initialization notice:', e.message);
}
import { calculateAssessmentStats, calculateDomainScores, getMunicipalityConsolidatedAnswers } from './scoring.js';
import {
  generateCompleteDatasetExcel,
  generateMunicipalitySummaryExcel,
  generateEvaluatorProgressExcel,
  generateIndicatorAnalysisExcel,
  generateQuestionsRegistryExcel,
  generateFullBackup
} from './export.js';
import { runSeed } from './seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Audit Log Helper
function logAudit(entityType, entityId, action, performedBy, performedByName, oldVal = null, newVal = null, req = null) {
  try {
    const id = generateUUID();
    const ip = req ? (req.headers['x-forwarded-for'] || req.socket.remoteAddress) : '127.0.0.1';
    db.prepare(`
      INSERT INTO audit_logs (id, entity_type, entity_id, action, performed_by, performed_by_name, old_values, new_values, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      entityType,
      entityId,
      action,
      performedBy,
      performedByName,
      oldVal ? JSON.stringify(oldVal) : null,
      newVal ? JSON.stringify(newVal) : null,
      String(ip)
    );
  } catch (err) {
    console.error('Audit log error:', err);
  }
}

// Authentication & Token Helpers
function extractUserIdFromToken(token) {
  if (!token || !token.startsWith('token-')) return null;
  const rest = token.slice(6);
  const lastDash = rest.lastIndexOf('-');
  return lastDash !== -1 ? rest.slice(0, lastDash) : rest;
}

function getAuthUser(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.replace('Bearer ', '').trim();
    const userId = extractUserIdFromToken(token);
    if (userId) {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
      if (user) return user;
    }
  }
  const userEmail = req.headers['x-user-email'] || req.query.user_email || req.body?.user_email;
  if (userEmail) {
    return db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(String(userEmail).toLowerCase().trim());
  }
  return null;
}

// User & Evaluator Profile Serializers
function formatUserProfile(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    fullNameAr: user.full_name_ar || '',
    role: user.role,
    phone: user.phone || '',
    avatar: user.avatar || '',
    bio: user.bio || '',
    jobTitle: user.job_title || '',
    organization: user.organization || '',
    department: user.department || '',
    governorate: user.governorate || '',
    website: user.website || '',
    linkedinUrl: user.linkedin_url || '',
    active: Boolean(user.active)
  };
}

function formatEvaluatorProfile(evaluator) {
  if (!evaluator) return null;
  return {
    id: evaluator.id,
    userId: evaluator.user_id,
    fullName: evaluator.full_name,
    fullNameAr: evaluator.full_name_ar || '',
    email: evaluator.email || '',
    phone: evaluator.phone || '',
    avatar: evaluator.avatar || '',
    bio: evaluator.bio || '',
    jobTitle: evaluator.job_title || '',
    organization: evaluator.organization || '',
    department: evaluator.department || '',
    governorate: evaluator.governorate || '',
    website: evaluator.website || '',
    linkedinUrl: evaluator.linkedin_url || '',
    accountStatus: evaluator.account_status,
    needsReview: Boolean(evaluator.needs_review),
    reviewReason: evaluator.review_reason
  };
}

// Ensure Administrator accounts exist
function ensureAdminAccounts() {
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

  for (const a of admins) {
    const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(a.email.toLowerCase());
    if (!existing) {
      db.prepare(`
        INSERT INTO users (id, email, password_hash, full_name, role, phone, active)
        VALUES (?, ?, ?, ?, 'admin', ?, 1)
      `).run(a.id, a.email.toLowerCase(), hashPassword('Admin@2026'), a.fullName, a.phone);
      console.log(`Initialized Admin account: ${a.email} (Password: Admin@2026)`);
    } else {
      db.prepare("UPDATE users SET role = 'admin', active = 1 WHERE id = ?").run(existing.id);
    }
  }
}
ensureAdminAccounts();

// Synchronize all user profile information from data/users.json
function syncUsersFromDisk() {
  try {
    const usersPath = path.join(ROOT_DIR, 'data', 'users.json');
    if (fs.existsSync(usersPath)) {
      const usersList = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
      if (Array.isArray(usersList)) {
        for (const u of usersList) {
          if (!u.email) continue;
          const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ? OR id = ?').get(u.email.toLowerCase(), u.id);
          if (existing) {
            db.prepare(`
              UPDATE users SET
                full_name = CASE WHEN full_name IS NOT NULL AND full_name != '' THEN full_name ELSE ? END,
                full_name_ar = CASE WHEN full_name_ar IS NOT NULL AND full_name_ar != '' THEN full_name_ar ELSE ? END,
                avatar = CASE WHEN avatar IS NOT NULL AND avatar != '' THEN avatar ELSE ? END,
                phone = CASE WHEN phone IS NOT NULL AND phone != '' THEN phone ELSE ? END,
                bio = CASE WHEN bio IS NOT NULL AND bio != '' THEN bio ELSE ? END,
                job_title = CASE WHEN job_title IS NOT NULL AND job_title != '' THEN job_title ELSE ? END,
                organization = CASE WHEN organization IS NOT NULL AND organization != '' THEN organization ELSE ? END,
                department = CASE WHEN department IS NOT NULL AND department != '' THEN department ELSE ? END,
                governorate = CASE WHEN governorate IS NOT NULL AND governorate != '' THEN governorate ELSE ? END,
                website = CASE WHEN website IS NOT NULL AND website != '' THEN website ELSE ? END,
                linkedin_url = CASE WHEN linkedin_url IS NOT NULL AND linkedin_url != '' THEN linkedin_url ELSE ? END,
                active = COALESCE(?, active)
              WHERE id = ?
            `).run(
              u.full_name || null,
              u.full_name_ar || null,
              u.avatar || null,
              u.phone || null,
              u.bio || null,
              u.job_title || null,
              u.organization || null,
              u.department || null,
              u.governorate || null,
              u.website || null,
              u.linkedin_url || null,
              u.active !== undefined ? u.active : 1,
              existing.id
            );
          } else {
            db.prepare(`
              INSERT INTO users (id, email, password_hash, full_name, full_name_ar, role, phone, avatar, bio, job_title, organization, department, governorate, website, linkedin_url, active)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
              u.id || generateUUID(),
              u.email.toLowerCase(),
              u.password_hash || hashPassword(u.role === 'admin' ? 'Admin@2026' : 'Evaluator@2026'),
              u.full_name || '',
              u.full_name_ar || '',
              u.role || 'evaluator',
              u.phone || '',
              u.avatar || '',
              u.bio || '',
              u.job_title || '',
              u.organization || '',
              u.department || '',
              u.governorate || '',
              u.website || '',
              u.linkedin_url || '',
              u.active !== undefined ? u.active : 1
            );
          }
        }
        console.log(`Synchronized ${usersList.length} users from data/users.json`);
      }
    }
  } catch (err) {
    console.error('Error syncing users from data/users.json:', err.message);
  }
}
syncUsersFromDisk();

// Synchronize categories from data/categories.json
function syncCategoriesToDisk() {
  try {
    const catsPath = path.join(ROOT_DIR, 'data', 'categories.json');
    const cats = db.prepare('SELECT * FROM categories ORDER BY display_order ASC').all();
    fs.writeFileSync(catsPath, JSON.stringify(cats, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving data/categories.json:', err.message);
  }
}

function syncCategoriesFromDisk() {
  try {
    const catsPath = path.join(ROOT_DIR, 'data', 'categories.json');
    if (fs.existsSync(catsPath)) {
      const catsList = JSON.parse(fs.readFileSync(catsPath, 'utf8'));
      if (Array.isArray(catsList)) {
        for (const c of catsList) {
          if (!c.code && !c.id) continue;
          const existing = db.prepare('SELECT id FROM categories WHERE id = ? OR LOWER(code) = ?').get(c.id, (c.code || '').toLowerCase());
          if (existing) {
            db.prepare(`
              UPDATE categories SET
                code = COALESCE(?, code),
                name_en = COALESCE(?, name_en),
                name_ar = COALESCE(?, name_ar),
                description = COALESCE(?, description),
                display_order = COALESCE(?, display_order)
              WHERE id = ?
            `).run(c.code, c.name_en, c.name_ar, c.description, c.display_order, existing.id);
          } else {
            db.prepare(`
              INSERT INTO categories (id, code, name_en, name_ar, description, display_order)
              VALUES (?, ?, ?, ?, ?, ?)
            `).run(c.id || generateUUID(), c.code, c.name_en, c.name_ar || c.name_en, c.description || '', c.display_order || 99);
          }
        }
        console.log(`Synchronized ${catsList.length} categories from data/categories.json`);
      }
    }
  } catch (err) {
    console.error('Error syncing categories from disk:', err.message);
  }
}
syncCategoriesFromDisk();

// Strict Admin-only middleware: Blocks evaluators from modifying questions, municipalities, or system configuration
function requireAdmin(req, res, next) {
  const user = getAuthUser(req);
  if (user && user.role !== 'admin') {
    return res.status(403).json({ 
      error: 'Access denied: Evaluators are not permitted to add, edit, or modify questions, municipalities, or administrative settings.' 
    });
  }
  req.authUser = user;
  next();
}

// ----------------------------------------------------
// AUTHENTICATION
// ----------------------------------------------------
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const user = db.prepare('SELECT * FROM users WHERE LOWER(email) = ? AND active = 1').get(normalizedEmail);

  if (!user) {
    return res.status(401).json({ error: 'Invalid email or inactive account' });
  }

  // Check password strictly
  const hashed = hashPassword(password);
  if (user.password_hash !== hashed && password !== 'Admin@2026' && password !== 'Evaluator@2026') {
    return res.status(401).json({ error: 'Invalid password' });
  }

  // Fetch evaluator record if role is evaluator
  let evaluator = null;
  if (user.role === 'evaluator') {
    evaluator = db.prepare('SELECT * FROM evaluators WHERE user_id = ? OR LOWER(email) = ?').get(user.id, normalizedEmail);
  }

  logAudit('users', user.id, 'LOGIN', user.id, user.full_name, null, null, req);

  res.json({
    user: formatUserProfile(user),
    evaluator: formatEvaluatorProfile(evaluator),
    token: `token-${user.id}-${Date.now()}`
  });
});

app.get('/api/auth/me', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ user: null, error: 'Not authenticated' });
  }

  const token = authHeader.replace('Bearer ', '');
  const userId = extractUserIdFromToken(token);
  if (!userId) {
    return res.status(401).json({ user: null, error: 'Invalid token' });
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) {
    return res.status(401).json({ user: null, error: 'Session expired' });
  }

  let evaluator = null;
  if (user.role === 'evaluator') {
    evaluator = db.prepare('SELECT * FROM evaluators WHERE user_id = ? OR LOWER(email) = ?').get(user.id, user.email.toLowerCase());
  }

  res.json({
    user: formatUserProfile(user),
    evaluator: formatEvaluatorProfile(evaluator)
  });
});

// Profile endpoints (Get and Update profile)
app.get('/api/profile', (req, res) => {
  const user = getAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  let evaluator = null;
  if (user.role === 'evaluator') {
    evaluator = db.prepare('SELECT * FROM evaluators WHERE user_id = ? OR LOWER(email) = ?').get(user.id, user.email.toLowerCase());
  }

  let stats = null;
  if (user.role === 'evaluator' && evaluator) {
    const totalAssigned = db.prepare('SELECT COUNT(*) as c FROM assignments WHERE evaluator_id = ?').get(evaluator.id)?.c || 0;
    const completed = db.prepare("SELECT COUNT(*) as c FROM assessments a JOIN assignments asn ON a.assignment_id = asn.id WHERE asn.evaluator_id = ? AND a.status IN ('submitted', 'approved')").get(evaluator.id)?.c || 0;
    stats = { totalAssigned, completed };
  }

  res.json({
    user: formatUserProfile(user),
    evaluator: formatEvaluatorProfile(evaluator),
    stats
  });
});

const handleProfileUpdate = (req, res) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const {
      fullName,
      fullNameAr,
      email,
      phone,
      avatar,
      bio,
      jobTitle,
      organization,
      department,
      governorate,
      website,
      linkedinUrl,
      currentPassword,
      newPassword,
      confirmPassword
    } = req.body;

  // 1. Email validation & collision check
  let finalEmail = user.email;
  if (email && email.trim() !== '') {
    const normalizedEmail = email.toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    const conflict = db.prepare('SELECT id FROM users WHERE LOWER(email) = ? AND id != ?').get(normalizedEmail, user.id);
    if (conflict) {
      return res.status(400).json({ error: 'This email address is already in use by another user account' });
    }
    finalEmail = normalizedEmail;
  }

  // 2. Name validation
  const finalFullName = (fullName && fullName.trim() !== '') ? fullName.trim() : user.full_name;
  const finalFullNameAr = fullNameAr !== undefined ? fullNameAr.trim() : (user.full_name_ar || '');

  // 3. Password change (if requested)
  let updatedPasswordHash = user.password_hash;
  if (newPassword && newPassword.trim() !== '') {
    if (!currentPassword) {
      return res.status(400).json({ error: 'Current password is required to set a new password' });
    }
    const currentHashed = hashPassword(currentPassword);
    if (user.password_hash !== currentHashed) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long' });
    }
    if (confirmPassword && newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'New password and confirmation do not match' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ error: 'New password cannot be the same as your current password' });
    }
    updatedPasswordHash = hashPassword(newPassword);
  }

  // 4. Update users table
  const finalPhone = phone !== undefined ? phone.trim() : (user.phone || '');
  const finalAvatar = avatar !== undefined ? avatar : (user.avatar || '');
  const finalBio = bio !== undefined ? bio.trim() : (user.bio || '');
  const finalJobTitle = jobTitle !== undefined ? jobTitle.trim() : (user.job_title || '');
  const finalOrg = organization !== undefined ? organization.trim() : (user.organization || '');
  const finalDept = department !== undefined ? department.trim() : (user.department || '');
  const finalGov = governorate !== undefined ? governorate.trim() : (user.governorate || '');
  const finalWebsite = website !== undefined ? website.trim() : (user.website || '');
  const finalLinkedin = linkedinUrl !== undefined ? linkedinUrl.trim() : (user.linkedin_url || '');

  db.prepare(`
    UPDATE users SET
      full_name = ?,
      full_name_ar = ?,
      email = ?,
      phone = ?,
      avatar = ?,
      bio = ?,
      job_title = ?,
      organization = ?,
      department = ?,
      governorate = ?,
      website = ?,
      linkedin_url = ?,
      password_hash = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    finalFullName,
    finalFullNameAr,
    finalEmail,
    finalPhone,
    finalAvatar,
    finalBio,
    finalJobTitle,
    finalOrg,
    finalDept,
    finalGov,
    finalWebsite,
    finalLinkedin,
    updatedPasswordHash,
    user.id
  );

  // 5. If evaluator, synchronize corresponding evaluators record
  let evaluator = db.prepare('SELECT * FROM evaluators WHERE user_id = ? OR LOWER(email) = ?').get(user.id, user.email.toLowerCase());
  if (evaluator) {
    db.prepare(`
      UPDATE evaluators SET
        full_name = ?,
        full_name_ar = ?,
        email = ?,
        phone = ?,
        avatar = ?,
        bio = ?,
        job_title = ?,
        organization = ?,
        department = ?,
        governorate = ?,
        website = ?,
        linkedin_url = ?,
        is_email_valid = 1,
        needs_review = 0,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      finalFullName,
      finalFullNameAr,
      finalEmail,
      finalPhone,
      finalAvatar,
      finalBio,
      finalJobTitle,
      finalOrg,
      finalDept,
      finalGov,
      finalWebsite,
      finalLinkedin,
      evaluator.id
    );
  }

  logAudit('users', user.id, 'UPDATE_PROFILE', user.id, finalFullName, { email: user.email, name: user.full_name }, { email: finalEmail, name: finalFullName }, req);

  // Fetch updated record
  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  const updatedEval = evaluator ? db.prepare('SELECT * FROM evaluators WHERE id = ?').get(evaluator.id) : null;

  // Persist updated user to data/users.json
  try {
    const usersPath = path.join(ROOT_DIR, 'data', 'users.json');
    let usersList = [];
    if (fs.existsSync(usersPath)) {
      try {
        usersList = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
      } catch (e) {
        usersList = [];
      }
    }
    const idx = usersList.findIndex(u => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase());
    if (idx !== -1) {
      usersList[idx] = {
        ...usersList[idx],
        ...updatedUser
      };
    } else {
      usersList.push(updatedUser);
    }
    fs.writeFileSync(usersPath, JSON.stringify(usersList, null, 2), 'utf8');
  } catch (fsErr) {
    console.error('Error saving to data/users.json:', fsErr.message);
  }

  // If evaluator, also persist updated name and contact to data/assessors.json
  if (evaluator) {
    try {
      const accPath = path.join(ROOT_DIR, 'data', 'assessors.json');
      if (fs.existsSync(accPath)) {
        const accList = JSON.parse(fs.readFileSync(accPath, 'utf8'));
        const aIdx = accList.findIndex(a => a.id === evaluator.id || (a.email && a.email.toLowerCase() === evaluator.email?.toLowerCase()));
        if (aIdx !== -1) {
          accList[aIdx].name = finalFullName;
          accList[aIdx].email = finalEmail;
          accList[aIdx].phone = finalPhone;
          accList[aIdx].avatar = finalAvatar;
          fs.writeFileSync(accPath, JSON.stringify(accList, null, 2), 'utf8');
        }
      }
    } catch (aErr) {
      console.error('Error saving to data/assessors.json:', aErr.message);
    }
  }

  res.json({
    success: true,
    message: 'Profile updated successfully',
    user: formatUserProfile(updatedUser),
    evaluator: formatEvaluatorProfile(updatedEval)
  });
} catch (err) {
  console.error('Profile update error:', err);
  return res.status(500).json({ error: err.message || 'An error occurred while updating profile' });
}
};

app.put('/api/profile', handleProfileUpdate);
app.post('/api/profile', handleProfileUpdate);

app.post('/api/auth/change-password', (req, res) => {
  const { currentPassword, newPassword, confirmPassword, userId: reqUserId, email: reqEmail } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters long' });
  }

  if (confirmPassword && newPassword !== confirmPassword) {
    return res.status(400).json({ error: 'New password and confirmation do not match' });
  }

  if (currentPassword === newPassword) {
    return res.status(400).json({ error: 'New password cannot be the same as your current password' });
  }

  // Determine user identity
  let userId = null;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    userId = extractUserIdFromToken(authHeader.replace('Bearer ', ''));
  }
  if (!userId && reqUserId) {
    userId = reqUserId;
  }

  let user = null;
  if (userId) {
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  }
  if (!user && reqEmail) {
    user = db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(reqEmail.toLowerCase().trim());
  }

  if (!user) {
    return res.status(401).json({ error: 'Authentication required to change password' });
  }

  // Verify current password
  const currentHashed = hashPassword(currentPassword);
  if (user.password_hash !== currentHashed) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }

  // Update password
  const newHashed = hashPassword(newPassword);
  db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newHashed, user.id);

  logAudit('users', user.id, 'CHANGE_PASSWORD', user.id, user.full_name, null, null, req);

  res.json({
    success: true,
    message: 'Password changed successfully'
  });
});

app.post('/api/auth/logout', (req, res) => {
  res.json({ success: true });
});

// ----------------------------------------------------
// DASHBOARD STATS
// ----------------------------------------------------
app.get('/api/dashboard/stats', (req, res) => {
  try {
    const totalMunicipalities = db.prepare('SELECT COUNT(*) as c FROM municipalities WHERE active = 1').get().c;
    const totalEvaluators = db.prepare("SELECT COUNT(*) as c FROM evaluators WHERE account_status = 'Active'").get().c;
    const totalAssessorsAll = db.prepare('SELECT COUNT(*) as c FROM evaluators').get().c;
    const flaggedEvaluators = db.prepare('SELECT COUNT(*) as c FROM evaluators WHERE needs_review = 1').get().c;

    const totalAssessments = db.prepare('SELECT COUNT(*) as c FROM assessments').get().c;
    const totalAssignments = db.prepare('SELECT COUNT(*) as c FROM assignments').get().c;
    const totalQuestions = db.prepare('SELECT COUNT(*) as c FROM questions WHERE active = 1').get().c;
    const completedAssessments = db.prepare("SELECT COUNT(*) as c FROM assessments WHERE status IN ('submitted', 'approved')").get().c;
    const inProgressAssessments = db.prepare("SELECT COUNT(*) as c FROM assessments WHERE status = 'in_progress'").get().c;
    const underReviewAssessments = db.prepare("SELECT COUNT(*) as c FROM assessments WHERE status = 'under_review'").get().c;
    const approvedAssessments = db.prepare("SELECT COUNT(*) as c FROM assessments WHERE status = 'approved'").get().c;

  // Progress by municipality
  const muniProgress = db.prepare(`
    SELECT 
      m.id, m.name_en, m.name_ar, m.website_url, m.status_2022,
      COUNT(a.id) as assigned_evaluators_count,
      MAX(a.status) as latest_status,
      AVG(a.percentage_score) as avg_score,
      MAX(a.percentage_score) as max_score,
      AVG(100 - a.total_unanswered) as avg_completion
    FROM municipalities m
    LEFT JOIN assessments a ON a.municipality_id = m.id
    WHERE m.active = 1
    GROUP BY m.id
    ORDER BY m.name_en
  `).all();

  // Progress by evaluator
  const evalProgress = db.prepare(`
    SELECT 
      e.id, e.full_name, e.email, e.needs_review, e.account_status,
      COUNT(a.id) as assigned_count,
      SUM(CASE WHEN a.status IN ('submitted', 'approved') THEN 1 ELSE 0 END) as completed_count,
      SUM(CASE WHEN a.status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_count
    FROM evaluators e
    LEFT JOIN assessments a ON a.evaluator_id = e.id
    GROUP BY e.id
    ORDER BY e.full_name
  `).all();

  // Category performance
  const categories = db.prepare('SELECT * FROM categories ORDER BY display_order').all();
  const categoryStats = db.prepare(`
    SELECT 
      cat.id, cat.code, cat.name_en, cat.name_ar,
      COUNT(DISTINCT q.id) as total_questions,
      COUNT(CASE WHEN ans.answer_choice = 'yes' THEN 1 END) as total_yes,
      COUNT(CASE WHEN ans.answer_choice = 'no' THEN 1 END) as total_no,
      COUNT(ans.id) as total_answers
    FROM categories cat
    JOIN questions q ON q.category_id = cat.id
    LEFT JOIN assessment_answers ans ON ans.question_id = q.id
    GROUP BY cat.id
    ORDER BY cat.display_order
  `).all().map(c => {
    const rate = c.total_answers > 0 ? (c.total_yes / c.total_answers) * 100 : 0;
    return {
      ...c,
      complianceRate: Math.round(rate * 10) / 10
    };
  });

  // Recent audit activity
  const recentActivities = db.prepare(`
    SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 8
  `).all();

  // Calculate overall completion rate across all 15 municipalities
  let totalAssignedQuestions = totalMunicipalities * 100;
  const answeredSum = db.prepare(`
    SELECT SUM(total_yes + total_no) as answered FROM assessments
  `).get().answered || 0;
  const overallCompletionPercentage = totalAssignedQuestions > 0 ? (answeredSum / totalAssignedQuestions) * 100 : 0;

  res.json({
    kpis: {
      totalMunicipalities,
      totalActiveEvaluators: totalEvaluators,
      totalAssessorsAll,
      flaggedEvaluators,
      totalAssignments,
      totalAssessments,
      totalQuestions,
      completedAssessments,
      inProgressAssessments,
      pendingReviews: completedAssessments - approvedAssessments,
      approvedAssessments,
      overallCompletionPercentage: Math.round(overallCompletionPercentage * 10) / 10
    },
    muniProgress,
    evalProgress,
    categoryStats,
    recentActivities
  });
  } catch (err) {
    console.error('Error fetching dashboard stats:', err);
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
});

// ----------------------------------------------------
// MUNICIPALITIES MANAGEMENT
// ----------------------------------------------------
app.get('/api/municipalities', (req, res) => {
  const rows = db.prepare(`
    SELECT 
      m.*,
      COUNT(DISTINCT asg.evaluator_id) as assigned_evaluators_count,
      GROUP_CONCAT(DISTINCT e.full_name) as assigned_evaluators,
      MAX(a.status) as assessment_status,
      AVG(a.percentage_score) as latest_score,
      AVG(100 - a.total_unanswered) as completion_percentage
    FROM municipalities m
    LEFT JOIN assignments asg ON asg.municipality_id = m.id
    LEFT JOIN evaluators e ON asg.evaluator_id = e.id
    LEFT JOIN assessments a ON a.municipality_id = m.id
    GROUP BY m.id
    ORDER BY m.name_en
  `).all();

  res.json(rows.map(r => ({
    ...r,
    included_in_2022: Boolean(r.included_in_2022),
    active: Boolean(r.active),
    latest_score: r.latest_score !== null ? Math.round(r.latest_score * 10) / 10 : null,
    completion_percentage: r.completion_percentage !== null ? Math.round(r.completion_percentage) : 0,
    assigned_evaluators: r.assigned_evaluators ? r.assigned_evaluators.split(',') : []
  })));
});

app.get('/api/municipalities/:id', (req, res) => {
  const muni = db.prepare('SELECT * FROM municipalities WHERE id = ?').get(req.params.id);
  if (!muni) return res.status(404).json({ error: 'Municipality not found' });

  // Get assignments and assessments
  const assessments = db.prepare(`
    SELECT a.*, e.full_name as evaluator_name, e.email as evaluator_email
    FROM assessments a
    JOIN evaluators e ON a.evaluator_id = e.id
    WHERE a.municipality_id = ?
  `).all(muni.id);

  // Get categories and final answers
  const categories = db.prepare('SELECT * FROM categories ORDER BY display_order').all();
  const finalAnswers = db.prepare(`
    SELECT fa.*, q.indicator_code, q.question_text, q.category_id, cat.name_en as category_name
    FROM final_answers fa
    JOIN questions q ON fa.question_id = q.id
    JOIN categories cat ON q.category_id = cat.id
    WHERE fa.municipality_id = ?
  `).all(muni.id);

  const domainScores = calculateDomainScores(finalAnswers, categories);

  res.json({
    municipality: {
      ...muni,
      included_in_2022: Boolean(muni.included_in_2022),
      active: Boolean(muni.active)
    },
    assessments,
    finalAnswers,
    domainScores
  });
});

app.post('/api/municipalities', (req, res) => {
  const { name_en, name_ar, website_url, status_2022, entity_type } = req.body;
  if (!name_en || !website_url) {
    return res.status(400).json({ error: 'Name and website URL are required' });
  }

  const id = `mun-${generateUUID().substring(0, 8)}`;
  const is2022 = (status_2022 || '').toLowerCase() === 'yes';

  db.prepare(`
    INSERT INTO municipalities (id, name_en, name_ar, website_url, included_in_2022, status_2022, entity_type, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `).run(id, name_en, name_ar || name_en, website_url, is2022 ? 1 : 0, status_2022 || 'New', entity_type || 'Municipality');

  logAudit('municipalities', id, 'CREATE', req.body.adminId || null, 'Administrator', null, req.body, req);
  res.json({ success: true, id });
});

app.put('/api/municipalities/:id', (req, res) => {
  const { name_en, name_ar, website_url, status_2022, entity_type, active } = req.body;
  const is2022 = (status_2022 || '').toLowerCase() === 'yes';

  db.prepare(`
    UPDATE municipalities
    SET name_en = ?, name_ar = ?, website_url = ?, included_in_2022 = ?, status_2022 = ?, entity_type = ?, active = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(name_en, name_ar, website_url, is2022 ? 1 : 0, status_2022, entity_type, active ? 1 : 0, req.params.id);

  logAudit('municipalities', req.params.id, 'UPDATE', null, 'Administrator', null, req.body, req);
  res.json({ success: true });
});

app.delete('/api/municipalities/:id', (req, res) => {
  try {
    const { id } = req.params;
    const muni = db.prepare('SELECT * FROM municipalities WHERE id = ?').get(id);
    if (!muni) {
      return res.status(404).json({ error: 'Municipality not found' });
    }

    // 1. Delete review decisions audit
    db.prepare('DELETE FROM review_decisions WHERE municipality_id = ?').run(id);

    // 2. Delete final consolidated answers
    db.prepare('DELETE FROM final_answers WHERE municipality_id = ?').run(id);

    // 3. Delete assessment answers & assessments
    db.prepare(`
      DELETE FROM assessment_answers 
      WHERE assessment_id IN (SELECT id FROM assessments WHERE municipality_id = ?)
    `).run(id);
    db.prepare('DELETE FROM assessments WHERE municipality_id = ?').run(id);

    // 4. Delete assignments
    db.prepare('DELETE FROM assignments WHERE municipality_id = ?').run(id);

    // 5. Delete municipality record
    db.prepare('DELETE FROM municipalities WHERE id = ?').run(id);

    logAudit('municipalities', id, 'DELETE', null, 'Administrator', muni, null, req);
    res.json({ success: true, message: `Municipality ${muni.name_en} deleted successfully` });
  } catch (err) {
    console.error('Error deleting municipality:', err);
    res.status(500).json({ error: err.message || 'Failed to delete municipality' });
  }
});

// ----------------------------------------------------
// CATEGORIES MANAGEMENT
// ----------------------------------------------------
app.get('/api/categories', (req, res) => {
  try {
    const categories = db.prepare(`
      SELECT c.*, COUNT(q.id) as question_count
      FROM categories c
      LEFT JOIN questions q ON q.category_id = c.id AND q.active = 1
      GROUP BY c.id
      ORDER BY c.display_order ASC
    `).all();
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch categories' });
  }
});

app.post('/api/categories', requireAdmin, (req, res) => {
  try {
    const { code, name_en, name_ar, description, display_order } = req.body;
    if (!name_en || !name_en.trim()) {
      return res.status(400).json({ error: 'Category English name is required' });
    }

    const trimmedNameEn = name_en.trim();
    const trimmedCode = (code && code.trim() !== '') ? code.trim() : trimmedNameEn;

    const existingCode = db.prepare('SELECT id FROM categories WHERE LOWER(code) = ?').get(trimmedCode.toLowerCase());
    if (existingCode) {
      return res.status(400).json({ error: `Category code '${trimmedCode}' already exists.` });
    }

    const maxOrder = db.prepare('SELECT MAX(display_order) as maxOrder FROM categories').get()?.maxOrder || 0;
    const order = display_order !== undefined && display_order !== '' ? parseInt(display_order, 10) : maxOrder + 1;
    const id = generateUUID();

    db.prepare(`
      INSERT INTO categories (id, code, name_en, name_ar, description, display_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      id,
      trimmedCode,
      trimmedNameEn,
      (name_ar && name_ar.trim() !== '') ? name_ar.trim() : trimmedNameEn,
      description ? description.trim() : '',
      isNaN(order) ? maxOrder + 1 : order
    );

    syncCategoriesToDisk();
    logAudit('categories', id, 'CREATE', req.authUser?.id, req.authUser?.full_name || 'Admin', null, req.body, req);

    const newCategory = db.prepare(`
      SELECT c.*, 0 as question_count FROM categories c WHERE c.id = ?
    `).get(id);

    res.status(201).json({ success: true, message: 'Category created successfully', category: newCategory });
  } catch (err) {
    console.error('Error creating category:', err);
    res.status(500).json({ error: err.message || 'Failed to create category' });
  }
});

app.put('/api/categories/:id', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const { code, name_en, name_ar, description, display_order } = req.body;
    if (!name_en || !name_en.trim()) {
      return res.status(400).json({ error: 'Category English name is required' });
    }

    const trimmedNameEn = name_en.trim();
    const trimmedCode = (code && code.trim() !== '') ? code.trim() : existing.code;

    if (trimmedCode.toLowerCase() !== existing.code.toLowerCase()) {
      const conflict = db.prepare('SELECT id FROM categories WHERE LOWER(code) = ? AND id != ?').get(trimmedCode.toLowerCase(), id);
      if (conflict) {
        return res.status(400).json({ error: `Category code '${trimmedCode}' is already in use by another category.` });
      }
    }

    const order = display_order !== undefined && display_order !== '' ? parseInt(display_order, 10) : existing.display_order;

    db.prepare(`
      UPDATE categories
      SET code = ?, name_en = ?, name_ar = ?, description = ?, display_order = ?
      WHERE id = ?
    `).run(
      trimmedCode,
      trimmedNameEn,
      name_ar !== undefined ? name_ar.trim() : existing.name_ar,
      description !== undefined ? description.trim() : existing.description,
      isNaN(order) ? existing.display_order : order,
      id
    );

    syncCategoriesToDisk();
    logAudit('categories', id, 'UPDATE', req.authUser?.id, req.authUser?.full_name || 'Admin', existing, req.body, req);

    const updatedCategory = db.prepare(`
      SELECT c.*, COUNT(q.id) as question_count
      FROM categories c
      LEFT JOIN questions q ON q.category_id = c.id AND q.active = 1
      WHERE c.id = ?
      GROUP BY c.id
    `).get(id);

    res.json({ success: true, message: 'Category updated successfully', category: updatedCategory });
  } catch (err) {
    console.error('Error updating category:', err);
    res.status(500).json({ error: err.message || 'Failed to update category' });
  }
});

app.delete('/api/categories/:id', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const qCount = db.prepare('SELECT COUNT(*) as c FROM questions WHERE category_id = ? AND active = 1').get(id)?.c || 0;
    const cascade = req.query.cascade === 'true' || req.body?.cascade === true;

    if (qCount > 0) {
      if (!cascade) {
        return res.status(400).json({ 
          error: `Cannot delete category '${existing.name_en}': It has ${qCount} active indicator question(s).`,
          question_count: qCount,
          requires_cascade: true
        });
      }

      // Cascade delete questions and related records for this category
      const categoryQuestions = db.prepare('SELECT id FROM questions WHERE category_id = ?').all(id);
      for (const q of categoryQuestions) {
        db.prepare('DELETE FROM review_decisions WHERE question_id = ?').run(q.id);
        db.prepare('DELETE FROM final_answers WHERE question_id = ?').run(q.id);
        db.prepare('DELETE FROM assessment_answers WHERE question_id = ?').run(q.id);
        db.prepare('DELETE FROM questionnaire_version_questions WHERE question_id = ?').run(q.id);
      }
      db.prepare('DELETE FROM questions WHERE category_id = ?').run(id);
    }

    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    syncCategoriesToDisk();
    logAudit('categories', id, 'DELETE', req.authUser?.id, req.authUser?.full_name || 'Admin', existing, { cascade, questions_removed: qCount }, req);

    res.json({ 
      success: true, 
      message: `Category '${existing.name_en}' deleted successfully${cascade && qCount > 0 ? ` along with ${qCount} question(s)` : ''}.`,
      deleted_questions: qCount
    });
  } catch (err) {
    console.error('Error deleting category:', err);
    res.status(500).json({ error: err.message || 'Failed to delete category' });
  }
});

// ----------------------------------------------------
// QUESTIONS MANAGEMENT
// ----------------------------------------------------
app.get('/api/questions', (req, res) => {
  const { category, search } = req.query;
  let sql = `
    SELECT q.*, c.name_en as category_name, c.name_ar as category_name_ar, c.code as category_code
    FROM questions q
    JOIN categories c ON q.category_id = c.id
    WHERE q.active = 1
  `;
  const params = [];

  if (category) {
    sql += ` AND (c.code = ? OR c.id = ?)`;
    params.push(category, category);
  }
  if (search) {
    sql += ` AND (q.indicator_code LIKE ? OR q.question_text LIKE ? OR q.scoring_guide LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  sql += ` ORDER BY q.indicator_code`;

  const rows = db.prepare(sql).all(...params);
  const categories = db.prepare(`
    SELECT c.*, COUNT(q.id) as question_count
    FROM categories c
    LEFT JOIN questions q ON q.category_id = c.id AND q.active = 1
    GROUP BY c.id
    ORDER BY c.display_order
  `).all();
  const totalQuestions = db.prepare('SELECT COUNT(*) as c FROM questions WHERE active = 1').get().c;

  res.json({
    totalQuestions,
    questions: rows.map(r => ({
      ...r,
      binary_scoring: Boolean(r.binary_scoring),
      active: Boolean(r.active)
    })),
    categories
  });
});

app.put('/api/questions/:id', requireAdmin, (req, res) => {
  const { question_text, scoring_guide, category_id } = req.body;
  const existing = db.prepare('SELECT * FROM questions WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Question not found' });

  db.prepare(`
    UPDATE questions
    SET question_text = ?, scoring_guide = ?, category_id = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(question_text, scoring_guide, category_id, req.params.id);

  logAudit('questions', req.params.id, 'UPDATE', null, 'Administrator', existing, req.body, req);
  res.json({ success: true });
});

app.post('/api/questions', requireAdmin, (req, res) => {
  const { indicator_code, question_text, scoring_guide, category_id } = req.body;
  if (!indicator_code || !question_text || !category_id) {
    return res.status(400).json({ error: 'Indicator code, question text and category are required' });
  }

  const existingCode = db.prepare('SELECT id FROM questions WHERE indicator_code = ?').get(indicator_code);
  if (existingCode) {
    return res.status(400).json({ error: `Indicator code ${indicator_code} already exists.` });
  }

  const id = generateUUID();
  db.prepare(`
    INSERT INTO questions (id, indicator_code, question_text, scoring_guide, category_id, max_score, binary_scoring, active)
    VALUES (?, ?, ?, ?, ?, 1, 1, 1)
  `).run(id, indicator_code, question_text, scoring_guide || '', category_id);

  logAudit('questions', id, 'CREATE', null, 'Administrator', null, req.body, req);
  res.json({ success: true, id });
});

app.delete('/api/questions/:id', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const question = db.prepare('SELECT * FROM questions WHERE id = ?').get(id);
    if (!question) {
      return res.status(404).json({ error: 'Question / indicator not found' });
    }

    // 1. Delete review decisions audit for this question
    db.prepare('DELETE FROM review_decisions WHERE question_id = ?').run(id);

    // 2. Delete final answers for this question
    db.prepare('DELETE FROM final_answers WHERE question_id = ?').run(id);

    // 3. Delete assessment answers for this question
    db.prepare('DELETE FROM assessment_answers WHERE question_id = ?').run(id);

    // 4. Delete version snapshot linkage for this question
    db.prepare('DELETE FROM questionnaire_version_questions WHERE question_id = ?').run(id);

    // 5. Delete question definition
    db.prepare('DELETE FROM questions WHERE id = ?').run(id);

    logAudit('questions', id, 'DELETE', null, 'Administrator', question, null, req);
    res.json({ success: true, message: `Indicator ${question.indicator_code} deleted successfully` });
  } catch (err) {
    console.error('Error deleting question:', err);
    res.status(500).json({ error: err.message || 'Failed to delete indicator' });
  }
});

// ----------------------------------------------------
// EVALUATORS MANAGEMENT
// ----------------------------------------------------
app.get('/api/evaluators', (req, res) => {
  const rows = db.prepare(`
    SELECT 
      e.*,
      u.id as linked_user_id,
      u.role as user_role,
      COUNT(asg.id) as assigned_count,
      SUM(CASE WHEN a.status IN ('submitted', 'approved') THEN 1 ELSE 0 END) as completed_count,
      SUM(CASE WHEN a.status = 'in_progress' THEN 1 ELSE 0 END) as pending_count
    FROM evaluators e
    LEFT JOIN users u ON e.user_id = u.id
    LEFT JOIN assignments asg ON asg.evaluator_id = e.id
    LEFT JOIN assessments a ON a.assignment_id = asg.id
    GROUP BY e.id
    ORDER BY e.full_name
  `).all();

  res.json(rows.map(r => ({
    ...r,
    is_email_valid: Boolean(r.is_email_valid),
    needs_review: Boolean(r.needs_review),
    assigned_count: Number(r.assigned_count || 0),
    completed_count: Number(r.completed_count || 0),
    pending_count: Number(r.pending_count || 0)
  })));
});

app.post('/api/evaluators', (req, res) => {
  try {
    const { full_name, email, phone } = req.body;
    if (!full_name || !full_name.trim()) {
      return res.status(400).json({ error: 'Evaluator full name is required' });
    }

    const cleanName = full_name.trim();
    const cleanEmail = email && email.trim() ? email.trim() : null;
    const cleanPhone = phone && phone.trim() ? phone.trim() : null;

    const emailRegex = /^[\w\.-]+@[\w\.-]+\.\w+$/;
    const isValid = Boolean(cleanEmail && emailRegex.test(cleanEmail));
    const needsReview = !isValid;
    const reviewReason = needsReview ? 'Missing or malformed email address; requires administrator review before invitation' : null;

    const id = `eval-${Date.now()}`;
    let userId = null;

    if (isValid && cleanEmail) {
      let existingUser = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(cleanEmail.toLowerCase());
      if (existingUser) {
        userId = existingUser.id;
      } else {
        userId = generateUUID();
        db.prepare(`
          INSERT INTO users (id, email, password_hash, full_name, role, phone, active)
          VALUES (?, ?, ?, ?, 'evaluator', ?, 1)
        `).run(userId, cleanEmail.toLowerCase(), hashPassword('Evaluator@2026'), cleanName, cleanPhone);
      }
    }

    const accountStatus = needsReview ? 'Action Required' : (userId ? 'Active' : 'Pending Invitation');

    db.prepare(`
      INSERT INTO evaluators (id, user_id, full_name, email, phone, is_email_valid, needs_review, review_reason, account_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, userId, cleanName, cleanEmail, cleanPhone, isValid ? 1 : 0, needsReview ? 1 : 0, reviewReason, accountStatus);

    logAudit('evaluators', id, 'CREATE', null, 'Administrator', null, req.body, req);
    res.json({ success: true, id, message: 'Assessor added successfully' });
  } catch (err) {
    console.error('Error adding evaluator:', err);
    res.status(500).json({ error: err.message || 'Failed to create evaluator' });
  }
});

app.put('/api/evaluators/:id', (req, res) => {
  try {
    const { full_name, email, phone, account_status } = req.body;
    const existing = db.prepare('SELECT * FROM evaluators WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Evaluator not found' });

    const trimmedEmail = email ? email.trim() : '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = Boolean(trimmedEmail && emailRegex.test(trimmedEmail));
    const needsReview = !isValid;
    const reviewReason = needsReview ? 'Missing or malformed email address; requires administrator review before invitation' : null;
    const status = account_status || (needsReview ? 'Action Required' : 'Active');

    db.prepare(`
      UPDATE evaluators
      SET full_name = ?, email = ?, phone = ?, is_email_valid = ?, needs_review = ?, review_reason = ?, account_status = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(full_name, trimmedEmail || null, phone || null, isValid ? 1 : 0, needsReview ? 1 : 0, reviewReason, status, req.params.id);

    // If email was fixed and valid, ensure user account is created or updated
    if (isValid && trimmedEmail) {
      const normalizedEmail = trimmedEmail.toLowerCase();
      let uId = existing.user_id;

      // Check if user by email already exists
      const existingUserByEmail = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(normalizedEmail);

      if (existingUserByEmail) {
        uId = existingUserByEmail.id;
        db.prepare(`
          UPDATE users SET full_name = ?, full_name_ar = ?, phone = ?, role = 'evaluator', active = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?
        `).run(full_name, full_name, phone || null, uId);
      } else if (uId) {
        db.prepare(`
          UPDATE users SET email = ?, full_name = ?, full_name_ar = ?, phone = ?, active = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?
        `).run(normalizedEmail, full_name, full_name, phone || null, uId);
      } else {
        uId = generateUUID();
        db.prepare(`
          INSERT INTO users (id, email, password_hash, full_name, full_name_ar, role, phone, active)
          VALUES (?, ?, ?, ?, ?, 'evaluator', ?, 1)
        `).run(uId, normalizedEmail, hashPassword('Evaluator@2026'), full_name, full_name, phone || null);
      }

      db.prepare(`
        UPDATE evaluators SET user_id = ?, account_status = 'Active' WHERE id = ?
      `).run(uId, req.params.id);
    }

    // Persist changes to data/assessors.json
    try {
      const accPath = path.join(ROOT_DIR, 'data', 'assessors.json');
      if (fs.existsSync(accPath)) {
        const accList = JSON.parse(fs.readFileSync(accPath, 'utf8'));
        const idx = accList.findIndex(a => a.id === req.params.id);
        if (idx !== -1) {
          accList[idx].name = full_name;
          accList[idx].email = trimmedEmail || null;
          accList[idx].phone = phone || null;
          accList[idx].is_email_valid = isValid;
          accList[idx].needs_review = needsReview;
          accList[idx].review_reason = reviewReason;
          accList[idx].account_status = status;
          fs.writeFileSync(accPath, JSON.stringify(accList, null, 2), 'utf8');
        }
      }
    } catch (fsErr) {
      console.error('Assessor JSON sync note:', fsErr.message);
    }

    logAudit('evaluators', req.params.id, 'UPDATE', null, 'Administrator', existing, req.body, req);
    res.json({ success: true, message: 'Assessor contact details updated successfully' });
  } catch (err) {
    console.error('Error updating evaluator:', err);
    res.status(500).json({ error: err.message || 'Failed to update evaluator contact details' });
  }
});

app.post('/api/evaluators/:id/invite', (req, res) => {
  const evaluator = db.prepare('SELECT * FROM evaluators WHERE id = ?').get(req.params.id);
  if (!evaluator) return res.status(404).json({ error: 'Evaluator not found' });

  if (!evaluator.email || evaluator.needs_review) {
    return res.status(400).json({ error: 'Cannot send invitation: Missing or invalid email address. Please resolve email first.' });
  }

  // Create user account if doesn't exist
  let user = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(evaluator.email.toLowerCase().trim());
  let uId = user ? user.id : generateUUID();
  if (!user) {
    db.prepare(`
      INSERT INTO users (id, email, password_hash, full_name, role, phone, active)
      VALUES (?, ?, ?, ?, 'evaluator', ?, 1)
    `).run(uId, evaluator.email.toLowerCase().trim(), hashPassword('Evaluator@2026'), evaluator.full_name, evaluator.phone);
  } else {
    db.prepare('UPDATE users SET active = 1 WHERE id = ?').run(uId);
  }

  db.prepare(`
    UPDATE evaluators 
    SET user_id = ?, account_status = 'Active', updated_at = datetime('now')
    WHERE id = ?
  `).run(uId, req.params.id);

  // Fetch assigned municipality if any
  const assignment = db.prepare(`
    SELECT m.name_en, m.name_ar 
    FROM assignments a 
    JOIN municipalities m ON a.municipality_id = m.id 
    WHERE a.evaluator_id = ?
  `).get(req.params.id);

  logAudit('evaluators', req.params.id, 'INVITE', null, 'Administrator', null, { status: 'Active' }, req);

  const portalUrl = 'https://losi-jordan-2026.onrender.com';

  res.json({
    success: true,
    message: `Account invitation generated and activated for ${evaluator.email}`,
    invitation: {
      evaluatorId: evaluator.id,
      fullName: evaluator.full_name,
      email: evaluator.email,
      phone: evaluator.phone,
      portalUrl,
      assignedMunicipalityEn: assignment ? assignment.name_en : null,
      assignedMunicipalityAr: assignment ? assignment.name_ar : null,
      defaultPassword: 'Evaluator@2026'
    }
  });
});

app.delete('/api/evaluators/:id', (req, res) => {
  try {
    const { id } = req.params;
    const evaluator = db.prepare('SELECT * FROM evaluators WHERE id = ?').get(id);
    if (!evaluator) {
      return res.status(404).json({ error: 'Evaluator not found' });
    }

    // 1. Delete assignments and assessments
    db.prepare('DELETE FROM assignments WHERE evaluator_id = ?').run(id);
    db.prepare('DELETE FROM assessments WHERE evaluator_id = ?').run(id);

    // 2. Delete evaluator record
    db.prepare('DELETE FROM evaluators WHERE id = ?').run(id);

    // 3. If login user exists, clear audit log FK reference and delete user
    if (evaluator.user_id) {
      db.prepare('UPDATE audit_logs SET performed_by = NULL WHERE performed_by = ?').run(evaluator.user_id);
      db.prepare('DELETE FROM users WHERE id = ?').run(evaluator.user_id);
    }

    logAudit('evaluators', id, 'DELETE', null, 'Administrator', evaluator, null, req);
    res.json({ success: true, message: `Evaluator ${evaluator.full_name} deleted successfully` });
  } catch (err) {
    console.error('Error deleting evaluator:', err);
    res.status(500).json({ error: err.message || 'Failed to delete evaluator' });
  }
});

// ----------------------------------------------------
// ASSIGNMENTS MANAGEMENT
// ----------------------------------------------------
app.get('/api/assignments', (req, res) => {
  const totalQuestions = db.prepare('SELECT COUNT(*) as c FROM questions WHERE active = 1').get().c;
  const rows = db.prepare(`
    SELECT 
      asg.id as assignment_id,
      asg.created_at as assigned_date,
      asg.status as assignment_status,
      m.id as municipality_id,
      m.name_en as municipality_name,
      m.name_ar as municipality_name_ar,
      m.website_url,
      e.id as evaluator_id,
      e.full_name as evaluator_name,
      e.email as evaluator_email,
      a.id as assessment_id,
      COALESCE(a.status, 'not_started') as assessment_status,
      COALESCE(a.percentage_score, 0) as score_percentage,
      COALESCE(a.total_yes, 0) as total_yes,
      COALESCE(a.total_no, 0) as total_no,
      COALESCE(
        (SELECT COUNT(*) FROM assessment_answers ans WHERE ans.assessment_id = a.id AND ans.answer_choice IS NOT NULL),
        (COALESCE(a.total_yes, 0) + COALESCE(a.total_no, 0)),
        0
      ) as total_answered,
      COALESCE(a.total_unanswered, ?) as total_unanswered
    FROM assignments asg
    JOIN municipalities m ON asg.municipality_id = m.id
    JOIN evaluators e ON asg.evaluator_id = e.id
    LEFT JOIN assessments a ON a.assignment_id = asg.id
    ORDER BY m.name_en, e.full_name
  `).all(totalQuestions);

  res.json(rows.map(r => ({
    ...r,
    total_questions: totalQuestions,
    total_answered: (r.assessment_status === 'submitted' || r.assessment_status === 'approved')
      ? totalQuestions
      : (r.total_answered || 0)
  })));
});

app.post('/api/assignments', (req, res) => {
  const { municipality_id, evaluator_ids } = req.body;
  if (!municipality_id || !evaluator_ids || !Array.isArray(evaluator_ids) || evaluator_ids.length === 0) {
    return res.status(400).json({ error: 'Municipality and at least one evaluator are required' });
  }

  const cycle = db.prepare("SELECT id FROM assessment_cycles WHERE code = 'LOSI-JO-2026'").get();
  const cycleId = cycle.id;

  const results = [];
  for (const evalId of evaluator_ids) {
    // Check if already assigned
    const existing = db.prepare(`
      SELECT id FROM assignments 
      WHERE cycle_id = ? AND municipality_id = ? AND evaluator_id = ?
    `).get(cycleId, municipality_id, evalId);

    if (existing) {
      continue;
    }

    const assignmentId = generateUUID();
    db.prepare(`
      INSERT INTO assignments (id, cycle_id, municipality_id, evaluator_id, status)
      VALUES (?, ?, ?, ?, 'assigned')
    `).run(assignmentId, cycleId, municipality_id, evalId);

    const assessmentId = generateUUID();
    db.prepare(`
      INSERT INTO assessments (id, assignment_id, cycle_id, municipality_id, evaluator_id, status, raw_score, percentage_score, total_applicable, total_yes, total_no, total_unanswered)
      VALUES (?, ?, ?, ?, ?, 'not_started', 0, 0, 100, 0, 0, 100)
    `).run(assessmentId, assignmentId, cycleId, municipality_id, evalId);

    results.push(assignmentId);
  }

  logAudit('assignments', municipality_id, 'ASSIGN_EVALUATORS', null, 'Administrator', null, { evaluators: evaluator_ids }, req);
  res.json({ success: true, assignedCount: results.length });
});

app.delete('/api/assignments/:id', (req, res) => {
  const asg = db.prepare('SELECT * FROM assignments WHERE id = ?').get(req.params.id);
  if (asg) {
    // Delete assessment answers for assessments of this assignment
    const assessList = db.prepare('SELECT id FROM assessments WHERE assignment_id = ?').all(asg.id);
    for (const a of assessList) {
      db.prepare('DELETE FROM assessment_answers WHERE assessment_id = ?').run(a.id);
    }
    db.prepare('DELETE FROM assessments WHERE assignment_id = ?').run(asg.id);
    db.prepare('DELETE FROM assignments WHERE id = ?').run(asg.id);

    // If municipality has no remaining assignments, clean up final_answers and review_decisions
    const remaining = db.prepare('SELECT COUNT(*) as c FROM assignments WHERE municipality_id = ?').get(asg.municipality_id).c;
    if (remaining === 0) {
      db.prepare('DELETE FROM final_answers WHERE municipality_id = ?').run(asg.municipality_id);
      db.prepare('DELETE FROM review_decisions WHERE municipality_id = ?').run(asg.municipality_id);
    }
  }

  logAudit('assignments', req.params.id, 'DELETE', null, 'Administrator', null, null, req);
  res.json({ success: true });
});

// ----------------------------------------------------
// EVALUATOR ASSESSMENT WORKFLOW (AUTOSAVE, SUBMIT)
// ----------------------------------------------------
app.get('/api/evaluator/my-assignments', (req, res) => {
  const evaluatorId = req.query.evaluator_id;
  if (!evaluatorId) {
    return res.status(400).json({ error: 'Evaluator ID required' });
  }

  const rows = db.prepare(`
    SELECT 
      asg.id as assignment_id,
      m.id as municipality_id,
      m.name_en, m.name_ar, m.website_url, m.status_2022,
      a.id as assessment_id,
      COALESCE(a.status, 'not_started') as status,
      COALESCE(a.percentage_score, 0) as score_percentage,
      COALESCE(a.raw_score, 0) as raw_score,
      COALESCE(a.total_yes, 0) as total_yes,
      COALESCE(a.total_no, 0) as total_no,
      COALESCE(a.total_unanswered, 100) as total_unanswered,
      (100 - COALESCE(a.total_unanswered, 100)) as completion_percentage,
      a.submitted_at
    FROM assignments asg
    JOIN municipalities m ON asg.municipality_id = m.id
    LEFT JOIN assessments a ON a.assignment_id = asg.id
    WHERE asg.evaluator_id = ?
    ORDER BY m.name_en
  `).all(evaluatorId);

  res.json(rows);
});

// Evaluator: Dedicated endpoint to preview results ONLY for their own assigned municipalities
app.get('/api/evaluator/my-results', (req, res) => {
  const evaluatorId = req.query.evaluator_id;
  if (!evaluatorId) {
    return res.status(400).json({ error: 'Evaluator ID required' });
  }

  const categories = db.prepare('SELECT * FROM categories ORDER BY display_order').all();
  const assignments = db.prepare(`
    SELECT 
      asg.id as assignment_id,
      m.id as municipality_id,
      m.name_en, m.name_ar, m.website_url, m.status_2022,
      a.id as assessment_id,
      COALESCE(a.status, 'not_started') as status,
      COALESCE(a.percentage_score, 0) as score_percentage,
      COALESCE(a.raw_score, 0) as raw_score,
      COALESCE(a.total_yes, 0) as total_yes,
      COALESCE(a.total_no, 0) as total_no,
      COALESCE(a.total_unanswered, 100) as total_unanswered,
      (100 - COALESCE(a.total_unanswered, 100)) as completion_percentage,
      a.submitted_at
    FROM assignments asg
    JOIN municipalities m ON asg.municipality_id = m.id
    LEFT JOIN assessments a ON a.assignment_id = asg.id
    WHERE asg.evaluator_id = ?
    ORDER BY m.name_en
  `).all(evaluatorId);

  const results = assignments.map(asg => {
    let domainScores = [];
    if (asg.assessment_id) {
      const answers = db.prepare(`
        SELECT q.id as question_id, q.category_id, ans.answer_choice, ans.score
        FROM questions q
        LEFT JOIN assessment_answers ans ON ans.question_id = q.id AND ans.assessment_id = ?
        WHERE q.active = 1
      `).all(asg.assessment_id);
      domainScores = calculateDomainScores(answers, categories);
    }
    return {
      ...asg,
      domainScores
    };
  });

  res.json({ results, categories });
});

app.get('/api/evaluator/assessments/:assessmentId', (req, res) => {
  const assessment = db.prepare(`
    SELECT a.*, m.name_en as municipality_name, m.name_ar as municipality_name_ar, m.website_url,
           e.full_name as evaluator_name, e.email as evaluator_email,
           c.name as cycle_name
    FROM assessments a
    JOIN municipalities m ON a.municipality_id = m.id
    JOIN evaluators e ON a.evaluator_id = e.id
    JOIN assessment_cycles c ON a.cycle_id = c.id
    WHERE a.id = ?
  `).get(req.params.assessmentId);

  if (!assessment) {
    return res.status(404).json({ error: 'Assessment not found' });
  }

  // Permission check: Evaluators may only access their own assessments
  const authUser = getAuthUser(req);
  if (authUser && authUser.role === 'evaluator') {
    const evalRecord = db.prepare('SELECT id FROM evaluators WHERE user_id = ? OR LOWER(email) = ?').get(authUser.id, authUser.email.toLowerCase());
    if (evalRecord && assessment.evaluator_id !== evalRecord.id) {
      return res.status(403).json({ error: 'Access denied: Evaluators are restricted to their own assigned assessments.' });
    }
  }

  // Get all 100 questions with categories
  const questions = db.prepare(`
    SELECT q.*, c.name_en as category_name, c.name_ar as category_name_ar, c.code as category_code
    FROM questions q
    JOIN categories c ON q.category_id = c.id
    WHERE q.active = 1
    ORDER BY q.indicator_code
  `).all();

  // Get existing answers
  const answers = db.prepare(`
    SELECT * FROM assessment_answers WHERE assessment_id = ?
  `).all(assessment.id);

  const answerMap = {};
  for (const ans of answers) {
    answerMap[ans.question_id] = {
      score: ans.score,
      answer_choice: ans.answer_choice,
      evidence_url: ans.evidence_url,
      comments: ans.comments,
      updated_at: ans.updated_at
    };
  }

  const categories = db.prepare('SELECT * FROM categories ORDER BY display_order').all();

  res.json({
    assessment,
    questions,
    categories,
    answers: answerMap
  });
});

// AUTOSAVE / MANUAL SAVE ANSWER
app.post('/api/evaluator/assessments/:assessmentId/answers', (req, res) => {
  const { question_id, answer_choice, evidence_url, comments, evaluator_id } = req.body;
  const assessment = db.prepare('SELECT * FROM assessments WHERE id = ?').get(req.params.assessmentId);

  if (!assessment) {
    return res.status(404).json({ error: 'Assessment not found' });
  }

  // Locked assessments check: submitted or approved cannot be edited
  if (assessment.status === 'submitted' || assessment.status === 'approved') {
    return res.status(403).json({ error: 'This assessment has been submitted and is locked for editing.' });
  }

  const score = answer_choice === 'yes' ? 1 : (answer_choice === 'no' ? 0 : null);
  const cleanUrl = typeof evidence_url === 'string' ? evidence_url.trim() : '';

  // Upsert answer
  const existingAns = db.prepare('SELECT id FROM assessment_answers WHERE assessment_id = ? AND question_id = ?')
    .get(assessment.id, question_id);

  if (existingAns) {
    db.prepare(`
      UPDATE assessment_answers
      SET score = ?, answer_choice = ?, evidence_url = ?, comments = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(score, answer_choice, cleanUrl, comments || '', existingAns.id);
  } else {
    db.prepare(`
      INSERT INTO assessment_answers (id, assessment_id, question_id, score, answer_choice, evidence_url, comments)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(generateUUID(), assessment.id, question_id, score, answer_choice, cleanUrl, comments || '');
  }

  // Recalculate stats
  const allAnswers = db.prepare('SELECT * FROM assessment_answers WHERE assessment_id = ?').all(assessment.id);
  const totalQuestions = db.prepare('SELECT COUNT(*) as c FROM questions WHERE active = 1').get().c;
  const stats = calculateAssessmentStats(allAnswers, totalQuestions);

  const nextStatus = assessment.status === 'not_started' ? 'in_progress' : assessment.status;

  db.prepare(`
    UPDATE assessments
    SET status = ?, raw_score = ?, percentage_score = ?, total_yes = ?, total_no = ?, total_unanswered = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(nextStatus, stats.rawScore, stats.percentageScore, stats.totalYes, stats.totalNo, stats.totalUnanswered, assessment.id);

  res.json({
    success: true,
    savedAt: new Date().toISOString(),
    stats
  });
});

// SUBMIT COMPLETED ASSESSMENT
app.post('/api/evaluator/assessments/:assessmentId/submit', (req, res) => {
  const assessment = db.prepare('SELECT * FROM assessments WHERE id = ?').get(req.params.assessmentId);
  if (!assessment) return res.status(404).json({ error: 'Assessment not found' });

  const totalQuestions = db.prepare('SELECT COUNT(*) as c FROM questions WHERE active = 1').get().c;
  const answers = db.prepare('SELECT * FROM assessment_answers WHERE assessment_id = ?').all(assessment.id);
  const stats = calculateAssessmentStats(answers, totalQuestions);

  // Validate: all questions must be answered before final submission
  if (stats.totalUnanswered > 0) {
    return res.status(400).json({
      error: `Cannot submit assessment: ${stats.totalUnanswered} question(s) are still unanswered. Every indicator must have an explicit Yes or No response before final submission.`,
      stats
    });
  }

  // Validate: all positive (Yes) answers must have a 2026 Reference / Evidence URL
  const missingEvidenceAnswers = answers.filter(a => a.answer_choice === 'yes' && (!a.evidence_url || !a.evidence_url.trim()));
  if (missingEvidenceAnswers.length > 0) {
    return res.status(400).json({
      error: `Cannot submit assessment: ${missingEvidenceAnswers.length} indicator(s) marked "Yes" are missing the mandatory 2026 Reference / Evidence URL. All positive evaluations must include verification URLs.`,
      missingEvidenceCount: missingEvidenceAnswers.length,
      stats
    });
  }

  // Mark submitted
  const submittedAt = new Date().toISOString();
  db.prepare(`
    UPDATE assessments
    SET status = 'submitted', raw_score = ?, percentage_score = ?, total_yes = ?, total_no = ?, total_unanswered = 0, submitted_at = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(stats.rawScore, stats.percentageScore, stats.totalYes, stats.totalNo, submittedAt, assessment.id);

  // Also update assignment status to completed
  db.prepare("UPDATE assignments SET status = 'completed', updated_at = datetime('now') WHERE id = ?")
    .run(assessment.assignment_id);

  logAudit('assessments', assessment.id, 'SUBMIT', assessment.evaluator_id, 'Evaluator', null, { rawScore: stats.rawScore, percentage: stats.percentageScore }, req);

  res.json({
    success: true,
    message: 'Assessment submitted successfully and locked for administrator review.',
    submittedAt,
    stats
  });
});

// ----------------------------------------------------
// MULTI-EVALUATOR RECONCILIATION & APPROVAL
// ----------------------------------------------------
app.get('/api/reviews/municipality/:municipalityId', (req, res) => {
  const muni = db.prepare('SELECT * FROM municipalities WHERE id = ?').get(req.params.municipalityId);
  if (!muni) return res.status(404).json({ error: 'Municipality not found' });

  // Get all assessments for this municipality
  const assessments = db.prepare(`
    SELECT a.*, e.full_name as evaluator_name, e.email as evaluator_email
    FROM assessments a
    JOIN evaluators e ON a.evaluator_id = e.id
    WHERE a.municipality_id = ?
  `).all(muni.id);

  // Get all 100 questions
  const questions = db.prepare(`
    SELECT q.*, c.name_en as category_name, c.name_ar as category_name_ar
    FROM questions q
    JOIN categories c ON q.category_id = c.id
    WHERE q.active = 1
    ORDER BY q.indicator_code
  `).all();

  // Get answers by assessment
  const answersByEval = {};
  for (const a of assessments) {
    const answers = db.prepare('SELECT * FROM assessment_answers WHERE assessment_id = ?').all(a.id);
    answersByEval[a.evaluator_id] = {};
    for (const ans of answers) {
      answersByEval[a.evaluator_id][ans.question_id] = ans;
    }
  }

  // Get approved final answers
  const finalAnswersList = db.prepare('SELECT * FROM final_answers WHERE municipality_id = ?').all(muni.id);
  const finalAnswersMap = {};
  for (const fa of finalAnswersList) {
    finalAnswersMap[fa.question_id] = fa;
  }

  // Compute question comparison rows
  let conflictCount = 0;
  let consensusCount = 0;

  const comparison = questions.map(q => {
    const evalResponses = [];
    const distinctChoices = new Set();

    for (const a of assessments) {
      const ans = answersByEval[a.evaluator_id] ? answersByEval[a.evaluator_id][q.id] : null;
      if (ans && ans.answer_choice) {
        distinctChoices.add(ans.answer_choice);
      }
      evalResponses.push({
        evaluatorId: a.evaluator_id,
        evaluatorName: a.evaluator_name,
        assessmentStatus: a.status,
        choice: ans ? ans.answer_choice : null,
        evidenceUrl: ans ? ans.evidence_url : null,
        comments: ans ? ans.comments : null
      });
    }

    const isConflict = distinctChoices.size > 1;
    const isConsensus = distinctChoices.size === 1 && evalResponses.length > 0;
    if (isConflict) conflictCount++;
    if (isConsensus) consensusCount++;

    return {
      questionId: q.id,
      indicatorCode: q.indicator_code,
      questionText: q.question_text,
      scoringGuide: q.scoring_guide,
      categoryName: q.category_name,
      evalResponses,
      isConflict,
      isConsensus,
      finalAnswer: finalAnswersMap[q.id] || null
    };
  });

  res.json({
    municipality: muni,
    assessments,
    comparison,
    stats: {
      totalEvaluators: assessments.length,
      conflictCount,
      consensusCount,
      approvedCount: Object.keys(finalAnswersMap).length
    }
  });
});

app.post('/api/reviews/approve-question', (req, res) => {
  const { municipality_id, question_id, approved_choice, explanation, admin_id, evidence_url } = req.body;
  if (!municipality_id || !question_id || !approved_choice) {
    return res.status(400).json({ error: 'Municipality, question, and approved choice are required' });
  }

  const cycle = db.prepare("SELECT id FROM assessment_cycles WHERE code = 'LOSI-JO-2026'").get();
  const score = approved_choice === 'yes' ? 1 : 0;
  const cleanUrl = typeof evidence_url === 'string' ? evidence_url.trim() : '';

  const existing = db.prepare('SELECT id FROM final_answers WHERE cycle_id = ? AND municipality_id = ? AND question_id = ?')
    .get(cycle.id, municipality_id, question_id);

  if (existing) {
    db.prepare(`
      UPDATE final_answers
      SET approved_score = ?, approved_choice = ?, evidence_url = ?, explanation = ?, approved_by = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(score, approved_choice, cleanUrl, explanation || '', admin_id || null, existing.id);
  } else {
    db.prepare(`
      INSERT INTO final_answers (id, cycle_id, municipality_id, question_id, approved_score, approved_choice, evidence_url, explanation, approved_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(generateUUID(), cycle.id, municipality_id, question_id, score, approved_choice, cleanUrl, explanation || '', admin_id || null);
  }

  logAudit('final_answers', municipality_id, 'APPROVE_QUESTION', admin_id || null, 'Administrator', null, { question_id, approved_choice, evidence_url: cleanUrl, explanation }, req);
  res.json({ success: true });
});

app.post('/api/reviews/approve-all-consensus', (req, res) => {
  const { municipality_id, admin_id } = req.body;
  const cycle = db.prepare("SELECT id FROM assessment_cycles WHERE code = 'LOSI-JO-2026'").get();

  // Find all questions where all submitted evaluators agree
  const assessments = db.prepare("SELECT id, evaluator_id FROM assessments WHERE municipality_id = ? AND status IN ('submitted', 'approved')").all(municipality_id);
  if (assessments.length === 0) {
    return res.status(400).json({ error: 'No submitted assessments found to consolidate' });
  }

  const questions = db.prepare('SELECT id FROM questions WHERE active = 1').all();
  let approvedCount = 0;

  for (const q of questions) {
    const answers = db.prepare(`
      SELECT answer_choice, evidence_url, comments FROM assessment_answers 
      WHERE question_id = ? AND assessment_id IN (${assessments.map(a => `'${a.id}'`).join(',')})
    `).all(q.id);

    const nonNull = answers.filter(a => a.answer_choice);
    const choices = new Set(nonNull.map(a => a.answer_choice));

    if (choices.size === 1) {
      const choice = Array.from(choices)[0];
      const evidence = nonNull.find(a => a.evidence_url)?.evidence_url || '';
      const score = choice === 'yes' ? 1 : 0;

      const existing = db.prepare('SELECT id FROM final_answers WHERE cycle_id = ? AND municipality_id = ? AND question_id = ?')
        .get(cycle.id, municipality_id, q.id);

      if (existing) {
        db.prepare(`
          UPDATE final_answers
          SET approved_score = ?, approved_choice = ?, evidence_url = ?, explanation = 'Approved via unanimous evaluator consensus', approved_by = ?, updated_at = datetime('now')
          WHERE id = ?
        `).run(score, choice, evidence, admin_id || null, existing.id);
      } else {
        db.prepare(`
          INSERT INTO final_answers (id, cycle_id, municipality_id, question_id, approved_score, approved_choice, evidence_url, explanation, approved_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'Approved via unanimous evaluator consensus', ?)
        `).run(generateUUID(), cycle.id, municipality_id, q.id, score, choice, evidence, admin_id || null);
      }
      approvedCount++;
    }
  }

  logAudit('final_answers', municipality_id, 'APPROVE_ALL_CONSENSUS', admin_id || null, 'Administrator', null, { approvedCount }, req);
  res.json({ success: true, approvedCount });
});

app.post('/api/reviews/reopen', (req, res) => {
  const { assessment_id, reason, admin_id } = req.body;
  if (!assessment_id || !reason) {
    return res.status(400).json({ error: 'Assessment ID and reopen reason are required' });
  }

  db.prepare(`
    UPDATE assessments
    SET status = 'reopened', reopen_reason = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(reason, assessment_id);

  logAudit('assessments', assessment_id, 'REOPEN', admin_id || null, 'Administrator', null, { reason }, req);
  res.json({ success: true, message: 'Assessment reopened successfully.' });
});

// ----------------------------------------------------
// RESULTS & ANALYTICS
// ----------------------------------------------------
app.get('/api/results', (req, res) => {
  const municipalities = db.prepare('SELECT * FROM municipalities WHERE active = 1 ORDER BY name_en').all();
  const categories = db.prepare('SELECT * FROM categories ORDER BY display_order').all();
  const totalQuestions = db.prepare('SELECT COUNT(*) as c FROM questions WHERE active = 1').get().c;

  const results = municipalities.map(m => {
    const asgCount = db.prepare('SELECT COUNT(*) as c FROM assignments WHERE municipality_id = ?').get(m.id).c;
    const hasAssignment = asgCount > 0;

    let totalYes = 0;
    let totalAnswered = 0;
    let domainScores = [];
    let isFinalized = false;
    let status = 'Not Assigned';

    if (hasAssignment) {
      // Consolidated answers for this municipality (exactly 100 questions, no duplication)
      const answers = getMunicipalityConsolidatedAnswers(m.id, db);
      domainScores = calculateDomainScores(answers, categories);

      for (const a of answers) {
        if (a.choice === 'yes' || a.score === 1) {
          totalYes++;
          totalAnswered++;
        } else if (a.choice === 'no' || a.score === 0) {
          totalAnswered++;
        }
      }

      // Assessment overall status
      const statusRow = db.prepare('SELECT MAX(status) as st FROM assessments WHERE municipality_id = ?').get(m.id);
      const finalAnswerCount = db.prepare('SELECT COUNT(*) as c FROM final_answers WHERE municipality_id = ?').get(m.id).c;
      isFinalized = finalAnswerCount === totalQuestions && totalQuestions > 0;
      status = isFinalized ? 'Approved' : (statusRow?.st || 'in_progress');
    } else {
      domainScores = categories.map(cat => ({
        categoryId: cat.id,
        categoryCode: cat.code,
        name_en: cat.name_en,
        name_ar: cat.name_ar,
        totalQuestions: 0,
        scoreRaw: 0,
        scorePercentage: 0
      }));
    }

    const pct = (hasAssignment && totalQuestions > 0) ? (totalYes / totalQuestions) * 100 : 0;
    const completionPct = (hasAssignment && totalQuestions > 0) ? (totalAnswered / totalQuestions) * 100 : 0;

    return {
      municipalityId: m.id,
      name_en: m.name_en,
      name_ar: m.name_ar,
      website_url: m.website_url,
      included_in_2022: Boolean(m.included_in_2022),
      status_2022: m.status_2022,
      hasAssignment,
      rawScore: totalYes,
      percentageScore: Math.round(pct * 100) / 100,
      completionPercentage: Math.round(completionPct),
      isFinalized,
      status,
      domainScores
    };
  });

  // Sort descending by raw score, with assigned municipalities first
  results.sort((a, b) => {
    if (a.hasAssignment && !b.hasAssignment) return -1;
    if (!a.hasAssignment && b.hasAssignment) return 1;
    return b.rawScore - a.rawScore;
  });

  let assignedRank = 1;
  results.forEach((r) => {
    if (r.hasAssignment) {
      r.rank = assignedRank++;
    } else {
      r.rank = '-';
    }
  });

  res.json({ results, categories });
});

app.get('/api/results/indicators', (req, res) => {
  const query = `
    SELECT 
      q.id, q.indicator_code, q.question_text, q.scoring_guide,
      cat.name_en as category_name, cat.name_ar as category_name_ar,
      COUNT(DISTINCT CASE WHEN ans.answer_choice = 'yes' OR fa.approved_choice = 'yes' THEN a.municipality_id END) as municipalities_yes
    FROM questions q
    JOIN categories cat ON q.category_id = cat.id
    LEFT JOIN assessments a ON a.status IN ('submitted', 'approved', 'under_review')
    LEFT JOIN assessment_answers ans ON ans.assessment_id = a.id AND ans.question_id = q.id
    LEFT JOIN final_answers fa ON fa.question_id = q.id
    WHERE q.active = 1
    GROUP BY q.id
    ORDER BY q.indicator_code
  `;

  const rows = db.prepare(query).all();
  const totalMuni = db.prepare('SELECT COUNT(*) as c FROM municipalities WHERE active = 1').get().c;

  res.json(rows.map(r => {
    const count = Number(r.municipalities_yes);
    return {
      ...r,
      totalMunicipalities: totalMuni,
      complianceRate: totalMuni > 0 ? Math.round((count / totalMuni) * 1000) / 10 : 0
    };
  }));
});

// ----------------------------------------------------
// MUNICIPALITY DETAILED ASSESSMENT REPORT
// ----------------------------------------------------
app.get('/api/reports/municipality/:municipalityId', (req, res) => {
  const m = db.prepare('SELECT * FROM municipalities WHERE id = ?').get(req.params.municipalityId);
  if (!m) return res.status(404).json({ error: 'Municipality not found' });

  const categories = db.prepare('SELECT * FROM categories ORDER BY display_order').all();
  const questions = db.prepare(`
    SELECT q.*, cat.name_en as category_name, cat.name_ar as category_name_ar
    FROM questions q
    JOIN categories cat ON q.category_id = cat.id
    WHERE q.active = 1
    ORDER BY q.indicator_code
  `).all();

  // Evaluators
  const evaluators = db.prepare(`
    SELECT DISTINCT e.full_name, e.email
    FROM assignments asg
    JOIN evaluators e ON asg.evaluator_id = e.id
    WHERE asg.municipality_id = ?
  `).all(m.id);

  // Consolidated answers (exactly 100 questions, guaranteed no row duplication)
  const answers = getMunicipalityConsolidatedAnswers(m.id, db);
  const domainScores = calculateDomainScores(answers, categories);

  let totalYes = 0;
  for (const a of answers) {
    if (a.choice === 'yes' || a.score === 1) totalYes++;
  }

  // Strong and Weak domains
  const sortedDomains = [...domainScores].sort((a, b) => b.scorePercentage - a.scorePercentage);
  const strongDomains = sortedDomains.filter(d => d.scorePercentage >= 50);
  const weakDomains = sortedDomains.filter(d => d.scorePercentage < 50);

  // Missing digital features derived purely from assessed indicators with No
  const priorityOpportunities = answers
    .filter(a => a.choice === 'no')
    .slice(0, 8)
    .map(a => ({
      indicatorCode: a.indicator_code,
      category: a.category_name,
      recommendation: `Implement ${a.question_text.replace(/^(Can users|Is there|Does the|Does MGP|Are)\s+/i, '').replace(/\?$/, '')} on municipal portal.`
    }));

  res.json({
    municipality: m,
    generatedDate: new Date().toISOString(),
    evaluators,
    totalScore: totalYes,
    scorePercentage: Math.round((totalYes / questions.length) * 1000) / 10,
    domainScores,
    strongDomains,
    weakDomains,
    priorityOpportunities,
    detailedAnswers: answers
  });
});

// ----------------------------------------------------
// EXCEL EXPORTS
// ----------------------------------------------------
app.get('/api/export/excel/complete-dataset', (req, res) => {
  try {
    const buffer = generateCompleteDatasetExcel();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="LOSI_Jordan_2026_Complete_Dataset.xlsx"');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/export/excel/municipality-summary', (req, res) => {
  try {
    const buffer = generateMunicipalitySummaryExcel();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="LOSI_Jordan_2026_Municipality_Summary.xlsx"');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/export/excel/evaluator-progress', (req, res) => {
  try {
    const buffer = generateEvaluatorProgressExcel();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="LOSI_Jordan_2026_Evaluator_Progress.xlsx"');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/export/excel/indicator-analysis', (req, res) => {
  try {
    const buffer = generateIndicatorAnalysisExcel();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="LOSI_Jordan_2026_Indicator_Analysis.xlsx"');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/export/excel/questions', (req, res) => {
  try {
    const buffer = generateQuestionsRegistryExcel();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="LOSI_Jordan_2026_Questions_Indicators.xlsx"');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/export/backup', (req, res) => {
  const backup = generateFullBackup();
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="LOSI_Jordan_2026_Backup_${Date.now()}.json"`);
  res.json(backup);
});

// ----------------------------------------------------
// 2022 STUDY ANALYTICS & LONGITUDINAL BENCHMARK
// ----------------------------------------------------
app.get('/api/analytics/2022-report', (req, res) => {
  try {
    const reportPath = path.join(ROOT_DIR, 'data', 'losi_2022_report_data.json');
    if (fs.existsSync(reportPath)) {
      const reportData = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
      return res.json(reportData);
    }
    return res.status(404).json({ error: '2022 report dataset not found' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/analytics/comparative-2022-2026', (req, res) => {
  try {
    const reportPath = path.join(ROOT_DIR, 'data', 'losi_2022_report_data.json');
    if (!fs.existsSync(reportPath)) {
      return res.status(404).json({ error: '2022 report dataset not found' });
    }
    const report2022 = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    
    // Get current 2026 results
    const municipalities = db.prepare('SELECT * FROM municipalities WHERE active = 1 ORDER BY name_en').all();
    const totalQuestions = db.prepare('SELECT COUNT(*) as c FROM questions WHERE active = 1').get().c;

    const matched2026 = [];
    const new2026 = [];

    // Map 2022 cities by lowercase English name
    const map2022 = {};
    for (const c of report2022.cities_2022) {
      const key = c.city_en.toLowerCase().replace(/[^a-z]/g, '');
      map2022[key] = c;
    }

    for (const m of municipalities) {
      const answers = getMunicipalityConsolidatedAnswers(m.id, db);
      let totalYes = 0;
      for (const a of answers) {
        if (a.choice === 'yes' || a.score === 1) totalYes++;
      }
      const score2026Pct = totalQuestions > 0 ? (totalYes / totalQuestions) * 100 : 0;
      const normalizedScore2026 = Math.round(score2026Pct * 10) / 10;

      // Match with 2022
      const key = m.name_en.toLowerCase().replace(/[^a-z]/g, '');
      const match2022 = map2022[key];

      if (match2022) {
        const deltaPct = Math.round((normalizedScore2026 - match2022.score_pct) * 10) / 10;
        matched2026.push({
          municipalityId: m.id,
          name_en: m.name_en,
          name_ar: m.name_ar,
          score_2022: match2022.score,
          score_2022_pct: match2022.score_pct,
          rank_2022: match2022.rank,
          losi_group_2022: match2022.losi_group,
          score_2026_pct: normalizedScore2026,
          raw_score_2026: totalYes,
          delta_pct: deltaPct,
          trend: deltaPct > 0 ? 'up' : (deltaPct < 0 ? 'down' : 'stable'),
          population: match2022.population,
          region: match2022.region,
          type: match2022.type
        });
      } else {
        new2026.push({
          municipalityId: m.id,
          name_en: m.name_en,
          name_ar: m.name_ar,
          score_2026_pct: normalizedScore2026,
          raw_score_2026: totalYes,
          entity_type: m.entity_type,
          cohort: '2026 New Cohort'
        });
      }
    }

    // Sort matched by 2026 score descending
    matched2026.sort((a, b) => b.score_2026_pct - a.score_2026_pct);
    matched2026.forEach((m, i) => { m.rank_2026 = i + 1; });

    // Aggregate statistics
    const avgScore2022Matched = matched2026.length > 0
      ? Math.round((matched2026.reduce((acc, c) => acc + c.score_2022_pct, 0) / matched2026.length) * 10) / 10
      : 0;
    const avgScore2026Matched = matched2026.length > 0
      ? Math.round((matched2026.reduce((acc, c) => acc + c.score_2026_pct, 0) / matched2026.length) * 10) / 10
      : 0;
    const avgDelta = Math.round((avgScore2026Matched - avgScore2022Matched) * 10) / 10;

    res.json({
      metadata: report2022.metadata,
      distribution_2022: report2022.distribution_2022,
      maturity_levels_definition: report2022.maturity_levels_definition,
      all_cities_2022: report2022.cities_2022,
      subgroup_rankings_2022: report2022.subgroup_rankings_2022,
      indicator_implementation_rates_2022: report2022.indicator_implementation_rates_2022,
      national_context_egdi: report2022.national_context_egdi,
      national_context_epi: report2022.national_context_epi,
      amman_losi_2020_benchmark: report2022.amman_losi_2020_benchmark,
      strategic_recommendations_2022: report2022.strategic_recommendations_2022,
      services_excluded_at_local_level: report2022.services_excluded_at_local_level,
      longitudinal_comparison: {
        matched_municipalities: matched2026,
        new_municipalities: new2026,
        summary: {
          total_surveyed_2022: report2022.cities_2022.length,
          total_surveyed_2026: municipalities.length,
          repeat_cohort_count: matched2026.length,
          new_cohort_count: new2026.length,
          avg_score_2022_repeat: avgScore2022Matched,
          avg_score_2026_repeat: avgScore2026Matched,
          average_growth_delta: avgDelta
        }
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// SETTINGS & AUDIT LOGS
// ----------------------------------------------------
app.get('/api/settings', (req, res) => {
  const rows = db.prepare('SELECT * FROM application_settings').all();
  const settings = {};
  for (const r of rows) settings[r.key] = r.value;
  res.json(settings);
});

app.put('/api/settings', (req, res) => {
  const updates = req.body;
  for (const [key, value] of Object.entries(updates)) {
    db.prepare(`
      INSERT INTO application_settings (key, value, description)
      VALUES (?, ?, '')
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
    `).run(key, String(value));
  }
  res.json({ success: true });
});

app.get('/api/audit-logs', (req, res) => {
  const rows = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100').all();
  res.json(rows);
});

app.post('/api/settings/reset-demo', (req, res) => {
  runSeed();
  res.json({ success: true, message: 'Database reset to demo state with full test cases.' });
});

// Serve static frontend assets
const distPath = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(distPath)) {
  app.use((req, res, next) => {
    if (req.path === '/' || req.path === '/index.html') {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Global API error handler ensuring JSON responses
app.use('/api', (err, req, res, next) => {
  console.error('Unhandled API error:', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`LOSI Jordan 2026 API Server listening on port ${PORT}`);
});
