import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  User,
  Mail,
  Phone,
  Building,
  Briefcase,
  MapPin,
  Globe,
  Lock,
  Camera,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Shield,
  UserCheck,
  Save,
  RotateCcw,
  Eye,
  EyeOff,
  Sparkles,
  Award,
  Calendar,
  ExternalLink
} from 'lucide-react';
import { JordanFlag } from '../components/JordanFlag';

interface ProfileProps {
  onNavigate?: (tab: string, contextId?: string) => void;
}

const JORDAN_GOVERNORATES = [
  'Amman (عمان)',
  'Balqa / As-Salt (البلقاء / السلط)',
  'Irbid (إربد)',
  'Zarqa (الزرقاء)',
  'Madaba (مأدبا)',
  'Karak (الكرك)',
  'Ma\'an (معان)',
  'Tafila (الطفيلة)',
  'Aqaba (العقبة)',
  'Mafraq (المفرق)',
  'Jerash (جرش)',
  'Ajloun (عجلون)'
];

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=256&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=256&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=256&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=256&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=256&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=256&auto=format&fit=crop&q=80'
];

export const Profile: React.FC<ProfileProps> = ({ onNavigate }) => {
  const { user, evaluator, role, updateProfile } = useAuth();
  const { t, language, dir } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form states
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [fullNameAr, setFullNameAr] = useState(user?.fullNameAr || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');
  const [organization, setOrganization] = useState(user?.organization || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [governorate, setGovernorate] = useState(user?.governorate || '');
  const [website, setWebsite] = useState(user?.website || '');
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedinUrl || '');

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Status & notifications
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [assignedMunicipalities, setAssignedMunicipalities] = useState<any[]>([]);

  // Sync state with current user
  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setFullNameAr(user.fullNameAr || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
      setAvatar(user.avatar || '');
      setBio(user.bio || '');
      setJobTitle(user.jobTitle || '');
      setOrganization(user.organization || '');
      setDepartment(user.department || '');
      setGovernorate(user.governorate || '');
      setWebsite(user.website || '');
      setLinkedinUrl(user.linkedinUrl || '');
    }
  }, [user]);

  // Load evaluator assignments if applicable
  useEffect(() => {
    if (role === 'evaluator') {
      fetch('/api/evaluator/my-assignments')
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          if (Array.isArray(data)) setAssignedMunicipalities(data);
        })
        .catch(() => {});
    }
  }, [role]);

  // Handle Photo Upload via File input with automatic Canvas Downsampling
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage(language === 'ar' ? 'يرجى اختيار ملف صورة صالح (PNG, JPG, WebP)' : 'Please select a valid image file (PNG, JPG, WebP)');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setErrorMessage(language === 'ar' ? 'حجم الصورة كبير جداً (الحد الأقصى 15 ميجابايت)' : 'Image size too large (max 15MB)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 400;
        const MAX_HEIGHT = 400;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height = Math.round((height * MAX_WIDTH) / width);
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width = Math.round((width * MAX_HEIGHT) / height);
            height = MAX_HEIGHT;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.88);
        setAvatar(compressed);
        if (user?.email) {
          localStorage.setItem(`losi_avatar_${user.email.toLowerCase()}`, compressed);
        }
        updateProfile({ avatar: compressed });
        setSuccessMessage(language === 'ar' ? 'تم رفع وحفظ الصورة الشخصية بنجاح!' : 'Profile photo uploaded and saved successfully!');
      };
      img.onerror = () => {
        const raw = event.target?.result as string;
        setAvatar(raw);
        if (user?.email) {
          localStorage.setItem(`losi_avatar_${user.email.toLowerCase()}`, raw);
        }
        updateProfile({ avatar: raw });
        setSuccessMessage(language === 'ar' ? 'تم اختيار وحفظ الصورة بنجاح!' : 'Photo selected and saved successfully!');
      };
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setAvatar('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (user?.email) {
      localStorage.removeItem(`losi_avatar_${user.email.toLowerCase()}`);
    }
    updateProfile({ avatar: '' });
    setSuccessMessage(language === 'ar' ? 'تمت إزالة الصورة الشخصية وحفظ التغيير.' : 'Profile photo removed and saved.');
  };

  const handleReset = () => {
    if (user) {
      setFullName(user.fullName || '');
      setFullNameAr(user.fullNameAr || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
      setAvatar(user.avatar || '');
      setBio(user.bio || '');
      setJobTitle(user.jobTitle || '');
      setOrganization(user.organization || '');
      setDepartment(user.department || '');
      setGovernorate(user.governorate || '');
      setWebsite(user.website || '');
      setLinkedinUrl(user.linkedinUrl || '');
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!fullName.trim()) {
      setErrorMessage(language === 'ar' ? 'الاسم باللغة الإنجليزية مطلوب' : 'Full Name is required');
      return;
    }

    if (!email.trim()) {
      setErrorMessage(language === 'ar' ? 'البريد الإلكتروني مطلوب' : 'Email address is required');
      return;
    }

    if (newPassword) {
      if (!currentPassword) {
        setErrorMessage(t('auth.current_password') + ' ' + (language === 'ar' ? 'مطلوبة لتحديث كلمة المرور' : 'is required to change password'));
        return;
      }
      if (newPassword.length < 6) {
        setErrorMessage(t('auth.password_min_length'));
        return;
      }
      if (newPassword !== confirmPassword) {
        setErrorMessage(t('auth.password_mismatch'));
        return;
      }
    }

    setIsSaving(true);

    try {
      const normalizeUrl = (val: string) => {
        const trimmed = (val || '').trim();
        if (!trimmed) return '';
        if (!/^https?:\/\//i.test(trimmed)) {
          return `https://${trimmed}`;
        }
        return trimmed;
      };

      const payload: any = {
        fullName: fullName.trim(),
        fullNameAr: fullNameAr.trim(),
        email: email.trim(),
        phone: phone.trim(),
        avatar,
        bio: bio.trim(),
        jobTitle: jobTitle.trim(),
        organization: organization.trim(),
        department: department.trim(),
        governorate: governorate.trim(),
        website: normalizeUrl(website),
        linkedinUrl: normalizeUrl(linkedinUrl)
      };

      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
        payload.confirmPassword = confirmPassword;
      }

      const res = await updateProfile(payload);

      if (res.success) {
        setSuccessMessage(t('profile.saved_success'));
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setErrorMessage(res.error || (language === 'ar' ? 'فشل حفظ التعديلات' : 'Failed to update profile'));
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error updating profile');
    } finally {
      setIsSaving(false);
    }
  };

  // User initials for avatar fallback
  const getInitials = (name: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="space-y-6 pb-16" dir={dir}>
      <form onSubmit={handleSubmit} className="space-y-6">
      
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
      />

      {/* Hero Header Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-navy-950 via-navy-900 to-slate-900 border border-slate-800 text-white shadow-xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-80 h-80 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="p-6 sm:p-8 relative z-10">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            
            {/* Avatar Section with Action Overlay */}
            <div className="relative group shrink-0">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden shadow-2xl border-4 border-white/10 bg-navy-800 flex items-center justify-center text-white relative">
                {avatar ? (
                  <img
                    src={avatar}
                    alt={fullName || 'User Avatar'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-blue-700 to-navy-900 text-white font-black text-3xl select-none">
                    <span>{getInitials(fullName || user?.fullName || 'User')}</span>
                    <span className="text-[10px] font-semibold text-blue-200 mt-1 uppercase tracking-wider">
                      {role}
                    </span>
                  </div>
                )}
                
                {/* Hover overlay button to trigger upload */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity text-white text-xs font-semibold cursor-pointer"
                  title={t('profile.upload_photo')}
                >
                  <Camera className="w-6 h-6 mb-1 text-white" />
                  <span>{t('profile.upload_photo')}</span>
                </button>
              </div>

              {/* Quick action buttons below photo */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Camera className="w-3 h-3" />
                  <span>{t('profile.upload_photo')}</span>
                </button>
                {avatar && (
                  <>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      title={t('profile.save_changes')}
                    >
                      <Save className="w-3 h-3" />
                      <span>{language === 'ar' ? 'حفظ الصورة' : 'Save Photo'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="p-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 hover:text-rose-200 transition-colors cursor-pointer"
                      title={t('profile.remove_photo')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Profile Identity Text */}
            <div className="flex-1 text-center sm:text-left rtl:sm:text-right space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                  role === 'admin'
                    ? 'bg-blue-500/20 text-blue-300 border-blue-400/30'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                }`}>
                  {role === 'admin' ? (
                    <>
                      <Shield className="w-3.5 h-3.5 mr-1 rtl:ml-1 rtl:mr-0 text-blue-400" />
                      {t('profile.role_admin')}
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3.5 h-3.5 mr-1 rtl:ml-1 rtl:mr-0 text-emerald-400" />
                      {t('profile.role_evaluator')}
                    </>
                  )}
                </span>

                <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800/80 border border-slate-700 text-slate-300">
                  <JordanFlag className="w-4 h-2.5 rounded-xs" />
                  <span>LOSI Jordan 2026 Cycle</span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {fullName || 'User Profile'}
              </h1>

              {fullNameAr && (
                <p className="text-base text-teal-300 font-bold font-arabic">
                  {fullNameAr}
                </p>
              )}

              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                {bio || (jobTitle && organization ? `${jobTitle} — ${organization}` : t('profile.subtitle'))}
              </p>

              {/* Meta tags */}
              <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-400">
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-blue-400" />
                  <span className="font-mono text-slate-200">{email}</span>
                </span>
                {phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{phone}</span>
                  </span>
                )}
                {governorate && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-rose-400" />
                    <span>{governorate}</span>
                  </span>
                )}
                {organization && (
                  <span className="flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-purple-400" />
                    <span>{organization}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Top Header Save Button */}
            <div className="sm:self-center shrink-0">
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg hover:shadow-xl transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>{t('profile.saving')}</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>{t('profile.save_changes')}</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      </div>

      {/* Preset Avatars Selection Modal / Row */}
      <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-bold text-slate-800">
              {language === 'ar' ? 'اختر صورة جاهزة أو ارفع صورتك' : 'Choose Preset Avatar or Upload Custom Photo'}
            </h3>
          </div>
          <span className="text-[11px] text-slate-500">{t('profile.photo_hint')}</span>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto pb-1">
          {PRESET_AVATARS.map((presetUrl, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setAvatar(presetUrl);
                if (user?.email) {
                  localStorage.setItem(`losi_avatar_${user.email.toLowerCase()}`, presetUrl);
                }
                updateProfile({ avatar: presetUrl });
                setSuccessMessage(language === 'ar' ? 'تم اختيار وتطبيق وحفظ الصورة الجاهزة بنجاح!' : 'Preset avatar selected and saved successfully!');
              }}
              className={`w-12 h-12 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                avatar === presetUrl ? 'border-blue-600 scale-105 shadow-md' : 'border-slate-200 hover:border-slate-400 opacity-80 hover:opacity-100'
              }`}
            >
              <img src={presetUrl} alt={`Preset ${idx + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-12 h-12 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50/50 flex flex-col items-center justify-center text-slate-600 hover:text-blue-600 shrink-0 text-[10px] font-bold transition-all cursor-pointer"
          >
            <Camera className="w-4 h-4 mb-0.5" />
            <span>Upload</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage('')}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage('')}
            className="text-rose-700 hover:text-rose-900 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Profile Form Details */}
      <div className="space-y-6">

        {/* Section 1: Personal & Contact Details */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" />
              <span>{t('profile.personal_info')}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {language === 'ar' ? 'بيانات الهوية والاتصال المعتمدة على منصة مؤشر الخدمات الإلكترونية المحلية' : 'Official identity and contact credentials on the LOSI Jordan 2026 platform.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* English Full Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.full_name')} <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Prof. Ibrahim Al-Jarrah"
                  className="w-full pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium"
                />
              </div>
            </div>

            {/* Arabic Full Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.full_name_ar')}
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                <input
                  type="text"
                  value={fullNameAr}
                  onChange={(e) => setFullNameAr(e.target.value)}
                  placeholder="أ.د. إبراهيم الجراح"
                  className="w-full pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium"
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.email')} <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@losijordan.gov.jo"
                  className="w-full pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {t('profile.email_note')}
              </p>
            </div>

            {/* Phone / Mobile */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.phone')}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="079XXXXXXX / 00962XXXXXXXX"
                  className="w-full pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium"
                />
              </div>
            </div>

            {/* Governorate / City */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.governorate')}
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                <select
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className="w-full pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium bg-white"
                >
                  <option value="">{language === 'ar' ? '-- اختر المحافظة --' : '-- Select Governorate --'}</option>
                  {JORDAN_GOVERNORATES.map((gov) => (
                    <option key={gov} value={gov}>
                      {gov}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Academic & Professional Information */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-emerald-600" />
              <span>{t('profile.academic_pro')}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {language === 'ar' ? 'المعلومات الأكاديمية والمؤسسية والمؤهلات المهنية في تقييم الحوكمة والتحول الرقمي' : 'Academic affiliation, professional rank, and evaluation background.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Job Title / Academic Rank */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.job_title')}
              </label>
              <div className="relative">
                <Award className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Professor of Information Systems"
                  className="w-full pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium"
                />
              </div>
            </div>

            {/* Organization / Affiliation */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.organization')}
              </label>
              <div className="relative">
                <Building className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="e.g. University of Jordan / Al-Balqa Applied University"
                  className="w-full pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium"
                />
              </div>
            </div>

            {/* Department / Faculty */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.department')}
              </label>
              <div className="relative">
                <Building className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Department of Computer Information Systems"
                  className="w-full pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium"
                />
              </div>
            </div>

            {/* Website URL */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.website')}
              </label>
              <div className="relative">
                <Globe className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://example.edu.jo"
                  className="w-full pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium"
                />
              </div>
            </div>

            {/* LinkedIn URL */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('profile.linkedin')}
              </label>
              <div className="relative">
                <Globe className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                <input
                  type="text"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className="w-full pl-9 pr-3 rtl:pr-9 rtl:pl-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium"
                />
              </div>
            </div>

            {/* Bio Textarea */}
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  {t('profile.bio')}
                </label>
                <span className="text-[11px] text-slate-400 font-mono">
                  {bio.length} characters
                </span>
              </div>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={t('profile.bio_placeholder')}
                className="w-full p-3 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium leading-relaxed"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Security & Password Change */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Lock className="w-5 h-5 text-amber-600" />
                <span>{t('profile.security')}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('profile.change_pwd_note')}
              </p>
            </div>
            <span className="px-2 py-1 rounded bg-amber-50 text-amber-800 text-[11px] font-bold border border-amber-200">
              Optional
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {/* Current Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('auth.current_password')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-9 rtl:pr-9 rtl:pl-9 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 rtl:left-3 rtl:right-auto top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('auth.new_password')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-9 rtl:pr-9 rtl:pl-9 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 rtl:left-3 rtl:right-auto top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('auth.confirm_password')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 rtl:right-3 rtl:left-auto top-3 text-slate-400" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-9 rtl:pr-9 rtl:pl-9 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 rtl:left-3 rtl:right-auto top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {newPassword && (
            <div className="text-[11px] text-slate-500 flex items-center gap-2 pt-1">
              <span className={newPassword.length >= 6 ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                ✓ {t('auth.password_min_length')}
              </span>
              <span>•</span>
              <span className={confirmPassword && newPassword === confirmPassword ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                ✓ {language === 'ar' ? 'تطابق كلمتي المرور' : 'Passwords match'}
              </span>
            </div>
          )}
        </div>

        {/* Section 4: Assigned Municipalities (Evaluators Only) */}
        {role === 'evaluator' && assignedMunicipalities.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Building className="w-5 h-5 text-blue-600" />
                  <span>{t('profile.assigned_munis')}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {language === 'ar' ? 'البلديات الموكلة إليك في الدورة الحالية 2026' : 'Municipalities officially assigned for your review in 2026 cycle.'}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200">
                {assignedMunicipalities.length} {language === 'ar' ? 'بلديات' : 'Municipalities'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {assignedMunicipalities.map((muni) => (
                <div
                  key={muni.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 truncate">
                        {language === 'ar' ? muni.municipality_name_ar : muni.municipality_name_en}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500">
                        {muni.status || 'Active'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-1">
                      {muni.website_url}
                    </p>
                  </div>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('assessment_form', muni.assessment_id)}
                      className="mt-3 text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                    >
                      <span>{language === 'ar' ? 'متابعة التقييم' : 'Continue Evaluation'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-slate-200 shadow-sm sticky bottom-4 z-20">
          <div className="text-xs text-slate-500 text-center sm:text-left rtl:sm:text-right">
            <span>{t('profile.last_updated')}: </span>
            <span className="font-semibold text-slate-700">
              {new Date().toLocaleDateString(language === 'ar' ? 'ar-JO' : 'en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleReset}
              disabled={isSaving}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'إعادة تعيين' : 'Reset'}</span>
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>{t('profile.saving')}</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{t('profile.save_changes')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      </form>

    </div>
  );
};