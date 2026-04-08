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

// Backend API base URL
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';

const buildUrl = (path: string, params: Record<string, string>) => {
  const url = new URL(path, BACKEND_URL);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return url.toString();
};

const request = async <T>(path: string, params: Record<string, string>): Promise<T> => {
  const url = buildUrl(path, params);
  console.log(`Fetching from: ${url}`);

  try {
    const response = await fetch(url);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`API Error ${response.status}:`, errorText);
      throw new Error(`API request failed with ${response.status}: ${errorText}`);
    }

    return response.json();
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`Backend connection failed. Is the server running at ${BACKEND_URL}?`);
    }
    throw error;
  }
};

export const fetchSummary = (ticker: string) => request<SummaryResponse>('/api/summary', { ticker });
export const fetchPrediction = (ticker: string) => request<PredictionResponse>('/api/prediction', { ticker });
export const fetchAnalytics = (ticker: string) => request<AnalyticsResponse>('/api/analytics', { ticker });
export const fetchAllAnalytics = () => {
  const url = new URL('/api/analytics/all', BACKEND_URL);
  console.log(`Fetching from: ${url.toString()}`);
  return fetch(url.toString()).then(res => {
    if (!res.ok) throw new Error(`Analytics failed: ${res.status}`);
    return res.json() as Promise<AnalyticsResponse[]>;
  }).catch(error => {
    if (error instanceof TypeError) {
      throw new Error(`Backend connection failed. Is the server running at ${BACKEND_URL}?`);
    }
    throw error;
  });
};
