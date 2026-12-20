import React, { useState } from 'react';
import { useCrm } from '../context/useCrm';
import type { Deal, DealStage } from '../types';
import { DEAL_STAGES, primaryContactName } from '../lib/deal';
import { initialsOf } from '../lib/format';

type Stakeholder = NonNullable<Deal['stakeholders']>[number];
type Connection = NonNullable<Deal['warmConnections']>[number];

const INTENT_STYLE: Record<Stakeholder['intent'], { icon: string; color: string }> = {
  high: { icon: 'local_fire_department', color: 'text-tertiary' },
  signed: { icon: 'check_circle', color: 'text-tertiary' },
  review: { icon: 'hourglass_top', color: 'text-amber-300' },
  neutral: { icon: 'radio_button_unchecked', color: 'text-outline' },
};

const fallbackStakeholders = (deal: Deal): Stakeholder[] => {
  const names = deal.champion.split(/\s*&\s*/);
  const roles = deal.championRole.split(/\s*\/\s*/);
  return names.map((name, i) => ({
    name,
    role: roles[i] ?? roles[0],
    status: i === 0 ? (deal.winProbability >= 75 ? 'High Intent' : 'Engaged') : 'Engaged',
    intent: i === 0 && deal.winProbability >= 75 ? 'high' : 'neutral',
    touchpoints: Math.max(1, Math.round(deal.healthScore / 12) - i),
    initials: initialsOf(name.replace(/^Dr\.\s*/, '')),
  }));
};

const fallbackConnections = (deal: Deal): Connection[] => [
  {
    name: 'Executive sponsor network',
    title: `Shared investors with ${deal.company}`,
    strength: Math.min(92, deal.healthScore),
    description: `Can broker a warm reintroduction to ${primaryContactName(deal)} if the deal slows.`,
  },
];

