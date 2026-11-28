import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Globe, Shield, UserCheck, ChevronDown, LogOut, KeyRound, User as UserIcon } from 'lucide-react';
import { ChangePasswordModal } from '../ChangePasswordModal';
import { JordanFlag } from '../JordanFlag';

interface NavbarProps {
  onToggleSidebar: () => void;
  onNavigate?: (tab: string, contextId?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar, onNavigate }) => {
  const { user, evaluator, role, quickSwitch, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [evaluatorsList, setEvaluatorsList] = useState<any[]>([]);

  useEffect(() => {
    if (role === 'admin') {
      const loadEvaluators = () => {
        fetch('/api/evaluators')
          .then((res) => (res.ok ? res.json() : []))
          .then((data) => {
            if (Array.isArray(data)) {
              setEvaluatorsList(data.filter((e) => e.email && e.email.trim() !== ''));
            }
          })
          .catch(() => {});
      };
      loadEvaluators();
      window.addEventListener('losi-data-changed', loadEvaluators);
      return () => window.removeEventListener('losi-data-changed', loadEvaluators);
    }
  }, [role]);

  const handleLanguageToggle = () => {
    setLanguage(language === 'en' ? 'ar' : 'en');
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm no-print lg:pl-64 rtl:lg:pl-0 rtl:lg:pr-64 transition-all duration-200">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Left Section: Branding & Sidebar Toggle */}
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 lg:hidden focus:outline-none"
            aria-label="Toggle Navigation"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            {/* Official Jordan Flag */}
            <JordanFlag className="w-10 h-5.5 rounded shadow-sm border border-slate-300/80" />

            <div>
              <span className="font-extrabold text-navy-900 tracking-tight text-base sm:text-lg">
                LOSI Jordan 2026
              </span>
            </div>
          </div>
        </div>

        {/* Right Section: Role Simulator (Admin Only), Language Toggle, User Profile */}
        <div className="flex items-center space-x-3 rtl:space-x-reverse">

          {/* Admin Testing Switcher — Strictly hidden for Evaluators */}
          {role === 'admin' ? (
            <div className="hidden sm:flex items-center bg-slate-100 rounded-lg p-1 border border-slate-200">
              <span className="text-[11px] font-semibold text-slate-500 px-2">Simulate Assessor:</span>
              <select
                aria-label="Select role or assessor profile"
                className="text-xs font-medium bg-white text-slate-800 rounded px-2 py-1 border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                value="admin"
                onChange={(e) => quickSwitch(e.target.value)}
              >
                <option value="admin">Administrator (Lead Admin)</option>
                <optgroup label="Simulate Evaluator Workspace">
                  {evaluatorsList.length > 0 ? (
                    evaluatorsList.map((ev) => (
                      <option key={ev.id} value={ev.email}>
                        {ev.full_name} ({ev.email})
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="i.aljarah@ju.edu.jo">Dr. Ibrahim Al-Jarrah (Irbid)</option>
                      <option value="m_hadidi99@yahoo.com">Mohammad Al-Hadidi (As-Salt)</option>
                      <option value="dr.falhammad@bau.edu.jo">Dr. Fawwaz Al-Hammad (As-Salt)</option>
                      <option value="o.hujran@uaeu.ac.ae">Dr. Omar Al-Hujran (Amman)</option>
                      <option value="shrouq.farajat@gmail.com">Shrouq Al-Farajat (Petra)</option>
                      <option value="nemerw@gmail.com">Nemer Wahbeh</option>
                    </>
                  )}
                </optgroup>
              </select>
            </div>
          ) : (
            /* Evaluator Mode: Fixed badge showing only their role, completely locked with no other users listed */
            <div className="hidden sm:flex items-center px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold space-x-1.5 rtl:space-x-reverse">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Assessor Workspace</span>
            </div>
          )}

          {/* Language Switcher */}
          <button
            onClick={handleLanguageToggle}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-2.5 py-1.5 rounded-lg text-xs font-semibold text-navy-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-colors"
            title="Switch Language"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            <span>{language === 'en' ? 'العربية' : 'English'}</span>
          </button>

          {/* User Profile Badge (Clickable) */}
          <button
            onClick={() => onNavigate && onNavigate('profile')}
            className="flex items-center space-x-2 rtl:space-x-reverse pl-2 rtl:pr-2 border-l rtl:border-r rtl:border-l-0 border-slate-200 hover:bg-slate-100/80 px-2 py-1 rounded-xl transition-all cursor-pointer text-left rtl:text-right group"
            title={t('nav.profile')}
          >
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.fullName}
                className="w-8 h-8 rounded-full object-cover ring-2 ring-blue-500 shadow-xs shrink-0 group-hover:scale-105 transition-transform"
              />
            ) : (
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white shrink-0 group-hover:scale-105 transition-transform ${
                role === 'admin' ? 'bg-navy-900 ring-2 ring-blue-500' : 'bg-emerald-600'
              }`}>
                {role === 'admin' ? <Shield className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
              </div>
            )}
            <div className="hidden lg:block">
              <div className="text-xs font-bold text-slate-800 truncate max-w-[140px] group-hover:text-blue-600 transition-colors">
                {user?.fullName || evaluator?.full_name || 'User'}
              </div>
              <div className="text-[10px] font-medium text-slate-500 capitalize">
                {role === 'admin' ? 'System Administrator' : 'Accredited Assessor'}
              </div>
            </div>
          </button>

          {/* Profile Quick Button */}
          <button
            onClick={() => onNavigate && onNavigate('profile')}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-colors cursor-pointer"
            title={t('nav.profile')}
          >
            <UserIcon className="w-3.5 h-3.5 text-blue-600" />
            <span className="hidden sm:inline">{t('nav.profile')}</span>
          </button>

          {/* Change Password Button */}
          <button
            onClick={() => setShowPasswordModal(true)}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-colors cursor-pointer"
            title={t('auth.change_password')}
          >
            <KeyRound className="w-3.5 h-3.5 text-amber-600" />
            <span className="hidden sm:inline">{t('auth.change_password')}</span>
          </button>

          {/* Sign Out Button */}
          <button
            onClick={logout}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
            title={t('nav.logout')}
          >
            <LogOut className="w-3.5 h-3.5 text-rose-600" />
            <span className="hidden sm:inline">{t('nav.logout')}</span>
          </button>

        </div>

      </div>

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />
    </header>
  );
};
