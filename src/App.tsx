import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Calendar,
  Film,
  Globe,
  History,
  Loader2,
  LogOut,
  MessageSquareText,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Workflow,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import { getTranslations } from './i18n';
import { AuthGate } from './components/AuthGate';
import { AutomationModal } from './components/AutomationModal';
import { CalendarView } from './components/CalendarView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GenerateModal } from './components/GenerateModal';
import { PostInspectorDrawer } from './components/PostInspectorDrawer';
import { ReplyAutomationView } from './components/ReplyAutomationView';
import { RunHistoryView } from './components/RunHistoryView';
import {
  createAutomation,
  createPost,
  createReplyRule,
  deleteAutomation,
  deletePost,
  deleteReplyRule,
  ensureUserProfile,
  logAutomationRun,
  recordAutomationExecution,
  seedStarterWorkspace,
  subscribeAutomations,
  subscribePosts,
  subscribeReplyRules,
  subscribeRuns,
  toggleAutomationStatus,
  toggleReplyRule,
  updateAutomation,
  updatePost,
  updatePostStatus,
  updateUserProfileSettings,
} from './services/firestoreService';
import {
  COVER_ASSETS,
  type AppLanguage,
  type AutomationRun,
  type AutomationWorkflow,
  type GeneratedPostDraft,
  type PostStatus,
  type ReplyRule,
  type TikTokPost,
  type UserProfile,
} from './types';

type WorkspaceSection = 'automations' | 'queue' | 'calendar' | 'replies' | 'runs';

const LANG_STORAGE_KEY = 'cadence_lang';

function getInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
  if (saved === 'id' || saved === 'en') return saved;
  return navigator.language?.toLowerCase().startsWith('id') ? 'id' : 'en';
}

