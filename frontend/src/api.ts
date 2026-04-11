export interface PricePoint {
  date: string;
  close: number;
}

export interface SummaryResponse {
  ticker: string;
  lastClose: number;
  changePercent: number;
  signal: string;
  priceHistory: PricePoint[];
}

export interface PredictionResponse {
  direction: string;
  confidence: number;
  model: string;
  targetDate: string;
  precision: number;
  recall: number;
  backtestRoi: number;
}

export interface AnalyticsResponse {
  ticker: string;
  accuracy: number;
  trades: number;
  roi: number;
  signal: string;
}

export interface NotebookMetricsResponse {
  randomForestAccuracy: number;
  xgboostAccuracy: number;
  lstmAccuracy: number;
  ensembleAccuracy: number;
  twoStageValidationAccuracy: number;
  twoStageTestAccuracy: number;
  twoStageTestCoverage: number;
  precisionFirstValidationAccuracy: number;
  precisionFirstTestAccuracy: number;
  precisionFirstTestCoverage: number;
}

export interface AIAnalysisResponse {
  ticker: string;
  resolvedTicker: string;
  companyName: string;
  sector: string;
  industry: string;
  exchange: string;
  currency: string;
  overview: string;
  recommendation: 'BUY' | 'HOLD' | 'AVOID';
  recommendationScore: number;
  confidence: number;
  keySignals: string[];
}

const PROD_BACKEND_URL = 'https://backend-seven-umber-77.vercel.app';

const resolveBackendUrl = () => {
  const envUrl = (import.meta.env.VITE_BACKEND_URL || '').trim();

  if (typeof window === 'undefined') {
    return envUrl || PROD_BACKEND_URL;
  }

  const host = window.location.hostname;
  const isLocalHost = host === 'localhost' || host === '127.0.0.1';

  if (!isLocalHost) {
    if (!envUrl || envUrl.includes('localhost') || envUrl.includes('127.0.0.1')) {
      return PROD_BACKEND_URL;
    }
    return envUrl;
  }

  return envUrl || 'http://localhost:8001';
};

// Backend API base URL
const BACKEND_URL = resolveBackendUrl();

const buildUrl = (path: string, params: Record<string, string>) => {
  const url = new URL(path, BACKEND_URL);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return url.toString();
};

const request = async <T>(path: string, params: Record<string, string>): Promise<T> => {
  const url = buildUrl(path, params);
  console.log(`Fetching from: ${url}`);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`API Error ${response.status}:`, errorText);
      throw new Error(`API request failed with ${response.status}`);
    }

    return response.json();
  } catch (error) {
    const errorName = error instanceof Error ? error.name : '';
    if (error instanceof TypeError || errorName === 'AbortError') {
      console.error('Connection error:', error);
      throw new Error(`Backend connection failed. Is the server running at ${BACKEND_URL}?`);
    }
    throw error;
  }
};

export const fetchSummary = (ticker: string) => request<SummaryResponse>('/api/summary', { ticker });
export const fetchPrediction = (ticker: string) => request<PredictionResponse>('/api/prediction', { ticker });
export const fetchAnalytics = (ticker: string) => request<AnalyticsResponse>('/api/analytics', { ticker });
export const fetchAIAnalysis = (ticker: string) => request<AIAnalysisResponse>('/api/ai-analysis', { ticker });
export const fetchNotebookMetrics = () => request<NotebookMetricsResponse>('/api/notebook-metrics', {});
export const fetchAllAnalytics = () => {
  const url = new URL('/api/analytics/all', BACKEND_URL);
  console.log(`Fetching from: ${url.toString()}`);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  return fetch(url.toString(), { signal: controller.signal })
    .then(res => {
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error(`Analytics failed: ${res.status}`);
      return res.json() as Promise<AnalyticsResponse[]>;
    })
    .catch(error => {
      clearTimeout(timeoutId);
      const errorName = error instanceof Error ? error.name : '';
      if (error instanceof TypeError || errorName === 'AbortError') {
        throw new Error(`Backend connection failed. Is the server running at ${BACKEND_URL}?`);
      }
      throw error;
    });
};
