import type {
  AnalyticsResponse,
  NotebookMetricsResponse,
  PredictionResponse,
  PricePoint,
  SummaryResponse,
} from '../api';

export interface DatasetEntry {
  summary: SummaryResponse;
  prediction: PredictionResponse;
  analytics: AnalyticsResponse;
  watchlistTarget: number;
}

const baseDate = new Date('2026-02-05T00:00:00Z');

const makeHistory = (ticker: string, lastClose: number, changePercent: number, days = 45): PricePoint[] => {
  const seed = ticker.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const dailyDrift = changePercent / 100 / Math.max(days, 1);
  const points: PricePoint[] = [];

  let price = Math.max(5, lastClose * (1 - changePercent / 100));
  for (let i = 0; i < days; i += 1) {
    const wave = Math.sin((i + seed) / 4) * 0.006 + Math.cos((i + seed) / 7) * 0.004;
    const trend = dailyDrift;
    const next = Math.max(5, price * (1 + trend + wave));
    const d = new Date(baseDate);
    d.setUTCDate(baseDate.getUTCDate() + i);
    points.push({
      date: d.toISOString().slice(0, 10),
      close: Number(next.toFixed(2)),
    });
    price = next;
  }

  if (points.length > 0) {
    points[points.length - 1] = {
      ...points[points.length - 1],
      close: Number(lastClose.toFixed(2)),
    };
  }

  return points;
};

const rows = [
  { ticker: 'AAPL', price: 260.48, change: -0.02, signal: 'Buy', accuracy: 52.51, roi: 9.48 },
  { ticker: 'MSFT', price: 432.8, change: 1.45, signal: 'Buy', accuracy: 49.81, roi: 23.95 },
  { ticker: 'GOOGL', price: 178.9, change: 0.32, signal: 'Strong Buy', accuracy: 50.58, roi: -15.83 },
  { ticker: 'AMZN', price: 189.2, change: 2.15, signal: 'Strong Buy', accuracy: 50.0, roi: -12.59 },
  { ticker: 'NVDA', price: 913.25, change: 3.02, signal: 'Strong Buy', accuracy: 46.14, roi: -98.05 },
  { ticker: 'TSLA', price: 212.67, change: -1.22, signal: 'Sell', accuracy: 49.42, roi: -37.07 },
  { ticker: 'META', price: 598.1, change: 1.07, signal: 'Buy', accuracy: 50.0, roi: -22.74 },
  { ticker: 'NFLX', price: 943.4, change: 0.76, signal: 'Strong Buy', accuracy: 51.54, roi: 15.88 },
  { ticker: 'JPM', price: 205.3, change: 0.48, signal: 'Strong Buy', accuracy: 53.47, roi: 48.23 },
  { ticker: 'V', price: 286.15, change: -0.55, signal: 'Buy', accuracy: 50.19, roi: -23.77 },
  { ticker: 'WMT', price: 71.22, change: 0.93, signal: 'Strong Buy', accuracy: 53.67, roi: -8.16 },
  { ticker: 'JNJ', price: 156.04, change: -0.35, signal: 'Sell', accuracy: 54.05, roi: 11.77 },
  { ticker: 'PG', price: 168.11, change: 0.25, signal: 'Buy', accuracy: 52.9, roi: 11.77 },
  { ticker: 'KO', price: 66.9, change: 0.62, signal: 'Strong Buy', accuracy: 48.65, roi: 4.51 },
  { ticker: 'BA', price: 184.5, change: -0.8, signal: 'Buy', accuracy: 50.39, roi: -25.61 },
  { ticker: 'GE', price: 161.33, change: 0.51, signal: 'Buy', accuracy: 48.07, roi: -15.86 },
] as const;

const signalToDirection = (signal: string): 'Up' | 'Down' => (signal === 'Sell' ? 'Down' : 'Up');

const signalToConfidence = (accuracy: number, signal: string): number => {
  const boost = signal === 'Strong Buy' ? 20 : signal === 'Buy' ? 16 : signal === 'Hold' ? 12 : 14;
  return Math.min(95, Number((accuracy + boost).toFixed(1)));
};

const signalToTradeText = (signal: string): string => {
  if (signal === 'Strong Buy') return 'Strong Buy';
  if (signal === 'Buy') return 'Buy';
  if (signal === 'Sell') return 'Sell';
  return 'Hold';
};

export const MARKET_DATASET: Record<string, DatasetEntry> = Object.fromEntries(
  rows.map((row) => {
    const summary: SummaryResponse = {
      ticker: row.ticker,
      lastClose: row.price,
      changePercent: row.change,
      signal: signalToTradeText(row.signal),
      priceHistory: makeHistory(row.ticker, row.price, row.change),
    };

    const prediction: PredictionResponse = {
      direction: signalToDirection(row.signal),
      confidence: signalToConfidence(row.accuracy, row.signal),
      model: 'Static Dataset Ensemble',
      targetDate: '2026-04-13',
      precision: Number(Math.max(40, row.accuracy - 1.2).toFixed(2)),
      recall: Number(Math.max(40, row.accuracy - 0.4).toFixed(2)),
      backtestRoi: row.roi,
    };

    const analytics: AnalyticsResponse = {
      ticker: row.ticker,
      accuracy: row.accuracy,
      trades: 220 + Math.floor((row.accuracy % 10) * 5),
      roi: row.roi,
      signal: signalToTradeText(row.signal),
    };

    return [
      row.ticker,
      {
        summary,
        prediction,
        analytics,
        watchlistTarget: Number((row.price * (row.signal === 'Sell' ? 0.95 : 1.06)).toFixed(2)),
      },
    ];
  })
) as Record<string, DatasetEntry>;

export const DEFAULT_TICKERS: string[] = rows.map((r) => r.ticker);

export const DEFAULT_NOTEBOOK_METRICS: NotebookMetricsResponse = {
  randomForestAccuracy: 54.29,
  xgboostAccuracy: 55.1,
  lstmAccuracy: 51.02,
  ensembleAccuracy: 55.1,
  twoStageValidationAccuracy: 80.65,
  twoStageTestAccuracy: 63.16,
  twoStageTestCoverage: 7.76,
  precisionFirstValidationAccuracy: 80.65,
  precisionFirstTestAccuracy: 0.0,
  precisionFirstTestCoverage: 1.22,
};
