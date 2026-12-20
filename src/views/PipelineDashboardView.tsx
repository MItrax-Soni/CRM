import React, { useState } from 'react';
import { useCrm } from '../context/useCrm';
import type { Deal, TelemetrySignal, ViewType } from '../types';
import { ForecastChart, type ForecastPeriod } from '../components/ForecastChart';
import { QUARTER_TARGET, computeMetrics, dealColorClasses, exportDealsCsv, isAtRisk, isOpen, weightedValue } from '../lib/deal';
import { formatCompact, formatCurrency } from '../lib/format';

const PERIODS: ForecastPeriod[] = ['Q3 FY25', 'Trailing 30D', 'Full Year'];

const SIGNAL_COLORS: Record<string, string> = {
  primary: 'bg-primary-container/20 border-primary/30 text-primary-fixed',
  secondary: 'bg-secondary/10 border-secondary/30 text-secondary',
  tertiary: 'bg-tertiary/10 border-tertiary/30 text-tertiary',
  error: 'bg-error/10 border-error/30 text-error',
};

const signalTarget = (signal: TelemetrySignal): ViewType =>
  signal.type === 'zoom' ? 'debriefs' : signal.type === 'email' ? 'leads' : 'copilot';

export const PipelineDashboardView: React.FC = () => {
  const { deals, telemetrySignals, setActiveView, setSelectedContactDeal, showToast, setIsCopilotDrawerOpen, sendCopilotMessage } = useCrm();
  const [period, setPeriod] = useState<ForecastPeriod>('Q3 FY25');
  const [miniPrompt, setMiniPrompt] = useState('');

  const metrics = computeMetrics(deals);
  const committed =
    metrics.closedWon + deals.filter((d) => d.stage === 'Contract Sent').reduce((sum, d) => sum + weightedValue(d), 0);
  const forecastVsTarget = Math.round((metrics.weightedForecast / QUARTER_TARGET) * 100);
  const priorityDeals = deals
    .filter(isOpen)
    .sort((a, b) => weightedValue(b) - weightedValue(a))
    .slice(0, 5);

  const openDossier = (deal: Deal) => {
    setSelectedContactDeal(deal);
    setActiveView('copilot');
  };

  const askCopilot = (prompt: string) => {
    sendCopilotMessage(prompt);
    setIsCopilotDrawerOpen(true);
  };

  const handleExport = () => {
    exportDealsCsv(deals);
    showToast(`Exported ${deals.length} deals to CSV.`, 'success');
  };

  const handleMiniPromptSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (!miniPrompt.trim()) return;
    askCopilot(miniPrompt);
    setMiniPrompt('');
  };

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto pb-12 animate-in">
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-headline font-bold text-on-surface tracking-tight">AI Pipeline &amp; Pulse Executive Dashboard</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-container/20 border border-primary/40 text-primary-fixed text-xs font-mono">
              Live
            </span>
          </div>
          <p className="text-sm font-body text-outline mt-0.5">
            Probability-weighted revenue forecast and deal telemetry, recalculated on every pipeline change.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <div className="flex items-center bg-surface-container-lowest p-1 rounded-xl border border-outline-variant/30">
            {PERIODS.map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  period === p ? 'bg-surface-container text-primary-fixed shadow-sm' : 'text-outline hover:text-on-surface'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            onClick={handleExport}
            className="p-2 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-outline hover:text-on-surface transition-colors"
            title="Export pipeline to CSV"
          >
            <span className="material-symbols-outlined text-lg">download</span>
          </button>
        </div>
      </section>

      {/* KPI cards */}
      <section aria-label="Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between transition-all duration-200 hover:border-primary/40 group">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-outline">Open Pipeline</span>
              <div className="text-3xl font-headline font-bold text-on-surface mt-1 tracking-tight">{formatCompact(metrics.openPipeline)}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-surface-container-high/80 border border-outline-variant/30 flex items-center justify-center text-primary group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined">account_balance_wallet</span>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between pt-3 border-t border-white/5 text-xs">
            <span className="text-on-surface-variant">{metrics.openCount} open deals</span>
            <span className="text-outline font-mono">{formatCompact(metrics.openPipeline / Math.max(metrics.openCount, 1))} avg</span>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between transition-all duration-200 hover:border-primary/40 emerald-glow">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-outline">Weighted Win Probability</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-headline font-bold text-on-surface tracking-tight">{metrics.weightedWinProbability}%</span>
              </div>
            </div>
            <div className="relative w-11 h-11 flex items-center justify-center">
              <svg className="w-11 h-11 -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15.9155" className="stroke-white/10" fill="none" strokeWidth="3.5" />
                <circle
                  cx="18"
                  cy="18"
                  r="15.9155"
                  className="stroke-tertiary"
                  fill="none"
                  strokeDasharray={`${metrics.weightedWinProbability}, 100`}
                  strokeLinecap="round"
                  strokeWidth="3.5"
                />
              </svg>
              <span className="absolute text-xs font-bold text-on-surface font-mono">{metrics.weightedWinProbability}</span>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between pt-3 border-t border-white/5 text-xs">
            <span className="flex items-center gap-1.5 text-on-surface-variant">
              <span className={`w-2 h-2 rounded-full ${metrics.avgHealth >= 75 ? 'bg-tertiary' : 'bg-amber-400'}`}></span>
              Avg health {metrics.avgHealth}/100
            </span>
            <span className="text-outline font-mono">value-weighted</span>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between transition-all duration-200 hover:border-primary/40 neon-purple-glow">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-outline">Projected Rev Forecast</span>
              <div className="text-3xl font-headline font-bold text-on-surface mt-1 tracking-tight">{formatCompact(metrics.weightedForecast)}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-primary-container/20 border border-primary/40 flex items-center justify-center text-primary-fixed">
              <span className="material-symbols-outlined">auto_awesome</span>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between pt-3 border-t border-white/5">
            <span
              className={`text-[11px] px-2 py-0.5 rounded-md border font-medium ${
                forecastVsTarget >= 100
                  ? 'text-tertiary bg-tertiary/10 border-tertiary/30'
                  : 'text-primary-fixed bg-primary-container/20 border-primary/30'
              }`}
            >
              {forecastVsTarget}% of target
            </span>
            <span className="text-xs text-outline font-mono">Target: {formatCompact(QUARTER_TARGET)}</span>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between transition-all duration-200 hover:border-primary/40">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-outline">Closed Won</span>
              <div className="text-3xl font-headline font-bold text-on-surface mt-1 tracking-tight">{formatCompact(metrics.closedWon)}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-surface-container-high/80 border border-outline-variant/30 flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined">emoji_events</span>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between pt-3 border-t border-white/5 text-xs">
            <span className="text-secondary font-semibold">{deals.length - metrics.openCount} deals won</span>
            <span className="text-outline font-mono">{telemetrySignals.length} signals logged</span>
          </div>
        </div>
      </section>

      {/* Intervention banner */}
      <section aria-label="Accounts requiring intervention" className="glass-panel-elevated p-5 rounded-2xl">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-container/30 border border-primary/50 flex items-center justify-center text-primary-fixed shrink-0 shadow-[0_0_15px_rgba(124,58,237,0.3)]">
              <span className="material-symbols-outlined text-2xl">radar</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                {metrics.atRisk.length > 0 && (
                  <span className="flex h-2.5 w-2.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-error opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-error"></span>
                  </span>
                )}
                <h2 className="text-base font-headline font-bold text-on-surface">
                  {metrics.atRisk.length
                    ? `${metrics.atRisk.length} account${metrics.atRisk.length > 1 ? 's' : ''} require immediate intervention`
                    : 'No accounts need intervention right now'}
                </h2>
                {metrics.atRisk.length > 0 && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-error-container/40 text-error border border-error/30 font-medium">
                    {formatCompact(metrics.atRisk.reduce((s, d) => s + d.dealValue, 0))} exposed
                  </span>
                )}
              </div>
              <p className="text-xs font-body text-on-surface-variant mt-1 leading-relaxed">
                Flagged when a deal is marked at risk, shows competitive pressure, or its health drops below 60.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {metrics.atRisk.slice(0, 2).map((deal) => (
              <div
                key={deal.id}
                className="flex items-center gap-3 px-3 py-2 rounded-xl bg-surface-container-lowest/90 border border-outline-variant/30 hover:border-secondary/40 transition-colors"
              >
                <div className="w-2.5 h-2.5 rounded-full bg-error animate-pulse"></div>
                <div>
                  <div className="text-xs font-bold text-on-surface">{deal.company}</div>
                  <div className="text-[11px] text-error font-medium max-w-[180px] truncate" title={deal.signalSnippet}>
                    {deal.signalSnippet}
                  </div>
                </div>
                <button
                  onClick={() => askCopilot(`Prepare a counter-strategy for ${deal.company}.`)}
                  className="ml-2 px-2.5 py-1 rounded-lg bg-primary-container/30 hover:bg-primary-container text-primary-fixed text-xs font-semibold border border-primary/40 transition-all flex items-center gap-1 active:scale-95"
                >
                  <span className="material-symbols-outlined text-xs">bolt</span>
                  Counter
                </button>
              </div>
            ))}
            <button
              onClick={() => setActiveView('leads')}
              className="px-3.5 py-2.5 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/50 text-on-surface text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <span>Inspect all deals</span>
              <span className="material-symbols-outlined text-sm">chevron_right</span>
            </button>
          </div>
        </div>
      </section>

      {/* Forecast chart */}
      <section aria-label="Revenue forecast chart" className="glass-panel p-6 rounded-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-headline font-bold text-on-surface">Revenue Velocity &amp; Pacing Curve</h2>
              <span className="text-xs px-2 py-0.5 rounded bg-surface-container-high text-secondary border border-secondary/20 font-mono">{period}</span>
            </div>
            <p className="text-xs text-outline mt-0.5">
              Committed to date {formatCompact(committed)} (closed won + weighted contracts out), projected to {formatCompact(metrics.weightedForecast)}.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-secondary rounded-full"></span>
              <span className="text-on-surface">Actual</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-primary rounded-full"></span>
              <span className="text-on-surface">Projected</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 border-b border-dashed border-outline"></span>
              <span className="text-outline">Target ({formatCompact(QUARTER_TARGET)})</span>
            </div>
          </div>
        </div>
        <ForecastChart period={period} forecast={metrics.weightedForecast} today={committed} target={QUARTER_TARGET} />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Priority deals */}
        <section aria-label="Priority Enterprise Deals" className="lg:col-span-8 glass-panel p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4">
              <div className="flex items-center gap-3">
                <h2 className="text-base font-headline font-bold text-on-surface">Priority Enterprise Deals</h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-surface-container-high text-primary-fixed border border-primary/20 font-mono">
                  by weighted value
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveView('leads')}
                  className="px-2.5 py-1 rounded-lg bg-surface-container text-outline hover:text-on-surface text-xs font-semibold border border-outline-variant/30 flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-xs">filter_list</span>
                  Filter
                </button>
                <button
                  onClick={handleExport}
                  className="px-2.5 py-1 rounded-lg bg-surface-container text-outline hover:text-on-surface text-xs font-semibold border border-outline-variant/30 flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-xs">download</span>
                  Export
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/20 text-xs font-mono uppercase tracking-wider text-outline">
                    <th className="pb-3 font-semibold">Account &amp; Champion</th>
                    <th className="pb-3 font-semibold">Deal Value</th>
                    <th className="pb-3 font-semibold">Win Prob</th>
                    <th className="pb-3 font-semibold">Health</th>
                    <th className="pb-3 font-semibold">Next Action</th>
                    <th className="pb-3 text-right font-semibold">Execute</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {priorityDeals.map((deal) => {
                    const risky = isAtRisk(deal);
                    return (
                      <tr key={deal.id} className="hover:bg-surface-container-high/40 transition-colors group">
                        <td className="py-3.5 pr-3">
                          <button type="button" className="flex items-center gap-3 text-left" onClick={() => openDossier(deal)}>
                            <div className={`w-8 h-8 rounded-lg border flex items-center justify-center font-bold text-xs ${dealColorClasses(deal)}`}>
                              {deal.initials}
                            </div>
                            <div>
                              <div className="text-sm font-semibold text-on-surface group-hover:text-primary transition-colors">{deal.company}</div>
                              <div className="text-xs text-outline">{deal.champion}</div>
                            </div>
                          </button>
                        </td>
                        <td className="py-3.5 pr-3 font-semibold text-on-surface font-mono">{formatCurrency(deal.dealValue)}</td>
                        <td className="py-3.5 pr-3">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              deal.winProbability >= 80
                                ? 'bg-tertiary/10 border-tertiary/30 text-tertiary'
                                : deal.winProbability >= 60
                                  ? 'bg-amber-400/10 border-amber-400/30 text-amber-300'
                                  : 'bg-error/10 border-error/30 text-error'
                            }`}
                          >
                            {deal.winProbability}%
                          </span>
                        </td>
                        <td className="py-3.5 pr-3">
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-bold font-mono ${deal.healthScore >= 80 ? 'text-tertiary' : deal.healthScore >= 60 ? 'text-amber-300' : 'text-error'}`}>
                              {deal.healthScore}
                            </span>
                            <div className="w-12 h-1.5 rounded-full bg-surface-container overflow-hidden">
                              <div
                                className={`h-full rounded-full ${deal.healthScore >= 80 ? 'bg-tertiary' : deal.healthScore >= 60 ? 'bg-amber-400' : 'bg-error'}`}
                                style={{ width: `${deal.healthScore}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 pr-3">
                          <div className="text-xs font-medium text-on-surface">{deal.prescribedAction}</div>
                          <div className="text-[11px] text-outline font-mono line-clamp-1">{deal.signalSnippet}</div>
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            onClick={() => (risky ? askCopilot(`Prepare a counter-strategy for ${deal.company}.`) : openDossier(deal))}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold active:scale-95 transition-all shadow-sm ${
                              risky ? 'bg-error-container text-on-error-container hover:brightness-110' : 'bg-primary-container text-white hover:brightness-110'
                            }`}
                          >
                            {risky ? 'Counter' : 'Engage'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-4 mt-2 border-t border-white/5 flex items-center justify-between text-xs text-outline font-mono">
            <span>
              Displaying {priorityDeals.length} of {metrics.openCount} open opportunities
            </span>
            <button onClick={() => setActiveView('leads')} className="text-primary hover:underline flex items-center gap-1 font-sans font-semibold">
              <span>Explore full pipeline</span>
              <span className="material-symbols-outlined text-xs">arrow_forward</span>
            </button>
          </div>
        </section>

        {/* Activity feed */}
        <section aria-label="Live activity feed" className="lg:col-span-4 glass-panel p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-tertiary animate-pulse shadow-[0_0_8px_#4edea3]"></span>
                <h2 className="text-base font-headline font-bold text-on-surface">Autonomous Pulse</h2>
              </div>
              <span className="text-xs text-outline font-mono">Latest {Math.min(4, telemetrySignals.length)}</span>
            </div>

            <div className="flex flex-col gap-3.5">
              {telemetrySignals.slice(0, 4).map((signal) => (
                <button
                  type="button"
                  key={signal.id}
                  onClick={() => setActiveView(signalTarget(signal))}
                  className="text-left p-3.5 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/20 hover:border-primary/40 transition-colors group"
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${SIGNAL_COLORS[signal.color] ?? SIGNAL_COLORS.primary}`}>
                      <span className="material-symbols-outlined text-base">{signal.icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-on-surface group-hover:text-primary transition-colors truncate">{signal.title}</span>
                        <span className="text-[10px] text-outline font-mono whitespace-nowrap">{signal.timestamp}</span>
                      </div>
                      <p className="text-xs text-on-surface-variant mt-1 leading-snug">{signal.description}</p>
                      {signal.detail && (
                        <span className="mt-2 inline-block text-[10px] px-2 py-0.5 rounded bg-surface-container text-secondary border border-secondary/20 font-mono">
                          {signal.detail}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/5">
            <form onSubmit={handleMiniPromptSubmit} className="relative">
              <input
                type="text"
                value={miniPrompt}
                onChange={(e) => setMiniPrompt(e.target.value)}
                placeholder="Ask Copilot: 'Run Q3 gap scenario'..."
                aria-label="Ask Copilot"
                className="w-full h-10 pl-3 pr-9 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-all"
              />
              <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 text-primary hover:text-white transition-colors" title="Send prompt">
                <span className="material-symbols-outlined text-base">send</span>
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
};
