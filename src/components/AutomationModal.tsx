import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { getTranslations } from '../i18n';
import {
  COVER_ASSETS,
  LIMITS,
  type AppLanguage,
  type AutomationStatus,
  type AutomationWorkflow,
  type CoverKey,
  type TriggerType,
} from '../types';

interface AutomationModalProps {
  language: AppLanguage;
  initial?: AutomationWorkflow | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    niche: string;
    triggerType: TriggerType;
    cadenceLabel: string;
    targetDurationSec: number;
    hookStyle: string;
    ctaTemplate: string;
    webhookUrl?: string;
    coverKey: CoverKey;
    status: AutomationStatus;
  }) => Promise<void>;
}

export function AutomationModal({ language, initial, onClose, onSave }: AutomationModalProps) {
  const t = getTranslations(language);
  const [name, setName] = useState(initial?.name ?? '');
  const [niche, setNiche] = useState(initial?.niche ?? (language === 'id' ? 'Alur Kerja Kreator' : 'Creator Workflow'));
  const [triggerType, setTriggerType] = useState<TriggerType>(initial?.triggerType ?? 'schedule');
  const [cadenceLabel, setCadenceLabel] = useState(
    initial?.cadenceLabel ?? (language === 'id' ? 'Sen, Rab, Jum · 09:00' : 'Mon, Wed, Fri · 09:00'),
  );
  const [targetDurationSec, setTargetDurationSec] = useState(initial?.targetDurationSec ?? 35);
  const [hookStyle, setHookStyle] = useState(initial?.hookStyle ?? 'Visual Proof First');
  const [ctaTemplate, setCtaTemplate] = useState(
    initial?.ctaTemplate ??
      (language === 'id' ? 'Komentar PANDUAN untuk rincian lengkap.' : 'Comment GUIDE for the full breakdown.'),
  );
  const [webhookUrl, setWebhookUrl] = useState(initial?.webhookUrl ?? '');
  const [coverKey, setCoverKey] = useState<CoverKey>(initial?.coverKey ?? 'studio');
  const [status, setStatus] = useState<AutomationStatus>(initial?.status ?? 'active');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError(t.automationModal.errName);
      return;
    }
    if (webhookUrl.trim() && !webhookUrl.trim().startsWith('https://')) {
      setError(t.automationModal.errWebhook);
      return;
    }
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        niche: niche.trim() || 'General',
        triggerType,
        cadenceLabel: cadenceLabel.trim() || 'On Demand',
        targetDurationSec: Number(targetDurationSec) || 35,
        hookStyle: hookStyle.trim() || 'Direct Outcome',
        ctaTemplate: ctaTemplate.trim(),
        webhookUrl: webhookUrl.trim() || undefined,
        coverKey,
        status,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save automation.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">
            {initial ? t.automationModal.editTitle : t.automationModal.createTitle}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.automationModal.nameLabel}
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.NAME_MAX}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.automationModal.namePlaceholder}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.automationModal.nicheLabel}
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.NICHE_MAX}
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder={t.automationModal.nichePlaceholder}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.automationModal.triggerLabel}
              </label>
              <select
                value={triggerType}
                onChange={(e) => setTriggerType(e.target.value as TriggerType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="schedule">{t.common.triggers.schedule}</option>
                <option value="trend_alert">{t.common.triggers.trend_alert}</option>
                <option value="comment_keyword">{t.common.triggers.comment_keyword}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.automationModal.cadenceLabel}
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.CADENCE_MAX}
                value={cadenceLabel}
                onChange={(e) => setCadenceLabel(e.target.value)}
                placeholder={t.automationModal.cadencePlaceholder}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.automationModal.durationLabel}
              </label>
              <input
                type="number"
                min={LIMITS.DURATION_MIN}
                max={LIMITS.DURATION_MAX}
                value={targetDurationSec}
                onChange={(e) => setTargetDurationSec(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.automationModal.hookFrameworkLabel}
              </label>
              <select
                value={hookStyle}
                onChange={(e) => setHookStyle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                {t.automationModal.hookStyles.map((style) => (
                  <option key={style} value={style}>
                    {style}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.automationModal.statusLabel}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AutomationStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="active">{t.common.automationStatuses.active}</option>
                <option value="paused">{t.common.automationStatuses.paused}</option>
                <option value="draft">{t.common.automationStatuses.draft}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.automationModal.ctaLabel}
            </label>
            <input
              type="text"
              maxLength={LIMITS.CTA_MAX}
              value={ctaTemplate}
              onChange={(e) => setCtaTemplate(e.target.value)}
              placeholder={t.automationModal.ctaPlaceholder}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.automationModal.webhookLabel}
            </label>
            <input
              type="url"
              maxLength={LIMITS.WEBHOOK_MAX}
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://hook.us1.make.com/..."
              className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              {t.automationModal.frameLabel}
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(['studio', 'product', 'workflow'] as const).map((key) => {
                const asset = COVER_ASSETS[key];
                const selected = coverKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCoverKey(key)}
                    className={`flex items-center gap-3 p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-rose-600 bg-rose-50/50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <img
                      src={asset.src}
                      alt={asset.alt}
                      referrerPolicy="no-referrer"
                      className="w-10 h-14 object-cover rounded shrink-0"
                    />
                    <span className="text-xs font-medium text-slate-900 leading-snug">
                      {t.common.coverLabels[key]}
                    </span>
                  </button>
                );
              })}
            </div>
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
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {saving
                ? t.automationModal.saving
                : initial
                ? t.automationModal.saveChanges
                : t.automationModal.createBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
