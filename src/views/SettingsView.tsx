import React, { useState } from 'react';
import { useCrm } from '../context/useCrm';
import type { InferenceEngine, PlatformSettings } from '../types';
import { initialSettings } from '../data/seed';

const Toggle: React.FC<{ checked: boolean; onChange: (value: boolean) => void; label: string }> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${checked ? 'bg-primary-container' : 'bg-surface-container-highest'}`}
  >
    <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${checked ? 'translate-x-4' : ''}`}></span>
  </button>
);

export const SettingsView: React.FC = () => {
  const { settings, updateSettings, showToast, resetDemoData } = useCrm();
  const [draft, setDraft] = useState<PlatformSettings>(settings);
  const [threshold, setThreshold] = useState(String(settings.interventionThreshold));
  const [confirmReset, setConfirmReset] = useState(false);

  const thresholdValue = Number(threshold);
  const thresholdValid = Number.isInteger(thresholdValue) && thresholdValue >= 50 && thresholdValue <= 99;
  const isDirty = JSON.stringify({ ...draft, interventionThreshold: thresholdValue }) !== JSON.stringify(settings);

  const patch = (changes: Partial<PlatformSettings>) => setDraft((prev) => ({ ...prev, ...changes }));

  const toggleIntegration = (id: string) =>
    patch({ integrations: draft.integrations.map((i) => (i.id === id ? { ...i, connected: !i.connected } : i)) });

  const handleSave = (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (!thresholdValid) {
      showToast('Intervention threshold must be a whole number between 50 and 99.', 'warning');
      return;
    }
    updateSettings({ ...draft, interventionThreshold: thresholdValue });
    showToast('Settings saved.', 'success');
  };

  const handleDiscard = () => {
    setDraft(settings);
    setThreshold(String(settings.interventionThreshold));
  };

  return (
    <div className="space-y-6 max-w-[1000px] mx-auto pb-12 animate-in">
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-headline font-bold text-on-surface tracking-tight">Platform Settings &amp; Governance</h1>
          <p className="text-sm text-outline mt-0.5">Configure model parameters, data residency, automation guardrails and integrations.</p>
        </div>
        <span className="text-xs px-2.5 py-1 rounded-full bg-primary-container/20 text-primary-fixed border border-primary/30 font-mono self-start">
          Organization Tier: Global Enterprise
        </span>
      </section>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="glass-panel p-6 rounded-2xl space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-white/5">
            <span className="material-symbols-outlined text-primary text-xl">psychology</span>
            <h2 className="text-base font-headline font-bold text-on-surface">Intelligence Engine</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="engine" className="block text-xs font-mono uppercase tracking-wider text-outline mb-1.5">
                Active Inference Engine
              </label>
              <select
                id="engine"
                value={draft.modelMode}
                onChange={(e) => patch({ modelMode: e.target.value as InferenceEngine })}
                className="w-full h-10 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-xs text-on-surface focus:border-secondary focus:outline-none font-mono"
              >
                <option value="Prescient v4.8">Prescient v4.8 (Dynamic, real-time telemetry)</option>
                <option value="Prescient v4.2 Deterministic">Prescient v4.2 Deterministic (Strict compliance)</option>
              </select>
            </div>

            <div>
              <label htmlFor="threshold" className="block text-xs font-mono uppercase tracking-wider text-outline mb-1.5">
                Autonomous Intervention Threshold (%)
              </label>
              <input
                id="threshold"
                type="number"
                min={50}
                max={99}
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                aria-invalid={!thresholdValid}
                className={`w-full h-10 px-3 rounded-xl bg-surface-container-lowest border text-xs text-on-surface focus:outline-none font-mono ${
                  thresholdValid ? 'border-outline-variant/40 focus:border-secondary' : 'border-error focus:border-error'
                }`}
              />
              <p className={`text-[11px] mt-1 ${thresholdValid ? 'text-outline' : 'text-error'}`}>
                Copilot acts automatically only above this confidence (50–99).
              </p>
            </div>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-white/5">
            <span className="material-symbols-outlined text-secondary text-xl">shield</span>
            <h2 className="text-base font-headline font-bold text-on-surface">Data Residency &amp; Automation Guardrails</h2>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-surface-container/60 border border-white/5">
              <div>
                <div className="text-xs font-bold text-on-surface">AWS eu-central-1 (Frankfurt) dedicated enclave</div>
                <p className="text-[11px] text-outline mt-0.5">Pin embeddings, call transcripts and CRM sync strictly within Germany.</p>
              </div>
              <Toggle label="Frankfurt enclave" checked={draft.euEnclaveEnabled} onChange={(v) => patch({ euEnclaveEnabled: v })} />
            </div>

            <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-surface-container/60 border border-white/5">
              <div>
                <div className="text-xs font-bold text-on-surface">Auto-approve verified milestones</div>
                <p className="text-[11px] text-outline mt-0.5">Allow stage advances when recorded mutual consent exceeds the intervention threshold.</p>
              </div>
              <Toggle label="Auto-approve milestones" checked={draft.autoApproveLowRisk} onChange={(v) => patch({ autoApproveLowRisk: v })} />
            </div>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/5">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-tertiary text-xl">hub</span>
              <h2 className="text-base font-headline font-bold text-on-surface">Connected Integrations</h2>
            </div>
            <span className="text-xs font-mono text-outline">
              {draft.integrations.filter((i) => i.connected).length} of {draft.integrations.length} connected
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {draft.integrations.map((integration) => (
              <div key={integration.id} className="p-3 rounded-xl bg-surface-container/60 border border-white/5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`material-symbols-outlined text-sm ${integration.connected ? 'text-secondary' : 'text-outline'}`}>{integration.icon}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-on-surface truncate">{integration.name}</div>
                    <div className={`text-[10px] font-mono ${integration.connected ? 'text-tertiary' : 'text-outline'}`}>
                      {integration.connected ? 'Connected' : 'Not connected'}
                    </div>
                  </div>
                </div>
                <Toggle label={integration.name} checked={integration.connected} onChange={() => toggleIntegration(integration.id)} />
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          {isDirty && <span className="text-xs text-amber-300 font-mono mr-auto">Unsaved changes</span>}
          <button
            type="button"
            onClick={handleDiscard}
            disabled={!isDirty}
            className="px-4 py-2.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-outline hover:text-on-surface font-semibold text-xs transition-all disabled:opacity-40"
          >
            Discard
          </button>
          <button
            type="submit"
            disabled={!isDirty}
            className="px-6 py-2.5 rounded-xl bg-primary-container hover:bg-primary-container/90 text-white font-semibold text-xs shadow-lg shadow-primary-container/30 transition-all active:scale-95 disabled:opacity-40"
          >
            Save Configuration
          </button>
        </div>
      </form>

      <div className="glass-panel p-6 rounded-2xl border border-error/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-headline font-bold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-error text-xl">restart_alt</span>
            Reset Demo Workspace
          </h2>
          <p className="text-xs text-outline mt-1">
            Your deals, actions, messages and settings are saved in this browser. Reset restores the original sample data.
          </p>
        </div>
        {confirmReset ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                resetDemoData();
                setConfirmReset(false);
                setDraft(initialSettings);
                setThreshold(String(initialSettings.interventionThreshold));
              }}
              className="px-4 py-2 rounded-xl bg-error-container text-on-error-container font-semibold text-xs"
            >
              Yes, reset everything
            </button>
            <button onClick={() => setConfirmReset(false)} className="px-4 py-2 rounded-xl bg-surface-container text-outline hover:text-on-surface font-semibold text-xs">
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2 rounded-xl bg-surface-container hover:bg-error-container/40 text-error border border-error/30 font-semibold text-xs transition-colors self-start"
          >
            Reset demo data
          </button>
        )}
      </div>
    </div>
  );
};
