import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, Trash2, Wand2 } from 'lucide-react';
import { getTranslations } from '../i18n';
import { LIMITS, type AppLanguage, type ReplyMatchMode, type ReplyRule } from '../types';

interface ReplyAutomationViewProps {
  language: AppLanguage;
  rules: ReplyRule[];
  onCreateRule: (input: {
    keyword: string;
    matchMode: ReplyMatchMode;
    publicReply: string;
    dmFollowUp: string;
    isActive: boolean;
  }) => Promise<void>;
  onToggleRule: (ruleId: string, nextActive: boolean) => Promise<void>;
  onDeleteRule: (ruleId: string) => Promise<void>;
}

export function ReplyAutomationView({
  language,
  rules,
  onCreateRule,
  onToggleRule,
  onDeleteRule,
}: ReplyAutomationViewProps) {
  const t = getTranslations(language);
  const [keyword, setKeyword] = useState('');
  const [matchMode, setMatchMode] = useState<ReplyMatchMode>('contains');
  const [publicReply, setPublicReply] = useState('');
  const [dmFollowUp, setDmFollowUp] = useState('');
  const [saving, setSaving] = useState(false);

  const [sampleComment, setSampleComment] = useState<string>(t.replies.sampleCommentDefault);
  const [brandTone, setBrandTone] = useState<string>(t.replies.toneDefault);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    matchedKeyword: string | null;
    publicReply: string;
    dmFollowUp: string;
    source: 'rule' | 'gemini';
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSampleComment(t.replies.sampleCommentDefault);
    setBrandTone(t.replies.toneDefault);
  }, [language, t.replies.sampleCommentDefault, t.replies.toneDefault]);

  const handleAddRule = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!keyword.trim() || !publicReply.trim()) {
      setError(t.replies.errRequired);
      return;
    }
    setSaving(true);
    try {
      await onCreateRule({
        keyword: keyword.trim().toUpperCase(),
        matchMode,
        publicReply: publicReply.trim(),
        dmFollowUp: dmFollowUp.trim(),
        isActive: true,
      });
      setKeyword('');
      setPublicReply('');
      setDmFollowUp('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save reply rule.');
    } finally {
      setSaving(false);
    }
  };

  const handleSimulateReply = async () => {
    setError(null);
    const normalized = sampleComment.trim().toLowerCase();
    if (!normalized) return;

    const matched = rules.find((r) => {
      if (!r.isActive) return false;
      const kw = r.keyword.trim().toLowerCase();
      return r.matchMode === 'exact' ? normalized === kw : normalized.includes(kw);
    });

    if (matched) {
      setTestResult({
        matchedKeyword: matched.keyword,
        publicReply: matched.publicReply,
        dmFollowUp: matched.dmFollowUp,
        source: 'rule',
      });
      return;
    }

    setTesting(true);
    try {
      const response = await fetch('/api/gemini/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          viewerComment: sampleComment.trim(),
          brandTone,
          language,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate reply.');
      }
      setTestResult({
        matchedKeyword: null,
        publicReply: data.publicReply,
        dmFollowUp: data.dmFollowUp,
        source: 'gemini',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to draft reply.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-1">
            {t.replies.newRuleTitle}
          </h2>
          <p className="text-xs text-slate-500 mb-4">{t.replies.newRuleDesc}</p>

          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleAddRule} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.replies.keywordLabel}
                </label>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.KEYWORD_MAX}
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder={t.replies.keywordPlaceholder}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.replies.matchModeLabel}
                </label>
                <select
                  value={matchMode}
                  onChange={(e) => setMatchMode(e.target.value as ReplyMatchMode)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="contains">{t.replies.matchContains}</option>
                  <option value="exact">{t.replies.matchExact}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.replies.publicReplyLabel}
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.PUBLIC_REPLY_MAX}
                value={publicReply}
                onChange={(e) => setPublicReply(e.target.value)}
                placeholder={t.replies.publicReplyPlaceholder}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.replies.dmFollowUpLabel}
              </label>
              <textarea
                rows={2}
                maxLength={LIMITS.DM_FOLLOWUP_MAX}
                value={dmFollowUp}
                onChange={(e) => setDmFollowUp(e.target.value)}
                placeholder={t.replies.dmFollowUpPlaceholder}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{saving ? t.replies.adding : t.replies.addRuleBtn}</span>
              </button>
            </div>
          </form>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              {t.replies.configuredTitle} ({rules.length})
            </h3>
          </div>

          {rules.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              {t.replies.noRules}
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {rules.map((rule) => (
                <div key={rule.id} className="p-5 flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-900">{rule.keyword}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {rule.matchMode === 'exact' ? t.replies.matchExact : t.replies.matchContains}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={rule.isActive ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                        {rule.isActive ? t.common.automationStatuses.active : t.common.automationStatuses.paused}
                      </span>
                    </div>
                    <p className="text-sm text-slate-900">{rule.publicReply}</p>
                    {rule.dmFollowUp && (
                      <p className="text-xs text-slate-600">
                        {t.replies.dmPrefix} {rule.dmFollowUp}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleRule(rule.id, !rule.isActive)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {rule.isActive ? t.replies.pause : t.replies.activate}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRule(rule.id)}
                      aria-label={`Delete rule ${rule.keyword}`}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{t.replies.simTitle}</h3>
            <p className="text-xs text-slate-500 mt-1">{t.replies.simDesc}</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t.replies.sampleCommentLabel}
            </label>
            <textarea
              rows={3}
              value={sampleComment}
              onChange={(e) => setSampleComment(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t.replies.toneLabel}
            </label>
            <input
              type="text"
              value={brandTone}
              onChange={(e) => setBrandTone(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <button
            type="button"
            onClick={handleSimulateReply}
            disabled={testing}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            <span>{testing ? t.replies.testing : t.replies.testBtn}</span>
          </button>

          {testResult && (
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <p className="text-xs text-slate-500">
                {testResult.source === 'rule' && testResult.matchedKeyword
                  ? t.replies.matchedRule(testResult.matchedKeyword)
                  : t.replies.aiFallback}
              </p>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-xs font-medium text-slate-700 mb-1">
                  {t.replies.publicReplyHeading}
                </p>
                <p className="text-sm text-slate-900">{testResult.publicReply}</p>
              </div>
              {testResult.dmFollowUp && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <p className="text-xs font-medium text-slate-700 mb-1">
                    {t.replies.dmHeading}
                  </p>
                  <p className="text-sm text-slate-900">{testResult.dmFollowUp}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
