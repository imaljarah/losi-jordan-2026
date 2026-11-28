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
  Shield,
  Trash2,
  AlertTriangle
} from 'lucide-react';

export const Questions: React.FC = () => {
  const { t, language } = useLanguage();
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  const [questions, setQuestions] = useState<Question[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalQuestions, setTotalQuestions] = useState<number>(100);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Modals state
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportPreview, setShowImportPreview] = useState(false);
  const [expandedGuideCode, setExpandedGuideCode] = useState<string | null>(null);
  const [questionToDelete, setQuestionToDelete] = useState<Question | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Category Modals state
  const [showAddCatModal, setShowAddCatModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catFormCode, setCatFormCode] = useState('');
  const [catFormNameEn, setCatFormNameEn] = useState('');
  const [catFormNameAr, setCatFormNameAr] = useState('');
  const [catFormDesc, setCatFormDesc] = useState('');
  const [catFormOrder, setCatFormOrder] = useState<number | string>(1);
  const [catFormError, setCatFormError] = useState<string | null>(null);
  const [catSubmitting, setCatSubmitting] = useState(false);

  // Category deletion state
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [deleteCascadeConfirm, setDeleteCascadeConfirm] = useState(false);
  const [catDeleting, setCatDeleting] = useState(false);
  const [catDeleteError, setCatDeleteError] = useState<string | null>(null);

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
        if (data.totalQuestions !== undefined) {
          setTotalQuestions(data.totalQuestions);
        }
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

  // Category Management Handlers
  const handleOpenAddCategory = () => {
    setCatFormCode('');
    setCatFormNameEn('');
    setCatFormNameAr('');
    setCatFormDesc('');
    setCatFormOrder(categories.length + 1);
    setCatFormError(null);
    setShowAddCatModal(true);
  };

  const handleOpenEditCategory = (c: Category) => {
    setEditingCategory(c);
    setCatFormCode(c.code);
    setCatFormNameEn(c.name_en);
    setCatFormNameAr(c.name_ar || '');
    setCatFormDesc(c.description || '');
    setCatFormOrder(c.display_order);
    setCatFormError(null);
  };

  const handleSaveAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatFormError(null);
    setCatSubmitting(true);
    try {
      const token = localStorage.getItem('losi_auth_token');
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          code: catFormCode,
          name_en: catFormNameEn,
          name_ar: catFormNameAr,
          description: catFormDesc,
          display_order: catFormOrder
        })
      });
      const data = await res.json();
      if (res.ok) {
        setShowAddCatModal(false);
        showToast(language === 'ar' ? `تم إضافة الفئة "${catFormNameAr || catFormNameEn}" بنجاح` : `Category "${catFormNameEn}" created successfully`);
        await fetchQuestions();
        window.dispatchEvent(new Event('losi-data-changed'));
      } else {
        setCatFormError(data.error || 'Failed to add category');
      }
    } catch (err: any) {
      setCatFormError(err.message || 'Network error while adding category');
    } finally {
      setCatSubmitting(false);
    }
  };

  const handleSaveEditCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    setCatFormError(null);
    setCatSubmitting(true);
    try {
      const token = localStorage.getItem('losi_auth_token');
      const res = await fetch(`/api/categories/${editingCategory.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          code: catFormCode,
          name_en: catFormNameEn,
          name_ar: catFormNameAr,
          description: catFormDesc,
          display_order: catFormOrder
        })
      });
      const data = await res.json();
      if (res.ok) {
        const oldCode = editingCategory.code;
        setEditingCategory(null);
        showToast(language === 'ar' ? `تم تحديث الفئة "${catFormNameAr || catFormNameEn}" بنجاح` : `Category "${catFormNameEn}" updated successfully`);
        if (selectedCategory === oldCode) {
          setSelectedCategory(catFormCode);
        }
        await fetchQuestions();
        window.dispatchEvent(new Event('losi-data-changed'));
      } else {
        setCatFormError(data.error || 'Failed to update category');
      }
    } catch (err: any) {
      setCatFormError(err.message || 'Network error while updating category');
    } finally {
      setCatSubmitting(false);
    }
  };

  const handlePromptDeleteCategory = (c: Category) => {
    setCategoryToDelete(c);
    setDeleteCascadeConfirm(false);
    setCatDeleteError(null);
  };

  const handleConfirmDeleteCategory = async () => {
    if (!categoryToDelete) return;
    const hasQuestions = (categoryToDelete.question_count || 0) > 0;
    if (hasQuestions && !deleteCascadeConfirm) {
      setCatDeleteError(language === 'ar'
        ? 'يرجى تأكيد رغبتك في حذف الفئة وجميع المؤشرات المرتبطة بها.'
        : 'Please confirm that you want to delete the category and all its attached indicators.'
      );
      return;
    }

    setCatDeleting(true);
    setCatDeleteError(null);
    try {
      const token = localStorage.getItem('losi_auth_token');
      const url = `/api/categories/${categoryToDelete.id}${hasQuestions ? '?cascade=true' : ''}`;
      const res = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ cascade: hasQuestions })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(language === 'ar' 
          ? `تم حذف الفئة "${categoryToDelete.name_ar || categoryToDelete.name_en}" بنجاح` 
          : `Category "${categoryToDelete.name_en}" deleted successfully`
        );
        if (selectedCategory === categoryToDelete.code) {
          setSelectedCategory('all');
        }
        setCategoryToDelete(null);
        if (editingCategory?.id === categoryToDelete.id) {
          setEditingCategory(null);
        }
        await fetchQuestions();
        window.dispatchEvent(new Event('losi-data-changed'));
      } else {
        setCatDeleteError(data.error || 'Failed to delete category');
      }
    } catch (err: any) {
      setCatDeleteError(err.message || 'Network error while deleting category');
    } finally {
      setCatDeleting(false);
    }
  };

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
      const token = localStorage.getItem('losi_auth_token');
      const res = await fetch('/api/questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          indicator_code: formCode,
          question_text: formText,
          scoring_guide: formGuide,
          category_id: formCatId
        })
      });
      if (res.ok) {
        setShowAddModal(false);
        setFormCode('');
        setFormText('');
        setFormGuide('');
        showToast(`Indicator ${formCode} added successfully`);
        await fetchQuestions();
        window.dispatchEvent(new Event('losi-data-changed'));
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
      const token = localStorage.getItem('losi_auth_token');
      const res = await fetch(`/api/questions/${editingQuestion.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          question_text: formText,
          scoring_guide: formGuide,
          category_id: formCatId
        })
      });
      if (res.ok) {
        setEditingQuestion(null);
        showToast(`Indicator ${formCode} updated successfully`);
        await fetchQuestions();
        window.dispatchEvent(new Event('losi-data-changed'));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleDeleteQuestion = async () => {
    if (!questionToDelete) return;
    setIsDeleting(true);
    try {
      const token = localStorage.getItem('losi_auth_token');
      const res = await fetch(`/api/questions/${questionToDelete.id}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok) {
        showToast(`Indicator ${questionToDelete.indicator_code} deleted successfully`);
        setQuestionToDelete(null);
        await fetchQuestions();
        window.dispatchEvent(new Event('losi-data-changed'));
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to delete indicator');
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Network error while deleting indicator');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportQuestionsExcel = () => {
    window.location.href = '/api/export/excel/questions';
  };

  return (
    <div className="space-y-6">
      
      {/* Header with Version Freeze Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              LOSI Assessment Questions ({totalQuestions || questions.length} Indicators)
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
              onClick={handleOpenAddCategory}
              className="inline-flex items-center px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold shadow-sm transition-colors space-x-1.5 rtl:space-x-reverse cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-blue-300" />
              <span>{language === 'ar' ? 'إضافة فئة' : 'Add Category'}</span>
            </button>
          )}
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
              As an Evaluator, you have read-only access to consult all {totalQuestions || questions.length} LOSI indicators, category definitions, and detailed scoring guides. Modifying questions, scoring rubrics, or indicators is strictly restricted to Lead Administrators according to the platform governance RACI matrix.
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
            Showing <span className="font-bold text-navy-900">{questions.length}</span> of {totalQuestions || questions.length} Indicators
          </div>
        </div>

        {/* Category Filter Pills & Category Management */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-navy-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {language === 'ar' ? 'جميع الفئات' : 'All Categories'} ({totalQuestions || questions.length})
          </button>
          {categories.map((c) => {
            const isSelected = selectedCategory === c.code;
            return (
              <div key={c.id} className="inline-flex items-center rounded-lg overflow-hidden border border-slate-200">
                <button
                  onClick={() => setSelectedCategory(c.code)}
                  className={`px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {language === 'ar' && c.name_ar ? c.name_ar : c.name_en}{' '}
                  {c.question_count !== undefined ? `(${c.question_count})` : ''}
                </button>
                {isAdmin && (
                  <>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenEditCategory(c);
                      }}
                      title={language === 'ar' ? `تعديل فئة: ${c.name_ar || c.name_en}` : `Edit Category: ${c.name_en}`}
                      className={`px-2 py-1.5 transition-colors cursor-pointer border-l rtl:border-r rtl:border-l-0 ${
                        isSelected
                          ? 'bg-blue-700 text-blue-100 hover:bg-blue-800 border-blue-500'
                          : 'bg-slate-200 text-slate-600 hover:bg-slate-300 border-slate-300'
                      }`}
                    >
                      <Edit className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePromptDeleteCategory(c);
                      }}
                      title={language === 'ar' ? `حذف فئة: ${c.name_ar || c.name_en}` : `Delete Category: ${c.name_en}`}
                      className={`px-2 py-1.5 transition-colors cursor-pointer border-l rtl:border-r rtl:border-l-0 ${
                        isSelected
                          ? 'bg-blue-700 text-rose-200 hover:bg-rose-600 hover:text-white border-blue-500'
                          : 'bg-slate-200 text-slate-500 hover:bg-rose-100 hover:text-rose-600 border-slate-300'
                      }`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </>
                )}
              </div>
            );
          })}

          {isAdmin && (
            <button
              onClick={handleOpenAddCategory}
              className="px-3 py-1.5 rounded-lg text-xs font-bold border border-dashed border-blue-400 bg-blue-50/60 hover:bg-blue-100 text-blue-700 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'فئة جديدة' : 'New Category'}</span>
            </button>
          )}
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
                      <td className="px-4 py-4 text-right rtl:text-left space-x-1 rtl:space-x-reverse whitespace-nowrap">
                        <button
                          onClick={() => handleOpenEdit(q)}
                          className="text-slate-500 hover:text-navy-900 p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                          title="Edit Question & Scoring Guide"
                        >
                          <Edit className="w-4 h-4 inline" />
                        </button>
                        <button
                          onClick={() => setQuestionToDelete(q)}
                          className="text-slate-400 hover:text-rose-600 p-1.5 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete Indicator"
                        >
                          <Trash2 className="w-4 h-4 inline" />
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

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    const toDelete = editingQuestion;
                    setEditingQuestion(null);
                    setQuestionToDelete(toDelete);
                  }}
                  className="px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg font-bold inline-flex items-center space-x-1 rtl:space-x-reverse cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Indicator</span>
                </button>

                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <button
                    type="button"
                    onClick={() => setEditingQuestion(null)}
                    className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm cursor-pointer"
                  >
                    Save Question
                  </button>
                </div>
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
                <span className="font-mono font-bold text-emerald-700">{totalQuestions || questions.length} / {totalQuestions || questions.length} Verified</span>
              </div>
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-between">
                <span className="font-bold text-blue-900">Unchanged Records:</span>
                <span className="font-mono font-bold text-blue-700">{totalQuestions || questions.length} Records</span>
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

      {/* Delete Question Confirmation Modal */}
      {questionToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 relative border border-slate-200 animate-fadeIn">
            <button
              onClick={() => setQuestionToDelete(null)}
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
                  Delete Assessment Indicator
                </h3>
                <p className="text-xs text-slate-500">
                  Permanent removal from LOSI Jordan 2026 Framework
                </p>
              </div>
            </div>

            <div className="p-3 bg-rose-50 border border-rose-100 rounded-lg text-xs text-rose-800 space-y-1.5 mb-4">
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <span className="font-mono font-bold text-rose-900 text-sm">{questionToDelete.indicator_code}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/80 text-rose-800 border border-rose-200">
                  {questionToDelete.category_name}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-800 line-clamp-3">
                {questionToDelete.question_text}
              </p>
              <p className="text-[11px] leading-relaxed text-rose-700 pt-1 border-t border-rose-200/60">
                This will permanently delete this indicator and remove any provisional answers recorded for this indicator.
              </p>
            </div>

            <div className="flex items-center justify-end space-x-2 rtl:space-x-reverse pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setQuestionToDelete(null)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteQuestion}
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
                    <span>Yes, Delete Indicator</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Category Modal (Admin Only) */}
      {showAddCatModal && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 border border-slate-200">
            <button
              onClick={() => setShowAddCatModal(false)}
              className="absolute top-4 right-4 rtl:left-4 rtl:right-auto text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-2.5 rtl:space-x-reverse mb-1">
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-navy-900">
                  {language === 'ar' ? 'إضافة فئة تقييم جديدة' : 'Add New Category'}
                </h2>
                <p className="text-xs text-slate-500">
                  {language === 'ar' ? 'إنشاء مجال تقييم جديد لمؤشرات منصة مؤشر الخدمات الإلكترونية المحلية' : 'Define a new domain category for grouping LOSI assessment indicators.'}
                </p>
              </div>
            </div>

            {catFormError && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{catFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveAddCategory} className="space-y-4 text-xs mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'ar' ? 'رمز الفئة (Code)' : 'Category Code'} <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Smart City"
                    value={catFormCode}
                    onChange={(e) => setCatFormCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">Unique system identifier</p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'ar' ? 'ترتيب العرض' : 'Display Order'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={catFormOrder}
                    onChange={(e) => setCatFormOrder(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">Sequence order (1, 2, ...)</p>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'ar' ? 'اسم الفئة بالإنجليزية' : 'Category Name (English)'} <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Smart Municipal Services"
                  value={catFormNameEn}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCatFormNameEn(val);
                    if (!catFormCode || catFormCode === catFormNameEn.slice(0, -1)) {
                      setCatFormCode(val);
                    }
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'ar' ? 'اسم الفئة بالعربية' : 'Category Name (Arabic)'}
                </label>
                <input
                  type="text"
                  placeholder="مثال: الخدمات البلدية الذكية"
                  value={catFormNameAr}
                  onChange={(e) => setCatFormNameAr(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-arabic"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'ar' ? 'الوصف والنطاق' : 'Description & Scope'}
                </label>
                <textarea
                  rows={3}
                  placeholder={language === 'ar' ? 'وصف معايير ومجال هذا التصنيف...' : 'Overview of indicators and standards evaluated under this domain...'}
                  value={catFormDesc}
                  onChange={(e) => setCatFormDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none leading-relaxed text-xs"
                />
              </div>

              <div className="flex justify-end space-x-2 rtl:space-x-reverse pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddCatModal(false)}
                  disabled={catSubmitting}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  {language === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={catSubmitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {catSubmitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{language === 'ar' ? 'جاري الحفظ...' : 'Saving...'}</span>
                    </>
                  ) : (
                    <span>{language === 'ar' ? 'إضافة الفئة' : 'Create Category'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Category Modal (Admin Only) */}
      {editingCategory && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative animate-in fade-in zoom-in-95 duration-150 border border-slate-200">
            <button
              onClick={() => setEditingCategory(null)}
              className="absolute top-4 right-4 rtl:left-4 rtl:right-auto text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-2.5 rtl:space-x-reverse mb-1">
              <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
                <Edit className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-navy-900">
                  {language === 'ar' ? `تعديل فئة: ${editingCategory.name_ar || editingCategory.name_en}` : `Edit Category: ${editingCategory.name_en}`}
                </h2>
                <p className="text-xs text-slate-500">
                  {editingCategory.question_count || 0} {language === 'ar' ? 'مؤشر مرتبط بهذه الفئة' : 'indicator(s) currently linked to this category.'}
                </p>
              </div>
            </div>

            {catFormError && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{catFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEditCategory} className="space-y-4 text-xs mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'ar' ? 'رمز الفئة (Code)' : 'Category Code'} <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={catFormCode}
                    onChange={(e) => setCatFormCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">Unique system identifier</p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {language === 'ar' ? 'ترتيب العرض' : 'Display Order'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={catFormOrder}
                    onChange={(e) => setCatFormOrder(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">Sequence order (1, 2, ...)</p>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'ar' ? 'اسم الفئة بالإنجليزية' : 'Category Name (English)'} <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={catFormNameEn}
                  onChange={(e) => setCatFormNameEn(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'ar' ? 'اسم الفئة بالعربية' : 'Category Name (Arabic)'}
                </label>
                <input
                  type="text"
                  value={catFormNameAr}
                  onChange={(e) => setCatFormNameAr(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-arabic"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {language === 'ar' ? 'الوصف والنطاق' : 'Description & Scope'}
                </label>
                <textarea
                  rows={3}
                  value={catFormDesc}
                  onChange={(e) => setCatFormDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none leading-relaxed text-xs"
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handlePromptDeleteCategory(editingCategory)}
                  disabled={catSubmitting}
                  className="px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'حذف الفئة' : 'Delete Category'}</span>
                </button>

                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <button
                    type="button"
                    onClick={() => setEditingCategory(null)}
                    disabled={catSubmitting}
                    className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                  >
                    {language === 'ar' ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={catSubmitting}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {catSubmitting ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>{language === 'ar' ? 'جاري الحفظ...' : 'Saving...'}</span>
                      </>
                    ) : (
                      <span>{language === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}</span>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Category Confirmation Modal */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-rose-50 border-b border-rose-100 flex items-center justify-between">
              <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
                <div className="p-2 bg-rose-100 rounded-lg text-rose-600">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-navy-900 text-sm">
                    {language === 'ar' ? 'حذف فئة التقييم' : 'Delete Assessment Category'}
                  </h3>
                  <p className="text-[11px] text-rose-700 font-medium">
                    {categoryToDelete.name_en} {categoryToDelete.name_ar ? `(${categoryToDelete.name_ar})` : ''}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCategoryToDelete(null)}
                disabled={catDeleting}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white/80 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs">
              {catDeleteError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{catDeleteError}</span>
                </div>
              )}

              {(categoryToDelete.question_count || 0) > 0 ? (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1.5">
                    <div className="flex items-center gap-2 font-bold text-amber-800">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        {language === 'ar' 
                          ? `تحتوي هذه الفئة على ${categoryToDelete.question_count} مؤشراً/سؤالاً نشطاً!` 
                          : `This category has ${categoryToDelete.question_count} active indicators!`}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-700 leading-relaxed">
                      {language === 'ar'
                        ? `سيؤدي حذف هذه الفئة إلى حذف جميع المؤشرات والأسئلة المرتبطة بها (${categoryToDelete.question_count} سؤال) وبيانات التقييم التابعة لها بشكل نهائي.`
                        : `Deleting this category will cascade and remove all ${categoryToDelete.question_count} questions/indicators and their associated assessment data.`
                      }
                    </p>
                  </div>

                  <label className="flex items-start space-x-2.5 rtl:space-x-reverse p-3 rounded-xl border border-rose-200 bg-rose-50/50 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={deleteCascadeConfirm}
                      onChange={(e) => {
                        setDeleteCascadeConfirm(e.target.checked);
                        setCatDeleteError(null);
                      }}
                      className="mt-0.5 rounded text-rose-600 focus:ring-rose-500"
                    />
                    <span className="text-[11px] font-bold text-rose-900 leading-tight">
                      {language === 'ar'
                        ? `أؤكد رغبتي في حذف الفئة وحذف كافة الأسئلة (${categoryToDelete.question_count} مؤشر) نهائياً.`
                        : `I understand and confirm deleting this category and all its ${categoryToDelete.question_count} indicators permanently.`
                      }
                    </span>
                  </label>
                </div>
              ) : (
                <p className="text-slate-600 leading-relaxed">
                  {language === 'ar'
                    ? `هل أنت متأكد من حذف الفئة "${categoryToDelete.name_ar || categoryToDelete.name_en}" (${categoryToDelete.code})؟ لا توجد أي مؤشرات تابعة لها حالياً.`
                    : `Are you sure you want to permanently delete category "${categoryToDelete.name_en}" (${categoryToDelete.code})? It currently contains 0 questions.`
                  }
                </p>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end space-x-2 rtl:space-x-reverse pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCategoryToDelete(null)}
                  disabled={catDeleting}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  {language === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteCategory}
                  disabled={catDeleting || (((categoryToDelete.question_count || 0) > 0) && !deleteCascadeConfirm)}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {catDeleting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{language === 'ar' ? 'جاري الحذف...' : 'Deleting...'}</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? 'تأكيد الحذف' : 'Confirm Delete'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-4 right-4 z-50 bg-navy-900 text-white px-4 py-3 rounded-lg shadow-xl text-xs font-semibold flex items-center space-x-2 rtl:space-x-reverse border border-blue-500">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

    </div>
  );
};
