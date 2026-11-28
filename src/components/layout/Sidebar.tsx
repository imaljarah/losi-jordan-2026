import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  LayoutDashboard,
  Building2,
  ClipboardList,
  HelpCircle,
  Users,
  UserCheck,
  GitMerge,
  BarChart3,
  FileSpreadsheet,
  Settings,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  LogOut,
  History,
  User as UserIcon
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab, isOpen, onClose }) => {
  const { role, user, evaluator, logout } = useAuth();
  const { t } = useLanguage();

  const [counts, setCounts] = useState<{
    municipalities?: number;
    evaluators?: number;
    assignments?: number;
    questions?: number;
  }>({
    municipalities: 16,
    evaluators: 12,
    assignments: 8,
    questions: 100
  });

  const fetchCounts = async () => {
    try {
      const res = await fetch('/api/dashboard/stats');
      if (res.ok) {
        const data = await res.json();
        setCounts({
          municipalities: data.kpis?.totalMunicipalities ?? 16,
          evaluators: data.kpis?.totalAssessorsAll ?? 12,
          assignments: data.kpis?.totalAssignments !== undefined ? data.kpis.totalAssignments : (data.kpis?.totalAssessments ?? 8),
          questions: data.kpis?.totalQuestions ?? 100
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCounts();
    const handleDataChanged = () => {
      fetchCounts();
    };
    window.addEventListener('losi-data-changed', handleDataChanged);
    const interval = setInterval(fetchCounts, 8000);
    return () => {
      window.removeEventListener('losi-data-changed', handleDataChanged);
      clearInterval(interval);
    };
  }, []);

  const adminNavItems = [
    { id: 'dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { id: 'municipalities', label: t('nav.municipalities'), icon: Building2, badge: String(counts.municipalities ?? 16) },
    { id: 'questions', label: t('nav.questions'), icon: HelpCircle, badge: String(counts.questions ?? 100) },
    { id: 'evaluators', label: t('nav.evaluators'), icon: Users, badge: String(counts.evaluators ?? 12) },
    { id: 'assignments', label: t('nav.assignments'), icon: UserCheck, badge: counts.assignments !== undefined ? String(counts.assignments) : undefined },
    { id: 'reviews', label: t('nav.reviews'), icon: GitMerge, badge: 'Reconcile' },
    { id: 'results', label: t('nav.results'), icon: BarChart3 },
    { id: 'analytics_2022', label: t('nav.analytics_2022'), icon: History, badge: '2022' },
    { id: 'reports', label: t('nav.reports'), icon: FileSpreadsheet },
    { id: 'raci_matrix', label: t('nav.raci_matrix'), icon: ShieldCheck },
    { id: 'settings', label: t('nav.settings'), icon: Settings },
    { id: 'profile', label: t('nav.profile'), icon: UserIcon },
  ];

  const evaluatorNavItems = [
    { id: 'my_assignments', label: t('nav.my_assignments'), icon: ClipboardList },
    { id: 'my_results', label: t('nav.my_results'), icon: BarChart3 },
    { id: 'questions_reference', label: t('nav.questions'), icon: HelpCircle, badge: String(counts.questions ?? 100) },
    { id: 'raci_matrix', label: t('nav.raci_matrix'), icon: ShieldCheck },
    { id: 'profile', label: t('nav.profile'), icon: UserIcon },
  ];

  const navItems = role === 'admin' ? adminNavItems : evaluatorNavItems;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar container */}
      <aside className={`
        fixed top-0 bottom-0 z-50 w-64 bg-navy-950 text-slate-100 flex flex-col transition-transform duration-200 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        rtl:${isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
        border-r rtl:border-l rtl:border-r-0 border-navy-800 shadow-xl no-print
      `}>
        {/* Sidebar Header */}
        <div className="h-16 flex items-center px-6 bg-navy-900 border-b border-navy-800">
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <div className="p-1.5 rounded-md bg-blue-600 text-white">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">
                LOSI Jordan
              </h2>
              <span className="text-[10px] text-teal-400 font-semibold uppercase tracking-wider">
                UN LOSI Framework
              </span>
            </div>
          </div>
        </div>

        {/* Current Cycle Badge */}
        <div className="px-4 py-3 bg-navy-900/60 border-b border-navy-800/80">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="text-[11px] text-slate-400 font-medium">Cycle:</span>
            <span className="font-bold text-teal-300">Jordan 2026</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-300 mt-1">
            <span className="text-[11px] text-slate-400 font-medium">Model:</span>
            <span className="font-mono text-[10px] bg-navy-800 px-1.5 py-0.5 rounded text-slate-300">Binary (0/1)</span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onClose();
                }}
                className={`
                  w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all
                  ${isActive 
                    ? 'bg-blue-600 text-white shadow-md' 
                    : 'text-slate-300 hover:bg-navy-800/80 hover:text-white'
                  }
                `}
              >
                <div className="flex items-center space-x-3 rtl:space-x-reverse">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`
                    text-[10px] font-bold px-1.5 py-0.5 rounded
                    ${isActive ? 'bg-blue-700 text-white' : 'bg-navy-800 text-slate-300'}
                  `}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom User Card & Quick Links */}
        <div className="p-4 bg-navy-900 border-t border-navy-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="font-medium">Active Session:</span>
            <span className="text-emerald-400 font-semibold capitalize">{role}</span>
          </div>

          <button
            onClick={() => {
              onSelectTab('profile');
              onClose();
            }}
            className="w-full text-left rtl:text-right group p-2 -mx-2 rounded-xl hover:bg-navy-800 transition-colors flex items-center space-x-3 rtl:space-x-reverse cursor-pointer"
            title={t('nav.profile')}
          >
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.fullName}
                className="w-9 h-9 rounded-full object-cover ring-2 ring-blue-500 shadow-xs shrink-0 group-hover:scale-105 transition-transform"
              />
            ) : (
              <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs text-white shrink-0 group-hover:scale-105 transition-transform ${
                role === 'admin' ? 'bg-blue-600' : 'bg-emerald-600'
              }`}>
                <UserIcon className="w-4 h-4" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-white truncate group-hover:text-blue-300 transition-colors">
                {user?.fullName || evaluator?.full_name}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {user?.email}
              </div>
            </div>
          </button>

          {/* Sign Out Button in Sidebar */}
          <button
            onClick={() => {
              logout();
              onClose();
            }}
            className="w-full mt-3 flex items-center justify-center space-x-2 rtl:space-x-reverse px-3 py-2 rounded-lg bg-navy-800 hover:bg-rose-900/60 text-slate-300 hover:text-white border border-navy-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-400" />
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      </aside>
    </>
  );
};
