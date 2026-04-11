import { useMemo, useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type { PredictionResponse, SummaryResponse } from '../api';
import StockCard from './StockCard';
import PredictionModal from './PredictionModal';
import Analytics from './Analytics';
import Watchlist from './Watchlist';
import { DEFAULT_TICKERS, MARKET_DATASET } from '../data/marketDataset';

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
    prediction: PredictionResponse;
  } | null>(null);
  const [isLoadingAll, setIsLoadingAll] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'analytics' | 'watchlist'>('dashboard');
  const [searchTicker, setSearchTicker] = useState('');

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

  const handleAIClick = (ticker: string, prediction: PredictionResponse) => {
    setSelectedPrediction({ ticker, prediction });
  };

  const visibleStocks = useMemo(() => {
    if (!searchTicker.trim()) return stocks;
    const needle = searchTicker.trim().toUpperCase();
    return stocks.filter((s) => s.ticker.includes(needle));
  }, [stocks, searchTicker]);

  const handleSearchClick = () => {
    const found = stocks.find((s) => s.ticker === searchTicker.trim().toUpperCase());
    if (!found) {
      alert('Ticker not found in static dataset.');
    }
  };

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
          <div className="ws-status" title="Loaded from static dataset">
            <span className="ws-indicator connected"></span>
            <span className="ws-text">DATASET</span>
          </div>
          <input
            className="watchlist-input"
            style={{ maxWidth: 140 }}
            placeholder="Find ticker"
            value={searchTicker}
            onChange={(e) => setSearchTicker(e.target.value.toUpperCase())}
          />
          <button className="icon-btn" onClick={handleSearchClick} title="Search ticker in dataset">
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
                      onAIClick={() => handleAIClick(stock.ticker, stock.prediction!)}
                    />
                  ) : null}
                </div>
              ))}
            </div>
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
          prediction={selectedPrediction.prediction}
          onClose={() => setSelectedPrediction(null)}
        />
      )}
    </div>
  );
};

export default Dashboard;
