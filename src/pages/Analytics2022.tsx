import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  BarChart3,
  TrendingUp,
  History,
  Trophy,
  Building2,
  Download,
  Search,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Layers,
  Globe,
  FileText,
  CheckCircle2,
  AlertCircle,
  Award,
  Sparkles,
  ChevronRight,
  Info,
  ExternalLink,
  Printer,
  ShieldCheck,
  Compass,
  Cpu,
  Users,
  FileSpreadsheet
} from 'lucide-react';

export const Analytics2022: React.FC = () => {
  const { t, language, dir } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'comparative' | 'cities' | 'subgroups' | 'indicators' | 'national' | 'recommendations'>('comparative');
  
  // Filters for 2022 cities table
  const [citySearch, setCitySearch] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [groupFilter, setGroupFilter] = useState('all');

  // Selected indicator figure
  const [selectedFigure, setSelectedFigure] = useState<string>('institutional_framework');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await fetch('/api/analytics/comparative-2022-2026');
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error('Failed to load 2022 analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[450px]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-bold text-slate-500">
            {language === 'ar' ? 'جارٍ تحميل تحليلات دراسة 2022 والمقارنة الطولية...' : 'Loading 2022 Study Analytics & Longitudinal Benchmark...'}
          </span>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 text-center bg-white rounded-xl border border-slate-200">
        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
        <h3 className="text-sm font-bold text-slate-800">2022 Analytics Dataset Not Available</h3>
        <p className="text-xs text-slate-500 mt-1">Please ensure data/losi_2022_report_data.json exists.</p>
      </div>
    );
  }

  const {
    metadata,
    distribution_2022,
    all_cities_2022,
    subgroup_rankings_2022,
    indicator_implementation_rates_2022,
    national_context_egdi,
    national_context_epi,
    amman_losi_2020_benchmark,
    strategic_recommendations_2022,
    services_excluded_at_local_level,
    longitudinal_comparison
  } = data;

  const matched = longitudinal_comparison?.matched_municipalities || [];
  const newCohort = longitudinal_comparison?.new_municipalities || [];
  const summary = longitudinal_comparison?.summary || {};

  // Filter 2022 cities
  const filteredCities2022 = all_cities_2022.filter((c: any) => {
    const matchesSearch = c.city_en.toLowerCase().includes(citySearch.toLowerCase()) ||
                          c.city_ar.includes(citySearch);
    const matchesRegion = regionFilter === 'all' || c.region === regionFilter;
    const matchesGroup = groupFilter === 'all' || c.losi_group.toLowerCase().includes(groupFilter.toLowerCase());
    return matchesSearch && matchesRegion && matchesGroup;
  });

  const handlePrint = () => {
    window.print();
  };

  const figureTitles: Record<string, { title: string; desc: string }> = {
    institutional_framework: {
      title: 'Figure 8: Institutional Framework Indicators',
      desc: 'Implementation of institutional and policy aspects across surveyed city portals.'
    },
    content_sectors: {
      title: 'Figure 9: Content Provision by Sectors',
      desc: 'Availability of sectoral public information (Environment, Sports, Health, Education, Justice).'
    },
    content_day_to_day: {
      title: 'Figure 10: Day-to-Day Life Information',
      desc: 'Waste management, road safety, alerts, public transportation, and free internet access.'
    },
    public_procurement: {
      title: 'Figure 11: Public Procurement Information',
      desc: 'Online publication of procurement announcements and tender results.'
    },
    new_technologies: {
      title: 'Figure 12: New Technologies & Smart Initiatives',
      desc: 'Evidence of mobile applications, smart city initiatives, and emerging technologies.'
    },
    statistical_data: {
      title: 'Figure 13: Statistical Data & Usage Metrics',
      desc: 'Publication of municipal statistical studies and portal visitor usage statistics.'
    },
    other_content: {
      title: 'Figure 14: General Municipal Information',
      desc: 'Municipality info, service directories, foreign language support, and civil society partnerships.'
    },
    service_provision: {
      title: 'Figure 15: Municipal Online Service Delivery',
      desc: 'Online business licenses, e-Procurement services, and digital building permits.'
    },
    participation_engagement: {
      title: 'Figure 16: Participation & Citizen Engagement',
      desc: 'Feedback submission, social networking, deliberation, e-voting, and participatory budgeting.'
    },
    technology: {
      title: 'Figure 17: Technology & Portal Technical Standards',
      desc: 'Browser compatibility, mobile accessibility, search tools, navigability, and standards alignment.'
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 rounded-2xl p-6 text-white shadow-xl border border-navy-800 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                <History className="w-3.5 h-3.5 mr-1 rtl:ml-1 rtl:mr-0 text-blue-400" />
                2022 Baseline Study
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                <Globe className="w-3.5 h-3.5 mr-1 rtl:ml-1 rtl:mr-0 text-emerald-400" />
                UN DESA & UNU-EGOV / Al-Balqa' Applied University (BAU)
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono text-slate-300 bg-slate-800 border border-slate-700">
                19 Cities • 70 Indicators
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              {language === 'ar' 
                ? 'دراسة وتحليلات مؤشر الخدمات الإلكترونية المحلية للأردن 2022 والمقارنة الطولية' 
                : 'LOSI Jordan 2022 Benchmark & Longitudinal Comparative Analytics'}
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              {language === 'ar'
                ? 'التحليل الاستراتيجي الشامل لنتائج تقييم 19 بلدية أردنية في دراسة 2022 الرسمية، وتطور مؤشرات الأداء الرقمي ومقارنتها بدراسة 2026 الحالية عبر المحاور الخمسة.'
                : 'Comprehensive analysis of the 2022 baseline assessment across 19 Jordanian municipalities, tracking digital service maturation, criteria adoption rates, and longitudinal growth compared to the 2026 study.'}
            </p>
          </div>

          <div className="flex items-center space-x-2 rtl:space-x-reverse no-print">
            <button
              onClick={handlePrint}
              className="inline-flex items-center px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition-colors space-x-1.5 rtl:space-x-reverse"
              title="Print or Save as PDF"
            >
              <Printer className="w-4 h-4 text-slate-300" />
              <span>{language === 'ar' ? 'طباعة / حفظ PDF' : 'Print / Export PDF'}</span>
            </button>
            <a
              href="/api/export/excel/complete-dataset"
              className="inline-flex items-center px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md transition-colors space-x-1.5 rtl:space-x-reverse"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{language === 'ar' ? 'تصدير البيانات' : 'Export Dataset'}</span>
            </a>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: 2022 Average */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold mb-1">
            <span>2022 National Average</span>
            <BarChart3 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-navy-900 font-mono">
            24.4%
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
            <span>Score: 0.244 / 1.00</span>
            <span className="text-slate-400">19 Cities</span>
          </div>
        </div>

        {/* Card 2: 2026 Repeat Average */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold mb-1">
            <span>2026 Repeat Cohort</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700 font-mono">
            {summary.avg_score_2026_repeat}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
            <span className="text-emerald-600 font-bold">
              +{summary.average_growth_delta}% Growth
            </span>
            <span className="text-slate-400">11 Repeated</span>
          </div>
        </div>

        {/* Card 3: Top Performer 2022 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold mb-1">
            <span>2022 Top City</span>
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-lg font-black text-navy-950 truncate">
            Amman (GAM)
          </div>
          <div className="text-[11px] text-amber-700 font-bold mt-1">
            0.57 (57.0%) • High LOSI
          </div>
        </div>

        {/* Card 4: Maturity Distribution */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold mb-1">
            <span>2022 Low LOSI Group</span>
            <AlertCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-rose-700 font-mono">
            68.4%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            13 of 19 Cities in Low Level
          </div>
        </div>

        {/* Card 5: Service Deficit */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold mb-1">
            <span>Local Services Deficit</span>
            <Layers className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-700 font-mono">
            3 / 18
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Only 3 services provided locally
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-1.5 no-print">
        <button
          onClick={() => setActiveTab('comparative')}
          className={`flex items-center space-x-2 rtl:space-x-reverse px-4 py-2.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'comparative'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>{language === 'ar' ? 'المقارنة الطولية (2022 vs 2026)' : 'Longitudinal Comparison (2022 vs 2026)'}</span>
        </button>

        <button
          onClick={() => setActiveTab('cities')}
          className={`flex items-center space-x-2 rtl:space-x-reverse px-4 py-2.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'cities'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>{language === 'ar' ? 'ترتيب بلديات 2022 (الجدول 1)' : '2022 City Rankings (Table 1)'}</span>
        </button>

        <button
          onClick={() => setActiveTab('subgroups')}
          className={`flex items-center space-x-2 rtl:space-x-reverse px-4 py-2.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'subgroups'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>{language === 'ar' ? 'تحليل المحاور الخمسة (الجدول 2)' : '5 Criteria Rankings (Table 2)'}</span>
        </button>

        <button
          onClick={() => setActiveTab('indicators')}
          className={`flex items-center space-x-2 rtl:space-x-reverse px-4 py-2.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'indicators'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>{language === 'ar' ? 'نسب تطبيق المؤشرات (الأشكال 8-17)' : 'Indicator Rates (Figs 8–17)'}</span>
        </button>

        <button
          onClick={() => setActiveTab('national')}
          className={`flex items-center space-x-2 rtl:space-x-reverse px-4 py-2.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'national'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>{language === 'ar' ? 'المؤشرات العالمية للأردن (2004–2020)' : 'National EGDI / EPI Trajectory'}</span>
        </button>

        <button
          onClick={() => setActiveTab('recommendations')}
          className={`flex items-center space-x-2 rtl:space-x-reverse px-4 py-2.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'recommendations'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>{language === 'ar' ? 'التوصيات الاستراتيجية' : 'Strategic Recommendations'}</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: 2022 vs 2026 LONGITUDINAL COMPARISON */}
      {/* ========================================================================= */}
      {activeTab === 'comparative' && (
        <div className="space-y-6">
          
          {/* Overview Info Banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start space-x-3 rtl:space-x-reverse">
            <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-blue-900 leading-relaxed">
              <span className="font-bold">Longitudinal Methodology:</span> In the 2022 study, 19 municipal portals were evaluated using 70 adapted binary indicators. In 2026, 15 entities are evaluated across 100 UN LOSI indicators. For the 11 repeated entities, scores are normalized to 100% to track digital service maturation over the 4-year cycle.
            </div>
          </div>

          {/* Comparative Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-navy-900">
                  Longitudinal Performance Tracking: 2022 vs 2026
                </h3>
                <p className="text-xs text-slate-500">
                  Tracking performance progress, ranking movement, and score deltas for repeated municipal portals.
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200 self-start sm:self-auto">
                {matched.length} Repeated Entities Tracked
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left rtl:text-right text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5 w-12">#</th>
                    <th className="px-4 py-3.5">Municipality / Authority</th>
                    <th className="px-4 py-3.5 w-28 text-center">2022 Score</th>
                    <th className="px-4 py-3.5 w-28 text-center">2026 Score</th>
                    <th className="px-4 py-3.5 w-32 text-center">Delta (Growth)</th>
                    <th className="px-4 py-3.5 w-40">2022 LOSI Group</th>
                    <th className="px-4 py-3.5 w-32">Visual Comparison</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {matched.map((m: any, idx: number) => {
                    const isPositive = m.delta_pct > 0;
                    return (
                      <tr key={m.municipalityId} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3.5 font-mono text-slate-400 font-bold">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-navy-950 text-xs">
                            {m.name_en}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {m.name_ar} • <span className="font-medium text-slate-400">{m.region} Region</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-center font-mono font-bold text-slate-600">
                          {m.score_2022_pct}%
                          <span className="block text-[10px] text-slate-400 font-normal">Rank #{m.rank_2022}</span>
                        </td>
                        <td className="px-4 py-3.5 text-center font-mono font-bold text-blue-700 text-sm">
                          {m.score_2026_pct}%
                          <span className="block text-[10px] text-blue-500 font-normal">{m.raw_score_2026} / 100 Yes</span>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                            isPositive 
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                              : (m.delta_pct < 0 ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-slate-100 text-slate-600')
                          }`}>
                            {isPositive ? <ArrowUpRight className="w-3.5 h-3.5 mr-0.5 rtl:ml-0.5" /> : (m.delta_pct < 0 ? <ArrowDownRight className="w-3.5 h-3.5 mr-0.5 rtl:ml-0.5" /> : <Minus className="w-3 h-3 mr-0.5" />)}
                            {isPositive ? `+${m.delta_pct}%` : `${m.delta_pct}%`}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            m.losi_group_2022 === 'High LOSI'
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : (m.losi_group_2022 === 'Middle LOSI' ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-rose-100 text-rose-800 border border-rose-200')
                          }`}>
                            {m.losi_group_2022}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="space-y-1">
                            <div className="flex items-center text-[10px] text-slate-500">
                              <span className="w-8">2022</span>
                              <div className="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden">
                                <div className="bg-slate-400 h-full rounded-full" style={{ width: `${m.score_2022_pct}%` }}></div>
                              </div>
                            </div>
                            <div className="flex items-center text-[10px] text-blue-600 font-bold">
                              <span className="w-8">2026</span>
                              <div className="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden">
                                <div className="bg-blue-600 h-full rounded-full" style={{ width: `${m.score_2026_pct}%` }}></div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* New 2026 Cohort Section */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-xs font-bold text-navy-900 uppercase tracking-wider mb-2 flex items-center space-x-2 rtl:space-x-reverse">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Newly Introduced Entities in 2026 Study (First Baseline)</span>
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              These strategic authorities and municipalities were not included in the 2022 study and establish their initial baseline in 2026:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {newCohort.map((nc: any) => (
                <div key={nc.municipalityId} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="text-xs font-extrabold text-navy-950">{nc.name_en}</div>
                  <div className="text-[11px] text-slate-500">{nc.name_ar}</div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-semibold">{nc.entity_type}</span>
                    <span className="font-mono font-bold text-blue-700">{nc.score_2026_pct}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: 2022 BASELINE RANKINGS (TABLE 1) */}
      {/* ========================================================================= */}
      {activeTab === 'cities' && (
        <div className="space-y-4">
          
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search city name (Amman, Irbid, Zarqa)..."
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                className="w-full pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <select
                aria-label="Filter by region"
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                className="text-xs py-2 px-3 rounded-lg border border-slate-300 bg-white font-medium focus:outline-none"
              >
                <option value="all">All Regions</option>
                <option value="Central">Central (الوسط)</option>
                <option value="Northern">Northern (الشمال)</option>
                <option value="Southern">Southern (الجنوب)</option>
                <option value="Eastern">Eastern (الشرق)</option>
              </select>

              <select
                aria-label="Filter by LOSI maturity level"
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                className="text-xs py-2 px-3 rounded-lg border border-slate-300 bg-white font-medium focus:outline-none"
              >
                <option value="all">All Maturity Levels</option>
                <option value="high">High LOSI (0.50 - 0.75)</option>
                <option value="middle">Middle LOSI (0.25 - 0.50)</option>
                <option value="low">Low LOSI (0.00 - 0.25)</option>
              </select>
            </div>
          </div>

          {/* Table 1 */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-navy-900">
                  Table 1. Jordan Cities in the LOSI 2022 Assessment
                </h3>
                <p className="text-xs text-slate-500">
                  Official ranking, index score, maturity level, geographical region, and population of all 19 surveyed entities.
                </p>
              </div>
              <div className="text-xs text-slate-500 font-bold">
                Showing {filteredCities2022.length} of 19 Cities
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left rtl:text-right text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5 w-16 text-center">Rank</th>
                    <th className="px-4 py-3.5">City / Municipality</th>
                    <th className="px-4 py-3.5 w-24 text-center">LOSI Score</th>
                    <th className="px-4 py-3.5 w-24 text-center">Score %</th>
                    <th className="px-4 py-3.5 w-32">LOSI Group</th>
                    <th className="px-4 py-3.5 w-24">Region</th>
                    <th className="px-4 py-3.5 w-32 text-right rtl:text-left">Population (2020)</th>
                    <th className="px-4 py-3.5 w-44">Entity Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCities2022.map((c: any) => (
                    <tr key={c.city_en} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5 text-center font-bold">
                        {c.rank === 1 ? (
                          <span className="w-6 h-6 rounded-full bg-amber-400 text-white font-bold flex items-center justify-center mx-auto text-xs shadow-sm">
                            1
                          </span>
                        ) : (
                          <span className="font-mono text-slate-500">#{c.rank}</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-extrabold text-navy-950 text-xs">
                          {c.city_en}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {c.city_ar}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono font-extrabold text-slate-800 text-xs">
                        {c.score.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono font-bold text-blue-700">
                        {c.score_pct}%
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          c.losi_group === 'High LOSI' 
                            ? 'bg-blue-100 text-blue-800 border border-blue-200' 
                            : (c.losi_group === 'Middle LOSI' ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-rose-100 text-rose-800 border border-rose-200')
                        }`}>
                          {c.losi_group}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-700">
                        {c.region}
                      </td>
                      <td className="px-4 py-3.5 text-right rtl:text-left font-mono font-semibold text-slate-600">
                        {c.population.toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 text-[11px]">
                        {c.type}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Maturity Breakdown Card */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <h4 className="text-xs font-bold text-navy-900 uppercase tracking-wider mb-3">
              Figure 7. Percentage of Cities at Each LOSI Maturity Level (2022)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                <div className="text-xs font-bold text-blue-900">High LOSI (0.50 - 0.75)</div>
                <div className="text-2xl font-black text-blue-700 font-mono mt-1">5.26%</div>
                <div className="text-[11px] text-blue-600 mt-0.5">1 City (Amman Capital)</div>
              </div>

              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-xs font-bold text-amber-900">Middle LOSI (0.25 - 0.50)</div>
                <div className="text-2xl font-black text-amber-700 font-mono mt-1">26.32%</div>
                <div className="text-[11px] text-amber-600 mt-0.5">5 Cities (Irbid, Zarqa, Mafraq, Maan, Quweera)</div>
              </div>

              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                <div className="text-xs font-bold text-rose-900">Low LOSI (0.00 - 0.25)</div>
                <div className="text-2xl font-black text-rose-700 font-mono mt-1">68.42%</div>
                <div className="text-[11px] text-rose-600 mt-0.5">13 Cities (Majority of Municipalities)</div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: 5 CRITERIA RANKINGS (TABLE 2) */}
      {/* ========================================================================= */}
      {activeTab === 'subgroups' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-sm font-extrabold text-navy-900 mb-1">
              Table 2. Leading Cities in Each LOSI 2022 Subgroup
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Top 10 ranked cities in each of the five assessment dimensions of the UN LOSI instrument.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              
              {/* 1. Institutional Framework */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                <div className="flex items-center space-x-2 rtl:space-x-reverse mb-3">
                  <div className="p-1.5 rounded-lg bg-blue-600 text-white">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <h4 className="text-xs font-bold text-navy-950 uppercase tracking-wide">
                    1. Institutional Framework
                  </h4>
                </div>
                <div className="space-y-1.5 text-xs">
                  {subgroup_rankings_2022.institutional_framework.map((item: any, i: number) => (
                    <div key={i} className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0">
                      <span className="font-semibold text-slate-800">{item.city}</span>
                      <span className="font-mono text-[11px] font-bold text-blue-600">Rank #{item.rank}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. Content Provision */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                <div className="flex items-center space-x-2 rtl:space-x-reverse mb-3">
                  <div className="p-1.5 rounded-lg bg-emerald-600 text-white">
                    <FileText className="w-4 h-4" />
                  </div>
                  <h4 className="text-xs font-bold text-navy-950 uppercase tracking-wide">
                    2. Content Provision
                  </h4>
                </div>
                <div className="space-y-1.5 text-xs">
                  {subgroup_rankings_2022.content_provision.map((item: any, i: number) => (
                    <div key={i} className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0">
                      <span className="font-semibold text-slate-800">{item.city}</span>
                      <span className="font-mono text-[11px] font-bold text-emerald-600">Rank #{item.rank}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Services Provision */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                <div className="flex items-center space-x-2 rtl:space-x-reverse mb-3">
                  <div className="p-1.5 rounded-lg bg-purple-600 text-white">
                    <Layers className="w-4 h-4" />
                  </div>
                  <h4 className="text-xs font-bold text-navy-950 uppercase tracking-wide">
                    3. Services Provision
                  </h4>
                </div>
                <div className="space-y-1.5 text-xs">
                  {subgroup_rankings_2022.services_provision.map((item: any, i: number) => (
                    <div key={i} className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0">
                      <span className="font-semibold text-slate-800">{item.city}</span>
                      <span className="font-mono text-[11px] font-bold text-purple-600">Rank #{item.rank}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 p-2 rounded bg-purple-50 text-[10px] text-purple-800 border border-purple-200 leading-relaxed">
                  Only 4 cities qualified for top service provision ranks due to heavy central government centralization.
                </div>
              </div>

              {/* 4. Participation and Engagement */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                <div className="flex items-center space-x-2 rtl:space-x-reverse mb-3">
                  <div className="p-1.5 rounded-lg bg-amber-600 text-white">
                    <Users className="w-4 h-4" />
                  </div>
                  <h4 className="text-xs font-bold text-navy-950 uppercase tracking-wide">
                    4. Participation & Engagement
                  </h4>
                </div>
                <div className="space-y-1.5 text-xs">
                  {subgroup_rankings_2022.participation_engagement.map((item: any, i: number) => (
                    <div key={i} className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0">
                      <span className="font-semibold text-slate-800">{item.city}</span>
                      <span className="font-mono text-[11px] font-bold text-amber-600">Rank #{item.rank}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 5. Technology */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 lg:col-span-2">
                <div className="flex items-center space-x-2 rtl:space-x-reverse mb-3">
                  <div className="p-1.5 rounded-lg bg-teal-600 text-white">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <h4 className="text-xs font-bold text-navy-950 uppercase tracking-wide">
                    5. Technology Criterion
                  </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 text-xs">
                  {subgroup_rankings_2022.technology.map((item: any, i: number) => (
                    <div key={i} className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0">
                      <span className="font-semibold text-slate-800">{item.city}</span>
                      <span className="font-mono text-[11px] font-bold text-teal-600">Rank #{item.rank}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: INDICATOR IMPLEMENTATION RATES (FIGURES 8-17) */}
      {/* ========================================================================= */}
      {activeTab === 'indicators' && (
        <div className="space-y-5">
          
          {/* Sub-selector pills */}
          <div className="flex flex-wrap gap-2 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
            {Object.keys(figureTitles).map((key) => (
              <button
                key={key}
                onClick={() => setSelectedFigure(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  selectedFigure === key
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {figureTitles[key].title.split(':')[0]}
              </button>
            ))}
          </div>

          {/* Active Figure Display Card */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="mb-4">
              <h3 className="text-base font-extrabold text-navy-900">
                {figureTitles[selectedFigure]?.title}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {figureTitles[selectedFigure]?.desc}
              </p>
            </div>

            {/* Indicator Rates Bars */}
            <div className="space-y-3.5">
              {(indicator_implementation_rates_2022[selectedFigure] || []).map((ind: any, i: number) => {
                const rate = ind.rate;
                const barColor = rate >= 60 
                  ? 'bg-emerald-600' 
                  : (rate >= 20 ? 'bg-blue-600' : (rate > 0 ? 'bg-amber-500' : 'bg-slate-300'));

                return (
                  <div key={i} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{ind.indicator}</span>
                      <span className="font-mono font-bold text-slate-700">{rate.toFixed(2)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                        style={{ width: `${Math.max(rate, 1)}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Excluded Services Notice (Figure 6) */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <h4 className="text-xs font-bold text-navy-900 uppercase tracking-wider mb-2 flex items-center space-x-2 rtl:space-x-reverse">
              <Info className="w-4 h-4 text-purple-600" />
              <span>Figure 6. 16 LOSI Services Not Provided at Local Government Level in Jordan (2022)</span>
            </h4>
            <p className="text-xs text-slate-500 mb-3">
              Due to centralized public administration in Jordan, these 16 services were provided exclusively by central ministries rather than municipal authorities:
            </p>
            <div className="flex flex-wrap gap-2">
              {services_excluded_at_local_level.map((s: string, idx: number) => (
                <span key={idx} className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                  {s}
                </span>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: NATIONAL CONTEXT & GLOBAL TRENDS */}
      {/* ========================================================================= */}
      {activeTab === 'national' && (
        <div className="space-y-6">
          
          {/* EGDI & EPI Trajectories */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Figure 3: EGDI World Ranking */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-xs font-bold text-navy-900 uppercase tracking-wider mb-1">
                Figure 3. UN EGDI Ranking for Jordan (2004–2020)
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Jordan peaked at 50th globally in 2008 before declining to 117th in 2020.
              </p>

              <div className="space-y-2">
                {national_context_egdi.map((egdi: any) => (
                  <div key={egdi.year} className="flex items-center text-xs">
                    <span className="w-12 font-mono font-bold text-slate-500">{egdi.year}</span>
                    <div className="flex-1 mx-3 bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      {/* Inverse scale: Rank 1 is top, Rank 150 is bottom */}
                      <div
                        className="bg-blue-600 h-full rounded-full"
                        style={{ width: `${Math.max(10, ((150 - egdi.rank) / 150) * 100)}%` }}
                      ></div>
                    </div>
                    <span className="w-16 text-right rtl:text-left font-mono font-bold text-navy-900">
                      Rank #{egdi.rank}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Figure 5: EPI Ranking */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-xs font-bold text-navy-900 uppercase tracking-wider mb-1">
                Figure 5. UN e-Participation Index (EPI) Ranking (2003–2020)
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Citizen participation peaked at 15th worldwide in 2008 following national portal initiatives.
              </p>

              <div className="space-y-2">
                {national_context_epi.map((epi: any) => (
                  <div key={epi.year} className="flex items-center text-xs">
                    <span className="w-12 font-mono font-bold text-slate-500">{epi.year}</span>
                    <div className="flex-1 mx-3 bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-600 h-full rounded-full"
                        style={{ width: `${Math.max(10, ((160 - epi.rank) / 160) * 100)}%` }}
                      ></div>
                    </div>
                    <span className="w-16 text-right rtl:text-left font-mono font-bold text-navy-900">
                      Rank #{epi.rank}
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Amman Global Benchmark (Figure 2) */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-xs font-bold text-navy-900 uppercase tracking-wider mb-2">
              Figure 2. 2020 Local Online Service Index for Amman in Global UN Survey
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              In the global 2020 UN E-Government Survey of 86 world cities, Amman scored 0.3865 (Rank 47):
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
                <span className="text-[11px] text-blue-900 font-bold">Amman (Capital)</span>
                <div className="text-xl font-black text-blue-700 font-mono mt-0.5">0.3865</div>
                <span className="text-[10px] text-blue-600">Rank #47 of 86 World Cities</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] text-slate-700 font-bold">Sub-Region Average</span>
                <div className="text-xl font-black text-slate-800 font-mono mt-0.5">0.3800</div>
                <span className="text-[10px] text-slate-500">Western Asia Sub-Region</span>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
                <span className="text-[11px] text-indigo-900 font-bold">Regional Leader (Shanghai)</span>
                <div className="text-xl font-black text-indigo-700 font-mono mt-0.5">0.7750</div>
                <span className="text-[10px] text-indigo-600">Asian Regional Benchmark</span>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-[11px] text-emerald-900 font-bold">World Leader (Madrid)</span>
                <div className="text-xl font-black text-emerald-700 font-mono mt-0.5">0.9625</div>
                <span className="text-[10px] text-emerald-600">Global Highest Ranking</span>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: STRATEGIC RECOMMENDATIONS */}
      {/* ========================================================================= */}
      {activeTab === 'recommendations' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-sm font-extrabold text-navy-900 mb-1">
              Policy Recommendations for Local Electronic Government in Jordan
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Actionable recommendations developed by the UN DESA & Al-Balqa' Applied University research team in Section 4.2 of the report:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {strategic_recommendations_2022.map((rec: any, idx: number) => (
                <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center font-mono">
                      {idx + 1}
                    </span>
                    <h4 className="text-xs font-bold text-navy-950">{rec.area}</h4>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {rec.recommendation}
                  </p>
                  <div className="pt-2 border-t border-slate-200 text-[11px] text-rose-700 font-medium">
                    <strong className="text-slate-600">Baseline Deficit:</strong> {rec.gap_addressed}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
