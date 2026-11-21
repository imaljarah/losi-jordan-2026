import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  Printer,
  Download,
  ArrowLeft,
  Building2,
  ExternalLink,
  Award,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  XCircle,
  FileSpreadsheet
} from 'lucide-react';

interface MunicipalityReportProps {
  municipalityId: string;
  onBack: () => void;
}

export const MunicipalityReport: React.FC<MunicipalityReportProps> = ({ municipalityId, onBack }) => {
  const { t } = useLanguage();
  const { role, evaluator } = useAuth();
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = async () => {
    try {
      const res = await fetch(`/api/reports/municipality/${municipalityId}`);
      if (res.ok) {
        setReportData(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [municipalityId]);

  const handlePrint = () => {
    window.print();
  };

  if (loading || !reportData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center space-y-2">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-semibold text-slate-500">Generating Official Assessment Report...</span>
        </div>
      </div>
    );
  }

  const { municipality, evaluators, totalScore, scorePercentage, domainScores, strongDomains, weakDomains, priorityOpportunities, detailedAnswers, generatedDate } = reportData;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      
      {/* Action Bar (Hidden when printing) */}
      <div className="flex items-center justify-between no-print bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <button
          onClick={onBack}
          className="inline-flex items-center space-x-1.5 rtl:space-x-reverse text-xs font-bold text-slate-700 hover:text-navy-900"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>Back to Municipalities</span>
        </button>

        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <button
            onClick={() => window.location.href = '/api/export/excel/complete-dataset'}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center space-x-1 rtl:space-x-reverse"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Download Excel</span>
          </button>
          <button
            onClick={handlePrint}
            className="px-4 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold flex items-center space-x-1 rtl:space-x-reverse shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* REPORT DOCUMENT CONTAINER */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-8 sm:p-12 space-y-8">
        
        {/* Report Official Header */}
        <div className="border-b-2 border-navy-900 pb-6 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <div className="text-[11px] font-bold tracking-widest text-blue-700 uppercase">
              Hashemite Kingdom of Jordan • Digital Government Assessment
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-950 mt-1">
              {municipality.name_en}
            </h1>
            <div className="text-base font-arabic font-bold text-slate-600 mt-0.5">
              {municipality.name_ar}
            </div>
            <div className="mt-2 flex items-center space-x-2 rtl:space-x-reverse text-xs text-slate-500">
              <span className="font-semibold">Official Portal:</span>
              <a href={municipality.website_url} target="_blank" rel="noreferrer" className="text-blue-600 font-mono underline">
                {municipality.website_url}
              </a>
            </div>
          </div>

          <div className="text-right rtl:text-left text-xs text-slate-500 space-y-1">
            <div><strong>Cycle:</strong> LOSI Jordan 2026</div>
            <div><strong>Date:</strong> {new Date(generatedDate).toLocaleDateString()}</div>
            <div><strong>Entity Type:</strong> {municipality.entity_type}</div>
            <div>
              <strong>Assessor:</strong> {role === 'evaluator' ? (evaluator?.full_name || 'Accredited Assessor') : (evaluators.map((e: any) => e.full_name).join(', ') || 'Lead Assessor')}
            </div>
          </div>
        </div>

        {/* Executive Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Overall LOSI Score</span>
            <div className="text-3xl font-extrabold text-blue-600 font-mono mt-1">
              {scorePercentage}%
            </div>
            <span className="text-xs text-slate-600 font-medium">{totalScore} of 100 Indicators Satisfied</span>
          </div>

          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Evaluation Status</span>
            <div className="text-xl font-extrabold text-navy-900 capitalize mt-2">
              Official Validated
            </div>
            <span className="text-xs text-emerald-600 font-semibold">100% Indicators Audited</span>
          </div>

          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 uppercase">2022 Cohort Status</span>
            <div className="text-xl font-extrabold text-navy-900 mt-2">
              {municipality.status_2022 === 'Yes' ? 'Studied in 2022' : 'New in 2026'}
            </div>
            <span className="text-xs text-slate-500">Benchmark Reference</span>
          </div>
        </div>

        {/* Domain-Level Results */}
        <div className="space-y-3">
          <h2 className="text-sm font-extrabold text-navy-900 uppercase tracking-wider">
            1. Performance by Assessment Domain (6 Categories)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {domainScores.map((d: any) => (
              <div key={d.categoryId} className="p-4 rounded-xl border border-slate-200 bg-white">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-extrabold text-navy-900">{d.name_en}</span>
                  <span className="font-mono font-bold text-blue-600">{d.scorePercentage}%</span>
                </div>
                <div className="text-[11px] font-arabic text-slate-500">{d.name_ar}</div>
                <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
                  <div 
                    className={`h-full rounded-full ${d.scorePercentage >= 50 ? 'bg-emerald-500' : 'bg-blue-600'}`}
                    style={{ width: `${d.scorePercentage}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-500 mt-1 font-mono">
                  {d.yesCount} / {d.totalIndicators} Indicators Fulfilled
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Analysis & Priority Recommendations */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200">
          <div>
            <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center space-x-1 rtl:space-x-reverse mb-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Category Strengths (≥ 50% Compliance)</span>
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {strongDomains.length > 0 ? strongDomains.map((d: any) => (
                <li key={d.categoryId} className="p-2 rounded bg-emerald-50/50 border border-emerald-100 flex justify-between">
                  <span>{d.name_en}</span>
                  <strong className="font-mono">{d.scorePercentage}%</strong>
                </li>
              )) : (
                <li className="text-slate-400 italic">No domain currently exceeds 50% threshold.</li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center space-x-1 rtl:space-x-reverse mb-2">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <span>Priority Digital Improvement Opportunities</span>
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {priorityOpportunities.map((op: any, i: number) => (
                <li key={i} className="p-2 rounded bg-amber-50/50 border border-amber-100">
                  <span className="font-mono font-bold text-blue-700 mr-1.5 rtl:ml-1.5 rtl:mr-0">{op.indicatorCode}:</span>
                  <span>{op.recommendation}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Detailed Evaluation Table (100 Indicators) */}
        <div className="space-y-3 pt-6 border-t border-slate-200">
          <h2 className="text-sm font-extrabold text-navy-900 uppercase tracking-wider">
            2. Detailed Indicator Audit (100 Indicators)
          </h2>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                <tr>
                  <th className="px-3 py-3 w-20">Code</th>
                  <th className="px-3 py-3 w-40">Domain</th>
                  <th className="px-4 py-3">Indicator Question</th>
                  <th className="px-3 py-3 w-24">Answer</th>
                  <th className="px-4 py-3 w-48">Evidence / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {detailedAnswers.map((a: any) => (
                  <tr key={a.indicator_code} className="hover:bg-slate-50/70">
                    <td className="px-3 py-3 font-mono font-extrabold text-blue-600">
                      {a.indicator_code}
                    </td>
                    <td className="px-3 py-3">
                      <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                        {a.category_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-800">
                      {a.question_text}
                    </td>
                    <td className="px-3 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        a.choice === 'yes' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {a.choice} ({a.score})
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[10px] text-slate-500">
                      {a.evidence_url ? (
                        <a href={a.evidence_url} target="_blank" rel="noreferrer" className="text-blue-600 underline truncate block max-w-[180px]">
                          {a.evidence_url}
                        </a>
                      ) : (
                        <span>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
};
