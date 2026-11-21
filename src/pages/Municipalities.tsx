import React, { useState, useEffect } from 'react';
import { Municipality } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  Building2,
  Search,
  Plus,
  ExternalLink,
  Edit,
  UserPlus,
  FileText,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  AlertTriangle,
  Trash2,
  X
} from 'lucide-react';

interface MunicipalitiesProps {
  onNavigate: (tab: string, contextId?: string) => void;
}

export const Municipalities: React.FC<MunicipalitiesProps> = ({ onNavigate }) => {
  const { t } = useLanguage();
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter2022, setFilter2022] = useState<'all' | '2022' | 'new'>('all');
  
  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMunicipality, setEditingMunicipality] = useState<Municipality | null>(null);
  const [assigningMunicipality, setAssigningMunicipality] = useState<Municipality | null>(null);
  const [municipalityToDelete, setMunicipalityToDelete] = useState<Municipality | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [evaluatorsList, setEvaluatorsList] = useState<any[]>([]);
  const [selectedEvaluators, setSelectedEvaluators] = useState<string[]>([]);

  // Form state
  const [formNameEn, setFormNameEn] = useState('');
  const [formNameAr, setFormNameAr] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formStatus2022, setFormStatus2022] = useState<'Yes' | 'New'>('New');
  const [formEntityType, setFormEntityType] = useState<'Municipality' | 'Authority'>('Municipality');

  const fetchMunicipalities = async () => {
    try {
      const res = await fetch('/api/municipalities');
      if (res.ok) {
        const data = await res.json();
        setMunicipalities(data);
        window.dispatchEvent(new Event('losi-data-changed'));
      }
    } catch (err) {
      console.error('Failed to load municipalities:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEvaluators = async () => {
    try {
      const res = await fetch('/api/evaluators');
      if (res.ok) {
        const data = await res.json();
        setEvaluatorsList(data);
      }
    } catch (err) {
      console.error('Failed to load evaluators:', err);
    }
  };

  useEffect(() => {
    fetchMunicipalities();
    fetchEvaluators();
  }, []);

  const handleOpenAdd = () => {
    setFormNameEn('');
    setFormNameAr('');
    setFormUrl('https://');
    setFormStatus2022('New');
    setFormEntityType('Municipality');
    setShowAddModal(true);
  };

  const handleOpenEdit = (m: Municipality) => {
    setEditingMunicipality(m);
    setFormNameEn(m.name_en);
    setFormNameAr(m.name_ar);
    setFormUrl(m.website_url);
    setFormStatus2022(m.status_2022);
    setFormEntityType(m.entity_type);
  };

  const handleSaveAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/municipalities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name_en: formNameEn,
          name_ar: formNameAr,
          website_url: formUrl,
          status_2022: formStatus2022,
          entity_type: formEntityType
        })
      });
      if (res.ok) {
        setShowAddModal(false);
        fetchMunicipalities();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMunicipality) return;
    try {
      const res = await fetch(`/api/municipalities/${editingMunicipality.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name_en: formNameEn,
          name_ar: formNameAr,
          website_url: formUrl,
          status_2022: formStatus2022,
          entity_type: formEntityType,
          active: true
        })
      });
      if (res.ok) {
        setEditingMunicipality(null);
        fetchMunicipalities();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenAssign = (m: Municipality) => {
    setAssigningMunicipality(m);
    setSelectedEvaluators([]);
  };

  const handleSaveAssign = async () => {
    if (!assigningMunicipality || selectedEvaluators.length === 0) return;
    try {
      const res = await fetch('/api/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          municipality_id: assigningMunicipality.id,
          evaluator_ids: selectedEvaluators
        })
      });
      if (res.ok) {
        setAssigningMunicipality(null);
        fetchMunicipalities();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleDeleteMunicipality = async () => {
    if (!municipalityToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/municipalities/${municipalityToDelete.id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        showToast(`Municipality ${municipalityToDelete.name_en} deleted successfully`);
        setMunicipalityToDelete(null);
        await fetchMunicipalities();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to delete municipality');
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Network error while deleting municipality');
    } finally {
      setIsDeleting(false);
    }
  };

  const filtered = municipalities.filter(m => {
    const matchesSearch = m.name_en.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          m.name_ar.includes(searchTerm) ||
                          m.website_url.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;
    if (filter2022 === '2022') return m.status_2022 === 'Yes';
    if (filter2022 === 'new') return m.status_2022 === 'New';
    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              Jordanian Municipalities & Entities
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
              {municipalities.length} Verified Entities
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Official list of 13 Municipalities and 2 Special Development & Economic Authorities assessed under LOSI Jordan 2026.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors space-x-1.5 rtl:space-x-reverse"
        >
          <Plus className="w-4 h-4" />
          <span>Add Municipality</span>
        </button>
      </div>

      {/* Filters and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search by city name, Arabic name, URL..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 rtl:pr-9 rtl:pl-4 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-semibold text-slate-600">Cohort:</span>
          <div className="inline-flex rounded-lg border border-slate-200 p-1 bg-slate-50 text-xs">
            <button
              onClick={() => setFilter2022('all')}
              className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                filter2022 === 'all' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              All ({municipalities.length})
            </button>
            <button
              onClick={() => setFilter2022('2022')}
              className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                filter2022 === '2022' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              2022 Study ({municipalities.filter(m => m.status_2022 === 'Yes').length})
            </button>
            <button
              onClick={() => setFilter2022('new')}
              className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                filter2022 === 'new' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              New 2026 ({municipalities.filter(m => m.status_2022 === 'New').length})
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5">#</th>
                <th className="px-4 py-3.5">Municipality / Authority</th>
                <th className="px-4 py-3.5">Official Website</th>
                <th className="px-3 py-3.5">2022 Status</th>
                <th className="px-3 py-3.5">Assigned Evaluators</th>
                <th className="px-3 py-3.5">Status</th>
                <th className="px-3 py-3.5">Completion</th>
                <th className="px-3 py-3.5">Latest Score</th>
                <th className="px-4 py-3.5 text-right rtl:text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((m, index) => {
                const comp = Math.round(m.completion_percentage || 0);
                const isCompleted = m.assessment_status === 'submitted' || m.assessment_status === 'approved';
                return (
                  <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-4 font-mono font-bold text-slate-400">
                      {index + 1}
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-extrabold text-navy-900 text-sm">{m.name_en}</div>
                      <div className="text-xs font-arabic text-slate-500 mt-0.5">{m.name_ar}</div>
                      <span className="inline-block mt-1 text-[10px] font-medium px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        {m.entity_type}
                      </span>
                    </td>
                    <td className="px-4 py-4 max-w-xs">
                      <a
                        href={m.website_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center space-x-1 rtl:space-x-reverse text-blue-600 hover:text-blue-800 font-mono text-[11px] underline break-all"
                        title={m.website_url}
                      >
                        <span className="truncate max-w-[200px]">{m.website_url}</span>
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      </a>
                    </td>
                    <td className="px-3 py-4">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        m.status_2022 === 'Yes' 
                          ? 'bg-slate-100 text-slate-700 border border-slate-200' 
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}>
                        {m.status_2022 === 'Yes' ? 'Included in 2022' : 'New in 2026'}
                      </span>
                    </td>
                    <td className="px-3 py-4">
                      {m.assigned_evaluators && m.assigned_evaluators.length > 0 ? (
                        <div className="flex flex-col gap-1">
                          {m.assigned_evaluators.map((evalName, i) => (
                            <span key={i} className="inline-block text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                              {evalName}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-amber-600 text-[11px] font-semibold">Unassigned</span>
                      )}
                    </td>
                    <td className="px-3 py-4">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold capitalize border ${
                        m.assessment_status === 'submitted' || m.assessment_status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : m.assessment_status === 'in_progress'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {m.assessment_status ? m.assessment_status.replace('_', ' ') : 'Not Started'}
                      </span>
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <div className="w-16 bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${comp === 100 ? 'bg-emerald-500' : 'bg-blue-600'}`}
                            style={{ width: `${comp}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] font-bold">{comp}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-4 font-mono font-bold text-navy-900 text-xs">
                      {m.latest_score !== null ? `${m.latest_score}%` : '—'}
                    </td>
                    <td className="px-4 py-4 text-right rtl:text-left space-x-1 rtl:space-x-reverse">
                      <button
                        onClick={() => handleOpenAssign(m)}
                        className="text-slate-600 hover:text-blue-600 p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                        title="Assign Evaluators"
                      >
                        <UserPlus className="w-4 h-4 inline" />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(m)}
                        className="text-slate-600 hover:text-navy-900 p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                        title="Edit Details"
                      >
                        <Edit className="w-4 h-4 inline" />
                      </button>
                      <button
                        onClick={() => onNavigate('report', m.id)}
                        className="text-blue-600 hover:text-blue-800 p-1.5 rounded hover:bg-blue-50 cursor-pointer"
                        title="View Full Report"
                      >
                        <FileText className="w-4 h-4 inline" />
                      </button>
                      <button
                        onClick={() => setMunicipalityToDelete(m)}
                        className="text-slate-400 hover:text-rose-600 p-1.5 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Delete Municipality"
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

      {/* Add Municipality Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 relative">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-navy-900 mb-1">Add New Municipality</h2>
            <p className="text-xs text-slate-500 mb-4">Add a new Jordanian municipal entity to the 2026 assessment registry.</p>
            
            <form onSubmit={handleSaveAdd} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Entity Name (English)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. As-Salt, Irbid, Amman"
                  value={formNameEn}
                  onChange={(e) => setFormNameEn(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 font-arabic">الاسم بالعربية</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. بلدية السلط الكبرى"
                  value={formNameAr}
                  onChange={(e) => setFormNameAr(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-arabic"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Official Website URL</label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Entity Type</label>
                  <select
                    value={formEntityType}
                    onChange={(e: any) => setFormEntityType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="Municipality">Municipality</option>
                    <option value="Authority">Special Authority</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">2022 Study Inclusion</label>
                  <select
                    value={formStatus2022}
                    onChange={(e: any) => setFormStatus2022(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="New">New in 2026</option>
                    <option value="Yes">Included in 2022</option>
                  </select>
                </div>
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
                  Save Municipality
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingMunicipality && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 relative">
            <button
              onClick={() => setEditingMunicipality(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-navy-900 mb-1">Edit Municipality: {editingMunicipality.name_en}</h2>
            <p className="text-xs text-slate-500 mb-4">Modify entity metadata or portal web address.</p>
            
            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Entity Name (English)</label>
                <input
                  type="text"
                  required
                  value={formNameEn}
                  onChange={(e) => setFormNameEn(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 font-arabic">الاسم بالعربية</label>
                <input
                  type="text"
                  required
                  value={formNameAr}
                  onChange={(e) => setFormNameAr(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-arabic"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Official Website URL</label>
                <input
                  type="url"
                  required
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Entity Type</label>
                  <select
                    value={formEntityType}
                    onChange={(e: any) => setFormEntityType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="Municipality">Municipality</option>
                    <option value="Authority">Special Authority</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">2022 Study Inclusion</label>
                  <select
                    value={formStatus2022}
                    onChange={(e: any) => setFormStatus2022(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="Yes">Included in 2022</option>
                    <option value="New">New in 2026</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    const toDelete = editingMunicipality;
                    setEditingMunicipality(null);
                    setMunicipalityToDelete(toDelete);
                  }}
                  className="px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg font-bold inline-flex items-center space-x-1 rtl:space-x-reverse cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Municipality</span>
                </button>

                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <button
                    type="button"
                    onClick={() => setEditingMunicipality(null)}
                    className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Evaluators Modal */}
      {assigningMunicipality && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 relative">
            <button
              onClick={() => setAssigningMunicipality(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-navy-900 mb-1">
              Assign Evaluators: {assigningMunicipality.name_en}
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Select one or multiple assessors to independently evaluate this municipality.
            </p>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {evaluatorsList.map((evaluator) => {
                const isSelected = selectedEvaluators.includes(evaluator.id);
                return (
                  <label
                    key={evaluator.id}
                    className={`flex items-center justify-between p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                      isSelected ? 'border-blue-500 bg-blue-50/50' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center space-x-3 rtl:space-x-reverse">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedEvaluators([...selectedEvaluators, evaluator.id]);
                          } else {
                            setSelectedEvaluators(selectedEvaluators.filter(id => id !== evaluator.id));
                          }
                        }}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <div>
                        <div className="font-bold text-slate-800 font-arabic">{evaluator.full_name}</div>
                        <div className="text-[11px] text-slate-500">{evaluator.email || 'No email specified'}</div>
                      </div>
                    </div>
                    {evaluator.needs_review ? (
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
                        Review Needed
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                        Active
                      </span>
                    )}
                  </label>
                );
              })}
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-100 mt-4 text-xs">
              <span className="font-semibold text-slate-500">
                {selectedEvaluators.length} Assessor(s) Selected
              </span>
              <div className="space-x-2 rtl:space-x-reverse">
                <button
                  type="button"
                  onClick={() => setAssigningMunicipality(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={selectedEvaluators.length === 0}
                  onClick={handleSaveAssign}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-lg shadow-sm"
                >
                  Confirm Assignment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Municipality Confirmation Modal */}
      {municipalityToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 relative border border-slate-200 animate-fadeIn">
            <button
              onClick={() => setMunicipalityToDelete(null)}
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
                  Delete Municipality
                </h3>
                <p className="text-xs text-slate-500">
                  Permanent removal from LOSI 2026 Assessment
                </p>
              </div>
            </div>

            <div className="p-3 bg-rose-50 border border-rose-100 rounded-lg text-xs text-rose-800 space-y-1.5 mb-4">
              <div className="font-bold text-sm">
                Are you sure you want to delete {municipalityToDelete.name_en}?
              </div>
              <div className="text-xs font-arabic text-rose-900">
                {municipalityToDelete.name_ar}
              </div>
              <p className="text-[11px] leading-relaxed text-rose-700">
                This will permanently delete this municipality profile, along with all associated evaluator assignments, assessments, and review records.
              </p>
              <div className="text-[11px] font-mono bg-white/70 px-2 py-1 rounded border border-rose-200 text-rose-900 truncate">
                {municipalityToDelete.website_url}
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 rtl:space-x-reverse pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setMunicipalityToDelete(null)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteMunicipality}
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
                    <span>Yes, Delete Municipality</span>
                  </>
                )}
              </button>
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
