import React from 'react';
import { useCrm } from '../context/useCrm';
import type { DealStage } from '../types';
import { DEAL_STAGES, QUARTER_TARGET, computeMetrics, exportDealsCsv, isOpen, weightedValue } from '../lib/deal';
import { formatCompact, formatCurrency } from '../lib/format';

const STAGE_BAR: Record<DealStage, string> = {
  Qualified: 'bg-secondary',
  Proposal: 'bg-primary-container',
  'Contract Sent': 'bg-tertiary',
  'Closed Won': 'bg-emerald-400',
  'At Risk': 'bg-error',
};

const PROBABILITY_BANDS = [
  { label: '90–100%', min: 90, max: 101, color: 'bg-tertiary' },
  { label: '75–89%', min: 75, max: 90, color: 'bg-secondary' },
  { label: '60–74%', min: 60, max: 75, color: 'bg-primary-container' },
  { label: 'Below 60%', min: 0, max: 60, color: 'bg-error' },
];

export const AnalyticsView: React.FC = () => {
  const { deals, telemetrySignals, actionItems, showToast } = useCrm();
  const metrics = computeMetrics(deals);

  const totalValue = deals.reduce((sum, d) => sum + d.dealValue, 0);
  const stageRows = DEAL_STAGES.map((stage) => {
    const stageDeals = deals.filter((d) => d.stage === stage);
    const value = stageDeals.reduce((s, d) => s + d.dealValue, 0);
    return { stage, count: stageDeals.length, value, share: totalValue ? (value / totalValue) * 100 : 0 };
  });
  const maxStageShare = Math.max(...stageRows.map((r) => r.share), 1);

  const openDeals = deals.filter(isOpen);
  const bands = PROBABILITY_BANDS.map((band) => {
    const inBand = openDeals.filter((d) => d.winProbability >= band.min && d.winProbability < band.max);
    return { ...band, count: inBand.length, value: inBand.reduce((s, d) => s + d.dealValue, 0) };
  });
  const maxBandValue = Math.max(...bands.map((b) => b.value), 1);

  const topWeighted = [...openDeals].sort((a, b) => weightedValue(b) - weightedValue(a)).slice(0, 5);
  const completedActions = actionItems.filter((a) => a.completed).length;
  const exposure = metrics.atRisk.reduce((s, d) => s + d.dealValue, 0);

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto pb-12 animate-in">
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-headline font-bold text-on-surface tracking-tight">Revenue Analytics</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-secondary/20 text-secondary border border-secondary/30 text-xs font-mono">
              {deals.length} deals analyzed
            </span>
          </div>
          <p className="text-sm text-outline mt-0.5">Stage distribution, probability bands and weighted contribution across the live pipeline.</p>
        </div>
        <button
          onClick={() => {
            exportDealsCsv(deals, 'analytics');
            showToast(`Exported ${deals.length} deals to CSV.`, 'success');
          }}
          className="px-3.5 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 text-on-surface text-xs font-semibold flex items-center gap-1.5 transition-colors self-start"
        >
          <span className="material-symbols-outlined text-base">download</span>
          Export CSV
        </button>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between">
          <span className="text-xs font-mono uppercase tracking-wider text-outline">Total Tracked Value</span>
          <div className="text-3xl font-headline font-bold text-on-surface mt-1 font-mono">{formatCompact(totalValue)}</div>
          <div className="mt-3 text-xs text-tertiary flex items-center gap-1 font-mono">
            <span className="material-symbols-outlined text-sm">emoji_events</span>
            {formatCompact(metrics.closedWon)} closed won
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between emerald-glow">
          <span className="text-xs font-mono uppercase tracking-wider text-outline">Weighted Win Probability</span>
          <div className="text-3xl font-headline font-bold text-tertiary mt-1 font-mono">{metrics.weightedWinProbability}%</div>
          <div className="mt-3 text-xs text-outline font-mono">Across {metrics.openCount} open deals</div>
        </div>

        <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between neon-purple-glow">
          <span className="text-xs font-mono uppercase tracking-wider text-outline">Portfolio Health</span>
          <div className="text-3xl font-headline font-bold text-primary mt-1 font-mono">{metrics.avgHealth}/100</div>
          <div className="mt-3 text-xs text-primary-fixed font-mono">Average of open deals</div>
        </div>

        <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between">
          <span className="text-xs font-mono uppercase tracking-wider text-outline">At-Risk Exposure</span>
          <div className={`text-3xl font-headline font-bold mt-1 font-mono ${exposure ? 'text-error' : 'text-secondary'}`}>{formatCompact(exposure)}</div>
          <div className="mt-3 text-xs text-outline font-mono">{metrics.atRisk.length} deals flagged</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-panel p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4">
              <h2 className="text-base font-headline font-bold text-on-surface">Pipeline by Stage</h2>
              <span className="text-xs font-mono text-outline">Share of total value</span>
            </div>
            <div className="space-y-4">
              {stageRows.map((row) => (
                <div key={row.stage}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-on-surface font-semibold">
                      {row.stage} <span className="text-outline font-normal">· {row.count} deals</span>
                    </span>
                    <span className="font-mono text-on-surface-variant">
                      {formatCurrency(row.value)} ({row.share.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full bg-surface-container-high h-2.5 rounded-full overflow-hidden">
                    <div className={`${STAGE_BAR[row.stage]} h-full rounded-full transition-all`} style={{ width: `${(row.share / maxStageShare) * 100}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-xs text-outline font-mono">
            <span>Forecast vs target: {Math.round((metrics.weightedForecast / QUARTER_TARGET) * 100)}%</span>
            <span className="text-secondary font-semibold">
              {completedActions}/{actionItems.length} action items done · {telemetrySignals.length} signals logged
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 glass-panel p-6 rounded-2xl">
          <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4">
            <h2 className="text-base font-headline font-bold text-on-surface">Win Probability Bands</h2>
            <span className="text-xs text-outline font-mono">Open deals</span>
          </div>
          <div className="flex items-end gap-4 h-48 px-2">
            {bands.map((band) => (
              <div key={band.label} className="flex-1 flex flex-col items-center justify-end h-full gap-2">
                <span className="text-[11px] font-mono text-on-surface">{formatCompact(band.value)}</span>
                <div
                  className={`w-full rounded-t-lg ${band.color} transition-all`}
                  style={{ height: `${Math.max(4, (band.value / maxBandValue) * 100)}%`, opacity: band.count ? 1 : 0.25 }}
                  title={`${band.count} deals`}
                ></div>
                <span className="text-[11px] text-outline text-center">{band.label}</span>
                <span className="text-[10px] text-outline font-mono">{band.count} deals</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-panel p-6 rounded-2xl">
          <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4">
            <h2 className="text-base font-headline font-bold text-on-surface">Top Weighted Contributors</h2>
            <span className="text-xs font-mono text-outline">value × win probability</span>
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-outline font-mono uppercase tracking-wider border-b border-white/5">
                <th className="pb-2 font-semibold">Account</th>
                <th className="pb-2 font-semibold">Stage</th>
                <th className="pb-2 font-semibold text-right">Value</th>
                <th className="pb-2 font-semibold text-right">Win</th>
                <th className="pb-2 font-semibold text-right">Weighted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {topWeighted.map((d) => (
                <tr key={d.id}>
                  <td className="py-2.5 font-semibold text-on-surface">{d.company}</td>
                  <td className="py-2.5 text-on-surface-variant">{d.stage}</td>
                  <td className="py-2.5 text-right font-mono">{formatCompact(d.dealValue)}</td>
                  <td className="py-2.5 text-right font-mono">{d.winProbability}%</td>
                  <td className="py-2.5 text-right font-mono text-tertiary font-bold">{formatCompact(weightedValue(d))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 glass-panel p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4">
              <h2 className="text-base font-headline font-bold text-on-surface">Signal Correlation</h2>
              <span className="text-xs text-outline font-mono">Historical model insights</span>
            </div>
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-surface-container/60 border border-white/5 space-y-1">
                <div className="flex items-center justify-between font-semibold text-on-surface">
                  <span>Security slide dwell time &gt; 5m</span>
                  <span className="text-tertiary font-mono">+24% Win Rate</span>
                </div>
                <p className="text-outline text-[11px]">Strong signal that the economic buyer is running an infosec evaluation.</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-container/60 border border-white/5 space-y-1">
                <div className="flex items-center justify-between font-semibold text-on-surface">
                  <span>EU data residency guarantee</span>
                  <span className="text-tertiary font-mono">+38% Fast Track</span>
                </div>
                <p className="text-outline text-[11px]">Removes legal review delays for DACH-region accounts.</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-container/60 border border-white/5 space-y-1">
                <div className="flex items-center justify-between font-semibold text-on-surface">
                  <span>Competitor response &lt; 2h</span>
                  <span className="text-secondary font-mono">91% Retention</span>
                </div>
                <p className="text-outline text-[11px]">Neutralizes aggressive upfront discount threats.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
