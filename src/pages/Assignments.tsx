import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  UserCheck,
  Building2,
  Users,
  Plus,
  Trash2,
  ExternalLink,
  Search,
  CheckCircle2,
  Clock,
  X
} from 'lucide-react';

interface AssignmentsProps {
  onNavigate: (tab: string, contextId?: string) => void;
}

export const Assignments: React.FC<AssignmentsProps> = ({ onNavigate }) => {
  const { t } = useLanguage();
  const [assignments, setAssignments] = useState<any[]>([]);
  const [municipalities, setMunicipalities] = useState<any[]>([]);
  const [evaluators, setEvaluators] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'in_progress' | 'submitted' | 'not_started'>('all');

  // New assignment modal
  const [showModal, setShowModal] = useState(false);
  const [selectedMunicipality, setSelectedMunicipality] = useState('');
  const [selectedEvaluators, setSelectedEvaluators] = useState<string[]>([]);

  const fetchData = async () => {
    try {
      const [asgRes, munRes, evalRes] = await Promise.all([
        fetch('/api/assignments'),
        fetch('/api/municipalities'),
        fetch('/api/evaluators')
      ]);
      if (asgRes.ok) {
        setAssignments(await asgRes.json());
      }
      if (munRes.ok) setMunicipalities(await munRes.json());
      if (evalRes.ok) setEvaluators(await evalRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const handleDataChanged = () => {
      fetchData();
    };

    window.addEventListener('losi-data-changed', handleDataChanged);
    // Poll every 5s so when an evaluator submits or saves answers, assignments page updates live
    const interval = setInterval(fetchData, 5000);

    return () => {
      window.removeEventListener('losi-data-changed', handleDataChanged);
      clearInterval(interval);
    };
  }, []);

  const handleOpenModal = () => {
    setSelectedMunicipality(municipalities[0]?.id || '');
    setSelectedEvaluators([]);
    setShowModal(true);
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMunicipality || selectedEvaluators.length === 0) return;
    try {
      const res = await fetch('/api/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          municipality_id: selectedMunicipality,
          evaluator_ids: selectedEvaluators
        })
      });
      if (res.ok) {
        setShowModal(false);
        fetchData();
        window.dispatchEvent(new Event('losi-data-changed'));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    if (!confirm('Are you sure you want to remove this assignment?')) return;
    try {
      const res = await fetch(`/api/assignments/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
        window.dispatchEvent(new Event('losi-data-changed'));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = assignments.filter(a => {
    const matchesSearch = a.municipality_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          a.evaluator_name.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;
    if (filterStatus === 'in_progress') return a.assessment_status === 'in_progress';
    if (filterStatus === 'submitted') return a.assessment_status === 'submitted' || a.assessment_status === 'approved';
    if (filterStatus === 'not_started') return !a.assessment_status || a.assessment_status === 'not_started';
    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              Assessor Assignments & Workload Matrix ({assignments.length} Total)
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
              Cycle 2026
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Assign one or multiple independent evaluators to assess each municipality. Evaluators submit independent evaluations for administrative reconciliation.
          </p>
        </div>

        <button
          onClick={handleOpenModal}
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors space-x-1.5 rtl:space-x-reverse cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Assignment</span>
        </button>
      </div>

      {/* Search and Dynamic Filter Buttons */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search municipality or assessor name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 rtl:pr-9 rtl:pl-4 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              filterStatus === 'all' ? 'bg-navy-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Assignments ({assignments.length})
          </button>
          <button
            onClick={() => setFilterStatus('in_progress')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              filterStatus === 'in_progress' ? 'bg-amber-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            In Progress ({assignments.filter(a => a.assessment_status === 'in_progress').length})
          </button>
          <button
            onClick={() => setFilterStatus('submitted')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              filterStatus === 'submitted' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Submitted ({assignments.filter(a => a.assessment_status === 'submitted' || a.assessment_status === 'approved').length})
          </button>
          <button
            onClick={() => setFilterStatus('not_started')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              filterStatus === 'not_started' ? 'bg-navy-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Not Started ({assignments.filter(a => !a.assessment_status || a.assessment_status === 'not_started').length})
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5">Assigned Municipality</th>
                <th className="px-4 py-3.5">Assessor Name</th>
                <th className="px-4 py-3.5">Assessor Contact</th>
                <th className="px-3 py-3.5">Assessment Status</th>
                <th className="px-3 py-3.5">Indicators Answered</th>
                <th className="px-3 py-3.5">Provisional Score</th>
                <th className="px-4 py-3.5 text-right rtl:text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((asg) => {
                const totalQ = asg.total_questions || 100;
                const isSubmitted = asg.assessment_status === 'submitted' || asg.assessment_status === 'approved';
                const answered = isSubmitted
                  ? totalQ
                  : (asg.total_answered !== undefined
                      ? asg.total_answered
                      : Math.max(0, totalQ - (asg.total_unanswered ?? totalQ)));
                const answeredPct = totalQ > 0 ? Math.round((answered / totalQ) * 100) : 0;
                return (
                  <tr key={asg.assignment_id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-4">
                      <div className="font-extrabold text-navy-900 text-sm">{asg.municipality_name}</div>
                      <div className="text-xs font-arabic text-slate-500">{asg.municipality_name_ar}</div>
                      <a
                        href={asg.website_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center space-x-1 rtl:space-x-reverse text-blue-600 hover:text-blue-800 text-[11px] font-mono mt-0.5"
                      >
                        <span>{asg.website_url}</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-extrabold text-slate-800 font-arabic text-sm">{asg.evaluator_name}</div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-[11px] text-slate-600 font-mono">{asg.evaluator_email || 'No email'}</div>
                    </td>
                    <td className="px-3 py-4">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold capitalize border ${
                        isSubmitted
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : asg.assessment_status === 'in_progress'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {asg.assessment_status ? asg.assessment_status.replace('_', ' ') : 'Not Started'}
                      </span>
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <div className="w-16 bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${answered >= totalQ ? 'bg-emerald-500' : 'bg-blue-600'}`}
                            style={{ width: `${Math.min(100, answeredPct)}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] font-bold">{answered} / {totalQ}</span>
                      </div>
                    </td>
                    <td className="px-3 py-4 font-mono font-bold text-navy-900 text-xs">
                      {Math.round(asg.score_percentage || 0)}%
                    </td>
                    <td className="px-4 py-4 text-right rtl:text-left space-x-2 rtl:space-x-reverse">
                      <button
                        onClick={() => onNavigate('reviews', asg.municipality_id)}
                        className="text-xs font-bold text-blue-600 hover:text-blue-800 underline"
                      >
                        Review
                      </button>
                      <button
                        onClick={() => handleDeleteAssignment(asg.assignment_id)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded"
                        title="Delete Assignment"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Assignment Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-navy-900 mb-1">
              Create Municipality Assignment
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Select target municipality and assign one or more assessors.
            </p>

            <form onSubmit={handleCreateAssignment} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Target Municipality / Authority</label>
                <select
                  value={selectedMunicipality}
                  onChange={(e) => setSelectedMunicipality(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none text-xs"
                >
                  {municipalities.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name_en} ({m.name_ar})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Evaluator(s)</label>
                <div className="space-y-1.5 max-h-56 overflow-y-auto border border-slate-200 rounded-lg p-2 bg-slate-50">
                  {evaluators.map((e) => {
                    const isChecked = selectedEvaluators.includes(e.id);
                    return (
                      <label
                        key={e.id}
                        className={`flex items-center justify-between p-2 rounded cursor-pointer ${
                          isChecked ? 'bg-blue-100/70 border border-blue-300' : 'hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center space-x-2 rtl:space-x-reverse">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(ev) => {
                              if (ev.target.checked) {
                                setSelectedEvaluators([...selectedEvaluators, e.id]);
                              } else {
                                setSelectedEvaluators(selectedEvaluators.filter(id => id !== e.id));
                              }
                            }}
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="font-bold text-slate-800 font-arabic text-xs">{e.full_name}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">{e.email || 'No email'}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end space-x-2 rtl:space-x-reverse pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={selectedEvaluators.length === 0}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-lg shadow-sm"
                >
                  Assign Assessor(s)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
