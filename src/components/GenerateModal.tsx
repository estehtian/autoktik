import { useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import { getTranslations } from '../i18n';
import { LIMITS, type AppLanguage, type CoverKey, type GeneratedPostDraft } from '../types';

interface GenerateModalProps {
  language: AppLanguage;
  creatorHandle?: string;
  onClose: () => void;
  onGenerated: (draft: GeneratedPostDraft, meta: { niche: string; coverKey: CoverKey; scheduledFor?: string }) => Promise<void>;
}

export function GenerateModal({ language, creatorHandle, onClose, onGenerated }: GenerateModalProps) {
  const t = getTranslations(language);
  const [topic, setTopic] = useState('');
  const [niche, setNiche] = useState(language === 'id' ? 'Alur Kerja Kreator' : 'Creator Workflow');
  const [hookStyle, setHookStyle] = useState('Visual Proof First');
  const [targetDurationSec, setTargetDurationSec] = useState(35);
  const [outputLanguage, setOutputLanguage] = useState<AppLanguage>(language);
  const [ctaTemplate, setCtaTemplate] = useState(
    language === 'id' ? 'Komentar PANDUAN untuk checklist lengkapnya.' : 'Comment GUIDE for the checklist.',
  );
  const [coverKey, setCoverKey] = useState<CoverKey>('studio');
  const [scheduledFor, setScheduledFor] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (topic.trim().length < 3) {
      setError(t.generateModal.errTopic);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/automations/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim(),
          niche: niche.trim(),
          hookStyle,
          targetDurationSec,
          ctaTemplate: ctaTemplate.trim(),
          creatorHandle,
          language: outputLanguage,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate TikTok script package.');
      }
      await onGenerated(data as GeneratedPostDraft, {
        niche: niche.trim() || 'General',
        coverKey,
        scheduledFor: scheduledFor || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">
            {t.generateModal.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.generateModal.topicLabel}
            </label>
            <textarea
              required
              rows={3}
              maxLength={500}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={t.generateModal.topicPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.generateModal.nicheLabel}
              </label>
              <input
                type="text"
                maxLength={LIMITS.NICHE_MAX}
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.generateModal.hookStyleLabel}
              </label>
              <select
                value={hookStyle}
                onChange={(e) => setHookStyle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="Visual Proof First">Visual Proof First</option>
                <option value="Contrarian Question">Contrarian Question</option>
                <option value="3-Step Framework">3-Step Framework</option>
                <option value="Costly Mistake">Costly Mistake</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.generateModal.outputLanguageLabel}
              </label>
              <select
                value={outputLanguage}
                onChange={(e) => setOutputLanguage(e.target.value as AppLanguage)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="en">{t.english}</option>
                <option value="id">{t.indonesian}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.generateModal.durationLabel}
              </label>
              <input
                type="number"
                min={10}
                max={180}
                value={targetDurationSec}
                onChange={(e) => setTargetDurationSec(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.generateModal.frameLabel}
              </label>
              <select
                value={coverKey}
                onChange={(e) => setCoverKey(e.target.value as CoverKey)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="studio">{t.common.coverLabels.studio}</option>
                <option value="product">{t.common.coverLabels.product}</option>
                <option value="workflow">{t.common.coverLabels.workflow}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.generateModal.scheduleLabel}
              </label>
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.generateModal.ctaLabel}
            </label>
            <input
              type="text"
              maxLength={LIMITS.CTA_MAX}
              value={ctaTemplate}
              onChange={(e) => setCtaTemplate(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? t.generateModal.generating : t.generateModal.submitBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
