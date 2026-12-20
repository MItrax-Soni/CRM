import React, { useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { useCrm } from '../context/useCrm';
import type { Deal } from '../types';
import { contactEmail, firstName, primaryContactName, primaryContactRole } from '../lib/deal';
import { formatCurrency, initialsOf } from '../lib/format';

type Tone = 'Executive' | 'Technical' | 'Concise';
type TelemetryFilter = 'all' | 'deck' | 'zoom' | 'sentiment';

const TONES: Tone[] = ['Executive', 'Technical', 'Concise'];

const buildDraft = (deal: Deal, tone: Tone): string => {
  const contact = firstName(primaryContactName(deal));
  const action = deal.prescribedAction.toLowerCase();
  // Lower-case the first word only when it is an ordinary word (keeps acronyms like "CEO").
  const signal = /^[A-Z][a-z]/.test(deal.signalSnippet)
    ? deal.signalSnippet.charAt(0).toLowerCase() + deal.signalSnippet.slice(1)
    : deal.signalSnippet;

  if (tone === 'Technical') {
    return `Hi ${contact},

Following up on your team's review of our platform architecture. I noticed ${signal}, so I wanted to get ahead of the technical questions that usually come next.

1. Data residency: all embeddings and inference payloads stay pinned to your chosen region, with zero cross-border replication.
2. Isolation: enterprise tier runs on dedicated inference nodes. Our latest SOC 2 Type II report covering multi-tenant isolation is attached.
3. Performance: we can run a live latency benchmark against your own traffic profile.

As a next step, I'd like to ${action}. Would a 20-minute working session this Thursday suit you and your lead architect?

Best regards,
Alex Vance | Chief Revenue Officer`;
  }

  if (tone === 'Executive') {
    return `Dear ${contact},

Thank you for the continued partnership as ${deal.company} evaluates Cognitive CRM.

We are committed to a deployment that meets your security, residency and uptime requirements, backed by a 99.99% SLA with financial credits. Our complete SOC 2 Type II compliance pack is attached for your team.

To keep momentum toward your target timeline, I propose we ${action}. I'd welcome 20 minutes on your calendar this week to align on final terms.

Sincerely,
Alex Vance | Chief Revenue Officer`;
  }

  return `${contact},

Quick follow-up for ${deal.company}:
- SOC 2 Type II report attached.
- Region-pinned data residency confirmed in writing.
- 99.99% SLA backed with financial credits.

Next step: ${action}. 15 minutes Thursday?

Alex`;
};

const buildSubject = (deal: Deal): string => `${deal.company} // ${deal.prescribedAction}`;

const SIGNAL_TEXT: Record<string, string> = {
  deck: 'text-secondary',
  zoom: 'text-primary',
  security: 'text-tertiary',
  email: 'text-tertiary',
};
const SIGNAL_BAR: Record<string, string> = {
  deck: 'bg-secondary',
  zoom: 'bg-primary-container',
  security: 'bg-tertiary',
  email: 'bg-tertiary',
};

export const ContactDossierCopilotView: React.FC = () => {
  const { deals, selectedContactDeal: deal, setSelectedContactDeal, telemetrySignals, logTelemetry, updateDeal, showToast } = useCrm();

  const [tone, setTone] = useState<Tone>('Technical');
  const [telemetryFilter, setTelemetryFilter] = useState<TelemetryFilter>('all');
  const [subject, setSubject] = useState(() => buildSubject(deal));
  const [versions, setVersions] = useState<string[]>(() => [buildDraft(deal, 'Technical')]);
  const [versionIndex, setVersionIndex] = useState(0);
  const [emailBody, setEmailBody] = useState(versions[0]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const contactName = primaryContactName(deal);
  const contactRole = primaryContactRole(deal);
  const email = contactEmail(deal);
  const recommendation = (deal.stage !== 'Closed Won' && deal.copilotRecommendation) || {
    title: deal.prescribedAction,
    description: `Latest signal: ${deal.signalSnippet}. Acting on it now keeps ${deal.company} moving (${deal.velocity.toLowerCase()}).`,
    actionLabel: deal.prescribedAction,
  };

  const addVersion = (draft: string) => {
    const next = [...versions, draft].slice(-5);
    setVersions(next);
    setVersionIndex(next.length - 1);
    setEmailBody(draft);
  };

  const handleToneChange = (newTone: Tone) => {
    setTone(newTone);
    addVersion(buildDraft(deal, newTone));
  };

  const cycleVersion = () => {
    const next = (versionIndex + 1) % versions.length;
    setVersionIndex(next);
    setEmailBody(versions[next]);
  };

  /** Wraps the selected text (or inserts a placeholder) with lightweight markdown. */
  const applyFormat = (kind: 'bold' | 'italic' | 'link' | 'list' | 'code') => {
    const el = textareaRef.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const selected = emailBody.slice(start, end);
    let replacement: string;
    switch (kind) {
      case 'bold':
        replacement = `**${selected || 'bold text'}**`;
        break;
      case 'italic':
        replacement = `_${selected || 'italic text'}_`;
        break;
      case 'link':
        replacement = `[${selected || 'link text'}](https://)`;
        break;
      case 'code':
        replacement = `\`${selected || 'code'}\``;
        break;
      case 'list':
        replacement = (selected || 'List item')
          .split('\n')
          .map((line) => (line.startsWith('- ') ? line : `- ${line}`))
          .join('\n');
        break;
    }
    setEmailBody(emailBody.slice(0, start) + replacement + emailBody.slice(end));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start, start + replacement.length);
    });
  };

  const handleSendEmail = () => {
    if (!emailBody.trim()) {
      showToast('The email body is empty.', 'warning');
      return;
    }
    updateDeal(deal.id, {
      healthScore: Math.min(100, deal.healthScore + 2),
      signalSnippet: `Outreach sent to ${contactName}: "${subject.slice(0, 60)}"`,
    });
    logTelemetry({
      type: 'email',
      title: 'Outreach Sent',
      description: `${tone} email sent to ${contactName} at ${deal.company}.`,
      detail: subject,
      confidence: `${deal.winProbability}%`,
      icon: 'send',
      color: 'tertiary',
    });
    showToast(`Email sent to ${contactName} (${email}).`, 'success');
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
  };

  const handleSchedule = () => {
    logTelemetry({
      type: 'email',
      title: 'Outreach Scheduled',
      description: `Email to ${contactName} scheduled for Thursday 08:30 (recipient's local time).`,
      detail: subject,
      icon: 'schedule_send',
      color: 'secondary',
    });
    showToast(`Scheduled for Thursday 08:30, when ${firstName(contactName)} is most likely to open it.`, 'info');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`To: ${email}\nSubject: ${subject}\n\n${emailBody}`);
      showToast('Email copied to clipboard.', 'success');
    } catch {
      showToast('Clipboard access was blocked by the browser.', 'warning');
    }
  };

  const filteredTelemetry = telemetrySignals.filter((t) => {
    if (telemetryFilter === 'deck') return t.type === 'deck';
    if (telemetryFilter === 'zoom') return t.type === 'zoom';
    if (telemetryFilter === 'sentiment') return t.type === 'security';
    return true;
  });

  const sentimentLabel = deal.winProbability >= 85 ? 'Highly Positive' : deal.winProbability >= 65 ? 'Positive' : deal.winProbability >= 50 ? 'Mixed' : 'Cautious';
  const procurementRisk = deal.healthScore >= 85 ? 'Minimal' : deal.healthScore >= 65 ? 'Moderate' : 'Elevated';

  return (
    <div className="w-full h-full flex gap-4 overflow-hidden animate-in">
      {/* LEFT: contact dossier */}
      <section className="w-80 min-w-[320px] max-w-[340px] h-full flex flex-col gap-3 overflow-y-auto pr-1">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-outline">Account</span>
          <select
            value={deal.id}
            onChange={(e) => {
              const next = deals.find((d) => d.id === e.target.value);
              if (next) setSelectedContactDeal(next);
            }}
            className="h-9 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-xs font-semibold text-on-surface focus:border-secondary focus:outline-none"
          >
            {deals.map((d) => (
              <option key={d.id} value={d.id}>
                {d.company} · {d.stage}
              </option>
            ))}
          </select>
        </label>

        <div className="rounded-2xl p-4 relative overflow-hidden flex flex-col gap-3 glass-panel">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-primary-container/60 via-secondary/40 to-transparent"></div>

          <div className="flex items-start justify-between">
            <div className="relative">
              {deal.championAvatar ? (
                <img className="w-16 h-16 rounded-2xl object-cover border border-outline-variant/50 shadow-md" src={deal.championAvatar} alt={contactName} />
              ) : (
                <div className="w-16 h-16 rounded-2xl border border-outline-variant/50 bg-gradient-to-br from-primary-container/40 to-secondary/30 flex items-center justify-center text-xl font-headline font-bold text-on-surface">
                  {initialsOf(contactName.replace(/^Dr\.\s*/, ''))}
                </div>
              )}
              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-surface-container-lowest flex items-center justify-center">
                <span className="w-2.5 h-2.5 rounded-full bg-tertiary shadow-[0_0_6px_#4edea3]"></span>
              </span>
            </div>

            <div className="flex flex-col items-end">
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary-container/30 border border-tertiary/30">
                <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse"></span>
                <span className="text-tertiary font-bold text-xs font-mono">{deal.healthScore}% Fit</span>
              </div>
              <span className="text-[10px] text-outline mt-1 font-mono tracking-tight">Account health</span>
            </div>
          </div>

          <div>
            <h2 className="text-base font-headline font-bold text-on-surface tracking-tight">{contactName}</h2>
            <p className="text-xs text-on-surface-variant font-medium">{contactRole}</p>
            <div className="flex items-center gap-1.5 text-secondary text-xs mt-0.5">
              <span className="material-symbols-outlined text-sm">domain</span>
              <span className="font-semibold">{deal.company}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            <div className="px-2 py-1 rounded-lg bg-surface-container-high border border-outline-variant/40 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-xs text-primary">verified_user</span>
              <span className="text-[11px] font-semibold text-primary-fixed">{deal.stage}</span>
            </div>
            <div className="px-2 py-1 rounded-lg bg-surface-container-high border border-outline-variant/40 flex items-center gap-1">
              <span className="text-[11px] text-outline font-mono">Deal: {formatCurrency(deal.dealValue)}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-outline-variant/20">
            <button
              onClick={() => textareaRef.current?.focus()}
              className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high border border-white/5 text-outline hover:text-on-surface transition-all text-xs font-mono"
            >
              <span className="material-symbols-outlined text-sm text-secondary">mail</span>
              Email
            </button>
            <button
              onClick={handleCopy}
              className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high border border-white/5 text-outline hover:text-on-surface transition-all text-xs font-mono"
            >
              <span className="material-symbols-outlined text-sm text-primary">content_copy</span>
              Copy
            </button>
            <button
              onClick={() => showToast('LinkedIn is not connected in this demo workspace.', 'info')}
              className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high border border-white/5 text-outline hover:text-on-surface transition-all text-xs font-mono"
            >
              <span className="material-symbols-outlined text-sm text-secondary-fixed">public</span>
              LinkedIn
            </button>
          </div>
        </div>

        <div className="rounded-2xl p-4 flex flex-col gap-3 glass-panel">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary text-base">psychology</span>
            <h3 className="text-xs font-mono font-bold text-on-surface uppercase tracking-wider">Engagement Telemetry</h3>
          </div>

          <div className="space-y-2.5">
            <div className="p-2.5 rounded-xl bg-surface-container/60 border border-outline-variant/20">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-outline">Buying sentiment</span>
                <span className="text-tertiary font-semibold flex items-center gap-1 font-mono">
                  {sentimentLabel} ({deal.winProbability}%)
                </span>
              </div>
              <div className="w-full h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                <div className="h-full bg-tertiary rounded-full shadow-[0_0_8px_#4edea3]" style={{ width: `${deal.winProbability}%` }}></div>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-surface-container/60 border border-outline-variant/20">
              <div className="flex items-center gap-1.5 text-xs text-outline mb-1 font-mono">
                <span className="material-symbols-outlined text-sm text-secondary">bolt</span>
                <span>Latest signal</span>
              </div>
              <p className="text-on-surface text-xs leading-relaxed">{deal.signalSnippet}</p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-surface-container/60 border border-outline-variant/20 flex flex-col justify-between">
                <span className="text-outline text-[11px] font-mono">Procurement Risk</span>
                <div className={`flex items-center gap-1 mt-1 font-semibold text-xs ${procurementRisk === 'Elevated' ? 'text-error' : 'text-tertiary'}`}>
                  <span className="material-symbols-outlined text-xs">{procurementRisk === 'Elevated' ? 'warning' : 'check_circle'}</span>
                  {procurementRisk}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-container/60 border border-outline-variant/20 flex flex-col justify-between">
                <span className="text-outline text-[11px] font-mono">Velocity</span>
                <div className="flex items-center gap-1 mt-1 text-secondary font-semibold text-xs">
                  <span className="material-symbols-outlined text-xs">speed</span>
                  {deal.velocity}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl p-3.5 flex flex-col gap-2 glass-panel">
          <span className="text-[11px] font-mono font-semibold text-outline uppercase tracking-wider">Account Profile</span>
          <div className="flex items-center justify-between gap-3 text-xs py-1 border-b border-outline-variant/10">
            <span className="text-outline">Sector:</span>
            <span className="text-on-surface font-mono text-right">{deal.sector}</span>
          </div>
          <div className="flex items-center justify-between text-xs py-1 border-b border-outline-variant/10">
            <span className="text-outline">Cycle time:</span>
            <span className="text-on-surface font-mono">{deal.cycleTime}</span>
          </div>
          <div className="flex items-center justify-between text-xs py-1">
            <span className="text-outline">Stakeholders:</span>
            <span className="text-primary-fixed font-semibold font-mono">{deal.stakeholders?.length ?? deal.champion.split('&').length}</span>
          </div>
        </div>
      </section>

      {/* CENTER: recommendation + composer */}
      <section className="flex-1 h-full flex flex-col gap-3 min-w-0">
        <div className="rounded-2xl p-4 border border-primary/40 relative overflow-hidden shadow-[0_0_24px_-4px_rgba(124,58,237,0.3)] glass-panel">
          <div className="absolute -right-12 -top-12 w-48 h-48 bg-primary-container/20 rounded-full blur-3xl pointer-events-none"></div>
          <div className="flex items-start gap-3 relative">
            <div className="w-10 h-10 rounded-xl bg-primary-container flex items-center justify-center text-white shrink-0 shadow-lg">
              <span className="material-symbols-outlined text-xl">auto_awesome</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-primary">Copilot Recommendation</span>
                <span className="px-2 py-0.5 rounded-full bg-primary-container/30 border border-primary/40 text-primary-fixed text-[10px] font-mono">
                  {deal.winProbability}% win probability
                </span>
              </div>
              <p className="text-sm font-headline font-bold text-on-surface tracking-tight">{recommendation.title}</p>
              <p className="text-xs text-outline mt-1 leading-relaxed">{recommendation.description}</p>
            </div>
          </div>
        </div>

        <div className="flex-1 rounded-2xl flex flex-col overflow-hidden shadow-lg glass-panel min-h-0">
          <div className="p-3.5 border-b border-outline-variant/20 bg-surface-container-low/50 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-base">mail</span>
                <span className="text-sm font-headline font-bold text-on-surface">Outreach Composer</span>
              </div>
              <div className="flex items-center gap-1 bg-surface-container p-1 rounded-xl border border-outline-variant/20">
                <span className="text-[10px] text-outline px-1.5 font-mono">Tone:</span>
                {TONES.map((t) => (
                  <button
                    key={t}
                    onClick={() => handleToneChange(t)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                      tone === t ? 'bg-primary-container text-white shadow-sm' : 'text-outline hover:text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-outline w-14 font-mono">To:</span>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container border border-outline-variant/30 text-on-surface">
                  <span className="font-semibold">{contactName}</span>
                  <span className="text-outline font-mono">&lt;{email}&gt;</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="email-subject" className="text-outline w-14 font-mono">
                  Subject:
                </label>
                <input
                  id="email-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-transparent border-none p-0 text-on-surface font-semibold text-xs focus:ring-0 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="px-3.5 py-1.5 border-b border-outline-variant/20 bg-surface-container-lowest flex items-center justify-between text-outline text-xs">
            <div className="flex items-center gap-2">
              {(
                [
                  ['bold', 'format_bold', 'Bold'],
                  ['italic', 'format_italic', 'Italic'],
                  ['link', 'link', 'Link'],
                  ['list', 'format_list_bulleted', 'Bulleted list'],
                  ['code', 'code', 'Inline code'],
                ] as const
              ).map(([kind, icon, label]) => (
                <button key={kind} onClick={() => applyFormat(kind)} className="hover:text-on-surface p-1 rounded hover:bg-surface-container" title={label}>
                  <span className="material-symbols-outlined text-sm">{icon}</span>
                </button>
              ))}
              <span className="w-[1px] h-3 bg-outline-variant/40"></span>
              <span className="text-[11px] text-secondary flex items-center gap-1 font-mono">
                <span className="material-symbols-outlined text-xs">attach_file</span>
                SOC2_Type_II_Report.pdf
              </span>
            </div>
            <span className="font-mono text-[10px] text-outline">{emailBody.trim().split(/\s+/).filter(Boolean).length} words</span>
          </div>

          <div className="flex-1 p-4 overflow-y-auto min-h-0">
            <textarea
              ref={textareaRef}
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
              aria-label="Email body"
              className="w-full h-full min-h-[240px] bg-transparent border-none p-0 text-on-surface text-xs leading-relaxed focus:ring-0 focus:outline-none font-sans resize-none"
            />
          </div>

          <div className="p-3.5 border-t border-outline-variant/20 bg-surface-container-low/70 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  addVersion(buildDraft(deal, tone));
                  showToast('Draft regenerated from the latest account data.', 'info');
                }}
                className="px-3 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 text-on-surface text-xs font-semibold flex items-center gap-1.5 transition-all"
              >
                <span className="material-symbols-outlined text-sm text-outline">refresh</span>
                Regenerate
              </button>
              <button
                onClick={cycleVersion}
                disabled={versions.length < 2}
                className="px-3 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/40 text-outline hover:text-on-surface text-xs font-mono flex items-center gap-1.5 transition-all disabled:opacity-50"
                title="Cycle through draft versions"
              >
                <span className="material-symbols-outlined text-sm">history</span>
                Version {versionIndex + 1} of {versions.length}
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button onClick={handleSchedule} className="px-3.5 py-2 rounded-xl bg-surface-container-highest hover:bg-surface-bright text-on-surface text-xs font-semibold transition-all">
                Schedule Send
              </button>
              <button
                onClick={handleSendEmail}
                className="px-4 py-2 rounded-xl bg-primary-container hover:bg-primary-container/90 text-white font-semibold text-xs shadow-[0_0_20px_-4px_rgba(124,58,237,0.5)] active:scale-[0.98] transition-all flex items-center gap-2 border border-primary/40"
              >
                <span className="material-symbols-outlined text-sm">send</span>
                <span>Send</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* RIGHT: telemetry timeline */}
      <section className="w-96 min-w-[340px] max-w-[390px] h-full flex flex-col gap-3 overflow-hidden rounded-2xl p-4 glass-panel">
        <div className="flex flex-col gap-2.5 pb-2 border-b border-outline-variant/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-lg">timeline</span>
              <h3 className="text-sm font-headline font-bold text-on-surface">Unified Telemetry</h3>
            </div>
            <span className="flex items-center gap-1 text-[11px] font-mono text-tertiary">
              <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse"></span>
              {filteredTelemetry.length} EVENTS
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(['all', 'deck', 'zoom', 'sentiment'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setTelemetryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                  telemetryFilter === cat ? 'bg-surface-container-high text-secondary border border-secondary/30' : 'bg-surface-container text-outline hover:text-on-surface'
                }`}
              >
                {cat === 'all' ? 'All Signals' : cat === 'deck' ? 'Deck' : cat === 'zoom' ? 'Calls' : 'Intent'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {filteredTelemetry.length === 0 && <p className="text-xs text-outline text-center py-8">No signals in this category yet.</p>}
          {filteredTelemetry.map((event) => (
            <div
              key={event.id}
              className="p-3 rounded-xl bg-surface-container/70 border border-outline-variant/30 hover:border-secondary/40 transition-all flex flex-col gap-2 relative overflow-hidden"
            >
              <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l ${SIGNAL_BAR[event.type] ?? 'bg-tertiary'}`}></div>
              <div className="flex items-center justify-between text-xs pl-1">
                <div className={`flex items-center gap-1.5 font-semibold ${SIGNAL_TEXT[event.type] ?? 'text-tertiary'}`}>
                  <span className="material-symbols-outlined text-sm">{event.icon}</span>
                  <span>{event.title}</span>
                </div>
                <span className="text-outline font-mono text-[10px]">{event.timestamp}</span>
              </div>
              <div className="pl-1">
                <p className="text-xs text-on-surface leading-snug font-medium">{event.description}</p>
                {event.detail && (
                  <div className="mt-2 p-2 rounded-lg bg-surface-container-lowest/80 border border-white/5 flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-outline">{event.detail}</span>
                    {event.confidence && <span className="text-tertiary font-bold">{event.confidence}</span>}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
