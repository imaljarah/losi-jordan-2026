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
  UserPlus,
  Trash2,
  Copy,
  Check,
  ExternalLink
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
  const [evaluatorToDelete, setEvaluatorToDelete] = useState<Evaluator | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [invitedModalData, setInvitedModalData] = useState<any | null>(null);
  const [invitingId, setInvitingId] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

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
        window.dispatchEvent(new Event('losi-data-changed'));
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
    setFormError(null);
    setShowAddModal(!showAddModal);
  };

  const handleOpenEdit = (e: Evaluator) => {
    setEditingEvaluator(e);
    setFormError(null);
    setFormName(e.full_name);
    setFormEmail(e.email || '');
    setFormPhone(e.phone || '');
  };

  const handleSaveAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);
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
        setFormName('');
        setFormEmail('');
        setFormPhone('');
        showToast('Assessor registered successfully');
        await fetchEvaluators();
      } else {
        const err = await res.json();
        setFormError(err.error || 'Failed to add evaluator');
      }
    } catch (err: any) {
      console.error(err);
      setFormError(err.message || 'Network error while adding evaluator');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvaluator) return;
    setFormError(null);
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('losi_auth_token');
      const res = await fetch(`/api/evaluators/${editingEvaluator.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          full_name: formName,
          email: formEmail,
          phone: formPhone
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setEditingEvaluator(null);
        showToast(
          formEmail 
            ? `Assessor email resolved & account activated! Default password: Evaluator@2026`
            : `Assessor contact details updated successfully`
        );
        await fetchEvaluators();
      } else {
        setFormError(data.error || 'Failed to update contact info');
      }
    } catch (err: any) {
      console.error(err);
      setFormError(err.message || 'Network error while updating contact info');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendInvite = async (evaluator: Evaluator) => {
    if (!evaluator.email || evaluator.needs_review) {
      alert('Cannot send invitation: Assessor requires a valid email address. Please click "Resolve Email" to update contact details first.');
      return;
    }
    setInvitingId(evaluator.id);
    try {
      const res = await fetch(`/api/evaluators/${evaluator.id}/invite`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        showToast(`Invitation ready for ${evaluator.email}`);
        setInvitedModalData(data.invitation || {
          evaluatorId: evaluator.id,
          fullName: evaluator.full_name,
          email: evaluator.email,
          phone: evaluator.phone,
          portalUrl: window.location.origin,
          defaultPassword: 'Evaluator@2026'
        });
        await fetchEvaluators();
      } else {
        alert(data.error || 'Failed to send invitation');
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Network error while generating invitation');
    } finally {
      setInvitingId(null);
    }
  };

  const handleResetAccess = (evaluator: Evaluator) => {
    handleSendInvite(evaluator);
  };

  const handleDeleteConfirm = async () => {
    if (!evaluatorToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/evaluators/${evaluatorToDelete.id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        showToast(`Evaluator ${evaluatorToDelete.full_name} deleted successfully`);
        setEvaluatorToDelete(null);
        await fetchEvaluators();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to delete evaluator');
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Network error while deleting evaluator');
    } finally {
      setIsDeleting(false);
    }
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
              Accredited LOSI Evaluators ({evaluators.length} Assessors)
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
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold shadow-md transition-all space-x-1.5 rtl:space-x-reverse cursor-pointer"
        >
          {showAddModal ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAddModal ? 'Close Form' : 'Add Evaluator'}</span>
        </button>
      </div>

      {/* Inline Add Evaluator Panel */}
      {showAddModal && (
        <div className="bg-white rounded-xl border-2 border-blue-500 shadow-xl p-6 relative transition-all">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-navy-900">
                  Register New Accredited Evaluator
                </h2>
                <p className="text-xs text-slate-500">
                  Create assessor profile and optionally issue platform credentials
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { setShowAddModal(false); setFormError(null); }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {formError && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs font-semibold flex items-center space-x-2 rtl:space-x-reverse">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSaveAdd} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Full Name (Arabic / English) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. د. سمير القضاة / Dr. Sameer Al-Qudah"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none text-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="e.g. s.qudah@example.edu.jo"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono text-slate-800"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Valid email auto-provisions login: <span className="font-semibold text-blue-600">Evaluator@2026</span>
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. 00962791234567"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 rtl:space-x-reverse pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => { setShowAddModal(false); setFormError(null); }}
                className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold rounded-lg shadow-sm text-xs space-x-1.5 rtl:space-x-reverse transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Registering...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Create Assessor Profile</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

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
            All Assessors ({evaluators.length})
          </button>
          <button
            onClick={() => setFilterStatus('active')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              filterStatus === 'active' ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Active / Invited ({evaluators.filter(e => !e.needs_review).length})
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
                    {evaluator.avatar ? (
                      <img
                        src={evaluator.avatar}
                        alt={evaluator.full_name}
                        className="w-10 h-10 rounded-full object-cover ring-1 ring-slate-200"
                      />
                    ) : (
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs ${
                        evaluator.needs_review ? 'bg-amber-100 text-amber-700' : 'bg-navy-900 text-white'
                      }`}>
                        {evaluator.full_name.charAt(0)}
                      </div>
                    )}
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
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <button
                    onClick={() => handleOpenEdit(evaluator)}
                    className="font-bold text-slate-600 hover:text-navy-900 inline-flex items-center space-x-1 rtl:space-x-reverse cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEvaluatorToDelete(evaluator)}
                    className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Delete Evaluator"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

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
                        disabled={invitingId === evaluator.id}
                        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-blue-400 text-white rounded font-bold text-[11px] inline-flex items-center space-x-1 rtl:space-x-reverse cursor-pointer shadow-sm transition-all"
                        title="Send Account Invite & Credentials"
                      >
                        {invitingId === evaluator.id ? (
                          <>
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            <span>Inviting...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3 h-3" />
                            <span>Invite</span>
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleResetAccess(evaluator)}
                        className="p-1 text-slate-500 hover:text-navy-900 rounded hover:bg-slate-100 cursor-pointer"
                        title="View Login Credentials"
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
              {formError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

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
                  Entering a valid email automatically activates account credentials (Password: Evaluator@2026).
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

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    const toDelete = editingEvaluator;
                    setEditingEvaluator(null);
                    setEvaluatorToDelete(toDelete);
                  }}
                  className="px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg font-bold inline-flex items-center space-x-1 rtl:space-x-reverse cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Evaluator</span>
                </button>

                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <button
                    type="button"
                    onClick={() => setEditingEvaluator(null)}
                    disabled={isSubmitting}
                    className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>Save Contact Info</span>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Evaluator Confirmation Modal */}
      {evaluatorToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 relative border border-slate-200 animate-fadeIn">
            <button
              onClick={() => setEvaluatorToDelete(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 rtl:space-x-reverse mb-4">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-navy-900">
                  Delete Evaluator Profile
                </h3>
                <p className="text-xs text-slate-500">
                  Permanent removal from accredited assessor directory
                </p>
              </div>
            </div>

            <div className="p-3 bg-rose-50 border border-rose-100 rounded-lg text-xs text-rose-800 space-y-1.5 mb-4">
              <div className="font-bold text-sm">
                Are you sure you want to delete {evaluatorToDelete.full_name}?
              </div>
              <p className="text-[11px] leading-relaxed text-rose-700">
                This will permanently delete this assessor's profile, revoke any system credentials, and remove their municipal assignments.
              </p>
              {evaluatorToDelete.email && (
                <div className="text-[11px] font-mono bg-white/70 px-2 py-1 rounded border border-rose-200 text-rose-900">
                  Account: {evaluatorToDelete.email}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end space-x-2 rtl:space-x-reverse pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setEvaluatorToDelete(null)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteConfirm}
                className="inline-flex items-center px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-400 text-white text-xs font-bold rounded-lg shadow-sm space-x-1.5 rtl:space-x-reverse transition-all cursor-pointer"
              >
                {isDeleting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Delete Evaluator</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assessor Invitation & Credentials Modal */}
      {invitedModalData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 animate-fadeIn">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 p-5 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3 rtl:space-x-reverse">
                <div className="p-2.5 rounded-xl bg-blue-600/30 border border-blue-400/40 text-blue-300">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold tracking-tight">
                    Assessor Invitation & Credentials
                  </h3>
                  <p className="text-xs text-slate-300">
                    دعوة وبيانات دخول المقيم المعتمد
                  </p>
                </div>
              </div>

              <button
                onClick={() => setInvitedModalData(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs">

              {/* Status Alert */}
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center space-x-2.5 rtl:space-x-reverse text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span className="font-semibold">
                  Account is active and ready for login on the official LOSI portal.
                </span>
              </div>

              {/* Key Credentials Table */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 font-medium">
                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-semibold">Assessor Name:</span>
                  <span className="font-bold text-slate-900 text-sm font-arabic">{invitedModalData.fullName}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-semibold">Login Email:</span>
                  <span className="font-mono font-bold text-blue-700">{invitedModalData.email}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-semibold">Assigned Municipality:</span>
                  <span className="font-bold text-emerald-700">
                    {invitedModalData.assignedMunicipalityAr || invitedModalData.assignedMunicipalityEn || 'Available for Assignment'}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-semibold">Initial Password:</span>
                  <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-300">
                    {invitedModalData.defaultPassword || 'Evaluator@2026'}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-500 font-semibold">Portal URL:</span>
                  <a
                    href={invitedModalData.portalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono font-bold text-blue-600 hover:underline flex items-center space-x-1"
                  >
                    <span>{invitedModalData.portalUrl}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Formatted Message Preview */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Invitation Text / نص الرسالة والدعوة:
                </label>
                <textarea
                  readOnly
                  rows={4}
                  value={`السيد/ة ${invitedModalData.fullName} المحترم،\nيسرنا دعوتكم للبدء بتقييم مؤشر الخدمات الإلكترونية المحلية للأردن 2026 (LOSI Jordan 2026).\n\nرابط المنصة: ${invitedModalData.portalUrl}\nالبريد الإلكتروني: ${invitedModalData.email}\nكلمة المرور: ${invitedModalData.defaultPassword || 'Evaluator@2026'}\n${invitedModalData.assignedMunicipalityAr ? `البلدية المكلف بها: ${invitedModalData.assignedMunicipalityAr}` : ''}\n\nيرجى الدخول والبدء بتعبئة المؤشرات.`}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-700 font-arabic leading-relaxed resize-none focus:outline-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const text = `السيد/ة ${invitedModalData.fullName} المحترم،\nيسرنا دعوتكم للبدء بتقييم مؤشر الخدمات الإلكترونية المحلية للأردن 2026 (LOSI Jordan 2026).\n\nرابط المنصة: ${invitedModalData.portalUrl}\nالبريد الإلكتروني: ${invitedModalData.email}\nكلمة المرور: ${invitedModalData.defaultPassword || 'Evaluator@2026'}\n${invitedModalData.assignedMunicipalityAr ? `البلدية المكلف بها: ${invitedModalData.assignedMunicipalityAr}` : ''}\n\nيرجى الدخول والبدء بتعبئة المؤشرات.`;
                    navigator.clipboard.writeText(text);
                    setCopiedInvite(true);
                    setTimeout(() => setCopiedInvite(false), 2500);
                  }}
                  className="w-full sm:flex-1 py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold flex items-center justify-center space-x-1.5 rtl:space-x-reverse transition-colors cursor-pointer"
                >
                  {copiedInvite ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span className="text-emerald-700 font-bold">Copied! تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-slate-600" />
                      <span>Copy Details (نسخ الدعوة)</span>
                    </>
                  )}
                </button>

                <a
                  href={`mailto:${invitedModalData.email}?subject=${encodeURIComponent('[LOSI Jordan 2026] Assessor Portal Invitation & Credentials')}&body=${encodeURIComponent(`Dear ${invitedModalData.fullName},\n\nYou have been registered as an accredited assessor on the LOSI Jordan 2026 Platform.\n\nPortal URL: ${invitedModalData.portalUrl}\nLogin Email: ${invitedModalData.email}\nPassword: ${invitedModalData.defaultPassword || 'Evaluator@2026'}\n${invitedModalData.assignedMunicipalityEn ? `Assigned Municipality: ${invitedModalData.assignedMunicipalityEn}\n` : ''}\nBest regards,\nLOSI Jordan 2026 National Steering Committee`)}`}
                  className="w-full sm:flex-1 py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold flex items-center justify-center space-x-1.5 rtl:space-x-reverse transition-colors shadow-sm cursor-pointer"
                >
                  <Mail className="w-4 h-4" />
                  <span>Send via Email App</span>
                </a>
              </div>

            </div>

            <div className="bg-slate-50 px-6 py-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setInvitedModalData(null)}
                className="px-4 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
