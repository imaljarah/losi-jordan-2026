import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  Shield,
  UserCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Globe,
  Award,
  AlertCircle,
  Building2,
  CheckCircle2,
  ArrowRight,
  Sparkles
} from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const { language, setLanguage, t, dir } = useLanguage();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLanguageToggle = () => {
    setLanguage(language === 'en' ? 'ar' : 'en');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const success = await login(email, password);
      if (!success) {
        setErrorMessage(t('auth.error_invalid'));
      }
    } catch (err) {
      setErrorMessage(t('auth.error_invalid'));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (quickEmail: string, quickPass: string) => {
    setEmail(quickEmail);
    setPassword(quickPass);
    setErrorMessage('');
    setLoading(true);
    try {
      const success = await login(quickEmail, quickPass);
      if (!success) {
        setErrorMessage(t('auth.error_invalid'));
      }
    } catch (err) {
      setErrorMessage(t('auth.error_invalid'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-between font-sans selection:bg-blue-600 selection:text-white" dir={dir}>
      
      {/* Top Header Bar */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-slate-800 bg-slate-950/60 backdrop-blur-sm">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          {/* Jordan Flag Emblem */}
          <div className="w-9 h-9 rounded-lg bg-navy-900 flex items-center justify-center text-white shadow-md relative overflow-hidden border border-slate-700">
            <div className="absolute top-0 left-0 right-0 h-1/3 bg-black"></div>
            <div className="absolute top-1/3 left-0 right-0 h-1/3 bg-white"></div>
            <div className="absolute top-2/3 left-0 right-0 h-1/3 bg-[#007A3D]"></div>
            <div className="absolute top-0 left-0 bottom-0 w-0 h-0 border-t-[18px] border-t-transparent border-b-[18px] border-b-transparent border-l-[18px] border-l-[#CE1126]"></div>
            <span className="relative z-10 text-[10px] font-bold text-white drop-shadow">JO</span>
          </div>

          <div>
            <h1 className="text-white font-extrabold text-base tracking-tight">
              LOSI Jordan 2026
            </h1>
            <p className="text-[11px] text-slate-400">
              {t('app.subtitle')}
            </p>
          </div>
        </div>

        {/* Language Switcher */}
        <button
          onClick={handleLanguageToggle}
          className="flex items-center space-x-1.5 rtl:space-x-reverse px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors"
          title="Switch Language"
        >
          <Globe className="w-3.5 h-3.5 text-blue-400" />
          <span>{language === 'en' ? 'العربية' : 'English'}</span>
        </button>
      </header>

      {/* Main Login Center Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-6">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
          
          {/* Card Brand Banner */}
          <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 p-6 text-white text-center relative">
            <div className="inline-flex items-center justify-center p-3 rounded-xl bg-blue-600/30 border border-blue-400/40 text-blue-300 mb-3 shadow-inner">
              <Building2 className="w-7 h-7" />
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight">
              {t('auth.login_title')}
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-xs mx-auto leading-relaxed">
              {t('auth.portal_desc')}
            </p>

            <div className="mt-3 flex items-center justify-center space-x-2 rtl:space-x-reverse">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                <Award className="w-3 h-3 mr-1 rtl:ml-1 rtl:mr-0 text-emerald-400" />
                100 Indicators (6 Categories)
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono text-slate-300 bg-slate-800 border border-slate-700">
                Binary (0 / 1)
              </span>
            </div>
          </div>

          {/* Form Area */}
          <div className="p-6 sm:p-8 space-y-5">

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start space-x-2.5 rtl:space-x-reverse animate-shake">
                <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 flex-shrink-0" />
                <span className="leading-relaxed font-semibold">{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('auth.email')}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@domain.gov.jo"
                    className="w-full pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 placeholder:text-slate-400 font-medium"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('auth.password')}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-9 pr-10 rtl:pr-9 rtl:pl-10 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 rtl:left-3 rtl:right-auto top-3 text-slate-400 hover:text-slate-600 focus:outline-none"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center space-x-2 rtl:space-x-reverse cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                  <span className="text-slate-600 font-medium">{t('auth.remember_me')}</span>
                </label>
                <span className="text-slate-400 text-[11px]">LOSI Jordan 2026</span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center space-x-2 rtl:space-x-reverse disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span>{t('auth.authenticating')}</span>
                ) : (
                  <>
                    <span>{t('auth.signin_btn')}</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </>
                )}
              </button>
            </form>

            {/* Quick Demo Logins Section */}
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center space-x-1.5 rtl:space-x-reverse text-slate-500 mb-3">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  {t('auth.quick_select')}
                </span>
              </div>

              <div className="space-y-2">
                {/* Admin Quick Login */}
                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin@losijordan.gov.jo', 'Admin@2026')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-semibold transition-colors text-left rtl:text-right group"
                >
                  <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
                    <div className="p-1 rounded-lg bg-navy-900 text-white">
                      <Shield className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-bold text-navy-950">Prof. Ibrahim Al-Jarrah</div>
                      <div className="text-[10px] text-slate-500">Lead Administrator (Full Authority)</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-blue-600 group-hover:underline">
                    Sign In →
                  </span>
                </button>

                {/* Evaluator Quick 1: Mohammad Al-Hadidi */}
                <button
                  type="button"
                  onClick={() => handleQuickLogin('m_hadidi99@yahoo.com', 'Evaluator@2026')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-semibold transition-colors text-left rtl:text-right group"
                >
                  <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
                    <div className="p-1 rounded-lg bg-emerald-600 text-white">
                      <UserCheck className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">Mohammad Al-Hadidi</div>
                      <div className="text-[10px] text-slate-500">Assigned Evaluator (Greater Salt)</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600 group-hover:underline">
                    Sign In →
                  </span>
                </button>

                {/* Evaluator Quick 2: Dr. Fawwaz Al-Hammad */}
                <button
                  type="button"
                  onClick={() => handleQuickLogin('dr.falhammad@bau.edu.jo', 'Evaluator@2026')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-semibold transition-colors text-left rtl:text-right group"
                >
                  <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
                    <div className="p-1 rounded-lg bg-emerald-600 text-white">
                      <UserCheck className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">Dr. Fawwaz Al-Hammad</div>
                      <div className="text-[10px] text-slate-500">Assigned Evaluator (Greater Salt)</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600 group-hover:underline">
                    Sign In →
                  </span>
                </button>

                {/* Evaluator Quick 3: Shrouq Al-Farajat */}
                <button
                  type="button"
                  onClick={() => handleQuickLogin('shrouq.farajat@gmail.com', 'Evaluator@2026')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-semibold transition-colors text-left rtl:text-right group"
                >
                  <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
                    <div className="p-1 rounded-lg bg-emerald-600 text-white">
                      <UserCheck className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">Shrouq Al-Farajat</div>
                      <div className="text-[10px] text-slate-500">Assigned Evaluator (Petra Authority)</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600 group-hover:underline">
                    Sign In →
                  </span>
                </button>
              </div>
            </div>

          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 text-center text-slate-500 text-xs border-t border-slate-800 bg-slate-950/40">
        <p>
          LOSI Jordan 2026 — Local Online Service Index Assessment Platform
        </p>
        <p className="text-[11px] text-slate-600 mt-1">
          Based on the United Nations Department of Economic and Social Affairs (UN DESA) Local E-Government Framework
        </p>
      </footer>

    </div>
  );
};