function WorkspaceApp() {
  const [language, setLanguage] = useState<AppLanguage>(getInitialLanguage);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [section, setSection] = useState<WorkspaceSection>('automations');
  const [automations, setAutomations] = useState<AutomationWorkflow[]>([]);
  const [posts, setPosts] = useState<TikTokPost[]>([]);
  const [replyRules, setReplyRules] = useState<ReplyRule[]>([]);
  const [runs, setRuns] = useState<AutomationRun[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const [showAutomationModal, setShowAutomationModal] = useState(false);
  const [editingAutomation, setEditingAutomation] = useState<AutomationWorkflow | null>(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [inspectedPost, setInspectedPost] = useState<TikTokPost | null>(null);

  const [runningId, setRunningId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  const [queueFilter, setQueueFilter] = useState<'all' | PostStatus>('all');
  const [queueSearch, setQueueSearch] = useState('');

  const [editingHandle, setEditingHandle] = useState(false);
  const [handleInput, setHandleInput] = useState('');

  const t = getTranslations(language);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_STORAGE_KEY, language);
      document.documentElement.lang = language;
    }
  }, [language]);

  const handleLanguageChange = async (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    }
    if (user && profile) {
      setProfile({ ...profile, preferredLanguage: nextLang });
      try {
        await updateUserProfileSettings(user.uid, {
          displayName: profile.displayName,
          handle: profile.handle || '@creator',
          defaultTimezone: profile.defaultTimezone,
          preferredLanguage: nextLang,
        });
      } catch {
        // Non-blocking UI preference sync
      }
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setAuthError(null);
      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setAutomations([]);
        setPosts([]);
        setReplyRules([]);
        setRuns([]);
        setDataLoading(false);
        setAuthReady(true);
        return;
      }

      setUser(firebaseUser);
      setAuthReady(true);
      setDataLoading(true);
      try {
        const userProf = await ensureUserProfile(firebaseUser);
        setProfile(userProf);
        setHandleInput(userProf.handle || '@creator');
        if (userProf.preferredLanguage === 'en' || userProf.preferredLanguage === 'id') {
          setLanguage(userProf.preferredLanguage);
        }
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Unable to load profile.');
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !user || !profile) return;

    const unsubAutomations = subscribeAutomations(user.uid, (items) => {
      setAutomations(items);
      setDataLoading(false);
    });
    const unsubPosts = subscribePosts(user.uid, (items) => {
      setPosts(items);
      setInspectedPost((prev) => (prev ? items.find((p) => p.id === prev.id) ?? null : null));
    });
    const unsubRules = subscribeReplyRules(user.uid, setReplyRules);
    const unsubRuns = subscribeRuns(user.uid, setRuns);

    return () => {
      unsubAutomations();
      unsubPosts();
      unsubRules();
      unsubRuns();
    };
  }, [authReady, user, profile]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleRunAutomation = async (automation: AutomationWorkflow) => {
    if (!user) return;
    setBannerError(null);
    setBannerNotice(null);
    setRunningId(automation.id);

    try {
      const response = await fetch('/api/automations/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: `${automation.name} — ${automation.niche}`,
          niche: automation.niche,
          hookStyle: automation.hookStyle,
          targetDurationSec: automation.targetDurationSec,
          ctaTemplate: automation.ctaTemplate,
          creatorHandle: profile?.handle,
          language,
        }),
      });
      const generated = await response.json();
      if (!response.ok) {
        throw new Error(generated.error || 'AI generation failed.');
      }

      const draft = generated as GeneratedPostDraft;
      const tomorrow = new Date(Date.now() + 86400000);
      const scheduledSlot = `${tomorrow.toISOString().slice(0, 10)}T09:00`;

      const postId = await createPost(user.uid, {
        automationId: automation.id,
        title: draft.title,
        niche: automation.niche,
        hook: draft.hook,
        hookVariants: draft.hookVariants,
        scriptBody: draft.scriptBody,
        visualCues: draft.visualCues,
        caption: draft.caption,
        hashtags: draft.hashtags,
        audioDirection: draft.audioDirection,
        durationSec: draft.durationSec,
        scheduledFor: automation.triggerType === 'schedule' ? scheduledSlot : undefined,
        coverKey: automation.coverKey,
        status: automation.triggerType === 'schedule' ? 'scheduled' : 'draft',
      });

      await recordAutomationExecution(user.uid, automation.id);
      await logAutomationRun(user.uid, {
        automationId: automation.id,
        automationName: automation.name,
        actionType: 'ai_generate',
        outcome: 'succeeded',
        summary: `Generated "${draft.title}" (${draft.durationSec}s)`,
        postId,
      });

      if (automation.webhookUrl && automation.webhookUrl.startsWith('https://')) {
        const hookRes = await fetch('/api/webhooks/dispatch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            webhookUrl: automation.webhookUrl,
            payload: {
              event: 'tiktok.package.generated',
              automationId: automation.id,
              automationName: automation.name,
              postId,
              ...draft,
            },
          }),
        });
        const hookData = await hookRes.json();
        await logAutomationRun(user.uid, {
          automationId: automation.id,
          automationName: automation.name,
          actionType: 'webhook_dispatch',
          outcome: hookRes.ok && hookData.ok ? 'succeeded' : 'failed',
          summary:
            hookRes.ok && hookData.ok
              ? `Webhook delivered (HTTP ${hookData.statusCode})`
              : `Webhook failed: ${hookData.error || hookData.statusCode}`,
          postId,
        });
      }

      setBannerNotice(t.dashboard.generatedNotice(draft.title));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Pipeline execution failed.';
      setBannerError(msg);
      if (user) {
        await logAutomationRun(user.uid, {
          automationId: automation.id,
          automationName: automation.name,
          actionType: 'ai_generate',
          outcome: 'failed',
          summary: msg.slice(0, 380),
        });
      }
    } finally {
      setRunningId(null);
    }
  };

  const handleDispatchWebhookForPost = async (webhookUrl: string, post: TikTokPost) => {
    if (!user) return;
    const response = await fetch('/api/webhooks/dispatch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        webhookUrl,
        payload: {
          event: 'tiktok.post.dispatched',
          postId: post.id,
          title: post.title,
          niche: post.niche,
          hook: post.hook,
          scriptBody: post.scriptBody,
          caption: post.caption,
          hashtags: post.hashtags,
          durationSec: post.durationSec,
          scheduledFor: post.scheduledFor ?? null,
          status: post.status,
        },
      }),
    });
    const data = await response.json();
    await logAutomationRun(user.uid, {
      automationId: post.automationId || 'manual',
      automationName: post.title,
      actionType: 'webhook_dispatch',
      outcome: response.ok && data.ok ? 'succeeded' : 'failed',
      summary:
        response.ok && data.ok
          ? `Dispatched "${post.title}" (HTTP ${data.statusCode})`
          : `Webhook error: ${data.error || data.statusCode}`,
      postId: post.id,
    });
    if (!response.ok || !data.ok) {
      throw new Error(data.error || `Webhook returned HTTP ${data.statusCode}`);
    }
  };

  const handleSaveHandle = async () => {
    if (!user || !profile) return;
    const clean = handleInput.trim() || '@creator';
    const normalized = clean.startsWith('@') ? clean : `@${clean}`;
    await updateUserProfileSettings(user.uid, {
      displayName: profile.displayName,
      handle: normalized,
      defaultTimezone: profile.defaultTimezone,
      preferredLanguage: language,
    });
    setProfile({ ...profile, handle: normalized });
    setHandleInput(normalized);
    setEditingHandle(false);
  };

  const filteredPosts = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    return posts.filter((post) => {
      if (queueFilter !== 'all' && post.status !== queueFilter) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.niche.toLowerCase().includes(q) ||
        post.hook.toLowerCase().includes(q)
      );
    });
  }, [posts, queueFilter, queueSearch]);

  const metrics = useMemo(() => {
    const activeCount = automations.filter((a) => a.status === 'active').length;
    const draftCount = posts.filter((p) => p.status === 'draft').length;
    const scheduledCount = posts.filter((p) => p.status === 'scheduled').length;
    const publishedCount = posts.filter((p) => p.status === 'published').length;
    return { activeCount, draftCount, scheduledCount, publishedCount };
  }, [automations, posts]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-rose-600" />
          <span>{t.common.loadingWorkspace}</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        language={language}
        onLanguageChange={handleLanguageChange}
        onSignIn={handleSignIn}
        errorMessage={authError}
      />
    );
  }

  const navItems: { id: WorkspaceSection; label: string; icon: typeof Workflow; count?: number }[] = [
    { id: 'automations', label: t.nav.automations, icon: Workflow, count: automations.length },
    { id: 'queue', label: t.nav.queue, icon: Film, count: posts.length },
    { id: 'calendar', label: t.nav.calendar, icon: Calendar, count: metrics.scheduledCount },
    { id: 'replies', label: t.nav.replies, icon: MessageSquareText, count: replyRules.length },
    { id: 'runs', label: t.nav.runs, icon: History, count: runs.length },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between">
        <div>
          <div className="h-16 px-6 border-b border-slate-200 flex items-center">
            <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              {t.brand}
            </span>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-rose-50 text-rose-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-rose-600' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span className="text-xs font-mono tabular-nums text-slate-400">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Globe className="w-3.5 h-3.5" />
              <span>{t.languageLabel}</span>
            </span>
            <div
              role="group"
              aria-label={t.languageLabel}
              className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md"
            >
              <button
                type="button"
                onClick={() => handleLanguageChange('en')}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  language === 'en'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange('id')}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  language === 'id'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ID
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Creator avatar'}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center text-xs font-semibold text-slate-700 shrink-0">
                {(user.displayName || 'C')[0]}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {profile?.displayName || user.displayName || 'Creator'}
              </p>
              {editingHandle ? (
                <div className="flex items-center gap-1 mt-0.5">
                  <input
                    type="text"
                    value={handleInput}
                    onChange={(e) => setHandleInput(e.target.value)}
                    className="w-28 px-1.5 py-0.5 text-xs font-mono border border-slate-300 rounded"
                  />
                  <button
                    type="button"
                    onClick={handleSaveHandle}
                    className="text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
                  >
                    {t.common.save}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingHandle(true)}
                  className="inline-flex items-center gap-1 text-xs font-mono text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <span className="truncate">{profile?.handle || '@creator'}</span>
                  <Pencil className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.common.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-base font-semibold text-slate-900 truncate">
              {t.sections[section].title}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {section === 'automations' ? (
              <button
                type="button"
                onClick={() => {
                  setEditingAutomation(null);
                  setShowAutomationModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.common.newAutomation}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowGenerateModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{t.common.generateScript}</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-600">{t.sections[section].subtitle}</p>
            <div className="lg:hidden flex items-center justify-between gap-4">
              <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
                <button
                  type="button"
                  onClick={() => handleLanguageChange('en')}
                  className={`px-2 py-1 text-xs font-medium rounded cursor-pointer ${
                    language === 'en' ? 'bg-white text-slate-900' : 'text-slate-600'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => handleLanguageChange('id')}
                  className={`px-2 py-1 text-xs font-medium rounded cursor-pointer ${
                    language === 'id' ? 'bg-white text-slate-900' : 'text-slate-600'
                  }`}
                >
                  ID
                </button>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
              >
                {t.common.signOut} ({profile?.handle || '@creator'})
              </button>
            </div>
          </div>

          {bannerError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800 flex items-center justify-between gap-4">
              <span>{bannerError}</span>
              <button
                type="button"
                onClick={() => setBannerError(null)}
                className="text-xs font-medium underline cursor-pointer"
              >
                {t.common.dismiss}
              </button>
            </div>
          )}

          {bannerNotice && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-800 flex items-center justify-between gap-4">
              <span>{bannerNotice}</span>
              <button
                type="button"
                onClick={() => setSection('queue')}
                className="text-xs font-semibold underline whitespace-nowrap cursor-pointer"
              >
                {t.common.openQueue}
              </button>
            </div>
          )}

          {section === 'automations' && (
            <div className="space-y-6">
              {/* 4-column summary strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">{t.dashboard.activePipelines}</p>
                  <p className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                    {metrics.activeCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">{t.dashboard.draftScripts}</p>
                  <p className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                    {metrics.draftCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">{t.dashboard.scheduledDrops}</p>
                  <p className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                    {metrics.scheduledCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">{t.dashboard.publishedReels}</p>
                  <p className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                    {metrics.publishedCount}
                  </p>
                </div>
              </div>

              {dataLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-56 bg-white border border-slate-200 rounded-xl animate-pulse p-6"
                    />
                  ))}
                </div>
              ) : automations.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
                  <Workflow className="w-8 h-8 text-slate-400 mx-auto" />
                  <div className="space-y-1 max-w-md mx-auto">
                    <h2 className="text-base font-semibold text-slate-900">
                      {t.dashboard.emptyTitle}
                    </h2>
                    <p className="text-sm text-slate-600">{t.dashboard.emptyDesc}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAutomation(null);
                        setShowAutomationModal(true);
                      }}
                      className="px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {t.dashboard.createCustom}
                    </button>
                    <button
                      type="button"
                      disabled={seeding}
                      onClick={async () => {
                        if (!user) return;
                        setSeeding(true);
                        try {
                          await seedStarterWorkspace(user.uid, language);
                        } finally {
                          setSeeding(false);
                        }
                      }}
                      className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {seeding ? t.dashboard.loadingStarters : t.dashboard.loadStarters}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {automations.map((auto) => {
                    const asset = COVER_ASSETS[auto.coverKey] ?? COVER_ASSETS.studio;
                    const isRunning = runningId === auto.id;
                    return (
                      <div
                        key={auto.id}
                        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5"
                      >
                        <div className="flex items-start gap-4">
                          <img
                            src={asset.src}
                            alt={asset.alt}
                            referrerPolicy="no-referrer"
                            className="w-14 h-20 object-cover rounded-lg border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base font-semibold text-slate-900 truncate">
                              {auto.name}
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                              {auto.niche} ·{' '}
                              <span className="font-mono tabular-nums">
                                {auto.targetDurationSec}s
                              </span>{' '}
                              ·{' '}
                              <span
                                className={
                                  auto.status === 'active'
                                    ? 'text-emerald-700 font-medium'
                                    : 'text-slate-500'
                                }
                              >
                                {t.common.automationStatuses[auto.status]}
                              </span>
                            </p>
                            <p className="text-xs text-slate-600 mt-2 truncate">
                              {auto.cadenceLabel} · {auto.hookStyle}
                            </p>
                            <p className="text-xs font-mono tabular-nums text-slate-500 mt-1">
                              {auto.runCount} {t.dashboard.runsLabel}
                              {auto.webhookUrl ? ` · ${t.dashboard.webhookLinked}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleRunAutomation(auto)}
                            disabled={isRunning}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {isRunning ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Play className="w-3.5 h-3.5" />
                            )}
                            <span>{isRunning ? t.dashboard.generating : t.dashboard.runPipeline}</span>
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                toggleAutomationStatus(
                                  user.uid,
                                  auto.id,
                                  auto.status === 'active' ? 'paused' : 'active',
                                )
                              }
                              title={
                                auto.status === 'active'
                                  ? t.dashboard.pausePipeline
                                  : t.dashboard.activatePipeline
                              }
                              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                              {auto.status === 'active' ? (
                                <Pause className="w-4 h-4" />
                              ) : (
                                <Play className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAutomation(auto);
                                setShowAutomationModal(true);
                              }}
                              title={t.dashboard.editPipeline}
                              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteAutomation(user.uid, auto.id)}
                              title={t.dashboard.deletePipeline}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {section === 'queue' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg w-fit overflow-x-auto">
                  {(['all', 'draft', 'scheduled', 'published', 'archived'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setQueueFilter(tab)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        queueFilter === tab
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.common.postStatuses[tab]}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={queueSearch}
                    onChange={(e) => setQueueSearch(e.target.value)}
                    placeholder={t.queue.searchPlaceholder}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {filteredPosts.length === 0 ? (
                  <div className="p-10 text-center space-y-3">
                    <Film className="w-7 h-7 text-slate-400 mx-auto" />
                    <p className="text-sm font-medium text-slate-900">
                      {posts.length === 0 ? t.queue.emptyTitle : t.queue.noMatchTitle}
                    </p>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      {posts.length === 0 ? t.queue.emptyDesc : t.queue.noMatchDesc}
                    </p>
                    {posts.length === 0 && (
                      <button
                        type="button"
                        onClick={() => setShowGenerateModal(true)}
                        className="px-4 py-2 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {t.queue.generateFirst}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                          <th className="py-3 px-6">{t.queue.colTitle}</th>
                          <th className="py-3 px-4">{t.queue.colNiche}</th>
                          <th className="py-3 px-4">{t.queue.colDuration}</th>
                          <th className="py-3 px-4">{t.queue.colSchedule}</th>
                          <th className="py-3 px-4">{t.queue.colStatus}</th>
                          <th className="py-3 px-6 text-right">{t.queue.colAction}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-sm">
                        {filteredPosts.map((post) => {
                          const asset = COVER_ASSETS[post.coverKey] ?? COVER_ASSETS.studio;
                          return (
                            <tr
                              key={post.id}
                              onClick={() => setInspectedPost(post)}
                              className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                            >
                              <td className="py-3.5 px-6">
                                <div className="flex items-center gap-3 min-w-0">
                                  <img
                                    src={asset.src}
                                    alt={asset.alt}
                                    referrerPolicy="no-referrer"
                                    className="w-8 h-11 object-cover rounded border border-slate-200 shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-medium text-slate-900 truncate max-w-md">
                                      {post.title}
                                    </p>
                                    <p className="text-xs text-slate-500 truncate max-w-md">
                                      {post.hook}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                                {post.niche}
                              </td>
                              <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap">
                                {post.durationSec}s
                              </td>
                              <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                                {post.scheduledFor ? post.scheduledFor.replace('T', ' ') : '—'}
                              </td>
                              <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                                <span
                                  className={
                                    post.status === 'published'
                                      ? 'text-emerald-700'
                                      : post.status === 'scheduled'
                                      ? 'text-amber-700'
                                      : 'text-slate-600'
                                  }
                                >
                                  {t.common.postStatuses[post.status]}
                                </span>
                              </td>
                              <td className="py-3.5 px-6 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setInspectedPost(post);
                                  }}
                                  className="text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
                                >
                                  {t.common.inspect}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {section === 'calendar' && (
            <CalendarView
              language={language}
              posts={posts}
              onInspectPost={(post) => setInspectedPost(post)}
              onStatusChange={async (postId, nextStatus, scheduledFor) => {
                await updatePostStatus(user.uid, postId, nextStatus, scheduledFor);
              }}
              onOpenGenerator={() => setShowGenerateModal(true)}
            />
          )}

          {section === 'replies' && (
            <ReplyAutomationView
              language={language}
              rules={replyRules}
              onCreateRule={async (input) => {
                await createReplyRule(user.uid, input);
              }}
              onToggleRule={(ruleId, nextActive) => toggleReplyRule(user.uid, ruleId, nextActive)}
              onDeleteRule={(ruleId) => deleteReplyRule(user.uid, ruleId)}
            />
          )}

          {section === 'runs' && <RunHistoryView language={language} runs={runs} />}
        </main>
      </div>

      {showAutomationModal && (
        <AutomationModal
          language={language}
          initial={editingAutomation}
          onClose={() => {
            setShowAutomationModal(false);
            setEditingAutomation(null);
          }}
          onSave={async (data) => {
            if (editingAutomation) {
              await updateAutomation(user.uid, editingAutomation.id, data);
            } else {
              await createAutomation(user.uid, data);
            }
          }}
        />
      )}

      {showGenerateModal && (
        <GenerateModal
          language={language}
          creatorHandle={profile?.handle}
          onClose={() => setShowGenerateModal(false)}
          onGenerated={async (draft, meta) => {
            const postId = await createPost(user.uid, {
              title: draft.title,
              niche: meta.niche,
              hook: draft.hook,
              hookVariants: draft.hookVariants,
              scriptBody: draft.scriptBody,
              visualCues: draft.visualCues,
              caption: draft.caption,
              hashtags: draft.hashtags,
              audioDirection: draft.audioDirection,
              durationSec: draft.durationSec,
              scheduledFor: meta.scheduledFor,
              coverKey: meta.coverKey,
              status: meta.scheduledFor ? 'scheduled' : 'draft',
            });
            await logAutomationRun(user.uid, {
              automationId: 'studio-direct',
              automationName: language === 'id' ? 'Generator Naskah Langsung' : 'On-Demand Script Generator',
              actionType: 'ai_generate',
              outcome: 'succeeded',
              summary: `Generated "${draft.title}" (${draft.durationSec}s)`,
              postId,
            });
            setSection('queue');
          }}
        />
      )}

      {inspectedPost && (
        <PostInspectorDrawer
          language={language}
          post={inspectedPost}
          automations={automations}
          creatorHandle={profile?.handle}
          onClose={() => setInspectedPost(null)}
          onSave={(postId, updates) => updatePost(user.uid, postId, updates)}
          onDelete={async (postId) => {
            await deletePost(user.uid, postId);
            setInspectedPost(null);
          }}
          onDispatchWebhook={handleDispatchWebhookForPost}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
