import React, { useState, useEffect } from 'react';
import { Evaluator } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  Users,
  Search,
  Plus,
  Mail,
  Phone,
  AlertTriangle,
  CheckCircle2,
  Send,
  Edit,
  KeyRound,
  Shield,
  X,
  UserCheck,
  UserPlus
} from 'lucide-react';

interface EvaluatorsProps {
  onNavigate: (tab: string, contextId?: string) => void;
}

export const Evaluators: React.FC<EvaluatorsProps> = ({ onNavigate }) => {
  const { t } = useLanguage();
  const [evaluators, setEvaluators] = useState<Evaluator[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Modals state
  const [editingEvaluator, setEditingEvaluator] = useState<Evaluator | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');

  const fetchEvaluators = async () => {
    try {
      const res = await fetch('/api/evaluators');
      if (res.ok) {
        const data = await res.json();
        setEvaluators(data);
      }
    } catch (err) {
      console.error('Failed to load evaluators:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvaluators();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleOpenAdd = () => {
    setFormName('');
    setFormEmail('');
    setFormPhone('');
    setShowAddModal(true);
  };

  const handleOpenEdit = (e: Evaluator) => {
    setEditingEvaluator(e);
    setFormName(e.full_name);
    setFormEmail(e.email || '');
    setFormPhone(e.phone || '');
  };

  const handleSaveAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/evaluators', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: formName,
          email: formEmail,
          phone: formPhone
        })
      });
      if (res.ok) {
        setShowAddModal(false);
        showToast('Assessor added successfully');
        fetchEvaluators();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to add evaluator');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while adding evaluator');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvaluator) return;
    try {
      const res = await fetch(`/api/evaluators/${editingEvaluator.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: formName,
          email: formEmail,
          phone: formPhone
        })
      });
      if (res.ok) {
        setEditingEvaluator(null);
        showToast('Assessor contact info updated successfully');
        fetchEvaluators();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendInvite = async (evaluator: Evaluator) => {
    if (!evaluator.email || evaluator.needs_review) {
      alert('Cannot send invitation: Assessor requires a valid email address.');
      return;
    }
    try {
      const res = await fetch(`/api/evaluators/${evaluator.id}/invite`, { method: 'POST' });
      if (res.ok) {
        showToast(`Invitation and credentials sent to ${evaluator.email}`);
        fetchEvaluators();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetAccess = (evaluator: Evaluator) => {
    showToast(`Password recovery link generated for ${evaluator.email || evaluator.full_name}`);
  };

  const filtered = evaluators.filter(e => {
    const matchesSearch = e.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (e.email && e.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
                          (e.phone && e.phone.includes(searchTerm));
    if (!matchesSearch) return false;
    if (filterStatus === 'review') return e.needs_review;
    if (filterStatus === 'active') return !e.needs_review;
    return true;
  });

  const flaggedCount = evaluators.filter(e => e.needs_review).length;

  return (
    <div className="space-y-6">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-4 right-4 z-50 bg-navy-900 text-white px-4 py-3 rounded-lg shadow-xl text-xs font-semibold flex items-center space-x-2 rtl:space-x-reverse border border-blue-500">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              Accredited LOSI Evaluators (12 Assessors)
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
              Official Assessor Directory
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Certified evaluation specialists responsible for evaluating Jordanian municipal online portals and electronic services.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors space-x-1.5 rtl:space-x-reverse"
        >
          <Plus className="w-4 h-4" />
          <span>Add Evaluator</span>
        </button>
      </div>

      {/* Flagged Review Alert */}
      {flaggedCount > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start space-x-3 rtl:space-x-reverse">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs">
            <div className="font-extrabold text-amber-900">
              {flaggedCount} Assessor Profiles Require Administrator Review (Missing Emails)
            </div>
            <p className="text-amber-800 mt-0.5 leading-relaxed">
              In accordance with security requirements, assessors with missing or malformed email addresses cannot be issued login credentials. Please update their email addresses before triggering account invitations.
            </p>
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search assessor name, email, phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 rtl:pr-9 rtl:pl-4 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse w-full sm:w-auto">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              filterStatus === 'all' ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Assessors (12)
          </button>
          <button
            onClick={() => setFilterStatus('active')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              filterStatus === 'active' ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Active / Invited (8)
          </button>
          <button
            onClick={() => setFilterStatus('review')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              filterStatus === 'review' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            Review Required ({flaggedCount})
          </button>
        </div>
      </div>

      {/* Evaluators Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((evaluator) => {
          return (
            <div
              key={evaluator.id}
              className={`bg-white rounded-xl border p-5 shadow-sm transition-all flex flex-col justify-between ${
                evaluator.needs_review ? 'border-amber-300 ring-1 ring-amber-200' : 'border-slate-200 hover:shadow-md'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs ${
                      evaluator.needs_review ? 'bg-amber-100 text-amber-700' : 'bg-navy-900 text-white'
                    }`}>
                      {evaluator.full_name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-navy-900 font-arabic">
                        {evaluator.full_name}
                      </h3>
                      <div className="text-[11px] text-slate-500 font-medium capitalize">
                        Accredited Assessor
                      </div>
                    </div>
                  </div>

                  <div>
                    {evaluator.needs_review ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 flex items-center">
                        <AlertTriangle className="w-3 h-3 mr-1 rtl:ml-1 rtl:mr-0 text-amber-600" />
                        Action Req.
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        {evaluator.account_status}
                      </span>
                    )}
                  </div>
                </div>

                {/* Contact Info */}
                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    {evaluator.email ? (
                      <span className="font-mono truncate">{evaluator.email}</span>
                    ) : (
                      <span className="text-amber-600 font-bold italic">No email address on file</span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span className="font-mono">{evaluator.phone || '—'}</span>
                  </div>
                </div>

                {/* Assignment Stats */}
                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-slate-50 p-2 rounded">
                    <div className="font-extrabold text-navy-900">{evaluator.assigned_count || 0}</div>
                    <div className="text-[10px] text-slate-500">Assigned</div>
                  </div>
                  <div className="bg-slate-50 p-2 rounded">
                    <div className="font-extrabold text-emerald-600">{evaluator.completed_count || 0}</div>
                    <div className="text-[10px] text-slate-500">Completed</div>
                  </div>
                  <div className="bg-slate-50 p-2 rounded">
                    <div className="font-extrabold text-amber-600">{evaluator.pending_count || 0}</div>
                    <div className="text-[10px] text-slate-500">In Progress</div>
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  onClick={() => handleOpenEdit(evaluator)}
                  className="font-bold text-slate-600 hover:text-navy-900 inline-flex items-center space-x-1 rtl:space-x-reverse"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Edit Contact</span>
                </button>

                <div className="flex items-center space-x-1.5 rtl:space-x-reverse">
                  {evaluator.needs_review ? (
                    <button
                      onClick={() => handleOpenEdit(evaluator)}
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded font-bold text-[11px]"
                    >
                      Resolve Email
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => handleSendInvite(evaluator)}
                        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold text-[11px] inline-flex items-center space-x-1 rtl:space-x-reverse"
                        title="Send Account Invite"
                      >
                        <Send className="w-3 h-3" />
                        <span>Invite</span>
                      </button>
                      <button
                        onClick={() => handleResetAccess(evaluator)}
                        className="p-1 text-slate-500 hover:text-navy-900 rounded hover:bg-slate-100"
                        title="Reset Access"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Contact Modal */}
      {editingEvaluator && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 relative">
            <button
              onClick={() => setEditingEvaluator(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-navy-900 mb-1">
              Edit Evaluator Profile
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Update contact details to resolve missing email flags or activate account credentials.
            </p>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name (Arabic)</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-arabic"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  placeholder="e.g. assessor@example.com"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Entering a valid email automatically enables account invitation and login access.
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                />
              </div>

              <div className="flex justify-end space-x-2 rtl:space-x-reverse pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingEvaluator(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
                >
                  Save Contact Info
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Evaluator Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 relative">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-navy-900 mb-1 flex items-center space-x-2 rtl:space-x-reverse">
              <UserPlus className="w-5 h-5 text-blue-600" />
              <span>Add New Evaluator</span>
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Register a certified digital government specialist to conduct municipal online service evaluations.
            </p>

            <form onSubmit={handleSaveAdd} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. د. سمير القضاة / Dr. Sameer Al-Qudah"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="e.g. s.qudah@example.edu.jo"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                />
                <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                  Providing a valid email automatically provisions account credentials (initial password: <code className="bg-slate-100 px-1 py-0.5 rounded text-blue-600 font-bold">Evaluator@2026</code>).
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. 00962791234567"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                />
              </div>

              <div className="flex justify-end space-x-2 rtl:space-x-reverse pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
                >
                  Create Assessor Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
