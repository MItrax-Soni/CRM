import type { Deal, DealStage } from '../types';
import { downloadCsv, dateStamp } from './csv';

/** Quarterly bookings target used by every forecast view. */
export const QUARTER_TARGET = 3_100_000;

export const DEAL_STAGES: DealStage[] = ['Qualified', 'Proposal', 'Contract Sent', 'Closed Won', 'At Risk'];

/**
 * Tailwind cannot see class names built at runtime (e.g. `bg-${color}/10`),
 * so every colour variant used by deal badges is spelled out here.
 */
const DEAL_COLOR_CLASSES: Record<string, string> = {
  primary: 'bg-primary/10 border-primary/30 text-primary',
  secondary: 'bg-secondary/10 border-secondary/30 text-secondary',
  tertiary: 'bg-tertiary/10 border-tertiary/30 text-tertiary',
  error: 'bg-error/10 border-error/30 text-error',
};

export const dealColorClasses = (deal: Deal): string =>
  DEAL_COLOR_CLASSES[deal.colorClass] ?? DEAL_COLOR_CLASSES.secondary;

/** The person outreach is addressed to: the primary decision maker, else the first named champion. */
export const primaryContactName = (deal: Deal): string => {
  const decisionMaker = deal.stakeholders?.find((s) => /decision maker/i.test(s.role));
  if (decisionMaker) return decisionMaker.name;
  return deal.champion.split(/\s*&\s*/)[0];
};

export const primaryContactRole = (deal: Deal): string => {
  const decisionMaker = deal.stakeholders?.find((s) => /decision maker/i.test(s.role));
  if (decisionMaker) return decisionMaker.role.replace(/\s*\(.*\)$/, '');
  return deal.championRole.split(/\s*\/\s*/)[0];
};

export const firstName = (fullName: string): string => {
  const parts = fullName.replace(/^(Dr\.|Mr\.|Ms\.|Mrs\.)\s+/i, '').split(' ');
  return parts[0] || fullName;
};

export const contactEmail = (deal: Deal): string => {
  const name = firstName(primaryContactName(deal)).toLowerCase().replace(/[^a-z]/g, '');
  const domain = deal.company.toLowerCase().replace(/[^a-z]/g, '').slice(0, 18);
  return `${name}@${domain}.example`;
};

export const isOpen = (deal: Deal): boolean => deal.stage !== 'Closed Won';

export const weightedValue = (deal: Deal): number =>
  deal.stage === 'Closed Won' ? deal.dealValue : (deal.dealValue * deal.winProbability) / 100;

export const isAtRisk = (deal: Deal): boolean =>
  isOpen(deal) && (deal.stage === 'At Risk' || deal.category === 'at_risk' || deal.healthScore < 60);

export interface PipelineMetrics {
  openPipeline: number;
  closedWon: number;
  weightedForecast: number;
  weightedWinProbability: number;
  avgHealth: number;
  openCount: number;
  atRisk: Deal[];
}

export const computeMetrics = (deals: Deal[]): PipelineMetrics => {
  const open = deals.filter(isOpen);
  const openPipeline = open.reduce((sum, d) => sum + d.dealValue, 0);
  const closedWon = deals.filter((d) => !isOpen(d)).reduce((sum, d) => sum + d.dealValue, 0);
  const weightedOpen = open.reduce((sum, d) => sum + weightedValue(d), 0);
  return {
    openPipeline,
    closedWon,
    weightedForecast: weightedOpen + closedWon,
    weightedWinProbability: openPipeline ? Math.round((weightedOpen / openPipeline) * 100) : 0,
    avgHealth: open.length ? Math.round(open.reduce((s, d) => s + d.healthScore, 0) / open.length) : 0,
    openCount: open.length,
    atRisk: deals.filter(isAtRisk).sort((a, b) => b.dealValue - a.dealValue),
  };
};

export const exportDealsCsv = (deals: Deal[], name = 'pipeline'): void => {
  downloadCsv(
    `cognitive-crm-${name}-${dateStamp()}.csv`,
    [
      'Company',
      'Sector',
      'Champion',
      'Champion Role',
      'Stage',
      'Deal Value (USD)',
      'Win Probability (%)',
      'Weighted Value (USD)',
      'Health Score',
      'Velocity',
      'Next Action',
      'Latest Signal',
    ],
    deals.map((d) => [
      d.company,
      d.sector,
      d.champion,
      d.championRole,
      d.stage,
      d.dealValue,
      d.winProbability,
      Math.round(weightedValue(d)),
      d.healthScore,
      d.velocity,
      d.prescribedAction,
      d.signalSnippet,
    ])
  );
};
