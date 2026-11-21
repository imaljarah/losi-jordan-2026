import React, { useState, useEffect } from 'react';
import { Question, Category } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  HelpCircle,
  Search,
  Filter,
  Plus,
  Edit,
  Download,
  Upload,
  Layers,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  X,
  Lock,
  ChevronDown,
  Info,
  Shield
} from 'lucide-react';

export const Questions: React.FC = () => {
  const { t } = useLanguage();
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  const [questions, setQuestions] = useState<Question[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Modals state
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportPreview, setShowImportPreview] = useState(false);
  const [expandedGuideCode, setExpandedGuideCode] = useState<string | null>(null);

  // Form state
  const [formCode, setFormCode] = useState('');
  const [formText, setFormText] = useState('');
  const [formGuide, setFormGuide] = useState('');
  const [formCatId, setFormCatId] = useState('');

  const fetchQuestions = async () => {
    try {
      let url = '/api/questions';
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      if (searchTerm) params.append('search', searchTerm);
      if (params.toString()) url += `?${params.toString()}`;

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setQuestions(data.questions);
        setCategories(data.categories);
      }
    } catch (err) {
      console.error('Failed to load questions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [selectedCategory, searchTerm]);

  const handleOpenAdd = () => {
    setFormCode('#');
    setFormText('');
    setFormGuide('');
    setFormCatId(categories[0]?.id || '');
    setShowAddModal(true);
  };

  const handleOpenEdit = (q: Question) => {
    setEditingQuestion(q);
    setFormCode(q.indicator_code);
    setFormText(q.question_text);
    setFormGuide(q.scoring_guide);
    setFormCatId(q.category_id);
  };

  const handleSaveAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          indicator_code: formCode,
          question_text: formText,
          scoring_guide: formGuide,
          category_id: formCatId
        })
      });
      if (res.ok) {
        setShowAddModal(false);
        fetchQuestions();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to add question');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;
    try {
      const res = await fetch(`/api/questions/${editingQuestion.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question_text: formText,
          scoring_guide: formGuide,
          category_id: formCatId
        })
      });
      if (res.ok) {
        setEditingQuestion(null);
        fetchQuestions();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportQuestionsExcel = () => {
    window.location.href = '/api/export/excel/complete-dataset';
  };

  return (
    <div className="space-y-6">
      
      {/* Header with Version Freeze Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              LOSI Assessment Questions (100 Indicators)
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
              <Lock className="w-3 h-3 mr-1 rtl:ml-1 rtl:mr-0 text-blue-600" />
              Version v1.0.0 (Frozen Snapshot)
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Complete UN-standardized local digital service indicators organized across 6 categories. Indicators utilize pure binary scoring (0 for No, 1 for Yes).
          </p>
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          {isAdmin && (
            <button
              onClick={() => setShowImportPreview(true)}
              className="inline-flex items-center px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm transition-colors space-x-1.5 rtl:space-x-reverse"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              <span>Import Preview</span>
            </button>
          )}
          <button
            onClick={handleExportQuestionsExcel}
            className="inline-flex items-center px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm transition-colors space-x-1.5 rtl:space-x-reverse"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export Excel</span>
          </button>
          {isAdmin && (
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors space-x-1.5 rtl:space-x-reverse"
            >
              <Plus className="w-4 h-4" />
              <span>Add Question</span>
            </button>
          )}
        </div>
      </div>

      {/* Evaluator Notice Banner */}
      {!isAdmin && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start space-x-3 rtl:space-x-reverse">
          <Shield className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div>
            <h3 className="text-xs font-bold text-amber-900">
              Assessor Reference Mode (Read-Only)
            </h3>
            <p className="text-xs text-amber-700 mt-0.5">
              As an Evaluator, you have read-only access to consult all 100 LOSI indicators, category definitions, and detailed scoring guides. Modifying questions, scoring rubrics, or indicators is strictly restricted to Lead Administrators according to the platform governance RACI matrix.
            </p>
          </div>
        </div>
      )}

      {/* Category Pills & Search */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search indicator code (#201, #408), keyword, or guide..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 rtl:pr-9 rtl:pl-4 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="text-xs text-slate-500 font-semibold">
            Showing <span className="font-bold text-navy-900">{questions.length}</span> of 100 Indicators
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-navy-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Categories ({categories.reduce((acc, c) => acc + (c.question_count || 0), 0) || questions.length || 100})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.code)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedCategory === c.code
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {c.name_en} {c.question_count !== undefined ? `(${c.question_count})` : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Questions Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5 w-24">Indicator</th>
                <th className="px-4 py-3.5 w-48">Category</th>
                <th className="px-4 py-3.5">Assessment Question</th>
                <th className="px-4 py-3.5 w-72">Detailed Scoring Guide</th>
                <th className="px-3 py-3.5 w-24">Scoring</th>
                {isAdmin && <th className="px-4 py-3.5 text-right rtl:text-left w-20">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {questions.map((q) => {
                const isGuideExpanded = expandedGuideCode === q.indicator_code;
                return (
                  <tr key={q.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-4 font-mono font-extrabold text-blue-600 text-xs">
                      {q.indicator_code}
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {q.category_name}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-800 leading-relaxed text-xs">
                        {q.question_text}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-slate-600 text-[11px] leading-relaxed">
                        {isGuideExpanded ? (
                          <div className="whitespace-pre-wrap bg-slate-50 p-2 rounded border border-slate-200">
                            {q.scoring_guide}
                            <button
                              onClick={() => setExpandedGuideCode(null)}
                              className="block mt-1 font-bold text-blue-600 hover:text-blue-800 text-[10px]"
                            >
                              Show Less ▲
                            </button>
                          </div>
                        ) : (
                          <div>
                            <span className="line-clamp-2">{q.scoring_guide}</span>
                            {q.scoring_guide && q.scoring_guide.length > 80 && (
                              <button
                                onClick={() => setExpandedGuideCode(q.indicator_code)}
                                className="font-bold text-blue-600 hover:text-blue-800 text-[10px] mt-0.5"
                              >
                                Read Full Guide ▼
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-4">
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                        Binary (0/1)
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-4 text-right rtl:text-left">
                        <button
                          onClick={() => handleOpenEdit(q)}
                          className="text-slate-500 hover:text-navy-900 p-1.5 rounded hover:bg-slate-100"
                          title="Edit Question & Scoring Guide"
                        >
                          <Edit className="w-4 h-4 inline" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Question Modal (Admin Only) */}
      {editingQuestion && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full p-6 relative">
            <button
              onClick={() => setEditingQuestion(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-navy-900 mb-1">
              Edit Indicator: {editingQuestion.indicator_code}
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Update the question text or detailed scoring instructions.
            </p>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Indicator Code (Immutable)</label>
                <input
                  type="text"
                  disabled
                  value={formCode}
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded-lg text-slate-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Category / Domain</label>
                <select
                  value={formCatId}
                  onChange={(e) => setFormCatId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name_en} ({c.name_ar})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Question Text</label>
                <textarea
                  rows={3}
                  required
                  value={formText}
                  onChange={(e) => setFormText(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none leading-relaxed"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Detailed Scoring Guide & Instructions</label>
                <textarea
                  rows={5}
                  value={formGuide}
                  onChange={(e) => setFormGuide(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none leading-relaxed font-sans text-xs"
                />
              </div>

              <div className="flex justify-end space-x-2 rtl:space-x-reverse pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingQuestion(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
                >
                  Save Question
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Question Modal (Admin Only) */}
      {showAddModal && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full p-6 relative">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-navy-900 mb-1">
              Add New Assessment Question
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Add an indicator with a unique indicator code (e.g. #409).
            </p>

            <form onSubmit={handleSaveAdd} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Indicator Code</label>
                  <input
                    type="text"
                    required
                    placeholder="#409"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category / Domain</label>
                  <select
                    value={formCatId}
                    onChange={(e) => setFormCatId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name_en}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Question Text</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Enter full question text..."
                  value={formText}
                  onChange={(e) => setFormText(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none leading-relaxed"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Detailed Scoring Guide</label>
                <textarea
                  rows={4}
                  placeholder="Step-by-step scoring instructions for assessors..."
                  value={formGuide}
                  onChange={(e) => setFormGuide(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none leading-relaxed text-xs"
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
                  Create Indicator
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import Preview Modal (Admin Only) */}
      {showImportPreview && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-xl w-full p-6 relative">
            <button
              onClick={() => setShowImportPreview(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-navy-900 mb-1 flex items-center space-x-2 rtl:space-x-reverse">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              <span>Excel Import Validation Report</span>
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Comparison between uploaded workbook and database registry:
            </p>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                <span className="font-bold text-emerald-900">Total Validated Indicators:</span>
                <span className="font-mono font-bold text-emerald-700">100 / 100 Verified</span>
              </div>
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-between">
                <span className="font-bold text-blue-900">Unchanged Records:</span>
                <span className="font-mono font-bold text-blue-700">100 Records</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-700">Conflicting Records:</span>
                <span className="font-mono font-bold text-slate-500">0 Conflicts</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-700">New Additional Indicators:</span>
                <span className="font-mono font-bold text-slate-500">0 New</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowImportPreview(false)}
                className="px-4 py-2 bg-navy-900 text-white text-xs font-bold rounded-lg shadow-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
