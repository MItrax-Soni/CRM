export const formatCurrency = (value: number): string =>
  `$${Math.round(value).toLocaleString('en-US')}`;

export const formatCompact = (value: number): string => {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (Math.abs(value) >= 1_000) return `$${Math.round(value / 1_000)}k`;
  return `$${Math.round(value)}`;
};

export const initialsOf = (text: string, fallback = 'NA'): string =>
  text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || fallback;
