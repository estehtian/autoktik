import { getTranslations } from '../i18n';
import type { AppLanguage, AutomationRun } from '../types';

interface RunHistoryViewProps {
  language: AppLanguage;
  runs: AutomationRun[];
}

export function RunHistoryView({ language, runs }: RunHistoryViewProps) {
  const t = getTranslations(language);

  const formatTimestamp = (run: AutomationRun) => {
    if (!run.createdAt || typeof run.createdAt.toDate !== 'function') {
      return t.runs.justNow;
    }
    return run.createdAt.toDate().toLocaleString(language === 'id' ? 'id-ID' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{t.runs.title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{t.runs.subtitle}</p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          {runs.length} {t.runs.runsCount}
        </span>
      </div>

      {runs.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">{t.runs.empty}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">{t.runs.colTime}</th>
                <th className="py-3 px-4">{t.runs.colPipeline}</th>
                <th className="py-3 px-4">{t.runs.colAction}</th>
                <th className="py-3 px-4">{t.runs.colOutcome}</th>
                <th className="py-3 px-6">{t.runs.colSummary}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {runs.map((run) => (
                <tr key={run.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-6 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {formatTimestamp(run)}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                    {run.automationName}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {run.actionType === 'ai_generate'
                      ? t.runs.actionGenerate
                      : run.actionType === 'webhook_dispatch'
                      ? t.runs.actionWebhook
                      : t.runs.actionReply}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                    <span
                      className={
                        run.outcome === 'succeeded' ? 'text-emerald-700' : 'text-rose-700'
                      }
                    >
                      {run.outcome === 'succeeded' ? t.runs.succeeded : t.runs.failed}
                    </span>
                  </td>
                  <td className="py-3 px-6 text-xs text-slate-600 max-w-md truncate">
                    {run.summary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
