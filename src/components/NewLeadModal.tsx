import React, { useState } from 'react';
import { useCrm } from '../context/useCrm';
import type { Deal } from '../types';
import { formatCurrency, initialsOf } from '../lib/format';

type NewLeadStage = 'Qualified' | 'Proposal' | 'Contract Sent';

const STAGE_SCORING: Record<NewLeadStage, { win: number; health: number; category: Deal['category'] }> = {
  Qualified: { win: 55, health: 75, category: 'high_intent' },
  Proposal: { win: 70, health: 80, category: 'high_intent' },
  'Contract Sent': { win: 85, health: 86, category: 'contract_sent' },
};

const inputClass =
  'w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm text-on-surface placeholder:text-outline focus:border-secondary focus:outline-none';
const labelClass = 'block text-xs font-semibold text-outline uppercase tracking-wider mb-1';

export const NewLeadModal: React.FC = () => {
  const { isNewLeadModalOpen } = useCrm();
  // Mount the form only while open so every new lead starts from a blank form.
  return isNewLeadModalOpen ? <NewLeadForm /> : null;
};

const NewLeadForm: React.FC = () => {
  const { setIsNewLeadModalOpen, addDeal } = useCrm();

  const [company, setCompany] = useState('');
  const [sector, setSector] = useState('');
  const [champion, setChampion] = useState('');
  const [championRole, setChampionRole] = useState('');
  const [dealValue, setDealValue] = useState('350000');
  const [stage, setStage] = useState<NewLeadStage>('Qualified');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const close = () => setIsNewLeadModalOpen(false);

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault();
    const numericValue = parseInt(dealValue.replace(/[^0-9]/g, ''), 10);
    if (!company.trim() || !champion.trim()) {
      setError('Company name and executive champion are required.');
      return;
    }
    if (!numericValue || numericValue < 1000) {
      setError('Enter an expected ARR of at least $1,000.');
      return;
    }

    const scoring = STAGE_SCORING[stage];
    // Larger deals carry slightly more execution risk.
    const sizePenalty = Math.min(10, Math.floor(numericValue / 250_000) * 2);

    addDeal({
      name: company.trim(),
      company: company.trim(),
      sector: sector.trim() || 'Enterprise SaaS / Infrastructure',
      champion: champion.trim(),
      championRole: championRole.trim() || 'Technology Lead',
      dealValue: numericValue,
      dealValueFormatted: formatCurrency(numericValue),
      winProbability: scoring.win - sizePenalty,
      healthScore: scoring.health,
      stage,
      velocity: 'On Track (New)',
      cycleTime: '0d',
      prescribedAction: stage === 'Contract Sent' ? 'Confirm signature timeline' : 'Send architecture brief & schedule discovery',
      signalSnippet: notes.trim() || 'Lead created via rapid triage',
      category: scoring.category,
      statusType: 'accelerating',
      initials: initialsOf(company, 'NL'),
      colorClass: 'secondary',
    });
    close();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-lead-title"
        className="w-full max-w-lg rounded-2xl bg-surface-container-high border border-outline-variant/40 shadow-2xl overflow-hidden glass-panel-elevated animate-zoom-in"
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between bg-surface-container-low/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-container/20 border border-primary/40 flex items-center justify-center text-primary-fixed">
              <span className="material-symbols-outlined text-xl">add_business</span>
            </div>
            <div>
              <h3 id="new-lead-title" className="text-base font-headline font-bold text-on-surface">
                Create Opportunity
              </h3>
              <p className="text-xs text-outline">Win probability is scored from stage and deal size</p>
            </div>
          </div>
          <button onClick={close} className="p-1 rounded-lg text-outline hover:text-white transition-colors" title="Close (Esc)">
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4" noValidate>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="nl-company" className={labelClass}>Company Name *</label>
              <input id="nl-company" autoFocus value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Synthetix Labs" className={inputClass} />
            </div>
            <div>
              <label htmlFor="nl-sector" className={labelClass}>Sector / Industry</label>
              <input id="nl-sector" value={sector} onChange={(e) => setSector(e.target.value)} placeholder="e.g. Autonomous Robotics" className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="nl-champion" className={labelClass}>Executive Champion *</label>
              <input id="nl-champion" value={champion} onChange={(e) => setChampion(e.target.value)} placeholder="e.g. Dr. Jordan Bell" className={inputClass} />
            </div>
            <div>
              <label htmlFor="nl-role" className={labelClass}>Champion Title</label>
              <input id="nl-role" value={championRole} onChange={(e) => setChampionRole(e.target.value)} placeholder="e.g. VP Infrastructure" className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="nl-value" className={labelClass}>Expected ARR ($ USD)</label>
              <input id="nl-value" inputMode="numeric" value={dealValue} onChange={(e) => setDealValue(e.target.value)} placeholder="350000" className={`${inputClass} font-mono`} />
            </div>
            <div>
              <label htmlFor="nl-stage" className={labelClass}>Pipeline Stage</label>
              <select id="nl-stage" value={stage} onChange={(e) => setStage(e.target.value as NewLeadStage)} className={inputClass}>
                <option value="Qualified">Qualified</option>
                <option value="Proposal">Proposal</option>
                <option value="Contract Sent">Contract Sent</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="nl-notes" className={labelClass}>Signal / Discovery Notes</label>
            <textarea
              id="nl-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Engineering team downloaded benchmark SDK; seeking sub-15ms inference SLA."
              className="w-full p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm text-on-surface placeholder:text-outline focus:border-secondary focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-error flex items-center gap-1.5">
              <span className="material-symbols-outlined text-sm">error</span>
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-white/10">
            <button type="button" onClick={close} className="px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-sm font-semibold text-outline hover:text-white transition-colors">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-primary-container hover:bg-primary-container/90 text-white text-sm font-semibold shadow-lg shadow-primary-container/30 flex items-center gap-1.5 transition-all">
              <span className="material-symbols-outlined text-base">bolt</span>
              <span>Create Opportunity</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
