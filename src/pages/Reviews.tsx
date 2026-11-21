import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  GitMerge,
  Building2,
  Users,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Check,
  X,
  ExternalLink,
  MessageSquare,
  Search,
  Filter,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';

interface ReviewsProps {
  initialMunicipalityId?: string;
  onNavigate: (tab: string, contextId?: string) => void;
}

export const Reviews: React.FC<ReviewsProps> = ({ initialMunicipalityId, onNavigate }) => {
  const { t } = useLanguage();
  const { user } = useAuth();

  const [municipalities, setMunicipalities] = useState<any[]>([]);
  const [selectedMunicipalityId, setSelectedMunicipalityId] = useState<string>(initialMunicipalityId || '');
  const [reviewData, setReviewData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'all' | 'conflicts' | 'consensus' | 'unapproved'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Reopen modal
  const [showReopenModal, setShowReopenModal] = useState<string | null>(null);
  const [reopenReason, setReopenReason] = useState('');

  // Individual override modal
  const [overrideQuestion, setOverrideQuestion] = useState<any | null>(null);
  const [overrideChoice, setOverrideChoice] = useState<'yes' | 'no'>('yes');
  const [overrideExplanation, setOverrideExplanation] = useState('');
  const [overrideEvidenceUrl, setOverrideEvidenceUrl] = useState('');

  const fetchMunicipalities = async () => {
    try {
      const res = await fetch('/api/municipalities');
      if (res.ok) {
        const data = await res.json();
        setMunicipalities(data);
        if (!selectedMunicipalityId && data.length > 0) {
          // Default to As-Salt (mun-01) which has multi-evaluator submissions
          const asSalt = data.find((m: any) => m.id === 'mun-01') || data[0];
          setSelectedMunicipalityId(asSalt.id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchReviewData = async (muniId: string) => {
    if (!muniId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/reviews/municipality/${muniId}`);
      if (res.ok) {
        setReviewData(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMunicipalities();
  }, []);

  useEffect(() => {
    if (selectedMunicipalityId) {
      fetchReviewData(selectedMunicipalityId);
    }
  }, [selectedMunicipalityId]);

  const handleApproveAllConsensus = async () => {
    try {
      const res = await fetch('/api/reviews/approve-all-consensus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          municipality_id: selectedMunicipalityId,
          admin_id: user?.id
        })
      });
      if (res.ok) {
        fetchReviewData(selectedMunicipalityId);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenOverride = (row: any) => {
    setOverrideQuestion(row);
    setOverrideChoice(row.finalAnswer?.approved_choice || (row.evalResponses[0]?.choice || 'yes'));
    setOverrideExplanation(row.finalAnswer?.explanation || '');
    const foundUrl = row.finalAnswer?.evidence_url || row.evalResponses?.find((r: any) => r.evidenceUrl)?.evidenceUrl || '';
    setOverrideEvidenceUrl(foundUrl);
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideQuestion) return;
    if (overrideChoice === 'yes' && !overrideEvidenceUrl.trim()) {
      alert('2026 Reference / Evidence URL is required when approving an indicator as Yes (1).');
      return;
    }
    try {
      const res = await fetch('/api/reviews/approve-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          municipality_id: selectedMunicipalityId,
          question_id: overrideQuestion.questionId,
          approved_choice: overrideChoice,
          evidence_url: overrideEvidenceUrl.trim(),
          explanation: overrideExplanation,
          admin_id: user?.id
        })
      });
      if (res.ok) {
        setOverrideQuestion(null);
        fetchReviewData(selectedMunicipalityId);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleReopenAssessment = async (assessmentId: string) => {
    if (!reopenReason.trim()) {
      alert('Please provide a mandatory reason for reopening the assessment.');
      return;
    }
    try {
      const res = await fetch('/api/reviews/reopen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assessment_id: assessmentId,
          reason: reopenReason,
          admin_id: user?.id
        })
      });
      if (res.ok) {
        setShowReopenModal(null);
        setReopenReason('');
        fetchReviewData(selectedMunicipalityId);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const comparison = reviewData?.comparison || [];
  const assessments = reviewData?.assessments || [];
  const stats = reviewData?.stats || {};

  const filteredComparison = comparison.filter((item: any) => {
    const matchesSearch = item.indicatorCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.questionText.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;
    if (filterType === 'conflicts') return item.isConflict;
    if (filterType === 'consensus') return item.isConsensus;
    if (filterType === 'unapproved') return !item.finalAnswer;
    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              Multi-Evaluator Reconciliation & Review
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
              Audit & Approval Workflow
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Compare side-by-side submissions from independent assessors, resolve conflicting indicators with mandatory administrative explanations, and finalize official scores.
          </p>
        </div>

        {/* Municipality Selector Dropdown */}
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <span className="text-xs font-bold text-slate-600">Municipality:</span>
          <select
            value={selectedMunicipalityId}
            onChange={(e) => setSelectedMunicipalityId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold bg-white text-navy-900 focus:ring-2 focus:ring-blue-500"
          >
            {municipalities.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name_en} ({m.name_ar})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Evaluators Submissions Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {assessments.map((a: any) => (
          <div key={a.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-xs text-navy-900 font-arabic">{a.evaluator_name}</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded capitalize ${
                  a.status === 'submitted' || a.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {a.status}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-mono mt-0.5">{a.evaluator_email}</div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
                <div className="bg-slate-50 p-2 rounded">
                  <div className="font-extrabold text-navy-900">{a.raw_score} / 100</div>
                  <div className="text-[10px] text-slate-500">Raw Score</div>
                </div>
                <div className="bg-slate-50 p-2 rounded">
                  <div className="font-extrabold text-blue-600">{Math.round(a.percentage_score)}%</div>
                  <div className="text-[10px] text-slate-500">LOSI Score</div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-2 border-t border-slate-100 flex justify-end">
              {a.status === 'submitted' && (
                <button
                  onClick={() => setShowReopenModal(a.id)}
                  className="text-xs font-bold text-rose-600 hover:text-rose-800 flex items-center space-x-1 rtl:space-x-reverse"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reopen for Corrections</span>
                </button>
              )}
            </div>
          </div>
        ))}

        {/* Conflict / Consensus Metric Card */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Reconciliation Status</span>
            <div className="mt-2 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Total Evaluators Assigned:</span>
                <span className="font-bold text-navy-900">{stats.totalEvaluators || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Consensus Questions:</span>
                <span className="font-bold text-emerald-600">{stats.consensusCount || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Conflicting Questions:</span>
                <span className="font-bold text-rose-600">{stats.conflictCount || 0}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200 font-extrabold">
                <span className="text-navy-900">Approved Final Answers:</span>
                <span className="font-mono text-blue-700">{stats.approvedCount || 0} / 100</span>
              </div>
            </div>
          </div>

          <div className="mt-3">
            <button
              onClick={handleApproveAllConsensus}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm transition-colors flex items-center justify-center space-x-1 rtl:space-x-reverse"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Approve All Consensus Indicators</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search indicator code or text..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 rtl:pr-9 rtl:pl-4 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              filterType === 'all' ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All (100)
          </button>
          <button
            onClick={() => setFilterType('conflicts')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
              filterType === 'conflicts' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
            }`}
          >
            Conflicts ({stats.conflictCount || 0})
          </button>
          <button
            onClick={() => setFilterType('consensus')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              filterType === 'consensus' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            Consensus ({stats.consensusCount || 0})
          </button>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5 w-24">Indicator</th>
                <th className="px-4 py-3.5">Question & Domain</th>
                <th className="px-4 py-3.5">Evaluator Submissions</th>
                <th className="px-3 py-3.5 w-28">Status</th>
                <th className="px-4 py-3.5 w-48">Approved Final Score</th>
                <th className="px-4 py-3.5 text-right rtl:text-left w-24">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredComparison.map((row: any) => {
                return (
                  <tr key={row.questionId} className={`hover:bg-slate-50/70 transition-colors ${
                    row.isConflict ? 'bg-rose-50/30' : ''
                  }`}>
                    <td className="px-4 py-4 font-mono font-extrabold text-blue-600">
                      {row.indicatorCode}
                    </td>
                    <td className="px-4 py-4 max-w-xs">
                      <div className="font-semibold text-slate-800 leading-snug">{row.questionText}</div>
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded mt-1 inline-block">
                        {row.categoryName}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="space-y-1.5">
                        {row.evalResponses.map((r: any, idx: number) => (
                          <div key={idx} className="flex items-center space-x-2 rtl:space-x-reverse text-[11px]">
                            <span className="font-bold text-slate-700 font-arabic w-28 truncate">{r.evaluatorName}:</span>
                            <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                              r.choice === 'yes' ? 'bg-emerald-100 text-emerald-800' : (r.choice === 'no' ? 'bg-slate-100 text-slate-700' : 'bg-amber-100 text-amber-800')
                            }`}>
                              {r.choice || 'Unanswered'}
                            </span>
                            {r.evidenceUrl && (
                              <a
                                href={r.evidenceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-600 hover:text-blue-800 underline flex items-center space-x-0.5"
                                title={r.evidenceUrl}
                              >
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-4">
                      {row.isConflict ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                          <AlertTriangle className="w-3 h-3 mr-1 rtl:ml-1 rtl:mr-0 text-rose-600" />
                          Conflict
                        </span>
                      ) : row.isConsensus ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <Check className="w-3 h-3 mr-1 rtl:ml-1 rtl:mr-0 text-emerald-600" />
                          Consensus
                        </span>
                      ) : (
                        <span className="text-slate-400 font-medium">Single/None</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {row.finalAnswer ? (
                        <div>
                          <span className={`inline-block px-2.5 py-0.5 rounded font-extrabold text-[11px] uppercase ${
                            row.finalAnswer.approved_choice === 'yes' ? 'bg-emerald-100 text-emerald-900 border border-emerald-200' : 'bg-slate-100 text-slate-800 border border-slate-200'
                          }`}>
                            {row.finalAnswer.approved_choice} ({row.finalAnswer.approved_score})
                          </span>
                          {row.finalAnswer.explanation && (
                            <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1 italic">
                              {row.finalAnswer.explanation}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-amber-600 font-semibold italic text-[11px]">
                          Pending Approval
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-right rtl:text-left">
                      <button
                        onClick={() => handleOpenOverride(row)}
                        className="px-2.5 py-1 bg-navy-900 hover:bg-navy-800 text-white rounded font-bold text-[11px]"
                      >
                        {row.finalAnswer ? 'Change' : 'Approve'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reopen Assessment Modal */}
      {showReopenModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 relative">
            <button
              onClick={() => setShowReopenModal(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-navy-900 mb-1">
              Reopen Assessment for Assessor Revisions
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Enter a mandatory explanation describing what needs correction or re-verification.
            </p>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Mandatory Reopen Reason</label>
                <textarea
                  rows={4}
                  required
                  placeholder="e.g. Please re-verify indicator #207 regarding advanced search options..."
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 rtl:space-x-reverse pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowReopenModal(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleReopenAssessment(showReopenModal)}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow-sm"
                >
                  Confirm Reopen
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Approve / Override Indicator Modal */}
      {overrideQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 relative">
            <button
              onClick={() => setOverrideQuestion(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-navy-900 mb-1">
              Reconcile & Approve Indicator: {overrideQuestion.indicatorCode}
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              {overrideQuestion.questionText}
            </p>

            <form onSubmit={handleSaveOverride} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Official Approved Answer</label>
                <div className="grid grid-cols-2 gap-3">
                  <label className={`p-3 rounded-lg border flex items-center justify-between cursor-pointer ${
                    overrideChoice === 'yes' ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold' : 'border-slate-200'
                  }`}>
                    <span>Yes (1)</span>
                    <input
                      type="radio"
                      name="appChoice"
                      value="yes"
                      checked={overrideChoice === 'yes'}
                      onChange={() => setOverrideChoice('yes')}
                    />
                  </label>

                  <label className={`p-3 rounded-lg border flex items-center justify-between cursor-pointer ${
                    overrideChoice === 'no' ? 'border-rose-500 bg-rose-50 text-rose-900 font-bold' : 'border-slate-200'
                  }`}>
                    <span>No (0)</span>
                    <input
                      type="radio"
                      name="appChoice"
                      value="no"
                      checked={overrideChoice === 'no'}
                      onChange={() => setOverrideChoice('no')}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  2026 Reference / Evidence URL {overrideChoice === 'yes' && <span className="text-rose-500 font-bold">* (Required / إلزامي)</span>}
                </label>
                <input
                  type="url"
                  required={overrideChoice === 'yes'}
                  placeholder="e.g. http://www.salt.gov.jo/services/permits"
                  value={overrideEvidenceUrl}
                  onChange={(e) => setOverrideEvidenceUrl(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg text-xs font-mono focus:ring-2 focus:outline-none ${
                    overrideChoice === 'yes' && !overrideEvidenceUrl.trim()
                      ? 'border-rose-400 focus:ring-rose-500'
                      : 'border-slate-300 focus:ring-blue-500'
                  }`}
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Required Explanation / Decision Rational
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Provide justification for resolving the evaluator disagreement or approving this indicator..."
                  value={overrideExplanation}
                  onChange={(e) => setOverrideExplanation(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 rtl:space-x-reverse pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setOverrideQuestion(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
                >
                  Approve Final Answer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
