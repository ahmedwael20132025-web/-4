import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppRoute, Language, UserProfile } from '../types/fahhemny';
import { UI_COPY } from '../lib/i18n';

interface TopNavProps {
  route: AppRoute;
  onNavigate: (r: AppRoute) => void;
  language: Language;
  profile: UserProfile | null;
  isAdminUser: boolean;
}

export const TopNav: React.FC<TopNavProps> = ({
  route,
  onNavigate,
  language,
  profile,
  isAdminUser,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = UI_COPY[language];

  const links: Array<{ id: AppRoute; label: string }> = [
    { id: profile ? 'dashboard' : 'landing', label: t.navHome },
    { id: 'study', label: language === 'ar' ? 'المذاكرة' : 'Study' },
    { id: 'exams', label: language === 'ar' ? 'الامتحانات' : 'Exams' },
    { id: 'tutor', label: t.navTutor },
    { id: 'progress', label: t.navProgress },
    { id: 'parent', label: language === 'ar' ? 'ولي الأمر' : 'Parents' },
    { id: isAdminUser ? 'admin' : 'programming', label: isAdminUser ? t.navAdmin : t.navCoding },
  ];

  const handleGo = (r: AppRoute) => {
    onNavigate(r);
    setMobileOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 dark:bg-[#070d19]/95 border-b border-slate-200/90 dark:border-slate-800/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Wordmark */}
        <button
          type="button"
          onClick={() => handleGo(profile ? 'dashboard' : 'landing')}
          className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 hover:text-teal-700 dark:hover:text-teal-300 transition-colors focus-visible:outline-2 focus-visible:outline-teal-600 rounded"
        >
          {t.brand}
        </button>

        {/* Zone 2: concise single-line text links */}
        <nav aria-label={language === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'} className="hidden md:flex items-center gap-5 text-sm font-semibold text-slate-600 dark:text-slate-300">
          {links.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleGo(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-teal-600 ${
                  active
                    ? 'border-teal-700 text-teal-800 dark:text-teal-300 dark:border-teal-400 font-bold'
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleGo(profile ? 'settings' : 'auth')}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 text-white text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-teal-600"
          >
            {profile ? (language === 'ar' ? 'حسابي' : 'Account') : t.startLearning}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={language === 'ar' ? 'فتح القائمة' : 'Toggle menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div id="mobile-navigation" role="navigation" aria-label={language === 'ar' ? 'القائمة mobile' : 'Mobile navigation'} className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070d19] px-4 py-3 space-y-1">
          {[
            ...links.filter((item) => item.id !== 'programming'),
            { id: 'homework' as AppRoute, label: t.navHomework },
            { id: 'programming' as AppRoute, label: t.navCoding },
            { id: 'privacy' as AppRoute, label: language === 'ar' ? 'الخصوصية' : 'Privacy' },
          ].map((item) => (
            <button
              key={`${item.id}-${item.label}`}
              type="button"
              onClick={() => handleGo(item.id)}
              className={`w-full text-start px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                route === item.id
                  ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
