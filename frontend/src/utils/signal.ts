export type NormalizedSignal = 'STRONG BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG SELL';

export const normalizeSignal = (value: string): NormalizedSignal => {
  const s = (value || '').trim().toUpperCase();

  if (s.includes('STRONG') && s.includes('BUY')) return 'STRONG BUY';
  if (s.includes('STRONG') && s.includes('SELL')) return 'STRONG SELL';
  if (s === 'BUY') return 'BUY';
  if (s === 'SELL') return 'SELL';
  if (s === 'HOLD') return 'HOLD';
  if (s.includes('BUY')) return 'BUY';
  if (s.includes('SELL')) return 'SELL';

  return 'HOLD';
};

export const signalColor = (signal: string): string => {
  const normalized = normalizeSignal(signal);

  if (normalized === 'STRONG BUY') return '#059669';
  if (normalized === 'BUY') return '#22c55e';
  if (normalized === 'STRONG SELL') return '#b91c1c';
  if (normalized === 'SELL') return '#ef4444';
  return '#f59e0b';
};

export const signalDisplayLabel = (signal: string): string => {
  const normalized = normalizeSignal(signal);

  if (normalized === 'STRONG BUY') return 'Strong Buy';
  if (normalized === 'STRONG SELL') return 'Strong Sell';
  if (normalized === 'BUY') return 'Buy';
  if (normalized === 'SELL') return 'Sell';
  return 'Hold';
};

export const isBuyLikeSignal = (signal: string): boolean => {
  const normalized = normalizeSignal(signal);
  return normalized === 'BUY' || normalized === 'STRONG BUY';
};
