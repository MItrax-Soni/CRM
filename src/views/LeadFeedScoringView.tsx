import React, { useState } from 'react';
import { useCrm } from '../context/useCrm';
import type { Deal, DealStage } from '../types';
import { DealInsightPanel } from '../components/DealInsightPanel';
import { QUARTER_TARGET, computeMetrics, exportDealsCsv, isAtRisk, isOpen } from '../lib/deal';
import { formatCompact, formatCurrency } from '../lib/format';

type Tab = 'all' | 'high_intent' | 'at_risk' | 'closing_this_month' | 'contract_sent' | 'won';
type SortKey = 'probability' | 'value' | 'health';

const PAGE_SIZE = 6;

const TAB_FILTERS: Record<Tab, (deal: Deal) => boolean> = {
  all: () => true,
  high_intent: (d) => isOpen(d) && d.category === 'high_intent',
  at_risk: isAtRisk,
  closing_this_month: (d) => isOpen(d) && d.category === 'closing_this_month',
  contract_sent: (d) => d.stage === 'Contract Sent',
  won: (d) => d.stage === 'Closed Won',
};

const TABS: { id: Tab; label: string; badge: string }[] = [
  { id: 'all', label: 'All', badge: 'bg-surface-container-high text-on-surface-variant' },
  { id: 'high_intent', label: 'High Intent', badge: 'bg-tertiary/20 text-tertiary' },
  { id: 'at_risk', label: 'At Risk', badge: 'bg-error/20 text-error' },
  { id: 'closing_this_month', label: 'Closing This Month', badge: 'bg-secondary/20 text-secondary' },
  { id: 'contract_sent', label: 'Contract Sent', badge: 'bg-primary/20 text-primary' },
  { id: 'won', label: 'Won', badge: 'bg-tertiary/20 text-tertiary' },
];

const PRESETS: { label: string; test: (deal: Deal) => boolean }[] = [
  { label: 'ARR > $200k', test: (d) => d.dealValue > 200_000 },
  { label: 'Health ≥ 75', test: (d) => d.healthScore >= 75 },
  { label: 'Open only', test: isOpen },
];

const STAGE_SUMMARY: { stage: DealStage; label: string; dot: string; bar: string; text: string }[] = [
  { stage: 'Qualified', label: '1. Qualified', dot: 'bg-secondary', bar: 'bg-secondary', text: 'text-secondary' },
  { stage: 'Proposal', label: '2. Proposal', dot: 'bg-primary-container', bar: 'bg-primary-container', text: 'text-primary' },
  { stage: 'Contract Sent', label: '3. Contract Execution', dot: 'bg-tertiary', bar: 'bg-tertiary', text: 'text-tertiary' },
  { stage: 'At Risk', label: 'At Risk', dot: 'bg-error', bar: 'bg-error', text: 'text-error' },
];

