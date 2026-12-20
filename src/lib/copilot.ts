import type { Deal } from '../types';
import { QUARTER_TARGET, computeMetrics, isOpen, primaryContactName, weightedValue } from './deal';
import { formatCompact, formatCurrency } from './format';

const findDeal = (deals: Deal[], text: string): Deal | undefined => {
  const lower = text.toLowerCase();
  return deals.find((d) => {
    const firstWord = d.company.toLowerCase().split(' ')[0];
    return (
      lower.includes(d.company.toLowerCase()) ||
      (firstWord.length > 3 && lower.includes(firstWord)) ||
      d.champion
        .toLowerCase()
        .split(/\s*&\s*|\s+/)
        .some((part) => part.length > 3 && !part.endsWith('.') && lower.includes(part))
    );
  });
};

const describeDeal = (deal: Deal): string => {
  const contact = primaryContactName(deal);
  const status =
    deal.stage === 'Closed Won'
      ? 'is Closed Won'
      : `is in ${deal.stage} at ${deal.winProbability}% win probability (health ${deal.healthScore}/100, ${deal.velocity})`;
  return (
    `${deal.company} (${deal.dealValueFormatted}) ${status}. ` +
    `Latest signal: ${deal.signalSnippet}. ` +
    (deal.stage === 'Closed Won'
      ? `Recommended next step: schedule the onboarding kickoff with ${contact}.`
      : `Recommended next action: ${deal.prescribedAction} with ${contact}.`)
  );
};

/**
 * Local, deterministic copilot. It answers from the live pipeline state so its
 * replies always match what the dashboards show.
 */
export const generateCopilotReply = (text: string, deals: Deal[]): string => {
  const lower = text.toLowerCase();
  const metrics = computeMetrics(deals);
  const open = deals.filter(isOpen);

  if (/competitor|palantir|counter|battlecard/.test(lower)) {
    const target = findDeal(deals, text) ?? deals.find((d) => d.id === 'acme-corp') ?? metrics.atRisk[0];
    if (target) {
      return (
        `${target.company} competitive response: a rival is pitching a lower entry tier. ` +
        `Counter with the Zero-Egress Architecture Brief and the guaranteed 99.99% SLA rather than discounting. ` +
        `I've prepared the counter-brief for ${primaryContactName(target)}; ` +
        `at ${target.winProbability}% win probability this protects ${formatCompact(weightedValue(target))} of weighted pipeline.`
      );
    }
  }

  const mentioned = findDeal(deals, text);
  if (mentioned) return describeDeal(mentioned);

  if (/stall|stuck|risk|14 days|inactive/.test(lower)) {
    if (!metrics.atRisk.length) return 'No open deals are currently flagged as at risk. Pipeline health looks clean.';
    const list = metrics.atRisk
      .slice(0, 4)
      .map((d) => `${d.company} (${d.dealValueFormatted}, health ${d.healthScore}, ${d.velocity})`)
      .join('; ');
    return `${metrics.atRisk.length} deal(s) need intervention: ${list}. Start with ${metrics.atRisk[0].company}: ${metrics.atRisk[0].prescribedAction}.`;
  }

  if (/q3|gap|pacing|forecast|target|revenue/.test(lower)) {
    const gap = QUARTER_TARGET - metrics.weightedForecast;
    const biggest = [...open].sort((a, b) => b.dealValue - a.dealValue).slice(0, 2);
    return (
      `Forecast: ${formatCurrency(metrics.weightedForecast)} weighted (${formatCurrency(metrics.closedWon)} closed won + ` +
      `${formatCurrency(metrics.weightedForecast - metrics.closedWon)} probability-weighted open) against a ` +
      `${formatCompact(QUARTER_TARGET)} target. ` +
      (gap > 0
        ? `Gap to close: ${formatCurrency(gap)}. The fastest path is ${biggest.map((d) => `${d.company} (${d.dealValueFormatted})`).join(' and ')}.`
        : `You're ${formatCurrency(-gap)} ahead of target.`)
    );
  }

  if (/pipeline|summary|overview|status|how are we/.test(lower)) {
    return (
      `${metrics.openCount} open deals worth ${formatCurrency(metrics.openPipeline)} with ${metrics.weightedWinProbability}% ` +
      `value-weighted win probability and average health ${metrics.avgHealth}/100. ` +
      `${metrics.atRisk.length} flagged at risk; ${formatCurrency(metrics.closedWon)} closed won so far.`
    );
  }

  if (/addendum|frankfurt|egress|sla|soc2/.test(lower)) {
    return 'The Frankfurt (eu-central-1) data residency addendum, DPA clause 4.2, and the 99.99% SLA tier are staged. Open the Copilot & Accounts workspace to review the outreach draft before sending.';
  }

  const top = [...open].sort((a, b) => weightedValue(b) - weightedValue(a))[0];
  return (
    `I don't have a specific playbook for "${text}", but here is where attention pays off most: ` +
    (top ? `${top.company} carries the largest weighted value (${formatCompact(weightedValue(top))}). Next action: ${top.prescribedAction}. ` : '') +
    `Try asking about a specific account, at-risk deals, or the quarterly forecast.`
  );
};
