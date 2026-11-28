import React, { createContext, useContext, useState, useEffect } from 'react';

type Language = 'en' | 'ar';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  dir: 'ltr' | 'rtl';
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Platform Titles
    'app.title': 'LOSI Jordan 2026',
    'app.subtitle': 'Local Online Service Index Assessment Platform',
    'app.country': 'Hashemite Kingdom of Jordan',
    
    // Navigation
    'nav.dashboard': 'Dashboard',
    'nav.municipalities': 'Municipalities',
    'nav.assessments': 'Assessments',
    'nav.questions': 'Questions',
    'nav.evaluators': 'Evaluators',
    'nav.assignments': 'Assignments',
    'nav.reviews': 'Multi-Evaluator Reviews',
    'nav.results': 'Results & Analytics',
    'nav.analytics_2022': '2022 Study Benchmark',
    'nav.reports': 'Reports & Export',
    'nav.settings': 'Settings',
    'nav.my_assignments': 'My Assigned Municipalities',
    'nav.my_results': 'My Evaluation Results',
    'nav.raci_matrix': 'Permissions & RACI Matrix',
    'nav.logout': 'Sign Out',

    // Dashboard KPIs
    'kpi.total_municipalities': 'Total Municipalities',
    'kpi.active_evaluators': 'Active Evaluators',
    'kpi.total_assessments': 'Total Assessments',
    'kpi.completed_assessments': 'Completed Evaluations',
    'kpi.in_progress': 'In Progress',
    'kpi.pending_reviews': 'Pending Reviews',
    'kpi.overall_completion': 'Overall Completion',

    // Statuses
    'status.not_started': 'Not Started',
    'status.in_progress': 'In Progress',
    'status.submitted': 'Submitted',
    'status.under_review': 'Under Review',
    'status.approved': 'Approved',
    'status.reopened': 'Reopened',
    'status.active': 'Active',
    'status.pending': 'Pending Invitation',
    'status.action_required': 'Action Required',

    // Categories
    'cat.Services': 'Services',
    'cat.Content': 'Content',
    'cat.Participation': 'Participation',
    'cat.E-Government Literacy': 'E-Government Literacy',
    'cat.Technical': 'Technical',
    'cat.Institutional Framework': 'Institutional Framework',

    // General Actions & Labels
    'action.save': 'Save',
    'action.saving': 'Saving...',
    'action.saved': 'All changes saved',
    'action.submit': 'Submit Evaluation',
    'action.cancel': 'Cancel',
    'action.edit': 'Edit',
    'action.delete': 'Delete',
    'action.add': 'Add',
    'action.assign': 'Assign Evaluators',
    'action.view_report': 'View Report',
    'action.download_pdf': 'Download PDF Report',
    'action.export_excel': 'Export Excel',
    'action.search': 'Search...',
    'action.filter': 'Filter',
    'action.all': 'All',
    'action.yes': 'Yes (1)',
    'action.no': 'No (0)',
    'action.unanswered': 'Not Yet Assessed',
    'action.evidence_url': '2026 Reference / Evidence URL * (Required)',
    'action.comments': 'Evaluator Comments & Notes',
    'action.scoring_guide': 'Detailed Scoring Guide',
    'action.next': 'Next Question',
    'action.prev': 'Previous Question',
    'action.leave_continue': 'Save & Return Later',
    
    // Evaluation Form
    'form.progress': 'Evaluation Progress',
    'form.unanswered_warning': 'Please provide an answer for all indicators before final submission.',
    'form.submit_confirm': 'Are you sure you want to submit? Once submitted, the assessment becomes locked for administrator review.',
    'form.missing_evidence_warning': 'Mandatory: 2026 Reference / Evidence URL is strictly required for indicators scored Yes (1).',

    // Authentication & Login
    'auth.login_title': 'Sign In to LOSI Jordan 2026',
    'auth.login_subtitle': 'Local Online Service Index Assessment Platform',
    'auth.portal_desc': 'Authorized Municipal Assessment Portal — Jordan 2026 Study',
    'auth.email': 'Email Address',
    'auth.password': 'Password',
    'auth.remember_me': 'Remember this session',
    'auth.signin_btn': 'Sign In',
    'auth.authenticating': 'Authenticating...',
    'auth.error_invalid': 'Invalid email or password. Please verify credentials.',
    'auth.quick_select': 'Quick Demo Sign-In (1-Click)',
    'auth.admin_account': 'Lead Administrator',
    'auth.evaluator_account': 'Municipal Evaluator',
    'auth.switch_account': 'Switch Account',
    'auth.authorized_notice': 'Restricted Access: Strictly limited to authorized evaluators and system administrators.',
    'auth.change_password': 'Change Password',
    'auth.current_password': 'Current Password',
    'auth.new_password': 'New Password',
    'auth.confirm_password': 'Confirm New Password',
    'auth.password_min_length': 'Minimum 6 characters',
    'auth.password_mismatch': 'New password and confirmation do not match',
    'auth.password_same': 'New password cannot be the same as current password',
    'auth.password_changed_success': 'Password changed successfully! Please use your new password next time you sign in.',
    'auth.update_password_btn': 'Update Password',
    'auth.updating': 'Updating...',

    // Profile
    'nav.profile': 'My Profile',
    'profile.title': 'Profile & Account Information',
    'profile.subtitle': 'Manage your identity, bio, contact details, profile picture, and access credentials.',
    'profile.personal_info': 'Personal & Contact Information',
    'profile.full_name': 'Full Name (English)',
    'profile.full_name_ar': 'Full Name (Arabic)',
    'profile.email': 'Official Email Address',
    'profile.email_note': 'Used as your username for signing in to LOSI Jordan 2026',
    'profile.phone': 'Phone Number / WhatsApp',
    'profile.governorate': 'Governorate / City',
    'profile.academic_pro': 'Academic & Professional Information',
    'profile.job_title': 'Job Title / Academic Rank',
    'profile.organization': 'Affiliation / Organization',
    'profile.department': 'Department / Faculty',
    'profile.bio': 'Biography & Academic Summary',
    'profile.bio_placeholder': 'Share brief details about your academic background, digital governance expertise, and evaluation focus...',
    'profile.website': 'Personal / Faculty Profile URL',
    'profile.linkedin': 'LinkedIn Profile URL',
    'profile.photo': 'Profile Picture',
    'profile.upload_photo': 'Upload Photo',
    'profile.remove_photo': 'Remove Photo',
    'profile.photo_hint': 'Supported formats: PNG, JPG, WebP. Recommended square aspect ratio (e.g. 400x400).',
    'profile.security': 'Security & Credentials',
    'profile.change_pwd_note': 'Leave password fields blank if you do not wish to change your current password.',
    'profile.save_changes': 'Save Profile Changes',
    'profile.saving': 'Saving Changes...',
    'profile.saved_success': 'Profile updated successfully!',
    'profile.role_admin': 'Lead System Administrator',
    'profile.role_evaluator': 'Accredited Municipal Assessor',
    'profile.assigned_munis': 'Assigned Municipalities',
    'profile.last_updated': 'Last Updated'
  },
  ar: {
    // Platform Titles
    'app.title': 'مؤشر الخدمات الإلكترونية المحلية للأردن 2026',
    'app.subtitle': 'منصة تقييم الخدمات الإلكترونية والحضور الرقمي للبلديات الأردنية (LOSI)',
    'app.country': 'المملكة الأردنية الهاشمية',
    
    // Navigation
    'nav.dashboard': 'لوحة المعلومات',
    'nav.municipalities': 'البلديات والسلطات',
    'nav.assessments': 'التقييمات',
    'nav.questions': 'الأسئلة والمعايير',
    'nav.evaluators': 'المقيّمون',
    'nav.assignments': 'توزيع المهام',
    'nav.reviews': 'مراجعة المقيّمين والاعتماد',
    'nav.results': 'النتائج والترتيب والتحليلات',
    'nav.analytics_2022': 'دراسة وتحليلات 2022 المرجعية',
    'nav.reports': 'التقارير والتصدير',
    'nav.settings': 'الإعدادات',
    'nav.my_assignments': 'البلديات الموكلة إليّ',
    'nav.my_results': 'نتائج تقييماتي وتقاريري',
    'nav.raci_matrix': 'مصفوفة الصلاحيات والحوكمة (RACI)',
    'nav.logout': 'تسجيل الخروج',

    // Dashboard KPIs
    'kpi.total_municipalities': 'إجمالي البلديات',
    'kpi.active_evaluators': 'المقيّمون المعتمدون',
    'kpi.total_assessments': 'إجمالي التقييمات',
    'kpi.completed_assessments': 'التقييمات المكتملة',
    'kpi.in_progress': 'قيد التقييم',
    'kpi.pending_reviews': 'بانتظار المراجعة والاعتماد',
    'kpi.overall_completion': 'نسبة الإنجاز الإجمالية',

    // Statuses
    'status.not_started': 'لم تبدأ',
    'status.in_progress': 'قيد الإجراء',
    'status.submitted': 'تم الإرسال',
    'status.under_review': 'قيد المراجعة',
    'status.approved': 'معتمد نهائياً',
    'status.reopened': 'أعيد للتدقيق',
    'status.active': 'مفعّل',
    'status.pending': 'بانتظار الدعوة',
    'status.action_required': 'يتطلب مراجعة البيانات',

    // Categories
    'cat.Services': 'الخدمات الإلكترونية',
    'cat.Content': 'المحتوى الرقمي',
    'cat.Participation': 'المشاركة الإلكترونية',
    'cat.E-Government Literacy': 'محو الأمية الرقمية والوعي',
    'cat.Technical': 'الجانب التقني',
    'cat.Institutional Framework': 'الإطار المؤسسي والتشريعي',

    // General Actions & Labels
    'action.save': 'حفظ',
    'action.saving': 'جارٍ الحفظ...',
    'action.saved': 'تم حفظ كافة التغييرات',
    'action.submit': 'إرسال التقييم النهائي',
    'action.cancel': 'إلغاء',
    'action.edit': 'تعديل',
    'action.delete': 'حذف',
    'action.add': 'إضافة',
    'action.assign': 'تكليف المقيّمين',
    'action.view_report': 'عرض التقرير',
    'action.download_pdf': 'تحميل تقرير PDF',
    'action.export_excel': 'تصدير إكسل',
    'action.search': 'بحث...',
    'action.filter': 'تصفية',
    'action.all': 'الكل',
    'action.yes': 'نعم (1)',
    'action.no': 'لا (0)',
    'action.unanswered': 'لم يقيّم بعد',
    'action.evidence_url': 'رابط الدليل / المرجع لعام 2026 * (إلزامي)',
    'action.comments': 'ملاحظات وتوضيحات المقيّم',
    'action.scoring_guide': 'دليل وتعليمات التقييم التفصيلية',
    'action.next': 'السؤال التالي',
    'action.prev': 'السؤال السابق',
    'action.leave_continue': 'حفظ والمتابعة لاحقاً',

    // Evaluation Form
    'form.progress': 'مستوى إنجاز التقييم',
    'form.unanswered_warning': 'يرجى الإجابة على جميع المعايير الـ 100 قبل تقديم التقييم النهائي.',
    'form.submit_confirm': 'هل أنت متأكد من تقديم التقييم النهائي؟ بمجرد الإرسال، سيتم قفل التقييم ونقله للمراجعة الإدارية.',
    'form.missing_evidence_warning': 'إلزامي: رابط الدليل / المرجع لعام 2026 مطلوب ومفروض لجميع المؤشرات المحتسبة بنعم (1).',

    // Authentication & Login
    'auth.login_title': 'تسجيل الدخول — مؤشر الخدمات الإلكترونية المحلية 2026',
    'auth.login_subtitle': 'منصة تقييم الخدمات الإلكترونية والحضور الرقمي للبلديات الأردنية',
    'auth.portal_desc': 'بوابة التقييم الرقمي المعتمدة للبلديات والسلطات — دراسة الأردن 2026',
    'auth.email': 'البريد الإلكتروني',
    'auth.password': 'كلمة المرور',
    'auth.remember_me': 'تذكر الجلسة على هذا المتصفح',
    'auth.signin_btn': 'تسجيل الدخول',
    'auth.authenticating': 'جارٍ التحقق...',
    'auth.error_invalid': 'البريد الإلكتروني أو كلمة المرور غير صحيحة. يرجى التأكد من البيانات.',
    'auth.quick_select': 'الدخول التجريبي السريع (ضغطة واحدة)',
    'auth.admin_account': 'المسؤول العام للنظام',
    'auth.evaluator_account': 'مقيّم بلدي معتمد',
    'auth.switch_account': 'تبديل الحساب',
    'auth.authorized_notice': 'منصة رسمية محمية: الدخول مقتصر على المقيمين المعتمدين والمشرفين المصرح لهم فقط.',
    'auth.change_password': 'تغيير كلمة المرور',
    'auth.current_password': 'كلمة المرور الحالية',
    'auth.new_password': 'كلمة المرور الجديدة',
    'auth.confirm_password': 'تأكيد كلمة المرور الجديدة',
    'auth.password_min_length': 'يجب أن لا تقل كلمة المرور عن 6 أحرف',
    'auth.password_mismatch': 'كلمتا المرور غير متطابقتين',
    'auth.password_same': 'كلمة المرور الجديدة يجب أن تختلف عن كلمة المرور الحالية',
    'auth.password_changed_success': 'تم تغيير كلمة المرور بنجاح! يرجى استخدام كلمة المرور الجديدة في تسجيل الدخول القادم.',
    'auth.update_password_btn': 'تحديث كلمة المرور',
    'auth.updating': 'جارٍ التحديث...',

    // Profile
    'nav.profile': 'ملفي الشخصي',
    'profile.title': 'الملف الشخصي ومعلومات الحساب',
    'profile.subtitle': 'إدارة بيانات الهوية، النبذة الشخصية، معلومات الاتصال، الصورة الشخصية، وبيانات تسجيل الدخول.',
    'profile.personal_info': 'البيانات الشخصية والاتصال',
    'profile.full_name': 'الاسم الكامل (بالإنجليزية)',
    'profile.full_name_ar': 'الاسم الكامل (بالعربية)',
    'profile.email': 'البريد الإلكتروني الرسمي',
    'profile.email_note': 'يُستخدم كاسم مستخدم لتسجيل الدخول إلى منصة LOSI الأردن 2026',
    'profile.phone': 'رقم الهاتف / الواتساب',
    'profile.governorate': 'المحافظة / المدينة',
    'profile.academic_pro': 'المعلومات الأكاديمية والمهنية',
    'profile.job_title': 'المسمى الوظيفي / الرتبة الأكاديمية',
    'profile.organization': 'الجهة / الجامعة / المؤسسة',
    'profile.department': 'القسم / الكلية',
    'profile.bio': 'نبذة تعريفية وموجز أكاديمي',
    'profile.bio_placeholder': 'اكتب نبذة موجزة عن خلفيتك المهنية، خبرتك في الحوكمة والتحول الرقمي، ومجالات التقييم...',
    'profile.website': 'رابط الموقع الشخصي أو الصفحة الأكاديمية',
    'profile.linkedin': 'رابط حساب لينكد إن (LinkedIn)',
    'profile.photo': 'الصورة الشخصية',
    'profile.upload_photo': 'رفع صورة جديدة',
    'profile.remove_photo': 'إزالة الصورة',
    'profile.photo_hint': 'الصيغ المدعومة: PNG, JPG, WebP. يُفضل أن تكون الصورة مربعة (مثلاً 400x400).',
    'profile.security': 'الأمان وبيانات الدخول',
    'profile.change_pwd_note': 'اترك حقول كلمة المرور فارغة إذا لم تكن ترغب في تغيير كلمة المرور الحالية.',
    'profile.save_changes': 'حفظ تعديلات الملف الشخصي',
    'profile.saving': 'جارٍ حفظ التعديلات...',
    'profile.saved_success': 'تم تحديث بيانات الملف الشخصي بنجاح!',
    'profile.role_admin': 'المسؤول العام للنظام',
    'profile.role_evaluator': 'مقيّم بلدي معتمد',
    'profile.assigned_munis': 'البلديات الموكلة للمقيّم',
    'profile.last_updated': 'آخر تحديث'
  }
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: () => {},
  dir: 'ltr',
  t: (key: string) => key
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    return (localStorage.getItem('losi_language') as Language) || 'en';
  });

  const dir = language === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    localStorage.setItem('losi_language', language);
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language, dir]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || translations['en'][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, dir, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
