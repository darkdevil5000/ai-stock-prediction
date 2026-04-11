import { useMemo, useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fetchPrediction, fetchSummary } from '../api';
import type { PredictionResponse, SummaryResponse } from '../api';
import StockCard from './StockCard';
import StockChart from './StockChart';
import PredictionModal from './PredictionModal';
import Analytics from './Analytics';
import Watchlist from './Watchlist';
import { DEFAULT_TICKERS, MARKET_DATASET } from '../data/marketDataset';
import { signalColor, signalDisplayLabel } from '../utils/signal';

interface StockData {
  ticker: string;
  summary: SummaryResponse | null;
  prediction: PredictionResponse | null;
  loading: boolean;
  error?: string;
}

interface DashboardProps {
  onLogout: () => void;
}

const Dashboard = ({ onLogout }: DashboardProps) => {
  const { user } = useAuth();
  const [stocks, setStocks] = useState<StockData[]>([]);
  const [selectedPrediction, setSelectedPrediction] = useState<{
    ticker: string;
    summary: SummaryResponse;
    prediction: PredictionResponse;
  } | null>(null);
  const [isLoadingAll, setIsLoadingAll] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'analytics' | 'watchlist'>('dashboard');
  const [searchTicker, setSearchTicker] = useState('');
  const [selectedTicker, setSelectedTicker] = useState(DEFAULT_TICKERS[0]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isLiveUpdating, setIsLiveUpdating] = useState(false);

  // Load all stocks data on mount
  useEffect(() => {
    loadAllStocks();
  }, []);

  const loadAllStocks = async () => {
    setIsLoadingAll(true);
    const datasetStocks: StockData[] = DEFAULT_TICKERS.map((ticker) => {
      const entry = MARKET_DATASET[ticker];
      if (!entry) {
        return {
          ticker,
          summary: null,
          prediction: null,
          loading: false,
          error: 'Ticker missing in dataset',
        };
      }

      return {
        ticker,
        summary: entry.summary,
        prediction: entry.prediction,
        loading: false,
      };
    });

    setStocks(datasetStocks);
    setIsLoadingAll(false);
  };

  const handleAIClick = (ticker: string, summary: SummaryResponse, prediction: PredictionResponse) => {
    setSelectedPrediction({ ticker, summary, prediction });
  };

  const visibleStocks = useMemo(() => {
    if (!searchTicker.trim()) return stocks;
    const needle = searchTicker.trim().toUpperCase();
    return stocks.filter((s) => s.ticker.includes(needle));
  }, [stocks, searchTicker]);

  const handleSearchClick = async () => {
    const needle = searchTicker.trim().toUpperCase();
    if (!needle) return;

    const found = stocks.find((s) => s.ticker === needle || s.summary?.ticker === needle);
    if (found) {
      setSelectedTicker(found.ticker);
      setSearchError(null);
      return;
    }

    setSearchLoading(true);
    setSearchError(null);
    try {
      const [summary, prediction] = await Promise.all([
        fetchSummary(needle),
        fetchPrediction(needle),
      ]);

      const resolvedTicker = summary.ticker;
      const newStock: StockData = {
        ticker: resolvedTicker,
        summary,
        prediction,
        loading: false,
      };

      setStocks((prev) => {
        const existsIndex = prev.findIndex((s) => s.ticker === resolvedTicker);
        if (existsIndex >= 0) {
          const next = [...prev];
          next[existsIndex] = newStock;
          return next;
        }
        return [newStock, ...prev];
      });
      setSelectedTicker(resolvedTicker);
      setSearchTicker(resolvedTicker);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load ticker data.';
      setSearchError(message);
    } finally {
      setSearchLoading(false);
    }
  };

  const selectedStock = useMemo(() => {
    const fromVisible = visibleStocks.find((s) => s.ticker === selectedTicker && s.summary && s.prediction);
    if (fromVisible) return fromVisible;
    return stocks.find((s) => s.summary && s.prediction) ?? null;
  }, [visibleStocks, selectedTicker, stocks]);

  const liveTickers = useMemo(
    () => stocks.filter((s) => s.summary && !s.error).map((s) => s.ticker),
    [stocks],
  );

  useEffect(() => {
    if (activeTab !== 'dashboard' || liveTickers.length === 0) {
      setIsLiveUpdating(false);
      return;
    }

    let cancelled = false;
    setIsLiveUpdating(true);

    const refreshLive = async () => {
      const entries = await Promise.allSettled(
        liveTickers.map(async (ticker) => ({ ticker, summary: await fetchSummary(ticker) })),
      );

      if (cancelled) return;

      const nextSummaries = new Map<string, SummaryResponse>();
      entries.forEach((entry) => {
        if (entry.status === 'fulfilled') {
          nextSummaries.set(entry.value.ticker, entry.value.summary);
        }
      });

      if (nextSummaries.size === 0) return;

      setStocks((prev) => prev.map((stock) => {
        const updated = nextSummaries.get(stock.ticker);
        if (!updated) return stock;
        return {
          ...stock,
          summary: updated,
          error: undefined,
        };
      }));
    };

    const intervalId = window.setInterval(() => {
      void refreshLive();
    }, 8000);

    void refreshLive();

    return () => {
      cancelled = true;
      setIsLiveUpdating(false);
      window.clearInterval(intervalId);
    };
  }, [activeTab, liveTickers.join('|')]);

  return (
    <div className="dashboard-wrapper">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-left">
          <div className="logo">
            <span className="logo-icon">📈</span>
            <span className="logo-text">ASMPT AI</span>
          </div>
        </div>

        <div className="header-center">
          <nav className="nav-tabs">
            <button
              className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              Dashboard
            </button>
            <button
              className={`nav-tab ${activeTab === 'analytics' ? 'active' : ''}`}
              onClick={() => setActiveTab('analytics')}
            >
              Analytics
            </button>
            <button
              className={`nav-tab ${activeTab === 'watchlist' ? 'active' : ''}`}
              onClick={() => setActiveTab('watchlist')}
            >
              Watchlist
            </button>
          </nav>
        </div>

        <div className="header-right">
          <div className="ws-status" title={isLiveUpdating ? 'Realtime updates active' : 'Live updates paused'}>
            <span className={`ws-indicator ${isLiveUpdating ? 'connected' : ''}`}></span>
            <span className="ws-text">{isLiveUpdating ? 'LIVE' : 'HYBRID'}</span>
          </div>
          <input
            className="watchlist-input"
            style={{ maxWidth: 140 }}
            placeholder="Find ticker"
            value={searchTicker}
            onChange={(e) => setSearchTicker(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                void handleSearchClick();
              }
            }}
          />
          <button
            className="icon-btn"
            onClick={() => void handleSearchClick()}
            title="Search global ticker (NSE fallback enabled)"
            disabled={searchLoading}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </button>
          <button className="user-btn" onClick={onLogout}>
            <div className="user-avatar">{user?.name?.charAt(0) || 'U'}</div>
            <span className="user-name">{user?.name?.split(' ')[0] || 'User'}</span>
          </button>
        </div>
      </header>

      {/* Welcome Section */}
      <section className="welcome-section">
        <h1 className="welcome-title">Welcome back, {user?.name || 'Guest'}</h1>
        <p className="welcome-subtitle">Real-time AI stock predictions and analysis</p>
        {searchError && <p className="error-text">{searchError}</p>}
      </section>

      {/* Refresh Button */}
      <div className="refresh-section">
        <button
          className="refresh-button"
          onClick={loadAllStocks}
          disabled={isLoadingAll}
        >
          {isLoadingAll ? '⏳ Refreshing...' : '🔄 Refresh Data'}
        </button>
      </div>

      {/* Main Content - Different Views */}
      {activeTab === 'dashboard' && (
        <main className="stocks-grid-wrapper">
          {isLoadingAll ? (
            <div className="loading-container">
              <div className="spinner"></div>
              <p>Loading stock data...</p>
            </div>
          ) : (
            <>
              {selectedStock?.summary && selectedStock?.prediction && (
                <section className="featured-chart-panel">
                  <div className="featured-chart-header">
                    <h2>{selectedStock.ticker} Advanced Chart</h2>
                    <div className="featured-chip-row">
                      <span className="signal-badge" style={{ backgroundColor: signalColor(selectedStock.summary.signal) }}>
                        {signalDisplayLabel(selectedStock.summary.signal)}
                      </span>
                      <span className="featured-price">${selectedStock.summary.lastClose.toFixed(2)}</span>
                    </div>
                  </div>
                  <StockChart data={selectedStock.summary.priceHistory} ticker={selectedStock.ticker} variant="full" />
                </section>
              )}

              <div className="stocks-grid">
                {visibleStocks.map((stock) => (
                  <div key={stock.ticker} className="stock-grid-item">
                    {stock.loading ? (
                      <div className="loading-card">
                        <div className="spinner-small"></div>
                        <p>Loading {stock.ticker}...</p>
                      </div>
                    ) : stock.error ? (
                      <div className="error-card">
                        <p>❌ {stock.error}</p>
                      </div>
                    ) : stock.summary && stock.prediction ? (
                      <StockCard
                        summary={stock.summary}
                        prediction={stock.prediction}
                        isSelected={stock.ticker === selectedTicker}
                        onSelect={() => setSelectedTicker(stock.ticker)}
                        onAIClick={() => handleAIClick(stock.ticker, stock.summary!, stock.prediction!)}
                      />
                    ) : null}
                  </div>
                ))}
              </div>
            </>
          )}
        </main>
      )}

      {activeTab === 'analytics' && (
        <main className="stocks-grid-wrapper">
          <Analytics />
        </main>
      )}

      {activeTab === 'watchlist' && (
        <main className="stocks-grid-wrapper">
          <Watchlist />
        </main>
      )}

      {/* Prediction Modal */}
      {selectedPrediction && (
        <PredictionModal
          ticker={selectedPrediction.ticker}
          summary={selectedPrediction.summary}
          prediction={selectedPrediction.prediction}
          onClose={() => setSelectedPrediction(null)}
        />
      )}
    </div>
  );
};

export default Dashboard;