export const LeadFeedScoringView: React.FC = () => {
  const { deals, setActiveView, setSelectedContactDeal, showToast, setIsCopilotDrawerOpen, sendCopilotMessage, setIsNewLeadModalOpen } = useCrm();

  const [activeTab, setActiveTab] = useState<Tab>('all');
  const [expandedDealId, setExpandedDealId] = useState<string | null>('horizon-cloud-labs');
  const [filterQuery, setFilterQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('probability');
  const [activePresets, setActivePresets] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [bottomPrompt, setBottomPrompt] = useState('');

  const metrics = computeMetrics(deals);
  const pacing = Math.min(100, Math.round((metrics.weightedForecast / QUARTER_TARGET) * 100));
  const openValue = (stage: DealStage) => deals.filter((d) => d.stage === stage).reduce((s, d) => s + d.dealValue, 0);
  const maxStageValue = Math.max(...STAGE_SUMMARY.map((s) => openValue(s.stage)), 1);

  // Filtering deals
  const filteredDeals = deals.filter((deal) => {
    if (!TAB_FILTERS[activeTab](deal)) return false;
    if (!PRESETS.filter((p) => activePresets.includes(p.label)).every((p) => p.test(deal))) return false;

    if (filterQuery) {
      const q = filterQuery.toLowerCase();
      const matchCompany = deal.company.toLowerCase().includes(q);
      const matchChampion = deal.champion.toLowerCase().includes(q);
      const matchSector = deal.sector.toLowerCase().includes(q);
      if (!matchCompany && !matchChampion && !matchSector) return false;
    }

    return true;
  });

  // Sorting deals
  const sortedDeals = [...filteredDeals].sort((a, b) => {
    if (sortBy === 'probability') return b.winProbability - a.winProbability;
    if (sortBy === 'value') return b.dealValue - a.dealValue;
    if (sortBy === 'health') return b.healthScore - a.healthScore;
    return 0;
  });

  const pageCount = Math.max(1, Math.ceil(sortedDeals.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pagedDeals = sortedDeals.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const filteredValue = sortedDeals.reduce((s, d) => s + d.dealValue, 0);

  const toggleExpand = (dealId: string) => {
    setExpandedDealId(expandedDealId === dealId ? null : dealId);
  };

  const togglePreset = (label: string) => {
    setActivePresets((prev) => (prev.includes(label) ? prev.filter((f) => f !== label) : [...prev, label]));
    setPage(1);
  };

  const handleBottomPrompt = (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (!bottomPrompt.trim()) return;
    sendCopilotMessage(bottomPrompt);
    setIsCopilotDrawerOpen(true);
    setBottomPrompt('');
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-12 animate-in">
      {/* ========================================================================= */}
      {/* 1. HEADER & CONTROLS: OVERVIEW METRICS & TARGET                           */}
      {/* ========================================================================= */}
      <section className="grid grid-cols-12 gap-4">
        {/* Target & Real-time Probabilistic Engine Card */}
        <div className="col-span-12 xl:col-span-4 glass-panel rounded-2xl p-5 relative overflow-hidden ai-glow flex flex-col justify-between">
          <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-primary-container/10 rounded-full blur-2xl pointer-events-none"></div>
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-xl">track_changes</span>
                <span className="text-xs font-mono uppercase tracking-wider text-on-surface-variant font-semibold">
                  Q3 Velocity Target
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-tertiary/15 text-tertiary border border-tertiary/30">
                {pacing}% of target
              </span>
            </div>
            <div className="flex items-baseline gap-3 mb-2">
              <span className="text-3xl font-headline font-bold text-on-surface tracking-tight">
                {formatCurrency(metrics.weightedForecast)}
              </span>
              <span className="text-xs text-outline font-mono">Target {formatCompact(QUARTER_TARGET)} ARR</span>
            </div>
            <div className="w-full bg-surface-container-high h-2.5 rounded-full overflow-hidden mb-3">
              <div className="bg-gradient-to-r from-primary-container via-secondary to-tertiary h-full rounded-full shadow-[0_0_10px_#4edea3] transition-all" style={{ width: `${pacing}%` }}></div>
            </div>
          </div>
          <div className="flex justify-between items-center text-xs text-outline pt-2 border-t border-white/5">
            <span>
              Open pipeline: <strong className="text-secondary font-mono">{formatCompact(metrics.openPipeline)}</strong>
            </span>
            <span className="flex items-center gap-1 text-tertiary font-mono">
              <span className="material-symbols-outlined text-sm">emoji_events</span> {formatCompact(metrics.closedWon)} won
            </span>
          </div>
        </div>

        {/* Segment Filter Tabs & Quick Action Control Center */}
        <div className="col-span-12 xl:col-span-8 glass-panel rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/5">
            <div className="flex items-center gap-1.5 bg-surface-container-low p-1 rounded-xl border border-white/5 overflow-x-auto">
              {TABS.map((tab) => {
                const count = deals.filter(TAB_FILTERS[tab.id]).length;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setPage(1);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all ${
                      activeTab === tab.id ? 'bg-primary-container text-white shadow-md' : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`px-1.5 rounded-full text-[10px] font-bold ${tab.badge}`}>{count}</span>
                  </button>
                );
              })}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-outline">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="bg-surface-container-high px-3 py-1.5 rounded-lg border border-white/5 text-xs font-semibold text-on-surface cursor-pointer hover:border-outline-variant focus:outline-none"
              >
                <option value="probability">Neural Win Probability</option>
                <option value="value">Deal ARR Value</option>
                <option value="health">Neural Health Score</option>
              </select>
            </div>
          </div>

          {/* Secondary Controls row: Smart NLP search bar + Telemetry */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pt-3 gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-outline flex-1">
              <span className="material-symbols-outlined text-lg text-secondary">filter_list</span>
              <div className="relative">
                <input
                  type="text"
                  value={filterQuery}
                  onChange={(e) => {
                    setFilterQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter by account or champion..."
                  className="h-7 pl-6 pr-2 rounded-lg bg-surface-container border border-outline-variant/30 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-secondary"
                />
                <span className="material-symbols-outlined text-xs absolute left-1.5 top-1/2 -translate-y-1/2 text-outline">search</span>
              </div>
              <span className="hidden md:inline">Presets:</span>
              {PRESETS.map((preset) => {
                const active = activePresets.includes(preset.label);
                return (
                  <button
                    key={preset.label}
                    onClick={() => togglePreset(preset.label)}
                    aria-pressed={active}
                    className={`px-2.5 py-0.5 rounded-full text-xs border flex items-center gap-1 transition-colors ${
                      active ? 'bg-secondary/15 text-secondary border-secondary/40' : 'bg-surface-container text-on-surface-variant border-white/5 hover:text-on-surface'
                    }`}
                  >
                    {active && <span className="material-symbols-outlined text-xs">check</span>}
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  exportDealsCsv(sortedDeals, 'deals');
                  showToast(`Exported ${sortedDeals.length} filtered deals to CSV.`, 'success');
                }}
                className="p-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-outline hover:text-on-surface border border-white/5 transition-colors"
                title="Export filtered deals to CSV"
              >
                <span className="material-symbols-outlined text-lg">download</span>
              </button>
              <button
                onClick={() => setIsNewLeadModalOpen(true)}
                className="px-2.5 py-1.5 rounded-lg bg-primary-container hover:bg-primary-container/90 text-white text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <span className="material-symbols-outlined text-sm">add</span>
                New deal
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. PIPELINE VELOCITY SUMMARY BAR                                          */}
      {/* ========================================================================= */}
      <section className="glass-panel rounded-2xl p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 divide-y md:divide-y-0 md:divide-x divide-white/5">
          {STAGE_SUMMARY.map((stage, i) => {
            const stageDeals = deals.filter((d) => d.stage === stage.stage);
            const value = openValue(stage.stage);
            const avgWin = stageDeals.length ? Math.round(stageDeals.reduce((s, d) => s + d.winProbability, 0) / stageDeals.length) : 0;
            return (
              <div key={stage.stage} className={`flex flex-col gap-2 ${i === 0 ? 'md:pr-4' : 'md:px-4 pt-3 md:pt-0'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${stage.dot}`}></div>
                    <span className="text-sm font-semibold text-on-surface">{stage.label}</span>
                  </div>
                  <span className="text-lg font-headline font-bold text-on-surface">{formatCompact(value)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-outline">
                  <span>
                    {stageDeals.length} {stageDeals.length === 1 ? 'opportunity' : 'opportunities'}
                  </span>
                  <span className={`${stage.text} font-medium font-mono`}>Avg win: {avgWin}%</span>
                </div>
                <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden">
                  <div className={`${stage.bar} h-full rounded-full transition-all`} style={{ width: `${(value / maxStageValue) * 100}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. MULTI-COLUMN DESKTOP DATA TABLE / GRID FOR DEALS & DETAILED DRAWER     */}
      {/* ========================================================================= */}
      <section className="glass-panel rounded-2xl overflow-hidden shadow-2xl border border-white/5">
        {/* Table Header */}
        <div className="grid grid-cols-12 px-6 py-3.5 bg-surface-container-lowest/90 border-b border-white/10 text-xs font-mono uppercase tracking-wider text-outline font-semibold">
          <div className="col-span-3 flex items-center gap-2">
            <span>Company &amp; Sector</span>
          </div>
          <div className="col-span-2">Lead Executive &amp; Title</div>
          <div className="col-span-1 text-right">ARR (Value)</div>
          <div className="col-span-2 text-center">AI Probability / Intent</div>
          <div className="col-span-2">Neural Telemetry &amp; Signals</div>
          <div className="col-span-1">Stage / Velocity</div>
          <div className="col-span-1 text-right pr-2">Quick Triage</div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-white/5">
          {pagedDeals.length === 0 && (
            <div className="px-6 py-12 text-center text-sm text-outline">No deals match these filters.</div>
          )}
          {pagedDeals.map((deal) => {
            const isExpanded = expandedDealId === deal.id;
            return (
              <div
                key={deal.id}
                className={`transition-colors relative ${
                  isExpanded ? 'border-b border-primary/40 bg-surface-container-low/60' : 'hover:bg-surface-container-low/40'
                }`}
              >
                {/* 3px Left Semantic Line */}
                <div
                  className={`absolute left-0 top-0 bottom-0 w-1 ${
                    deal.statusType === 'accelerating'
                      ? 'bg-tertiary'
                      : deal.statusType === 'risk'
                      ? 'bg-error'
                      : 'bg-amber-500'
                  }`}
                ></div>

                {/* Main Row Content */}
                <div className="grid grid-cols-12 px-6 py-4 items-center">
                  {/* Col 1: Company & Sector */}
                  <div className="col-span-3 flex items-center gap-3">
                    <button
                      onClick={() => toggleExpand(deal.id)}
                      className={`w-6 h-6 rounded flex items-center justify-center transition-colors ${
                        isExpanded
                          ? 'bg-primary-container/20 text-primary-fixed'
                          : 'text-outline hover:text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-lg">
                        {isExpanded ? 'keyboard_arrow_down' : 'chevron_right'}
                      </span>
                    </button>
                    <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center font-headline font-bold text-secondary border border-white/10">
                      {deal.initials}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-on-surface flex items-center gap-1.5">
                        <span>{deal.company}</span>
                        {deal.id === 'horizon-cloud-labs' && (
                          <span className="material-symbols-outlined text-secondary text-sm">verified</span>
                        )}
                      </div>
                      <div className="text-xs text-outline">{deal.sector}</div>
                    </div>
                  </div>

                  {/* Col 2: Lead Executive */}
                  <div className="col-span-2 flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-surface-container-high overflow-hidden border border-white/10 flex items-center justify-center text-xs font-bold text-primary">
                      {deal.championAvatar ? (
                        <img className="w-full h-full object-cover" src={deal.championAvatar} alt={deal.champion} />
                      ) : (
                        deal.champion[0]
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-medium text-on-surface">{deal.champion}</div>
                      <div className="text-[11px] text-outline font-mono">{deal.championRole}</div>
                    </div>
                  </div>

                  {/* Col 3: Deal Value */}
                  <div className="col-span-1 text-right">
                    <div className="text-sm font-bold text-on-surface font-mono">{deal.dealValueFormatted}</div>
                    <div className="text-[11px] text-tertiary font-mono">
                      {deal.cycleTime} cycle
                    </div>
                  </div>

                  {/* Col 4: AI Win Probability */}
                  <div className="col-span-2 flex flex-col items-center justify-center px-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          deal.winProbability >= 80
                            ? 'bg-tertiary/10 text-tertiary border border-tertiary/30 emerald-glow'
                            : deal.winProbability >= 60
                            ? 'bg-secondary/10 text-secondary border border-secondary/30'
                            : 'bg-error/15 text-error border border-error/30'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            deal.winProbability >= 80 ? 'bg-tertiary animate-pulse' : deal.winProbability >= 60 ? 'bg-secondary' : 'bg-error'
                          }`}
                        ></span>
                        {deal.winProbability}% {deal.winProbability >= 90 ? 'Supercharged' : deal.winProbability >= 80 ? 'Advancing' : deal.winProbability >= 60 ? 'Moderate' : 'Critical Risk'}
                      </span>
                    </div>
                    {/* Intent bar */}
                    <div className="w-28 bg-surface-container-highest h-1 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          deal.winProbability >= 80 ? 'bg-tertiary' : deal.winProbability >= 60 ? 'bg-secondary' : 'bg-error'
                        }`}
                        style={{ width: `${deal.winProbability}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Col 5: Telemetry Signal */}
                  <div className="col-span-2 pr-2">
                    <div className="flex items-start gap-1.5 text-xs text-on-surface-variant bg-surface-container-highest/40 p-1.5 rounded-lg border border-white/5">
                      <span className="material-symbols-outlined text-sm text-tertiary shrink-0 mt-0.5">bolt</span>
                      <span className="line-clamp-2">{deal.signalSnippet}</span>
                    </div>
                  </div>

                  {/* Col 6: Stage / Velocity */}
                  <div className="col-span-1">
                    <div className="text-xs font-semibold text-secondary">{deal.stage}</div>
                    <div className="text-[11px] text-tertiary flex items-center gap-1 font-mono">
                      <span className="material-symbols-outlined text-xs">speed</span> {deal.velocity}
                    </div>
                  </div>

                  {/* Col 7: Quick Actions */}
                  <div className="col-span-1 flex items-center justify-end gap-1.5 pr-2">
                    <button
                      onClick={() => showToast(`Dialer is simulated in this demo: no call to ${deal.champion} was placed.`, 'info')}
                      className="p-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-secondary border border-white/10 transition-colors"
                      title="Trigger Instant Phone Call"
                    >
                      <span className="material-symbols-outlined text-sm">call</span>
                    </button>
                    <button
                      onClick={() => {
                        setSelectedContactDeal(deal);
                        setActiveView('copilot');
                        showToast(`Opened Copilot Studio for ${deal.company}`, 'purple');
                      }}
                      className="p-1.5 rounded-lg bg-primary-container/20 hover:bg-primary-container text-primary-fixed hover:text-white border border-primary/30 transition-all"
                      title="Generate Copilot Draft"
                    >
                      <span className="material-symbols-outlined text-sm">smart_toy</span>
                    </button>
                    <button
                      onClick={() => toggleExpand(deal.id)}
                      className="p-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-tertiary border border-white/10 transition-colors"
                      title={isExpanded ? 'Hide details' : 'Show stakeholders, connections & actions'}
                    >
                      <span className="material-symbols-outlined text-sm">{isExpanded ? 'expand_less' : 'hub'}</span>
                    </button>
                  </div>
                </div>

                {/* DETAILED EXPAND / DRAWER PREVIEW STATE */}
                {isExpanded && <DealInsightPanel deal={deal} />}
              </div>
            );
          })}
        </div>

        {/* Table Footer */}
        <div className="px-6 py-3.5 bg-surface-container-lowest/90 border-t border-white/10 flex items-center justify-between text-xs text-outline font-mono">
          <div className="flex items-center gap-4">
            <span>
              Showing {pagedDeals.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0}–{(currentPage - 1) * PAGE_SIZE + pagedDeals.length} of {sortedDeals.length} deals
            </span>
            <span className="w-1 h-1 rounded-full bg-outline"></span>
            <span>
              Filtered value: <strong className="text-on-surface font-semibold">{formatCurrency(filteredValue)}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-3 py-1 rounded bg-surface-container text-outline hover:text-on-surface border border-white/5 disabled:opacity-40 disabled:hover:text-outline"
            >
              Previous
            </button>
            {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => setPage(n)}
                aria-current={n === currentPage ? 'page' : undefined}
                className={`px-3 py-1 rounded border ${
                  n === currentPage
                    ? 'bg-primary-container/20 text-primary-fixed border-primary/30 font-semibold'
                    : 'bg-surface-container text-outline hover:text-on-surface border-white/5'
                }`}
              >
                {n}
              </button>
            ))}
            <button
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === pageCount}
              className="px-3 py-1 rounded bg-surface-container text-outline hover:text-on-surface border border-white/5 disabled:opacity-40 disabled:hover:text-outline"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. BOTTOM DOCKED EXECUTIVE RADAR / LIVE COPILOT PROMPT STRIP              */}
      {/* ========================================================================= */}
      <section className="glass-panel-elevated rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-container flex items-center justify-center text-white shadow-md shadow-primary-container/30">
            <span className="material-symbols-outlined text-xl">auto_awesome</span>
          </div>
          <div>
            <div className="text-sm font-headline font-bold text-on-surface flex items-center gap-2">
              <span>Neural Copilot Active Triage</span>
              <span className="text-[10px] font-mono bg-tertiary/15 text-tertiary px-2 py-0.5 rounded-full border border-tertiary/30">
                Ready for Execution
              </span>
            </div>
            <div className="text-xs text-outline">
              "Ask: Which 3 deals are susceptible to competitor displacement before quarter-end?"
            </div>
          </div>
        </div>

        <form onSubmit={handleBottomPrompt} className="flex items-center gap-3 flex-1 max-w-xl w-full">
          <div className="relative w-full">
            <input
              type="text"
              value={bottomPrompt}
              onChange={(e) => setBottomPrompt(e.target.value)}
              placeholder="Instruct Copilot (e.g. 'Generate warm re-intro via Elena for Sovereign Financial')..."
              className="w-full bg-surface-container-lowest border border-white/10 rounded-xl px-4 py-2.5 text-xs text-on-surface placeholder:text-outline/60 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/40 transition-all"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 bg-primary-container hover:bg-primary-container/90 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-all shadow-sm"
            >
              <span>Execute</span>
              <span className="material-symbols-outlined text-xs">arrow_forward</span>
            </button>
          </div>
        </form>

        <div className="flex items-center gap-2 text-xs font-mono text-outline">
          <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>
          <span>{metrics.atRisk.length} at risk</span>
        </div>
      </section>
    </div>
  );
};
