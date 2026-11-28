import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { Municipalities } from './pages/Municipalities';
import { Questions } from './pages/Questions';
import { Evaluators } from './pages/Evaluators';
import { Assignments } from './pages/Assignments';
import { EvaluatorPortal } from './pages/EvaluatorPortal';
import { AssessmentForm } from './pages/AssessmentForm';
import { Reviews } from './pages/Reviews';
import { Results } from './pages/Results';
import { MunicipalityReport } from './pages/MunicipalityReport';
import { ReportsExport } from './pages/ReportsExport';
import { Settings } from './pages/Settings';
import { EvaluatorResults } from './pages/EvaluatorResults';
import { RaciMatrix } from './components/RaciMatrix';
import { Analytics2022 } from './pages/Analytics2022';
import { Profile } from './pages/Profile';
import { Login } from './pages/Login';

export const App: React.FC = () => {
  const { role, user, loading } = useAuth();
  const { dir } = useLanguage();

  const [currentTab, setCurrentTab] = useState<string>(() => {
    return role === 'evaluator' ? 'my_assignments' : 'dashboard';
  });
  const [currentContextId, setCurrentContextId] = useState<string | undefined>(undefined);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // When role changes or on restricted route access, enforce role scoping
  React.useEffect(() => {
    const adminOnlyTabs = ['dashboard', 'municipalities', 'assessments', 'evaluators', 'assignments', 'reviews', 'reports', 'settings', 'results', 'analytics_2022'];
    if (role === 'evaluator' && adminOnlyTabs.includes(currentTab)) {
      setCurrentTab('my_assignments');
    } else if (role === 'admin' && (currentTab === 'my_assignments' || currentTab === 'my_results')) {
      setCurrentTab('dashboard');
    }
  }, [role, currentTab]);

  const navigateTo = (tab: string, contextId?: string) => {
    setCurrentTab(tab);
    setCurrentContextId(contextId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-950 flex items-center justify-center text-white" dir={dir}>
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <div className="text-xs font-bold text-slate-300">Loading LOSI Jordan 2026...</div>
        </div>
      </div>
    );
  }

  // If user is not authenticated, show the Login Screen
  if (!user) {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans" dir={dir}>
      
      {/* Top Navbar */}
      <Navbar onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} onNavigate={navigateTo} />

      <div className="flex-1 flex">
        {/* Left Sidebar */}
        <Sidebar
          currentTab={currentTab}
          onSelectTab={(tab) => {
            setCurrentTab(tab);
            setCurrentContextId(undefined);
          }}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />

        {/* Main Content Area */}
        <main className="flex-1 lg:pl-64 rtl:lg:pl-0 rtl:lg:pr-64 min-w-0 transition-all duration-200">
          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            {/* Admin Pages (Guarded) */}
            {role === 'admin' && currentTab === 'dashboard' && <Dashboard onNavigate={navigateTo} />}
            {role === 'admin' && currentTab === 'municipalities' && <Municipalities onNavigate={navigateTo} />}
            {role === 'admin' && currentTab === 'assessments' && <Reviews initialMunicipalityId={currentContextId} onNavigate={navigateTo} />}
            {role === 'admin' && currentTab === 'evaluators' && <Evaluators onNavigate={navigateTo} />}
            {role === 'admin' && currentTab === 'assignments' && <Assignments onNavigate={navigateTo} />}
            {role === 'admin' && currentTab === 'reviews' && <Reviews initialMunicipalityId={currentContextId} onNavigate={navigateTo} />}
            {role === 'admin' && currentTab === 'results' && <Results onNavigate={navigateTo} />}
            {role === 'admin' && currentTab === 'reports' && <ReportsExport />}
            {role === 'admin' && currentTab === 'settings' && <Settings />}

            {/* Questions View (Admin: Full CRUD; Evaluator: Read-Only Reference) */}
            {(currentTab === 'questions' || currentTab === 'questions_reference') && <Questions />}

            {/* Platform Permissions & Governance RACI Matrix (Accessible to Admin & Evaluator) */}
            {currentTab === 'raci_matrix' && <RaciMatrix />}

            {/* User Profile & Account Management (Accessible to Admin & Evaluator) */}
            {currentTab === 'profile' && <Profile onNavigate={navigateTo} />}

            {/* 2022 Study Benchmark & Longitudinal Analytics (Admin Only) */}
            {role === 'admin' && currentTab === 'analytics_2022' && <Analytics2022 />}

            {/* Evaluator-Specific Scoped Views */}
            {currentTab === 'my_assignments' && (
              <EvaluatorPortal onStartAssessment={(id) => navigateTo('assessment_form', id)} />
            )}
            {currentTab === 'my_results' && (
              <EvaluatorResults onNavigate={navigateTo} />
            )}
            {currentTab === 'assessment_form' && currentContextId && (
              <AssessmentForm
                assessmentId={currentContextId}
                onBack={() => navigateTo(role === 'evaluator' ? 'my_assignments' : 'reviews')}
              />
            )}
            {currentTab === 'report' && currentContextId && (
              <MunicipalityReport
                municipalityId={currentContextId}
                onBack={() => navigateTo(role === 'evaluator' ? 'my_results' : 'municipalities')}
              />
            )}
          </div>
        </main>
      </div>

    </div>
  );
};
