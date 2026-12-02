import { useState } from 'react';
import { ArrowRight, Calendar, Film, Globe, MessageSquareText, Workflow } from 'lucide-react';
import { getTranslations } from '../i18n';
import { COVER_ASSETS, type AppLanguage } from '../types';

interface AuthGateProps {
  language: AppLanguage;
  onLanguageChange: (lang: AppLanguage) => void;
  onSignIn: () => Promise<void>;
  errorMessage: string | null;
}

export function AuthGate({ language, onLanguageChange, onSignIn, errorMessage }: AuthGateProps) {
  const [signingIn, setSigningIn] = useState(false);
  const t = getTranslations(language);

  const handleClick = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            {t.brand}
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#pipelines" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              {t.auth.navPipelines}
            </a>
            <a href="#scripting" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              {t.auth.navScripting}
            </a>
            <a href="#replies" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              {t.auth.navReplies}
            </a>
            <a href="#calendar" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              {t.auth.navCalendar}
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleClick}
              disabled={signingIn}
              className="px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {signingIn ? t.auth.connecting : t.auth.signInBtn}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-8 lg:p-10">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <p className="text-xs font-medium text-rose-600">
                  {t.auth.kicker}
                </p>

                <div
                  role="group"
                  aria-label={t.languageLabel}
                  className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                >
                  <Globe className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-0.5 shrink-0" />
                  <button
                    type="button"
                    onClick={() => onLanguageChange('en')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      language === 'en'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => onLanguageChange('id')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      language === 'id'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    ID
                  </button>
                </div>
              </div>

              <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-tight mb-5 [text-wrap:balance]">
                {t.auth.headline}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-8">
                {t.auth.subhead}
              </p>

              {errorMessage && (
                <div className="mb-6 p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800">
                  {errorMessage}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleClick}
                  disabled={signingIn}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{signingIn ? t.auth.signingIn : t.auth.continueGoogle}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="text-xs text-slate-500">{t.auth.metaLine}</span>
              </div>
            </div>

            <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 gap-6">
              <div id="pipelines">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-1">
                  <Workflow className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{t.auth.p1Title}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{t.auth.p1Desc}</p>
              </div>
              <div id="scripting">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-1">
                  <Film className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{t.auth.p2Title}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{t.auth.p2Desc}</p>
              </div>
              <div id="replies">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-1">
                  <MessageSquareText className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{t.auth.p3Title}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{t.auth.p3Desc}</p>
              </div>
              <div id="calendar">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-1">
                  <Calendar className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{t.auth.p4Title}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{t.auth.p4Desc}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-3 gap-4 items-stretch">
            {(['studio', 'product', 'workflow'] as const).map((key, idx) => {
              const asset = COVER_ASSETS[key];
              const card = t.auth.cards[idx];
              return (
                <div
                  key={key}
                  className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[420px] lg:h-full"
                >
                  <img
                    src={asset.src}
                    alt={asset.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  <div className="absolute bottom-0 inset-x-0 p-4 text-white">
                    <p className="text-xs font-mono text-white/80 mb-1">0{idx + 1}</p>
                    <p className="text-sm font-semibold leading-snug mb-1">{card.title}</p>
                    <p className="text-xs text-white/75">{card.meta}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
