import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fetchPrediction, fetchSummary } from '../api';
import { useRealtimePrices } from '../hooks/useRealtimePrices';
import StockCard from './StockCard';
import PredictionModal from './PredictionModal';
import Analytics from './Analytics';
import Watchlist from './Watchlist';

const DEFAULT_TICKERS = [
  'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'TSLA', 'META', 'NFLX',
  'JPM', 'V', 'WMT', 'JNJ', 'PG', 'KO', 'BA', 'GE'
];

interface StockData {
  ticker: string;
  summary: any;
  prediction: any;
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
    prediction: any;
  } | null>(null);
  const [isLoadingAll, setIsLoadingAll] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'analytics' | 'watchlist'>('dashboard');
  const { prices, isConnected } = useRealtimePrices(DEFAULT_TICKERS);

  // Load all stocks data on mount
  useEffect(() => {
    console.log('🚀 Dashboard component mounted, loading stocks...');
    loadAllStocks();
  }, []);

  // Update stock prices from WebSocket
  useEffect(() => {
    if (prices.size > 0 && stocks.length > 0) {
      setStocks((prevStocks) =>
        prevStocks.map((stock) => {
          const priceUpdate = prices.get(stock.ticker);
          if (priceUpdate && stock.summary) {
            return {
              ...stock,
              summary: {
                ...stock.summary,
                lastClose: priceUpdate.price,
                changePercent: priceUpdate.changePercent,
                signal: priceUpdate.signal,
              },
            };
          }
          return stock;
        })
      );
    }
  }, [prices]);

  const loadAllStocks = async () => {
    setIsLoadingAll(true);
    console.log('📊 Dashboard: Starting to load all stocks...');

    const promise = DEFAULT_TICKERS.map((ticker) =>
      (async () => {
        return {
          ticker,
          summary: null,
          prediction: null,
          loading: true,
          error: undefined,
        };
      })()
    );

    const initialStocks = await Promise.all(promise);
    setStocks(initialStocks);

    // Fetch data for each ticker in parallel
    const fetchPromises = DEFAULT_TICKERS.map((ticker) =>
      (async () => {
        try {
          console.log(`📈 Fetching ${ticker}...`);
          const [summaryData, predictionData] = await Promise.all([
            fetchSummary(ticker),
            fetchPrediction(ticker),
          ]);
          console.log(`✅ ${ticker} loaded successfully`);

          return {
            ticker,
            summary: summaryData,
            prediction: predictionData,
            loading: false,
            error: undefined,
          };
        } catch (err) {
          const errorMsg = err instanceof Error ? err.message : 'Failed to load data';
          console.error(`❌ Error loading ${ticker}:`, errorMsg);
          return {
            ticker,
            summary: null,
            prediction: null,
            loading: false,
            error: errorMsg,
          };
        }
      })()
    );

    try {
      const loadedStocks = await Promise.all(fetchPromises);
      setStocks(loadedStocks);
      const successCount = loadedStocks.filter(s => !s.error).length;
      console.log(`✨ Dashboard loaded: ${successCount}/${DEFAULT_TICKERS.length} stocks`);
    } catch (err) {
      console.error('💥 Fatal error loading all stocks:', err);
    }
    setIsLoadingAll(false);
  };

  const handleAIClick = (ticker: string, prediction: any) => {
    setSelectedPrediction({ ticker, prediction });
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
          <div className="ws-status" title={isConnected ? 'Live updates enabled' : 'Connecting...'}>
            <span className={`ws-indicator ${isConnected ? 'connected' : 'disconnected'}`}></span>
            <span className="ws-text">{isConnected ? 'LIVE' : 'CONNECTING'}</span>
          </div>
          <button className="icon-btn">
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
              {stocks.map((stock) => (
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
                      onAIClick={() => handleAIClick(stock.ticker, stock.prediction)}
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
