import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Shield, CheckCircle2, UserCheck, Building2, HelpCircle, Lock } from 'lucide-react';

export const RaciMatrix: React.FC = () => {
  const { t } = useLanguage();

  const raciData = [
    {
      category: '1. Cycle & Governance',
      task: 'Assessment Cycle Configuration & Freeze Snapshot',
      desc: 'Defining cycle parameters (LOSI 2026), freezing questionnaire version v1.0.0 snapshots',
      admin: 'Accountable & Responsible (A/R)',
      evaluator: 'Informed (I)',
      municipality: 'Informed (I)',
      adminRole: 'A/R',
      evalRole: 'I',
      muniRole: 'I'
    },
    {
      category: '2. Questionnaire Control',
      task: 'Question Management & Scoring Guide Definitions',
      desc: 'Adding, editing, or modifying 100 LOSI indicators, categories, and official scoring instructions',
      admin: 'Accountable & Responsible (A/R)',
      evaluator: 'Informed (I) — Strictly Read-Only (Cannot add/edit)',
      municipality: 'Informed (I)',
      adminRole: 'A/R',
      evalRole: 'I (No Edit)',
      muniRole: 'I'
    },
    {
      category: '3. Municipal Registry',
      task: 'Municipalities Registry & Official Web Addresses',
      desc: 'Adding, modifying municipal URLs, tracking 2022 baseline vs. 2026 new entities',
      admin: 'Accountable & Responsible (A/R)',
      evaluator: 'Informed (I) — Accesses official links of assigned entities',
      municipality: 'Consulted (C) — Official web portal source',
      adminRole: 'A/R',
      evalRole: 'I',
      muniRole: 'C'
    },
    {
      category: '4. Evaluator Accounts',
      task: 'Assessor Management & Contact Validation',
      desc: 'Resolving flagged missing email addresses, issuing account invitations, resetting access',
      admin: 'Accountable & Responsible (A/R)',
      evaluator: 'Consulted (C) — Provides verified contact information',
      municipality: 'Not Involved (—)',
      adminRole: 'A/R',
      evalRole: 'C',
      muniRole: '—'
    },
    {
      category: '5. Workload Allocation',
      task: 'Municipality-Evaluator Workload Assignments',
      desc: 'Assigning one or multiple independent evaluators to assess each municipality',
      admin: 'Accountable & Responsible (A/R)',
      evaluator: 'Informed (I) — Sees only authorized assigned municipalities',
      municipality: 'Not Involved (—)',
      adminRole: 'A/R',
      evalRole: 'I',
      muniRole: '—'
    },
    {
      category: '6. Assessment Execution',
      task: 'Questionnaire Evaluation & Evidence Submission',
      desc: 'Reviewing municipal website, scoring binary indicators (Yes/No), attaching evidence URLs and notes',
      admin: 'Accountable (A) — Audits submitted evidence & compliance',
      evaluator: 'Responsible (R) — Evaluates assigned municipalities independently',
      municipality: 'Consulted (C) — Target of assessment',
      adminRole: 'A',
      evalRole: 'R',
      muniRole: 'C'
    },
    {
      category: '7. Submission & Locking',
      task: 'Assessment Final Submission & Immutability Lock',
      desc: 'Pre-submission validation (zero unanswered), locking assessment to read-only upon submission',
      admin: 'Accountable (A) — Receives locked submission for review',
      evaluator: 'Responsible (R) — Verifies completion and submits evaluation',
      municipality: 'Not Involved (—)',
      adminRole: 'A',
      evalRole: 'R',
      muniRole: '—'
    },
    {
      category: '8. Reconciliation',
      task: 'Multi-Evaluator Consensus & Conflict Resolution',
      desc: 'Comparing side-by-side assessor submissions, resolving conflicting answers with mandatory explanation',
      admin: 'Accountable & Responsible (A/R) — Sole authority to resolve conflicts',
      evaluator: 'Consulted (C) — Submission is audited; cannot alter answers',
      municipality: 'Not Involved (—)',
      adminRole: 'A/R',
      evalRole: 'C',
      muniRole: '—'
    },
    {
      category: '9. Quality Assurance',
      task: 'Reopening Evaluations for Revisions',
      desc: 'Returning an assessment to an evaluator with mandatory revision notes to correct discrepancies',
      admin: 'Accountable & Responsible (A/R) — Sole authority to reopen',
      evaluator: 'Responsible (R) — Re-evaluates flagged indicators when unlocked',
      municipality: 'Not Involved (—)',
      adminRole: 'A/R',
      evalRole: 'R',
      muniRole: '—'
    },
    {
      category: '10. National Reporting',
      task: 'Official Results, Rankings & Dataset Exports',
      desc: 'Generating national league rankings, domain scores, 5 Excel formats, and PDF municipal reports',
      admin: 'Accountable & Responsible (A/R) — Full access to all 15 entities',
      evaluator: 'Informed (I) — Previews results of own assigned entities only',
      municipality: 'Informed (I) — Receives final municipal assessment report',
      adminRole: 'A/R',
      evalRole: 'I (Own Only)',
      muniRole: 'I'
    }
  ];

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
          <div className="p-2 rounded-lg bg-navy-900 text-white">
            <Shield className="w-5 h-5 text-teal-400" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              Platform Permissions & RACI Governance Matrix
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Official governance framework defining roles, accountabilities, and operational boundaries across the LOSI Jordan 2026 assessment lifecycle.
            </p>
          </div>
        </div>
      </div>

      {/* RACI Definition Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
          <span className="font-extrabold text-blue-900 text-sm">R — Responsible</span>
          <p className="text-blue-800 mt-1">The role that performs the activity and completes the assessment deliverables.</p>
        </div>
        <div className="p-4 rounded-xl bg-purple-50 border border-purple-200">
          <span className="font-extrabold text-purple-900 text-sm">A — Accountable</span>
          <p className="text-purple-800 mt-1">The sole decision-maker with ultimate ownership, veto, and approval authority.</p>
        </div>
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
          <span className="font-extrabold text-amber-900 text-sm">C — Consulted</span>
          <p className="text-amber-800 mt-1">Role providing vital subject-matter input, digital evidence, or review responses.</p>
        </div>
        <div className="p-4 rounded-xl bg-slate-100 border border-slate-300">
          <span className="font-extrabold text-slate-900 text-sm">I — Informed</span>
          <p className="text-slate-700 mt-1">Role kept updated with authorized progress, guidelines, or finalized results.</p>
        </div>
      </div>

      {/* RACI Matrix Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5 w-44">Lifecycle Stage</th>
                <th className="px-4 py-3.5">Activity & Governance Scope</th>
                <th className="px-3 py-3.5 w-48 text-center bg-blue-50/50">Lead Administrator</th>
                <th className="px-3 py-3.5 w-48 text-center bg-emerald-50/50">Accredited Evaluator</th>
                <th className="px-3 py-3.5 w-36 text-center">Municipality Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {raciData.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-4 py-4 font-bold text-navy-900 text-xs">
                    {row.category}
                  </td>
                  <td className="px-4 py-4">
                    <div className="font-extrabold text-slate-800 text-xs">{row.task}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{row.desc}</div>
                  </td>
                  <td className="px-3 py-4 text-center bg-blue-50/30">
                    <span className="inline-block px-2.5 py-1 rounded-full font-extrabold text-[11px] bg-blue-100 text-blue-900 border border-blue-200">
                      {row.adminRole}
                    </span>
                  </td>
                  <td className="px-3 py-4 text-center bg-emerald-50/30">
                    <span className={`inline-block px-2.5 py-1 rounded-full font-extrabold text-[11px] border ${
                      row.evalRole.includes('No Edit')
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : (row.evalRole === 'R' ? 'bg-emerald-100 text-emerald-900 border-emerald-300' : 'bg-slate-100 text-slate-700 border-slate-200')
                    }`}>
                      {row.evalRole}
                    </span>
                  </td>
                  <td className="px-3 py-4 text-center">
                    <span className="inline-block px-2 py-0.5 rounded font-bold text-[10px] bg-slate-100 text-slate-600">
                      {row.muniRole}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Permissions Breakdown Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Administrator Role Scope */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3 text-xs">
          <div className="flex items-center space-x-2 rtl:space-x-reverse text-navy-900 font-extrabold text-sm pb-2 border-b border-slate-100">
            <Shield className="w-4 h-4 text-blue-600" />
            <span>Lead Administrator (Full Authority)</span>
          </div>
          <ul className="space-y-2 text-slate-700 leading-relaxed list-disc pl-4 rtl:pr-4 rtl:pl-0">
            <li><strong>Full Access</strong>: Has unrestricted visibility across all 15 municipalities and all evaluations.</li>
            <li><strong>Questionnaire Authoring</strong>: Can add, edit, reorder, or update scoring guides for indicators.</li>
            <li><strong>Evaluator Accounts</strong>: Manages evaluator contact details, resolves missing emails, and sends account invitations.</li>
            <li><strong>Workload Matrix</strong>: Assigns one or multiple evaluators per municipality.</li>
            <li><strong>Consensus & Dispute Resolution</strong>: Sole authority to reconcile conflicts and enter approved final answers.</li>
            <li><strong>Quality Reopening</strong>: Can reopen any assessment with a mandatory explanation.</li>
            <li><strong>National Analytics & Full Exports</strong>: Full access to all 5 Excel formats and JSON database backups.</li>
          </ul>
        </div>

        {/* Evaluator Role Scope */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3 text-xs">
          <div className="flex items-center space-x-2 rtl:space-x-reverse text-emerald-900 font-extrabold text-sm pb-2 border-b border-slate-100">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <span>Accredited Evaluator (Strictly Scoped)</span>
          </div>
          <ul className="space-y-2 text-slate-700 leading-relaxed list-disc pl-4 rtl:pr-4 rtl:pl-0">
            <li><strong>Immutable Indicators</strong>: <u>Cannot</u> add, edit, delete, or alter questions or scoring instructions.</li>
            <li><strong>Reference Manual Only</strong>: Evaluator question views are strictly read-only reference guides.</li>
            <li><strong>Scoped Workload</strong>: Sees <u>only</u> assigned municipalities; cannot access unauthorized entities.</li>
            <li><strong>Independent Evaluation</strong>: Evaluates portal services, inputs binary scores (Yes/No), evidence URLs, and comments.</li>
            <li><strong>Autosave & Persistence</strong>: Responses persist automatically and can be resumed at any time.</li>
            <li><strong>Submission Locking</strong>: Once submitted, evaluations are locked to read-only mode unless reopened by admin.</li>
            <li><strong>Scoped Results Preview</strong>: Previews scores, domain breakdowns, and reports <u>only</u> for their own assigned entities.</li>
          </ul>
        </div>

      </div>

    </div>
  );
};
