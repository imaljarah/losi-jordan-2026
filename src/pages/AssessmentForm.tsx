import React, { useState, useEffect, useRef } from 'react';
import { Question, Category, AssessmentAnswer } from '../types';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  Building2,
  ExternalLink,
  Save,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Send,
  Lock,
  ArrowLeft,
  Filter,
  Check,
  X,
  Link as LinkIcon,
  MessageSquare,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';

interface AssessmentFormProps {
  assessmentId: string;
  onBack: () => void;
}

export const AssessmentForm: React.FC<AssessmentFormProps> = ({ assessmentId, onBack }) => {
  const { user, evaluator, role } = useAuth();
  const { t } = useLanguage();

  const [assessment, setAssessment] = useState<any>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [answers, setAnswers] = useState<Record<string, AssessmentAnswer>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unanswered' | 'yes' | 'no' | 'missing_evidence'>('all');
  const [loading, setLoading] = useState(true);

  // Autosave status
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  // Pre-submission modal
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Quick jump drawer
  const [showJumpDrawer, setShowJumpDrawer] = useState(false);

  // Fetch assessment payload
  const fetchAssessmentData = async () => {
    try {
      const res = await fetch(`/api/evaluator/assessments/${assessmentId}`);
      if (res.ok) {
        const data = await res.json();
        setAssessment(data.assessment);
        setQuestions(data.questions);
        setCategories(data.categories);
        setAnswers(data.answers || {});
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssessmentData();
  }, [assessmentId]);

  const isLocked = assessment?.status === 'submitted' || assessment?.status === 'approved';

  // Save an answer
  const saveAnswer = async (questionId: string, answerChoice: 'yes' | 'no' | null, evidenceUrl?: string, comments?: string) => {
    if (isLocked) return;

    setSaveStatus('saving');

    // Update local state immediately
    const updatedAnswer: AssessmentAnswer = {
      score: answerChoice === 'yes' ? 1 : (answerChoice === 'no' ? 0 : null),
      answer_choice: answerChoice,
      evidence_url: evidenceUrl !== undefined ? evidenceUrl : (answers[questionId]?.evidence_url || ''),
      comments: comments !== undefined ? comments : (answers[questionId]?.comments || '')
    };

    setAnswers(prev => ({
      ...prev,
      [questionId]: updatedAnswer
    }));

    try {
      const res = await fetch(`/api/evaluator/assessments/${assessmentId}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question_id: questionId,
          answer_choice: answerChoice,
          evidence_url: updatedAnswer.evidence_url,
          comments: updatedAnswer.comments,
          evaluator_id: evaluator?.id
        })
      });

      if (res.ok) {
        const data = await res.json();
        setSaveStatus('saved');
        setLastSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        // Update assessment stats in state
        if (data.stats) {
          setAssessment((prev: any) => ({
            ...prev,
            raw_score: data.stats.rawScore,
            percentage_score: data.stats.percentageScore,
            total_yes: data.stats.totalYes,
            total_no: data.stats.totalNo,
            total_unanswered: data.stats.totalUnanswered
          }));
        }
        window.dispatchEvent(new Event('losi-data-changed'));
      } else {
        setSaveStatus('error');
      }
    } catch (err) {
      console.error(err);
      setSaveStatus('error');
    }
  };

  // Filter questions for navigation
  const filteredQuestions = questions.filter(q => {
    if (selectedCategoryFilter !== 'all' && q.category_code !== selectedCategoryFilter && q.category_id !== selectedCategoryFilter) {
      return false;
    }
    const ans = answers[q.id];
    if (statusFilter === 'unanswered') {
      return !ans || ans.answer_choice === null;
    }
    if (statusFilter === 'yes') {
      return ans?.answer_choice === 'yes';
    }
    if (statusFilter === 'no') {
      return ans?.answer_choice === 'no';
    }
    if (statusFilter === 'missing_evidence') {
      return ans?.answer_choice === 'yes' && (!ans.evidence_url || ans.evidence_url.trim() === '');
    }
    return true;
  });

  const currentQuestion = filteredQuestions[currentIndex] || questions[0];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;

  // Navigation handlers
  const handleNext = () => {
    if (currentIndex < filteredQuestions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  // Pre-submission check
  const handleOpenSubmit = () => {
    // Check if unanswered remain
    const unansweredList = questions.filter(q => !answers[q.id] || answers[q.id].answer_choice === null);
    const missingEvidenceList = questions.filter(q => {
      const ans = answers[q.id];
      return ans?.answer_choice === 'yes' && (!ans.evidence_url || ans.evidence_url.trim() === '');
    });

    if (unansweredList.length > 0 && missingEvidenceList.length > 0) {
      setSubmitError(`Cannot submit: There are ${unansweredList.length} unassessed indicator(s) and ${missingEvidenceList.length} indicator(s) scored "Yes" missing the mandatory 2026 Reference / Evidence URL.`);
    } else if (unansweredList.length > 0) {
      setSubmitError(`Cannot submit: There are still ${unansweredList.length} unassessed indicator(s). Every indicator must have an explicit Yes or No response.`);
    } else if (missingEvidenceList.length > 0) {
      setSubmitError(`Cannot submit: ${missingEvidenceList.length} indicator(s) scored "Yes" are missing the mandatory 2026 Reference / Evidence URL. Every positive score must include an official evidence URL.`);
    } else {
      setSubmitError(null);
    }
    setShowSubmitModal(true);
  };

  const handleFinalSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/evaluator/assessments/${assessmentId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (res.ok) {
        setShowSubmitModal(false);
        fetchAssessmentData();
        window.dispatchEvent(new Event('losi-data-changed'));
      } else {
        const data = await res.json();
        setSubmitError(data.error || 'Failed to submit evaluation');
      }
    } catch (err) {
      console.error(err);
      setSubmitError('Network error while submitting evaluation');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return; // don't navigate when typing
      }
      if (e.key === 'ArrowRight' || e.key === 'j') {
        handleNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'k') {
        handlePrev();
      } else if (e.key === '1' || e.key === 'y') {
        if (currentQuestion && !isLocked) {
          saveAnswer(currentQuestion.id, 'yes');
        }
      } else if (e.key === '0' || e.key === 'n') {
        if (currentQuestion && !isLocked) {
          saveAnswer(currentQuestion.id, 'no');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, filteredQuestions, currentQuestion, isLocked]);

  if (loading || !assessment) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center space-y-2">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-semibold text-slate-500">Loading Assessment Questionnaire...</span>
        </div>
      </div>
    );
  }

  // Answered counts
  let answeredCount = 0;
  let yesCount = 0;
  let noCount = 0;
  let missingEvidenceCount = 0;
  for (const q of questions) {
    const a = answers[q.id];
    if (a?.answer_choice === 'yes') {
      answeredCount++;
      yesCount++;
      if (!a.evidence_url || a.evidence_url.trim() === '') {
        missingEvidenceCount++;
      }
    } else if (a?.answer_choice === 'no') {
      answeredCount++;
      noCount++;
    }
  }
  const unansweredCount = questions.length - answeredCount;
  const compPercentage = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  return (
    <div className="space-y-4">
      
      {/* Top Header: Municipality Name, Website Link, Evaluator, Autosave Status */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <button
              onClick={() => {
                window.dispatchEvent(new Event('losi-data-changed'));
                onBack();
              }}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
              title="Return to Assignments"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            </button>

            <div>
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <h1 className="text-lg font-extrabold text-navy-900">
                  {assessment.municipality_name}
                </h1>
                <span className="text-xs font-arabic text-slate-500 font-semibold">
                  ({assessment.municipality_name_ar})
                </span>
                {isLocked && (
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 inline-flex items-center space-x-1 rtl:space-x-reverse">
                    <Lock className="w-3 h-3 text-slate-500" />
                    <span>Locked (Submitted)</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500">
                <a
                  href={assessment.website_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 hover:text-blue-800 font-mono inline-flex items-center space-x-1 rtl:space-x-reverse underline font-medium"
                >
                  <span>{assessment.website_url}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <span>•</span>
                <span>Assessor: <strong className="text-slate-700 font-arabic">{assessment.evaluator_name}</strong></span>
                <span>•</span>
                <span>Cycle: <strong>{assessment.cycle_name || 'LOSI Jordan 2026'}</strong></span>
              </div>
            </div>
          </div>

          {/* Right Header Actions: Autosave indicator & Final Submit Button */}
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            
            {/* Autosave Status Badge */}
            <div className="text-xs font-semibold flex items-center space-x-1.5 rtl:space-x-reverse">
              {saveStatus === 'saving' && (
                <span className="text-blue-600 flex items-center">
                  <RotateCcw className="w-3.5 h-3.5 animate-spin mr-1 rtl:ml-1 rtl:mr-0" />
                  <span>Saving...</span>
                </span>
              )}
              {saveStatus === 'saved' && (
                <span className="text-emerald-700 flex items-center bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                  <Check className="w-3.5 h-3.5 mr-1 rtl:ml-1 rtl:mr-0 text-emerald-600" />
                  <span>Saved ({lastSavedAt})</span>
                </span>
              )}
              {saveStatus === 'error' && (
                <span className="text-rose-600 flex items-center bg-rose-50 px-2 py-1 rounded border border-rose-200">
                  <AlertCircle className="w-3.5 h-3.5 mr-1 rtl:ml-1 rtl:mr-0" />
                  <span>Save Error</span>
                </span>
              )}
            </div>

            {/* Submit Button */}
            {!isLocked && (
              <button
                onClick={handleOpenSubmit}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-colors flex items-center space-x-1.5 rtl:space-x-reverse"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Evaluation</span>
              </button>
            )}
          </div>

        </div>

        {/* Progress Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 max-w-xl">
            <div className="flex items-center justify-between text-xs font-semibold mb-1">
              <span className="text-slate-600">Completion Progress:</span>
              <span className="text-navy-900 font-mono font-bold">{answeredCount} of {questions.length} Answered ({compPercentage}%)</span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-300 ${compPercentage === 100 ? 'bg-emerald-500' : 'bg-blue-600'}`}
                style={{ width: `${compPercentage}%` }}
              />
            </div>
          </div>

          <div className="flex items-center space-x-2 rtl:space-x-reverse text-xs">
            <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
              {yesCount} Yes (1)
            </span>
            <span className="px-2 py-1 rounded bg-slate-100 text-slate-700 font-bold border border-slate-200">
              {noCount} No (0)
            </span>
            <span className="px-2 py-1 rounded bg-amber-50 text-amber-800 font-bold border border-amber-200">
              {unansweredCount} Unanswered
            </span>
            {missingEvidenceCount > 0 && (
              <button
                type="button"
                onClick={() => { setStatusFilter('missing_evidence'); setCurrentIndex(0); }}
                className="px-2 py-1 rounded bg-rose-50 text-rose-700 font-bold border border-rose-300 hover:bg-rose-100 flex items-center space-x-1 rtl:space-x-reverse"
                title="Filter to indicators missing required URL"
              >
                <AlertTriangle className="w-3 h-3 text-rose-600" />
                <span>{missingEvidenceCount} Missing URL</span>
              </button>
            )}
            <button
              onClick={() => setShowJumpDrawer(!showJumpDrawer)}
              className="px-2.5 py-1 rounded bg-navy-900 text-white font-bold hover:bg-navy-800"
            >
              Jump to Indicator
            </button>
          </div>
        </div>
      </div>

      {/* Categories & Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        
        {/* Category Selector Tabs */}
        <div className="flex items-center space-x-1.5 rtl:space-x-reverse overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          <button
            onClick={() => { setSelectedCategoryFilter('all'); setCurrentIndex(0); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
              selectedCategoryFilter === 'all'
                ? 'bg-navy-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Categories ({questions.length})
          </button>
          {categories.map(c => (
            <button
              key={c.id}
              onClick={() => { setSelectedCategoryFilter(c.code); setCurrentIndex(0); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                selectedCategoryFilter === c.code
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {c.name_en}
            </button>
          ))}
        </div>

        {/* Status Filters */}
        <div className="flex items-center space-x-1.5 rtl:space-x-reverse w-full md:w-auto justify-end">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <button
            onClick={() => { setStatusFilter('all'); setCurrentIndex(0); }}
            className={`px-2 py-1 rounded text-xs font-semibold ${
              statusFilter === 'all' ? 'bg-slate-200 text-slate-800' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            All
          </button>
          <button
            onClick={() => { setStatusFilter('unanswered'); setCurrentIndex(0); }}
            className={`px-2 py-1 rounded text-xs font-semibold ${
              statusFilter === 'unanswered' ? 'bg-amber-100 text-amber-800 font-bold' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            Unanswered ({unansweredCount})
          </button>
          <button
            onClick={() => { setStatusFilter('missing_evidence'); setCurrentIndex(0); }}
            className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center space-x-1 rtl:space-x-reverse transition-colors ${
              statusFilter === 'missing_evidence'
                ? 'bg-rose-600 text-white font-bold shadow-sm'
                : missingEvidenceCount > 0
                ? 'bg-rose-50 text-rose-700 border border-rose-300 font-bold hover:bg-rose-100'
                : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <span>Missing URL</span>
            {missingEvidenceCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                statusFilter === 'missing_evidence' ? 'bg-white text-rose-700' : 'bg-rose-600 text-white'
              }`}>
                {missingEvidenceCount}
              </span>
            )}
          </button>
        </div>

      </div>

      {/* Main Assessment Question Card */}
      {currentQuestion ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
          
          {/* Question Indicator Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
              <span className="font-mono font-extrabold text-base bg-blue-50 text-blue-700 px-3 py-1 rounded-lg border border-blue-200">
                {currentQuestion.indicator_code}
              </span>
              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                {currentQuestion.category_name}
              </span>
            </div>

            <div className="text-xs text-slate-400 font-mono font-semibold">
              Question {currentIndex + 1} of {filteredQuestions.length}
            </div>
          </div>

          {/* Question Text */}
          <div>
            <h2 className="text-base sm:text-lg font-bold text-navy-900 leading-relaxed">
              {currentQuestion.question_text}
            </h2>
          </div>

          {/* Detailed Scoring Guide */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center space-x-1.5 rtl:space-x-reverse text-navy-900 font-bold text-xs">
              <HelpCircle className="w-4 h-4 text-blue-600" />
              <span>Official LOSI Scoring Instructions:</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
              {currentQuestion.scoring_guide}
            </p>
          </div>

          {/* Scoring Radio Options: YES / NO / UNANSWERED */}
          <div className="space-y-3 pt-2">
            <label className="block text-xs font-extrabold text-navy-900 uppercase tracking-wider">
              Assessor Score (Binary Evaluation):
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              
              {/* YES Option */}
              <button
                type="button"
                disabled={isLocked}
                onClick={() => saveAnswer(currentQuestion.id, 'yes')}
                className={`p-4 rounded-xl border text-left rtl:text-right flex items-center justify-between transition-all ${
                  currentAnswer?.answer_choice === 'yes'
                    ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-400 font-bold text-emerald-900 shadow-sm'
                    : 'border-slate-200 hover:border-emerald-300 hover:bg-slate-50 text-slate-700'
                } ${isLocked ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'}`}
              >
                <div>
                  <div className="text-sm font-extrabold">Yes (1)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Indicator is fully satisfied</div>
                </div>
                <div className={`w-6 h-6 rounded-full border flex items-center justify-center ${
                  currentAnswer?.answer_choice === 'yes' ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300'
                }`}>
                  {currentAnswer?.answer_choice === 'yes' && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
              </button>

              {/* NO Option */}
              <button
                type="button"
                disabled={isLocked}
                onClick={() => saveAnswer(currentQuestion.id, 'no')}
                className={`p-4 rounded-xl border text-left rtl:text-right flex items-center justify-between transition-all ${
                  currentAnswer?.answer_choice === 'no'
                    ? 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-400 font-bold text-rose-900 shadow-sm'
                    : 'border-slate-200 hover:border-rose-300 hover:bg-slate-50 text-slate-700'
                } ${isLocked ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'}`}
              >
                <div>
                  <div className="text-sm font-extrabold">No (0)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Indicator is not present / unsatisfied</div>
                </div>
                <div className={`w-6 h-6 rounded-full border flex items-center justify-center ${
                  currentAnswer?.answer_choice === 'no' ? 'bg-rose-600 border-rose-600 text-white' : 'border-slate-300'
                }`}>
                  {currentAnswer?.answer_choice === 'no' && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
              </button>

              {/* Explicit Not Yet Assessed */}
              <button
                type="button"
                disabled={isLocked}
                onClick={() => saveAnswer(currentQuestion.id, null)}
                className={`p-4 rounded-xl border text-left rtl:text-right flex items-center justify-between transition-all ${
                  !currentAnswer || currentAnswer.answer_choice === null
                    ? 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-300 font-bold text-amber-900 shadow-sm'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                } ${isLocked ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'}`}
              >
                <div>
                  <div className="text-sm font-bold">Not Yet Assessed</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Distinct unassessed state</div>
                </div>
                <div className={`w-6 h-6 rounded-full border flex items-center justify-center ${
                  !currentAnswer || currentAnswer.answer_choice === null ? 'bg-amber-500 border-amber-500 text-white' : 'border-slate-300'
                }`}>
                  {(!currentAnswer || currentAnswer.answer_choice === null) && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
              </button>

            </div>
          </div>

          {/* Evidence URL */}
          <div className="space-y-1.5 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center space-x-1.5 rtl:space-x-reverse">
                <LinkIcon className="w-3.5 h-3.5 text-blue-600" />
                <span>2026 Reference / Evidence URL</span>
                <span className="text-rose-600 font-bold ml-1.5 rtl:mr-1.5">* (Required / إلزامي)</span>
              </label>

              {currentAnswer?.answer_choice === 'yes' && (!currentAnswer?.evidence_url || currentAnswer.evidence_url.trim() === '') ? (
                <span className="text-[11px] font-bold text-rose-600 flex items-center bg-rose-50 px-2.5 py-0.5 rounded border border-rose-200 animate-pulse">
                  <AlertTriangle className="w-3.5 h-3.5 mr-1 rtl:ml-1 rtl:mr-0 inline text-rose-600" />
                  Required for Yes (1)
                </span>
              ) : currentAnswer?.evidence_url && currentAnswer.evidence_url.trim() !== '' ? (
                <span className="text-[11px] font-bold text-emerald-700 flex items-center bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  <Check className="w-3.5 h-3.5 mr-1 rtl:ml-1 rtl:mr-0 text-emerald-600" />
                  Evidence Attached
                </span>
              ) : (
                <span className="text-[11px] text-slate-400">
                  Official municipal portal or service webpage URL
                </span>
              )}
            </div>

            <div className="relative">
              <input
                type="url"
                required={currentAnswer?.answer_choice === 'yes'}
                disabled={isLocked}
                placeholder="e.g. http://www.salt.gov.jo/services/permits"
                value={currentAnswer?.evidence_url || ''}
                onChange={(e) => saveAnswer(currentQuestion.id, currentAnswer?.answer_choice || null, e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg text-xs font-mono focus:ring-2 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 transition-colors ${
                  currentAnswer?.answer_choice === 'yes' && (!currentAnswer?.evidence_url || currentAnswer.evidence_url.trim() === '')
                    ? 'border-rose-400 bg-rose-50/20 focus:ring-rose-500 focus:border-rose-500'
                    : 'border-slate-300 focus:ring-blue-500'
                } ${assessment.website_url && !isLocked && (!currentAnswer?.evidence_url || currentAnswer.evidence_url.trim() === '') ? 'pr-32 rtl:pl-32 rtl:pr-3' : (currentAnswer?.evidence_url && currentAnswer.evidence_url.trim() !== '' ? 'pr-24 rtl:pl-24 rtl:pr-3' : '')}`}
              />

              {assessment.website_url && !isLocked && (!currentAnswer?.evidence_url || currentAnswer.evidence_url.trim() === '') && (
                <button
                  type="button"
                  onClick={() => saveAnswer(currentQuestion.id, currentAnswer?.answer_choice || null, assessment.website_url)}
                  className="absolute right-2 rtl:left-2 rtl:right-auto top-1/2 -translate-y-1/2 text-[10px] bg-slate-100 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 text-slate-600 px-2 py-0.5 rounded border border-slate-200 font-bold transition-colors"
                  title="Autofill with municipal website URL"
                >
                  + Use Portal URL
                </button>
              )}

              {currentAnswer?.evidence_url && currentAnswer.evidence_url.trim() !== '' && (
                <a
                  href={currentAnswer.evidence_url.startsWith('http') ? currentAnswer.evidence_url : `https://${currentAnswer.evidence_url}`}
                  target="_blank"
                  rel="noreferrer"
                  className="absolute right-2 rtl:left-2 rtl:right-auto top-1/2 -translate-y-1/2 text-[10px] bg-blue-50 hover:bg-blue-100 text-blue-700 px-2 py-0.5 rounded border border-blue-200 font-bold flex items-center space-x-1 rtl:space-x-reverse"
                  title="Open and test link in new tab"
                >
                  <span>Test Link</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
            </div>

            {currentAnswer?.answer_choice === 'yes' && (!currentAnswer?.evidence_url || currentAnswer.evidence_url.trim() === '') && (
              <p className="text-[11px] text-rose-600 font-semibold flex items-center">
                <AlertCircle className="w-3 h-3 mr-1 rtl:ml-1 rtl:mr-0 inline flex-shrink-0" />
                2026 Reference / Evidence URL is required. Please provide the exact municipal webpage or service link.
              </p>
            )}
          </div>

          {/* Assessor Comments / Notes */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800 flex items-center space-x-1.5 rtl:space-x-reverse">
              <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
              <span>Assessor Comments & Findings</span>
            </label>
            <textarea
              rows={3}
              disabled={isLocked}
              placeholder="Record specific observations, service portal pathways, or reasons for scoring..."
              value={currentAnswer?.comments || ''}
              onChange={(e) => saveAnswer(currentQuestion.id, currentAnswer?.answer_choice || null, currentAnswer?.evidence_url, e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
            />
          </div>

          {/* Navigation & Action Footer */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center space-x-1.5 rtl:space-x-reverse"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
              <span>Previous</span>
            </button>

            <div className="text-xs text-slate-400 font-semibold hidden sm:block">
              Shortcuts: <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border text-[10px]">1/Y</kbd> Yes, <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border text-[10px]">0/N</kbd> No, <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border text-[10px]">← / →</kbd> Navigate
            </div>

            <button
              onClick={handleNext}
              disabled={currentIndex === filteredQuestions.length - 1}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed flex items-center space-x-1.5 rtl:space-x-reverse shadow-sm"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>

        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs">
          <p className="font-bold text-slate-600">No questions match the current filter.</p>
          <button
            onClick={() => { setSelectedCategoryFilter('all'); setStatusFilter('all'); }}
            className="mt-2 text-blue-600 hover:text-blue-800 font-bold"
          >
            Reset all filters
          </button>
        </div>
      )}

      {/* Jump To Indicator Drawer */}
      {showJumpDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex justify-end">
          <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-extrabold text-navy-900 text-base">
                Jump to Indicator ({questions.length} Total)
              </h3>
              <button
                onClick={() => setShowJumpDrawer(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2 mt-4">
              {questions.map((q, idx) => {
                const ans = answers[q.id];
                const isYes = ans?.answer_choice === 'yes';
                const isNo = ans?.answer_choice === 'no';
                const isMissingUrl = isYes && (!ans?.evidence_url || ans.evidence_url.trim() === '');
                const isCurrent = currentQuestion?.id === q.id;

                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      // find index in filteredQuestions or reset filters
                      const fIdx = filteredQuestions.findIndex(fq => fq.id === q.id);
                      if (fIdx !== -1) {
                        setCurrentIndex(fIdx);
                      } else {
                        setSelectedCategoryFilter('all');
                        setStatusFilter('all');
                        setCurrentIndex(idx);
                      }
                      setShowJumpDrawer(false);
                    }}
                    className={`py-2 px-1 text-center rounded font-mono text-[11px] font-bold border transition-colors relative ${
                      isCurrent
                        ? 'ring-2 ring-blue-600 border-blue-600'
                        : isMissingUrl
                        ? 'bg-rose-50 text-rose-800 border-rose-400 ring-1 ring-rose-300'
                        : isYes
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                        : isNo
                        ? 'bg-slate-100 text-slate-700 border-slate-300'
                        : 'bg-amber-100 text-amber-900 border-amber-300'
                    }`}
                  >
                    {q.indicator_code}
                    {isMissingUrl && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-600 rounded-full border border-white" title="Missing required 2026 Reference URL" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Pre-submission Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 relative">
            <button
              onClick={() => setShowSubmitModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            
            <h2 className="text-lg font-bold text-navy-900 mb-1 flex items-center space-x-2 rtl:space-x-reverse">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Submit Evaluation: {assessment.municipality_name}</span>
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Please review your evaluation summary before final submission.
            </p>

            {submitError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 mb-4 flex items-start space-x-2 rtl:space-x-reverse">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="space-y-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-600">Total Indicators Evaluated:</span>
                <span className="font-mono font-bold text-navy-900">{answeredCount} / {questions.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-600">Positive Answers (Yes):</span>
                <span className="font-mono font-bold text-emerald-600">{yesCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-600">Negative Answers (No):</span>
                <span className="font-mono font-bold text-slate-700">{noCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-600">Unanswered Indicators:</span>
                <span className={`font-mono font-bold ${unansweredCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {unansweredCount} {unansweredCount > 0 ? '(Must be 0)' : '✓ None'}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200/60">
                <span className="font-semibold text-slate-600">Missing 2026 Reference / Evidence URLs:</span>
                <span className={`font-mono font-bold ${missingEvidenceCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {missingEvidenceCount} {missingEvidenceCount > 0 ? '(Must be 0 to submit)' : '✓ All Provided'}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-extrabold text-navy-900">
                <span>Final Provisional Score:</span>
                <span className="font-mono">{yesCount} / {questions.length} ({compPercentage}%)</span>
              </div>
            </div>

            {missingEvidenceCount > 0 && (
              <div className="mt-3 p-3 bg-rose-50 rounded-lg border border-rose-200 text-xs flex items-center justify-between">
                <div className="text-rose-800 font-medium">
                  <strong>Action Required:</strong> {missingEvidenceCount} indicator(s) marked Yes require a 2026 Reference URL before this assessment can be submitted.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowSubmitModal(false);
                    setStatusFilter('missing_evidence');
                    setCurrentIndex(0);
                  }}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold text-xs whitespace-nowrap ml-2 rtl:mr-2 rtl:ml-0 shadow-sm"
                >
                  Review Missing ({missingEvidenceCount})
                </button>
              </div>
            )}

            <p className="text-[11px] text-slate-500 mt-4 leading-relaxed">
              <strong>Notice:</strong> Once submitted, this evaluation will be locked and routed to the lead administrator for review, consensus verification, and consolidation into the official national LOSI ranking.
            </p>

            <div className="flex justify-end space-x-2 rtl:space-x-reverse pt-4 border-t border-slate-100 mt-4">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50 text-xs"
              >
                Continue Reviewing
              </button>
              <button
                type="button"
                disabled={unansweredCount > 0 || missingEvidenceCount > 0 || isSubmitting}
                onClick={handleFinalSubmit}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-lg shadow-sm text-xs flex items-center space-x-1.5 rtl:space-x-reverse"
              >
                {isSubmitting ? (
                  <span>Submitting...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm & Submit Final</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
