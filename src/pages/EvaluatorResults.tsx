import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  BarChart3,
  Building2,
  ExternalLink,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  Layers,
  ArrowRight
} from 'lucide-react';

interface EvaluatorResultsProps {
  onNavigate: (tab: string, contextId?: string) => void;
}

export const EvaluatorResults: React.FC<EvaluatorResultsProps> = ({ onNavigate }) => {
  const { user, evaluator } = useAuth();
  const { t } = useLanguage();

  const [results, setResults] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMyResults = async () => {
    if (!evaluator?.id) return;
    try {
      const res = await fetch(`/api/evaluator/my-results?evaluator_id=${evaluator.id}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data.results || []);
        setCategories(data.categories || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyResults();
  }, [evaluator]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[350px]">
        <div className="flex flex-col items-center space-y-2">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-semibold text-slate-500">Loading Your Evaluation Results...</span>
        </div>
      </div>
    );
  }

  const completedCount = results.filter(r => r.status === 'submitted' || r.status === 'approved').length;

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              My Evaluation Results & Reports
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
              Scoped Assessor Results
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Overview of evaluated municipal portals assigned to <strong className="font-arabic text-navy-900">{evaluator?.full_name || user?.fullName}</strong>. You may preview your scores, domain fulfillment rates, and individual municipality reports.
          </p>
        </div>

        <div className="flex items-center space-x-3 rtl:space-x-reverse text-xs">
          <div className="bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg text-center">
            <div className="font-extrabold text-navy-900 text-sm">{results.length}</div>
            <div className="text-[10px] text-slate-500">Assigned Entities</div>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg text-center">
            <div className="font-extrabold text-emerald-700 text-sm">{completedCount}</div>
            <div className="text-[10px] text-emerald-800">Completed</div>
          </div>
        </div>
      </div>

      {/* Evaluated Municipalities Cards */}
      {results.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="font-bold text-navy-900">No Assigned Evaluations Found</h3>
          <p className="text-slate-500 mt-1">No municipalities are currently assigned to your assessor account.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {results.map((item) => {
            const isSubmitted = item.status === 'submitted' || item.status === 'approved';
            const comp = Math.round(item.completion_percentage || 0);

            return (
              <div
                key={item.assignment_id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6 hover:shadow-md transition-shadow"
              >
                {/* Entity Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 gap-3">
                  <div>
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      <h2 className="text-lg font-extrabold text-navy-900">
                        {item.name_en}
                      </h2>
                      <span className="text-xs font-arabic text-slate-500 font-semibold">
                        ({item.name_ar})
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {item.status_2022 === 'Yes' ? '2022 Study' : '2026 New'}
                      </span>
                    </div>

                    <a
                      href={item.website_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center space-x-1.5 rtl:space-x-reverse text-blue-600 hover:text-blue-800 text-xs font-mono font-medium underline mt-1"
                    >
                      <span>{item.website_url}</span>
                      <ExternalLink className="w-3 h-3 flex-shrink-0" />
                    </a>
                  </div>

                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <span className={`px-2.5 py-1 rounded text-xs font-bold capitalize border ${
                      isSubmitted
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : item.status === 'in_progress'
                        ? 'bg-blue-50 text-blue-800 border-blue-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>
                      {item.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {/* Scores Overview Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase">Assessor Raw Score</span>
                    <div className="text-xl font-extrabold text-navy-900 font-mono mt-0.5">
                      {item.raw_score} / 100
                    </div>
                    <span className="text-[10px] text-slate-500">{item.total_yes} Yes Indicators</span>
                  </div>

                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                    <span className="text-[10px] text-blue-700 font-semibold uppercase">Score Percentage</span>
                    <div className="text-xl font-extrabold text-blue-700 font-mono mt-0.5">
                      {Math.round(item.score_percentage || 0)}%
                    </div>
                    <span className="text-[10px] text-blue-600">UN LOSI Binary Calculation</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase">Completion Rate</span>
                    <div className="text-xl font-extrabold text-navy-900 font-mono mt-0.5">
                      {comp}%
                    </div>
                    <span className="text-[10px] text-slate-500">{100 - item.total_unanswered} Answered</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase">Unanswered</span>
                    <div className="text-xl font-extrabold text-slate-700 font-mono mt-0.5">
                      {item.total_unanswered}
                    </div>
                    <span className="text-[10px] text-slate-500">Remaining to Evaluate</span>
                  </div>
                </div>

                {/* 6-Domain Breakdown */}
                {item.domainScores && item.domainScores.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Evaluation Breakdown Across 6 Domains:
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                      {item.domainScores.map((d: any) => (
                        <div key={d.categoryId} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/70 text-center">
                          <div className="font-extrabold text-navy-900 text-xs font-mono">{d.scorePercentage}%</div>
                          <div className="text-[10px] text-slate-600 truncate mt-0.5 font-medium">{d.name_en}</div>
                          <div className="text-[9px] text-slate-400 font-mono">{d.yesCount}/{d.totalIndicators} Yes</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions Footer */}
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="text-[11px] text-slate-500">
                    {item.submitted_at ? (
                      <span>Submitted on: <strong className="font-mono">{new Date(item.submitted_at).toLocaleDateString()}</strong></span>
                    ) : (
                      <span className="text-amber-600 font-semibold">Evaluation in progress (Not yet submitted)</span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <button
                      onClick={() => onNavigate('assessment_form', item.assessment_id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold flex items-center space-x-1.5 rtl:space-x-reverse"
                    >
                      {isSubmitted ? (
                        <>
                          <Lock className="w-3.5 h-3.5 text-slate-500" />
                          <span>Preview Answers (Locked)</span>
                        </>
                      ) : (
                        <span>Continue Assessment →</span>
                      )}
                    </button>

                    <button
                      onClick={() => onNavigate('report', item.municipality_id)}
                      className="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-bold flex items-center space-x-1.5 rtl:space-x-reverse shadow-sm"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>View Municipality Report</span>
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
