import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  Building2,
  ExternalLink,
  ClipboardList,
  CheckCircle2,
  Play,
  RotateCw,
  Lock,
  Clock,
  ArrowRight
} from 'lucide-react';

interface EvaluatorPortalProps {
  onStartAssessment: (assessmentId: string) => void;
}

export const EvaluatorPortal: React.FC<EvaluatorPortalProps> = ({ onStartAssessment }) => {
  const { user, evaluator } = useAuth();
  const { t } = useLanguage();
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAssignments = async () => {
    if (!evaluator?.id) return;
    try {
      const res = await fetch(`/api/evaluator/my-assignments?evaluator_id=${evaluator.id}`);
      if (res.ok) {
        setAssignments(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, [evaluator]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="flex flex-col items-center space-y-2">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-semibold text-slate-500">Loading Assigned Municipalities...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-navy-900 to-blue-900 rounded-2xl p-6 text-white shadow-md">
        <div className="max-w-2xl">
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
            Official Assessor Workspace • Cycle 2026
          </span>
          <h1 className="text-2xl font-extrabold mt-1">
            My Assigned Municipalities
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
            Welcome, <span className="font-bold text-white font-arabic">{evaluator?.full_name || user?.fullName}</span>. Please review each assigned municipal portal, evaluate all 100 LOSI digital indicators according to the scoring instructions, attach evidence URLs for verified services, and submit your completed evaluations.
          </p>
        </div>
      </div>

      {/* Grid of Assigned Municipalities */}
      {assignments.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-navy-900">No Municipalities Assigned Yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            The administrator has not yet assigned any municipalities to your account for the 2026 assessment cycle.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {assignments.map((asg) => {
            const comp = Math.round(asg.completion_percentage || 0);
            const isSubmitted = asg.status === 'submitted' || asg.status === 'approved';
            const isReopened = asg.status === 'reopened';

            return (
              <div
                key={asg.assignment_id}
                className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-base font-extrabold text-navy-900">
                        {asg.name_en}
                      </h2>
                      <div className="text-xs font-arabic text-slate-500 mt-0.5">
                        {asg.name_ar}
                      </div>
                    </div>

                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded capitalize border ${
                      isSubmitted
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : isReopened
                        ? 'bg-rose-50 text-rose-800 border-rose-200'
                        : asg.status === 'in_progress'
                        ? 'bg-blue-50 text-blue-800 border-blue-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>
                      {asg.status.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Portal Website Link */}
                  <div className="mt-3">
                    <a
                      href={asg.website_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center space-x-1.5 rtl:space-x-reverse text-blue-600 hover:text-blue-800 text-xs font-mono font-medium underline"
                    >
                      <span className="truncate max-w-[220px]">{asg.website_url}</span>
                      <ExternalLink className="w-3 h-3 flex-shrink-0" />
                    </a>
                  </div>

                  {/* Progress Indicator */}
                  <div className="mt-5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">Completion:</span>
                      <span className="font-mono font-bold text-navy-900">{comp}% ({100 - asg.total_unanswered}/100)</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          comp === 100 ? 'bg-emerald-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${comp}%` }}
                      />
                    </div>
                  </div>

                  {/* Indicators Count Breakdown */}
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="bg-emerald-50 text-emerald-800 p-2 rounded border border-emerald-100">
                      <div className="font-extrabold">{asg.total_yes || 0}</div>
                      <div className="text-[10px]">Yes (1)</div>
                    </div>
                    <div className="bg-slate-50 text-slate-700 p-2 rounded border border-slate-200">
                      <div className="font-extrabold">{asg.total_no || 0}</div>
                      <div className="text-[10px]">No (0)</div>
                    </div>
                    <div className="bg-amber-50 text-amber-800 p-2 rounded border border-amber-100">
                      <div className="font-extrabold">{asg.total_unanswered || 0}</div>
                      <div className="text-[10px]">Unassessed</div>
                    </div>
                  </div>
                </div>

                {/* Card Action Button */}
                <div className="mt-6 pt-4 border-t border-slate-100">
                  <button
                    onClick={() => onStartAssessment(asg.assessment_id)}
                    className={`w-full py-2.5 px-4 rounded-lg font-bold text-xs flex items-center justify-center space-x-2 rtl:space-x-reverse transition-colors shadow-sm ${
                      isSubmitted
                        ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {isSubmitted ? (
                      <>
                        <Lock className="w-4 h-4 text-slate-500" />
                        <span>View Submitted Evaluation (Locked)</span>
                      </>
                    ) : asg.status === 'in_progress' ? (
                      <>
                        <Play className="w-4 h-4 fill-white" />
                        <span>Continue Assessment</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-white" />
                        <span>Start Assessment</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