export const DealInsightPanel: React.FC<{ deal: Deal }> = ({ deal }) => {
  const { moveDealStage, deleteDeal, setSelectedContactDeal, setActiveView, logTelemetry, updateDeal, showToast } = useCrm();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const stakeholders = deal.stakeholders ?? fallbackStakeholders(deal);
  const connections = deal.warmConnections ?? fallbackConnections(deal);
  const recommendation = (deal.stage !== 'Closed Won' && deal.copilotRecommendation) || {
    title: deal.signalSnippet,
    description: `Recommended next step for ${deal.company}: ${deal.prescribedAction.toLowerCase()} with ${primaryContactName(deal)}. Deal health is ${deal.healthScore}/100 at ${deal.winProbability}% win probability.`,
    actionLabel: deal.prescribedAction,
  };
  const signedOff = stakeholders.filter((s) => s.intent === 'signed' || s.intent === 'high').length;

  const runRecommendation = () => {
    updateDeal(deal.id, {
      healthScore: Math.min(100, deal.healthScore + 3),
      signalSnippet: `${recommendation.actionLabel}: sent just now`,
    });
    logTelemetry({
      type: 'email',
      title: 'Recommended Action Executed',
      description: `${recommendation.actionLabel} for ${deal.company}.`,
      confidence: '97%',
      icon: 'send',
      color: 'primary',
    });
    showToast(`${recommendation.actionLabel}: sent to ${deal.company}.`, 'success');
  };

  const requestEndorsement = (connection: Connection) => {
    logTelemetry({
      type: 'email',
      title: 'Endorsement Requested',
      description: `Asked ${connection.name} to endorse us to ${deal.company}.`,
      icon: 'share',
      color: 'secondary',
    });
    showToast(`Endorsement request sent to ${connection.name}.`, 'purple');
  };

  return (
    <div className="px-8 py-5 bg-surface-container-lowest/90 border-t border-primary/20 space-y-4 animate-in">
      <div className="grid grid-cols-12 gap-6">
        {/* Stakeholders */}
        <div className="col-span-12 lg:col-span-4 glass-panel rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-on-surface uppercase tracking-wider">
                <span className="material-symbols-outlined text-secondary text-base">account_tree</span>
                <span>Stakeholder Alignment</span>
              </div>
              <span className="text-xs text-tertiary font-bold font-mono">
                {signedOff} / {stakeholders.length} aligned
              </span>
            </div>
            <div className="space-y-2.5">
              {stakeholders.map((sh) => {
                const style = INTENT_STYLE[sh.intent];
                return (
                  <div key={sh.name} className="flex items-center justify-between p-2 rounded-lg bg-surface-container/60 border border-white/5 gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-full bg-primary/20 text-primary-fixed flex items-center justify-center text-[10px] font-bold shrink-0">
                        {sh.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-on-surface truncate">{sh.name}</div>
                        <div className="text-[10px] text-outline truncate">
                          {sh.role} · {sh.touchpoints} touchpoints
                        </div>
                      </div>
                    </div>
                    <span className={`text-xs font-semibold flex items-center gap-0.5 whitespace-nowrap ${style.color}`}>
                      <span className="material-symbols-outlined text-xs">{style.icon}</span> {sh.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Warm connections */}
        <div className="col-span-12 lg:col-span-4 glass-panel rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-xs font-mono font-semibold text-on-surface uppercase tracking-wider">
              <span className="material-symbols-outlined text-primary text-base">hub</span>
              <span>Warm Connections</span>
            </div>
            <span className="text-xs text-primary font-bold font-mono">
              {connections.length} bridge{connections.length === 1 ? '' : 's'}
            </span>
          </div>
          <div className="space-y-2.5 flex-1">
            {connections.map((c) => (
              <div key={c.name} className="p-2.5 rounded-lg bg-surface-container-high/40 border border-white/5">
                <div className="flex items-center justify-between mb-1 gap-2">
                  <span className="text-xs font-bold text-on-surface">{c.name}</span>
                  <span className="text-[10px] bg-primary-container/20 text-primary-fixed px-1.5 rounded font-mono whitespace-nowrap">Strength {c.strength}%</span>
                </div>
                <p className="text-[11px] text-outline">{c.title}</p>
                <p className="text-xs text-on-surface-variant leading-relaxed mt-0.5">{c.description}</p>
                <button
                  onClick={() => requestEndorsement(c)}
                  className="mt-2 text-[11px] text-secondary hover:underline flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-xs">share</span>
                  Request endorsement
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Recommendation */}
        <div className="col-span-12 lg:col-span-4 glass-panel rounded-xl p-4 flex flex-col justify-between border-l-2 border-primary">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-primary-fixed uppercase tracking-wider">
                <span className="material-symbols-outlined text-primary text-base">psychology</span>
                <span>Copilot Recommendation</span>
              </div>
            </div>
            <div className="bg-surface-container/70 p-3 rounded-lg border border-white/5 space-y-2 mb-3">
              <div className="text-xs font-semibold text-on-surface">{recommendation.title}</div>
              <p className="text-xs text-on-surface-variant leading-relaxed">{recommendation.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={runRecommendation}
              disabled={deal.stage === 'Closed Won'}
              className="flex-1 py-2 px-3 rounded-lg bg-primary-container hover:bg-primary-container/90 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-primary-container/30 transition-all active:scale-95 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-sm">send</span>
              <span className="truncate">{recommendation.actionLabel}</span>
            </button>
            <button
              onClick={() => {
                setSelectedContactDeal(deal);
                setActiveView('copilot');
              }}
              className="py-2 px-3 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold border border-white/10 flex items-center justify-center transition-colors"
              title="Open account dossier & outreach composer"
            >
              <span className="material-symbols-outlined text-sm">open_in_new</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stage management */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-mono uppercase tracking-wider text-outline mr-1">Move stage:</span>
          {DEAL_STAGES.map((stage: DealStage) => (
            <button
              key={stage}
              onClick={() => moveDealStage(deal.id, stage)}
              disabled={deal.stage === stage}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                deal.stage === stage
                  ? 'bg-primary-container/30 text-primary-fixed border-primary/40 cursor-default'
                  : stage === 'Closed Won'
                    ? 'bg-tertiary/10 text-tertiary border-tertiary/30 hover:bg-tertiary/20'
                    : stage === 'At Risk'
                      ? 'bg-error/10 text-error border-error/30 hover:bg-error/20'
                      : 'bg-surface-container text-on-surface-variant border-white/10 hover:text-on-surface'
              }`}
            >
              {stage}
            </button>
          ))}
        </div>
        {confirmDelete ? (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-error">Delete {deal.company}?</span>
            <button onClick={() => deleteDeal(deal.id)} className="px-2.5 py-1 rounded-lg bg-error-container text-on-error-container font-semibold">
              Delete
            </button>
            <button onClick={() => setConfirmDelete(false)} className="px-2.5 py-1 rounded-lg bg-surface-container text-outline hover:text-on-surface">
              Cancel
            </button>
          </div>
        ) : (
          <button onClick={() => setConfirmDelete(true)} className="text-xs text-outline hover:text-error flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">delete</span>
            Delete deal
          </button>
        )}
      </div>
    </div>
  );
};
