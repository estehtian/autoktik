import { Calendar, CheckCircle2, Clock } from 'lucide-react';
import { getTranslations } from '../i18n';
import type { AppLanguage, PostStatus, TikTokPost } from '../types';

interface CalendarViewProps {
  language: AppLanguage;
  posts: TikTokPost[];
  onInspectPost: (post: TikTokPost) => void;
  onStatusChange: (postId: string, nextStatus: PostStatus, scheduledFor?: string) => Promise<void>;
  onOpenGenerator: () => void;
}

export function CalendarView({
  language,
  posts,
  onInspectPost,
  onStatusChange,
  onOpenGenerator,
}: CalendarViewProps) {
  const t = getTranslations(language);
  const scheduledPosts = posts
    .filter((p) => p.status === 'scheduled' || p.status === 'published')
    .sort((a, b) => (a.scheduledFor || '').localeCompare(b.scheduledFor || ''));

  const unscheduledDrafts = posts.filter((p) => p.status === 'draft');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">{t.calendar.title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{t.calendar.subtitle}</p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {scheduledPosts.length} {t.calendar.items}
            </span>
          </div>

          {scheduledPosts.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <Calendar className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-sm font-medium text-slate-900">{t.calendar.emptyTitle}</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">{t.calendar.emptyDesc}</p>
              <button
                type="button"
                onClick={onOpenGenerator}
                className="px-4 py-2 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.calendar.generateBtn}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {scheduledPosts.map((post) => (
                <div
                  key={post.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onInspectPost(post)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-mono tabular-nums">
                        {post.scheduledFor ? post.scheduledFor.replace('T', ' ') : t.calendar.unassigned}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{post.niche}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{post.durationSec}s</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 truncate">{post.title}</p>
                    <p className="text-xs text-slate-600 truncate mt-0.5">{post.hook}</p>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    {post.status === 'scheduled' ? (
                      <button
                        type="button"
                        onClick={() => onStatusChange(post.id, 'published')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t.calendar.markPublished}</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{t.calendar.published}</span>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden h-fit">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">
              {t.calendar.unscheduledTitle} ({unscheduledDrafts.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{t.calendar.unscheduledSub}</p>
          </div>

          {unscheduledDrafts.length === 0 ? (
            <div className="p-6 text-xs text-slate-500">{t.calendar.allScheduled}</div>
          ) : (
            <div className="divide-y divide-slate-200">
              {unscheduledDrafts.map((post) => {
                const tomorrow = new Date(Date.now() + 86400000);
                const isoSlot = `${tomorrow.toISOString().slice(0, 10)}T09:00`;
                return (
                  <div key={post.id} className="p-4 space-y-2">
                    <button
                      type="button"
                      onClick={() => onInspectPost(post)}
                      className="text-left w-full cursor-pointer"
                    >
                      <p className="text-sm font-medium text-slate-900 truncate">{post.title}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{post.hook}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStatusChange(post.id, 'scheduled', post.scheduledFor || isoSlot)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{t.calendar.scheduleNext}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
