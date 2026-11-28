import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  Settings as SettingsIcon,
  Shield,
  Lock,
  RotateCcw,
  History,
  CheckCircle2,
  AlertTriangle,
  Save,
  Layers,
  Database,
  KeyRound
} from 'lucide-react';
import { ChangePasswordModal } from '../components/ChangePasswordModal';

export const Settings: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();

  const [settings, setSettings] = useState<any>({});
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const fetchData = async () => {
    try {
      const [setRes, logRes] = await Promise.all([
        fetch('/api/settings').then(r => r.json()),
        fetch('/api/audit-logs').then(r => r.json())
      ]);
      setSettings(setRes);
      setAuditLogs(logRes);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetDemo = async () => {
    if (!confirm('Are you sure you want to reset the database to the official demo baseline? All 100 questions, 15 municipalities, and 12 evaluators will be restored.')) return;
    try {
      const res = await fetch('/api/settings/reset-demo', { method: 'POST' });
      if (res.ok) {
        setResetSuccess(true);
        fetchData();
        setTimeout(() => setResetSuccess(false), 4000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              Platform Configuration & Governance
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
              Admin Control
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage assessment cycle parameters, questionnaire version freezing, scoring rules, and system audit trail.
          </p>
        </div>

        {saveSuccess && (
          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center space-x-1 rtl:space-x-reverse">
            <CheckCircle2 className="w-4 h-4" />
            <span>Settings Saved</span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Columns: Settings Form & Cycle Freeze */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Active Cycle & Questionnaire Freeze */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-extrabold text-navy-900">
                  Assessment Cycle & Questionnaire Version
                </h2>
                <p className="text-xs text-slate-500">Cycle: LOSI Jordan 2026 (Active)</p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200 flex items-center space-x-1 rtl:space-x-reverse">
                <Lock className="w-3.5 h-3.5 text-blue-600" />
                <span>Version v1.0.0 (Frozen)</span>
              </span>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed space-y-2">
              <p>
                <strong>Questionnaire Freeze Policy:</strong> The 100 LOSI indicators and scoring rules for Cycle 2026 are locked as an immutable snapshot. Any administrative edits to master question texts do not alter historical evaluations.
              </p>
              <p>
                To introduce new indicators or modify category weights for upcoming years, create a revised questionnaire version for Cycle 2027+.
              </p>
            </div>
          </div>

          {/* Scoring Rules Form */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-sm font-extrabold text-navy-900 pb-3 border-b border-slate-100">
              Scoring Engine Rules & Verification Settings
            </h2>

            <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Scoring Aggregation Engine</label>
                <input
                  type="text"
                  disabled
                  value="Binary Unweighted (Yes = 1, No = 0, Max = 100)"
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded-lg text-slate-600 font-mono"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Pure binary aggregation as specified in the original LOSI Jordan 2026 Excel instrument.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Allow "Not Applicable" (N/A) Responses</label>
                  <select
                    value={settings.allow_not_applicable || 'false'}
                    onChange={(e) => setSettings({ ...settings, allow_not_applicable: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="false">Disabled (Strict Binary 100 Denominator)</option>
                    <option value="true">Enabled (Adjust Denominators)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Require Evidence URL for "Yes"</label>
                  <select
                    value={settings.require_evidence_url_for_yes || 'true'}
                    onChange={(e) => setSettings({ ...settings, require_evidence_url_for_yes: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="true">Required / Warn on Missing</option>
                    <option value="false">Optional</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Client Autosave Interval (Seconds)</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={settings.autosave_interval_seconds || '3'}
                  onChange={(e) => setSettings({ ...settings, autosave_interval_seconds: e.target.value })}
                  className="w-full sm:w-48 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-sm flex items-center space-x-1.5 rtl:space-x-reverse"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Configuration</span>
                </button>
              </div>
            </form>
          </div>

        </div>

        {/* Right Column: Security, Demo Reseed & System Info */}
        <div className="space-y-6">
          
          {/* Security & Password */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <h2 className="text-sm font-extrabold text-navy-900 flex items-center space-x-1.5 rtl:space-x-reverse">
              <KeyRound className="w-4 h-4 text-blue-600" />
              <span>Admin Security & Password</span>
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Update your administrator login password and maintain strict account security.
            </p>
            <button
              type="button"
              onClick={() => setShowPasswordModal(true)}
              className="w-full py-2.5 px-4 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg font-bold text-xs flex items-center justify-center space-x-2 rtl:space-x-reverse transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-blue-600" />
              <span>Change Password</span>
            </button>
          </div>

          {/* Database Reset & Test Data */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <h2 className="text-sm font-extrabold text-navy-900 flex items-center space-x-1.5 rtl:space-x-reverse">
              <Database className="w-4 h-4 text-blue-600" />
              <span>Data Reset & Seeding</span>
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Restore the original 100 questions, 15 municipalities, and 12 evaluators, and reload the multi-evaluator conflict demo test cases.
            </p>

            {resetSuccess && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
                Database successfully restored to baseline demo state!
              </div>
            )}

            <button
              onClick={handleResetDemo}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-navy-900 border border-slate-300 rounded-lg font-bold text-xs flex items-center justify-center space-x-2 rtl:space-x-reverse transition-colors"
            >
              <RotateCcw className="w-4 h-4 text-slate-600" />
              <span>Reload Demo & Baseline Registry</span>
            </button>
          </div>

          {/* Database & Environment Info */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3 text-xs">
            <h2 className="text-sm font-extrabold text-navy-900">
              Technical Architecture
            </h2>
            <div className="space-y-2 text-slate-600">
              <div className="flex justify-between">
                <span>Database:</span>
                <span className="font-mono font-bold text-navy-900">SQLite (WAL Persistent)</span>
              </div>
              <div className="flex justify-between">
                <span>PostgreSQL / Supabase:</span>
                <span className="font-mono font-bold text-emerald-600">Schema Ready (RLS)</span>
              </div>
              <div className="flex justify-between">
                <span>Frontend:</span>
                <span className="font-mono font-bold text-navy-900">React 19 + TypeScript</span>
              </div>
              <div className="flex justify-between">
                <span>Styling:</span>
                <span className="font-mono font-bold text-navy-900">Tailwind CSS (RTL/LTR)</span>
              </div>
              <div className="flex justify-between">
                <span>Excel Engine:</span>
                <span className="font-mono font-bold text-navy-900">SheetJS (xlsx)</span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Audit Logs Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-4">
        <div>
          <h2 className="text-sm font-extrabold text-navy-900 flex items-center space-x-2 rtl:space-x-reverse">
            <History className="w-4 h-4 text-blue-600" />
            <span>Complete Administrative Audit Log</span>
          </h2>
          <p className="text-xs text-slate-500">
            Immutable tracking of assessor logins, evaluation submissions, answer modifications, and administrative consensus overrides.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">User</th>
                <th className="px-3 py-3">Action</th>
                <th className="px-3 py-3">Entity Type</th>
                <th className="px-4 py-3">Entity ID</th>
                <th className="px-3 py-3">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-bold text-navy-900 font-arabic">
                    {log.performed_by_name || 'System'}
                  </td>
                  <td className="px-3 py-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800 border">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-600">
                    {log.entity_type}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                    {log.entity_id}
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-400">
                    {log.ip_address}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />
    </div>
  );
};
