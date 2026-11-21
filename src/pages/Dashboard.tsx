import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  Building2,
  Users,
  ClipboardCheck,
  Clock,
  AlertCircle,
  TrendingUp,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Layers,
  ArrowUpRight
} from 'lucide-react';

interface DashboardProps {
  onNavigate: (tab: string, contextId?: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { t } = useLanguage();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/dashboard/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to load dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-semibold text-slate-500">Loading LOSI Jordan 2026 Dashboard...</span>
        </div>
      </div>
    );
  }

  const kpis = stats?.kpis || {};
  const muniProgress = stats?.muniProgress || [];
  const evalProgress = stats?.evalProgress || [];
  const categoryStats = stats?.categoryStats || [];
  const recentActivities = stats?.recentActivities || [];

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-navy-900 via-navy-800 to-blue-900 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center space-x-2 rtl:space-x-reverse px-2.5 py-1 rounded-full bg-white/10 text-teal-300 text-xs font-semibold mb-3 border border-white/10">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Official Digital Government Assessment — Jordan 2026 Cycle</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Local Online Service Index (LOSI)
          </h1>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">
            Standardized UN-aligned assessment evaluating 15 Jordanian municipalities and special authorities across 100 digital indicators, encompassing public e-services, institutional transparency, and digital citizen engagement.
          </p>

          <div className="flex flex-wrap gap-3 mt-4">
            <button
              onClick={() => onNavigate('results')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-colors shadow-sm flex items-center space-x-1.5 rtl:space-x-reverse"
            >
              <span>View National Rankings & Scores</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('reviews')}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg text-xs font-bold transition-colors flex items-center space-x-1.5 rtl:space-x-reverse"
            >
              <span>Multi-Evaluator Consensus & Review</span>
            </button>
          </div>
        </div>

        {/* Decorative background shape */}
        <div className="absolute right-0 bottom-0 top-0 w-1/3 bg-gradient-to-l from-blue-500/10 to-transparent pointer-events-none"></div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Municipalities */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('kpi.total_municipalities')}</span>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2 rtl:space-x-reverse">
            <span className="text-2xl sm:text-3xl font-extrabold text-navy-900">{kpis.totalMunicipalities || 15}</span>
            <span className="text-xs text-slate-500 font-medium">(13 Cities + 2 Authorities)</span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-600 font-semibold flex items-center">
            <span>11 Included in 2022 • 4 New in 2026</span>
          </div>
        </div>

        {/* Total Active Evaluators */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('kpi.active_evaluators')}</span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2 rtl:space-x-reverse">
            <span className="text-2xl sm:text-3xl font-extrabold text-navy-900">{kpis.totalActiveEvaluators}</span>
            <span className="text-xs text-slate-500 font-medium">of {kpis.totalAssessorsAll || 12} Total</span>
          </div>
          <div className="mt-2 text-[11px] text-amber-600 font-semibold flex items-center">
            <AlertCircle className="w-3.5 h-3.5 mr-1 rtl:ml-1 rtl:mr-0 inline" />
            <span>{kpis.flaggedEvaluators} Missing Email (Review Required)</span>
          </div>
        </div>

        {/* Completed Assessments */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('kpi.completed_assessments')}</span>
            <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
              <ClipboardCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2 rtl:space-x-reverse">
            <span className="text-2xl sm:text-3xl font-extrabold text-navy-900">{kpis.completedAssessments}</span>
            <span className="text-xs text-slate-500 font-medium">Submissions</span>
          </div>
          <div className="mt-2 text-[11px] text-purple-700 font-semibold">
            <span>{kpis.inProgressAssessments} In Progress • {kpis.pendingReviews} Pending Approval</span>
          </div>
        </div>

        {/* Overall Completion Percentage */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('kpi.overall_completion')}</span>
            <div className="p-2 rounded-lg bg-teal-50 text-teal-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2 rtl:space-x-reverse">
            <span className="text-2xl sm:text-3xl font-extrabold text-navy-900">{kpis.overallCompletionPercentage}%</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full mt-3 overflow-hidden">
            <div 
              className="bg-teal-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, kpis.overallCompletionPercentage || 0)}%` }}
            />
          </div>
        </div>

      </div>

      {/* Categories Compliance Breakdown */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-navy-900">
              LOSI Domain Compliance (6 Assessment Categories)
            </h2>
            <p className="text-xs text-slate-500">
              Distribution of 100 Indicators and average positive fulfillment rate across evaluated Jordanian entities
            </p>
          </div>
          <button
            onClick={() => onNavigate('questions')}
            className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1 rtl:space-x-reverse"
          >
            <span>Browse 100 Questions</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categoryStats.map((cat: any) => (
            <div key={cat.id} className="p-4 rounded-lg border border-slate-100 bg-slate-50/70 hover:bg-slate-50 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-navy-900 truncate">{cat.name_en}</span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                  {cat.total_questions} Questions
                </span>
              </div>
              <div className="text-[11px] font-arabic text-slate-500 mt-0.5">
                {cat.name_ar}
              </div>

              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Compliance Rate:</span>
                <span className="font-extrabold text-navy-900">{cat.complianceRate}%</span>
              </div>
              <div className="w-full bg-slate-200 h-2 rounded-full mt-1.5 overflow-hidden">
                <div 
                  className="bg-blue-600 h-full rounded-full"
                  style={{ width: `${cat.complianceRate}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Grid: Municipalities Progress & Evaluator Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (2 spans): Municipalities Progress Table */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-navy-900">
                Municipal Assessment Status (15 Entities)
              </h2>
              <p className="text-xs text-slate-500">
                Track completion percentage, evaluator assignments, and latest evaluated scores
              </p>
            </div>
            <button
              onClick={() => onNavigate('municipalities')}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1 rtl:space-x-reverse"
            >
              <span>Manage Municipalities</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Municipality / Authority</th>
                  <th className="px-3 py-3">2022 Study</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Completion</th>
                  <th className="px-3 py-3">Latest Score</th>
                  <th className="px-4 py-3 text-right rtl:text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {muniProgress.slice(0, 8).map((m: any) => {
                  const statusColors: Record<string, string> = {
                    submitted: 'bg-emerald-100 text-emerald-800 border-emerald-200',
                    approved: 'bg-blue-100 text-blue-800 border-blue-200',
                    in_progress: 'bg-amber-100 text-amber-800 border-amber-200',
                    not_started: 'bg-slate-100 text-slate-600 border-slate-200'
                  };
                  const status = m.latest_status || 'not_started';
                  const comp = Math.round(m.avg_completion || 0);
                  const score = m.avg_score !== null ? `${Math.round(m.avg_score)}%` : '—';

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-navy-900">{m.name_en}</div>
                        <div className="text-[11px] text-slate-500 font-arabic">{m.name_ar}</div>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          m.status_2022 === 'Yes' ? 'bg-slate-100 text-slate-700' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {m.status_2022 === 'Yes' ? '2022 Studied' : '2026 New'}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border capitalize ${statusColors[status] || statusColors.not_started}`}>
                          {status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center space-x-2 rtl:space-x-reverse">
                          <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-blue-600 h-full rounded-full" style={{ width: `${comp}%` }} />
                          </div>
                          <span className="font-mono text-[11px] font-bold">{comp}%</span>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 font-bold text-navy-900 font-mono">
                        {score}
                      </td>
                      <td className="px-4 py-3.5 text-right rtl:text-left">
                        <button
                          onClick={() => onNavigate('reviews', m.id)}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-800 underline"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-slate-50 border-t border-slate-200 text-center">
            <button
              onClick={() => onNavigate('municipalities')}
              className="text-xs font-bold text-blue-600 hover:text-blue-800"
            >
              View all 15 municipalities & authorities →
            </button>
          </div>
        </div>

        {/* Right Column: Evaluator Performance & Activities */}
        <div className="space-y-6">
          
          {/* Evaluator Progress Card */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-navy-900">
                Assessor Progress (12 Evaluators)
              </h2>
              <button
                onClick={() => onNavigate('evaluators')}
                className="text-xs font-bold text-blue-600 hover:text-blue-800"
              >
                Manage
              </button>
            </div>

            <div className="space-y-3">
              {evalProgress.slice(0, 6).map((e: any) => (
                <div key={e.id} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-xs text-navy-900 font-arabic">{e.full_name}</div>
                    <div className="text-[11px] text-slate-500">
                      {e.assigned_count} Assigned • {e.completed_count} Completed
                    </div>
                  </div>
                  <div>
                    {e.needs_review ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                        Needs Email
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        Active
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Audit Activities */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <h2 className="text-sm font-bold text-navy-900 mb-3">
              Recent System Audit Activity
            </h2>
            <div className="space-y-2.5">
              {recentActivities.slice(0, 5).map((act: any) => (
                <div key={act.id} className="text-xs border-b border-slate-100 pb-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-navy-900">{act.action}</span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    By <span className="font-medium">{act.performed_by_name}</span> on {act.entity_type}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
