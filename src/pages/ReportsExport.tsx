import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  FileSpreadsheet,
  Download,
  Database,
  Layers,
  Users,
  CheckCircle2,
  Building2,
  HardDriveDownload,
  FileCheck
} from 'lucide-react';

export const ReportsExport: React.FC = () => {
  const { t } = useLanguage();

  const exportCards = [
    {
      title: 'A. Complete Assessment Dataset (.xlsx)',
      description: 'Granular dataset where each row represents an individual evaluated indicator across all 15 municipalities with question text, scoring guide, binary score (0/1), evidence URL, and assessor comments.',
      endpoint: '/api/export/excel/complete-dataset',
      filename: 'LOSI_Jordan_2026_Complete_Dataset.xlsx',
      badge: '1,500 Data Points',
      color: 'bg-blue-50 border-blue-200 text-blue-700'
    },
    {
      title: 'B. Municipality Summary (.xlsx)',
      description: 'Executive summary table with 1 row per municipality containing overall LOSI raw score, percentage, 6 individual domain percentages, completion rates, and national rankings.',
      endpoint: '/api/export/excel/municipality-summary',
      filename: 'LOSI_Jordan_2026_Municipality_Summary.xlsx',
      badge: '15 Municipalities',
      color: 'bg-emerald-50 border-emerald-200 text-emerald-700'
    },
    {
      title: 'C. Evaluator Progress Report (.xlsx)',
      description: 'Assessor assignment tracking workbook listing each evaluator assignment, current evaluation status, total indicators evaluated, provisional scores, and timestamps.',
      endpoint: '/api/export/excel/evaluator-progress',
      filename: 'LOSI_Jordan_2026_Evaluator_Progress.xlsx',
      badge: '12 Evaluators',
      color: 'bg-purple-50 border-purple-200 text-purple-700'
    },
    {
      title: 'D. Indicator-Level Analysis (.xlsx)',
      description: 'Compliance distribution for all 100 LOSI indicators, detailing the exact number and national percentage of Jordanian municipalities satisfying each specific indicator.',
      endpoint: '/api/export/excel/indicator-analysis',
      filename: 'LOSI_Jordan_2026_Indicator_Analysis.xlsx',
      badge: '100 Indicators',
      color: 'bg-amber-50 border-amber-200 text-amber-700'
    },
    {
      title: 'E. Questions & Indicators Registry (.xlsx)',
      description: 'Official UN LOSI questionnaire registry containing all 100 indicators across 6 domains with detailed scoring guides, binary weights, and category distribution summaries.',
      endpoint: '/api/export/excel/questions',
      filename: 'LOSI_Jordan_2026_Questions_Indicators.xlsx',
      badge: '100 Questions & Domains',
      color: 'bg-teal-50 border-teal-200 text-teal-700'
    },
    {
      title: 'F. Full Database Backup (.json)',
      description: 'Complete portable snapshot containing all database tables: categories, questionnaire versions, master questions, municipalities, evaluators, assignments, answers, audit logs, and settings.',
      endpoint: '/api/export/backup',
      filename: `LOSI_Jordan_2026_Full_Backup.json`,
      badge: 'JSON Snapshot',
      color: 'bg-slate-100 border-slate-300 text-slate-800'
    }
  ];

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
          <div className="p-2 rounded-lg bg-emerald-100 text-emerald-800">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              Reports & Excel Data Exports
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Generate standardized Microsoft Excel (.xlsx) and JSON backups preserving UTF-8 Arabic text encoding and UN LOSI compliance standards.
            </p>
          </div>
        </div>
      </div>

      {/* Export Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {exportCards.map((card, i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${card.color}`}>
                  {card.badge}
                </span>
                <FileCheck className="w-4 h-4 text-slate-400" />
              </div>

              <h2 className="text-base font-extrabold text-navy-900 mt-3">
                {card.title}
              </h2>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                {card.description}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-400 truncate max-w-[200px]">
                {card.filename}
              </span>
              <a
                href={card.endpoint}
                download={card.filename}
                className="px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 rtl:space-x-reverse shadow-sm transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};
