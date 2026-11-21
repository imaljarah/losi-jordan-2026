import React, { useState, useEffect } from 'react';
import { MunicipalityResult, Category } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  Trophy,
  BarChart3,
  TrendingUp,
  Download,
  Building2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Layers,
  FileText,
  Search,
  Filter,
  History
} from 'lucide-react';

interface ResultsProps {
  onNavigate: (tab: string, contextId?: string) => void;
}

export const Results: React.FC<ResultsProps> = ({ onNavigate }) => {
  const { t } = useLanguage();
  const [results, setResults] = useState<MunicipalityResult[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [indicators, setIndicators] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'rankings' | 'domains' | 'indicators' | 'cohort'>('rankings');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAssignment, setFilterAssignment] = useState<'all' | 'assigned' | 'unassigned'>('all');

  const fetchResults = async () => {
    try {
      const [resData, indData] = await Promise.all([
        fetch('/api/results').then(r => r.json()),
        fetch('/api/results/indicators').then(r => r.json())
      ]);
      setResults(resData.results || []);
      setCategories(resData.categories || []);
      setIndicators(indData || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();

    const handleDataChanged = () => {
      fetchResults();
    };

    window.addEventListener('losi-data-changed', handleDataChanged);
    // Poll every 6s so whenever assignments or assessments change, Results updates live
    const interval = setInterval(fetchResults, 6000);

    return () => {
      window.removeEventListener('losi-data-changed', handleDataChanged);
      clearInterval(interval);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center space-y-2">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-semibold text-slate-500">Calculating National LOSI Rankings...</span>
        </div>
      </div>
    );
  }

  const filteredResults = results.filter(r => {
    const matchesSearch = r.name_en.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          r.name_ar.includes(searchTerm);
    if (!matchesSearch) return false;
    if (filterAssignment === 'assigned') return r.hasAssignment;
    if (filterAssignment === 'unassigned') return !r.hasAssignment;
    return true;
  });

  const assignedCount = results.filter(r => r.hasAssignment).length;
  const unassignedCount = results.filter(r => !r.hasAssignment).length;
  const evaluatedPodium = results.filter(r => r.hasAssignment && r.rawScore > 0);

  // Calculate cohort comparison
  const cohort2022 = results.filter(r => r.status_2022 === 'Yes');
  const cohortNew = results.filter(r => r.status_2022 === 'New');

  const avg2022 = cohort2022.length > 0 
    ? Math.round((cohort2022.reduce((acc, c) => acc + c.percentageScore, 0) / cohort2022.length) * 10) / 10 
    : 0;

  const avgNew = cohortNew.length > 0 
    ? Math.round((cohortNew.reduce((acc, c) => acc + c.percentageScore, 0) / cohortNew.length) * 10) / 10 
    : 0;

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              LOSI Jordan 2026 National Results & Analytics
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 flex items-center">
              <Trophy className="w-3.5 h-3.5 mr-1 rtl:ml-1 rtl:mr-0 text-amber-600" />
              Official Index
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Comparative digital service performance, municipal rankings, and domain compliance across all 15 evaluated Jordanian municipal portals.
          </p>
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <button
            onClick={() => onNavigate('analytics_2022')}
            className="inline-flex items-center px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold transition-colors space-x-1.5 rtl:space-x-reverse cursor-pointer shadow-sm"
          >
            <History className="w-3.5 h-3.5 text-indigo-600" />
            <span>2022 Benchmark & Analytics</span>
          </button>
          <button
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm transition-colors space-x-1.5 rtl:space-x-reverse"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Excel Dataset</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 rtl:space-x-reverse border-b border-slate-200">
        <button
          onClick={() => setActiveTab('rankings')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-colors ${
            activeTab === 'rankings'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-navy-900'
          }`}
        >
          National Municipal Rankings ({results.length})
        </button>
        <button
          onClick={() => setActiveTab('domains')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-colors ${
            activeTab === 'domains'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-navy-900'
          }`}
        >
          6 Domain Breakdown
        </button>
        <button
          onClick={() => setActiveTab('cohort')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-colors ${
            activeTab === 'cohort'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-navy-900'
          }`}
        >
          2022 vs 2026 Cohort Analysis
        </button>
        <button
          onClick={() => setActiveTab('indicators')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-colors ${
            activeTab === 'indicators'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-navy-900'
          }`}
        >
          100 Indicators Compliance
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'rankings' && (
        <div className="space-y-4">
          
          {/* Top Podium Highlights (Only assigned municipalities with evaluation scores) */}
          {evaluatedPodium.length > 0 && (
            <div className={`grid grid-cols-1 ${
              evaluatedPodium.length === 1 
                ? 'md:grid-cols-1 max-w-sm mx-auto' 
                : (evaluatedPodium.length === 2 
                    ? 'md:grid-cols-2 max-w-2xl mx-auto' 
                    : 'md:grid-cols-3')
            } gap-4`}>
              {evaluatedPodium.slice(0, 3).map((top, idx) => {
                const medals = ['bg-amber-100 text-amber-800 border-amber-300', 'bg-slate-200 text-slate-800 border-slate-300', 'bg-orange-100 text-orange-800 border-orange-300'];
                const labels = ['1st Place (National Leader)', '2nd Place', '3rd Place'];
                return (
                  <div key={top.municipalityId} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm relative overflow-hidden">
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${medals[idx]}`}>
                        {labels[idx]}
                      </span>
                      <span className="font-mono text-2xl font-extrabold text-navy-900">
                        #{top.rank}
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold text-navy-900 mt-3">{top.name_en}</h3>
                    <div className="text-xs font-arabic text-slate-500">{top.name_ar}</div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-baseline justify-between">
                      <div>
                        <div className="text-[10px] text-slate-500 font-semibold uppercase">Overall LOSI</div>
                        <div className="text-2xl font-extrabold text-blue-600 font-mono">{top.percentageScore}%</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-500 font-semibold uppercase">Raw Yes Answers</div>
                        <div className="text-sm font-bold text-navy-900 font-mono">{top.rawScore} / 100</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full Rankings Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row gap-3 items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-navy-900">
                  Official Municipal LOSI League Table
                </h2>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {assignedCount} Assigned & Evaluated • {unassignedCount} Unassigned
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
                <div className="flex items-center space-x-1 rtl:space-x-reverse text-xs">
                  <button
                    onClick={() => setFilterAssignment('all')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer transition-colors ${
                      filterAssignment === 'all' ? 'bg-navy-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    All ({results.length})
                  </button>
                  <button
                    onClick={() => setFilterAssignment('assigned')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer transition-colors ${
                      filterAssignment === 'assigned' ? 'bg-blue-600 text-white font-bold shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Assigned ({assignedCount})
                  </button>
                  <button
                    onClick={() => setFilterAssignment('unassigned')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer transition-colors ${
                      filterAssignment === 'unassigned' ? 'bg-slate-700 text-white font-bold shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Unassigned ({unassignedCount})
                  </button>
                </div>

                <div className="relative w-full sm:w-56">
                  <Search className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search municipality..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-1 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left rtl:text-right text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5 w-16">Rank</th>
                    <th className="px-4 py-3.5">Municipality / Authority</th>
                    <th className="px-3 py-3.5">2022 Status</th>
                    <th className="px-3 py-3.5">Completion</th>
                    <th className="px-4 py-3.5">Raw Score</th>
                    <th className="px-4 py-3.5">Overall LOSI %</th>
                    <th className="px-3 py-3.5">Review Status</th>
                    <th className="px-4 py-3.5 text-right rtl:text-left">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredResults.map((r) => (
                    <tr key={r.municipalityId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5 font-mono font-extrabold text-navy-900 text-sm">
                        {r.rank !== '-' ? `#${r.rank}` : <span className="text-slate-300 font-normal">-</span>}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-extrabold text-navy-900 text-sm">{r.name_en}</div>
                        <div className="text-xs font-arabic text-slate-500">{r.name_ar}</div>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          r.status_2022 === 'Yes' ? 'bg-slate-100 text-slate-700' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {r.status_2022 === 'Yes' ? '2022 Studied' : '2026 New'}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center space-x-2 rtl:space-x-reverse">
                          <div className="w-14 bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div className="bg-blue-600 h-full rounded-full" style={{ width: `${r.completionPercentage}%` }} />
                          </div>
                          <span className="font-mono text-[11px] font-bold">{r.completionPercentage}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-navy-900 text-xs">
                        {r.rawScore} / 100
                      </td>
                      <td className="px-4 py-3.5 font-mono font-extrabold text-blue-600 text-sm">
                        {r.percentageScore}%
                      </td>
                      <td className="px-3 py-3.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                          r.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : r.status === 'in_progress' || r.status === 'submitted'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}>
                          {r.status ? r.status.replace('_', ' ') : 'Not Assigned'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right rtl:text-left">
                        <button
                          onClick={() => onNavigate('report', r.municipalityId)}
                          className="text-xs font-bold text-blue-600 hover:text-blue-800 underline inline-flex items-center space-x-1 rtl:space-x-reverse"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>View Report</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* Tab: 6 Domain Breakdown */}
      {activeTab === 'domains' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-navy-900">
              Performance by Domain Across Jordanian Municipalities
            </h2>
            <p className="text-xs text-slate-500">
              Each domain percentage represents: (Approved Yes Answers / Total Indicators in Domain) × 100
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5">Municipality</th>
                  {categories.map(c => (
                    <th key={c.id} className="px-3 py-3.5 text-center">
                      {c.name_en}
                    </th>
                  ))}
                  <th className="px-4 py-3.5 text-right rtl:text-left">Overall</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map(r => (
                  <tr key={r.municipalityId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-navy-900">
                      {r.name_en}
                    </td>
                    {categories.map(c => {
                      const dScore = r.domainScores?.find(ds => ds.categoryCode === c.code || ds.categoryId === c.id);
                      const pct = dScore ? dScore.scorePercentage : 0;
                      return (
                        <td key={c.id} className="px-3 py-3 text-center font-mono">
                          <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                            pct >= 60 ? 'bg-emerald-100 text-emerald-800' : (pct >= 40 ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700')
                          }`}>
                            {pct}%
                          </span>
                        </td>
                      );
                    })}
                    <td className="px-4 py-3 text-right rtl:text-left font-mono font-extrabold text-blue-600 text-sm">
                      {r.percentageScore}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Cohort Analysis */}
      {activeTab === 'cohort' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-bold text-slate-500 uppercase">2022 Established Cohort (11 Entities)</span>
              <h3 className="text-lg font-extrabold text-navy-900 mt-1">Historically Assessed Municipalities</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Entities that participated in the baseline 2022 study. Their current 2026 score reflects continuous digital maturation.
              </p>

              <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200 flex items-baseline justify-between">
                <span className="text-xs font-bold text-slate-600">Cohort Average LOSI:</span>
                <span className="text-2xl font-extrabold text-blue-600 font-mono">{avg2022}%</span>
              </div>

              <div className="mt-4 space-y-2">
                {cohort2022.map(m => (
                  <div key={m.municipalityId} className="flex justify-between items-center text-xs py-1 border-b border-slate-100">
                    <span className="font-semibold text-slate-800">{m.name_en}</span>
                    <span className="font-mono font-bold text-navy-900">{m.percentageScore}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-bold text-emerald-700 uppercase">New 2026 Cohort (4 Entities)</span>
              <h3 className="text-lg font-extrabold text-navy-900 mt-1">Newly Introduced Municipalities & Authorities</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Muwaqqar, Dhiban, Petra Authority, and ASEZA Aqaba assessed under LOSI for the first time in 2026.
              </p>

              <div className="mt-4 p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex items-baseline justify-between">
                <span className="text-xs font-bold text-emerald-900">Cohort Average LOSI:</span>
                <span className="text-2xl font-extrabold text-emerald-700 font-mono">{avgNew}%</span>
              </div>

              <div className="mt-4 space-y-2">
                {cohortNew.map(m => (
                  <div key={m.municipalityId} className="flex justify-between items-center text-xs py-1 border-b border-slate-100">
                    <span className="font-semibold text-slate-800">{m.name_en}</span>
                    <span className="font-mono font-bold text-navy-900">{m.percentageScore}%</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Tab: Indicator Compliance */}
      {activeTab === 'indicators' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-navy-900">
              Fulfillment Rate by Individual Indicator (100 Indicators)
            </h2>
            <p className="text-xs text-slate-500">
              Shows how many Jordanian municipal portals currently satisfy each of the 100 digital indicators.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5 w-24">Indicator</th>
                  <th className="px-4 py-3.5 w-48">Domain</th>
                  <th className="px-4 py-3.5">Indicator Question</th>
                  <th className="px-4 py-3.5 w-40">Positive Fulfillments</th>
                  <th className="px-4 py-3.5 text-right rtl:text-left w-32">Compliance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {indicators.map(ind => (
                  <tr key={ind.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-extrabold text-blue-600">
                      {ind.indicator_code}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700">
                        {ind.category_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-800">
                      {ind.question_text}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-navy-900">
                      {ind.municipalities_yes} / 15 Cities
                    </td>
                    <td className="px-4 py-3 text-right rtl:text-left">
                      <div className="flex items-center justify-end space-x-2 rtl:space-x-reverse">
                        <div className="w-16 bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-blue-600 h-full rounded-full" style={{ width: `${ind.complianceRate}%` }} />
                        </div>
                        <span className="font-mono font-bold text-navy-900">{ind.complianceRate}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};
