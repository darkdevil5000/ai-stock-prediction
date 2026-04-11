import { useState } from 'react';
import { DEFAULT_TICKERS, MARKET_DATASET } from '../data/marketDataset';

interface WatchlistItem {
  ticker: string;
  price: number;
  change: number;
  target: number;
  signal: string;
  confidence: number;
}

const Watchlist = () => {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([
    {
      ticker: 'AAPL',
      price: MARKET_DATASET.AAPL.summary.lastClose,
      change: MARKET_DATASET.AAPL.summary.changePercent,
      target: MARKET_DATASET.AAPL.watchlistTarget,
      signal: MARKET_DATASET.AAPL.summary.signal.toUpperCase(),
      confidence: MARKET_DATASET.AAPL.prediction.confidence,
    },
    {
      ticker: 'MSFT',
      price: MARKET_DATASET.MSFT.summary.lastClose,
      change: MARKET_DATASET.MSFT.summary.changePercent,
      target: MARKET_DATASET.MSFT.watchlistTarget,
      signal: MARKET_DATASET.MSFT.summary.signal.toUpperCase(),
      confidence: MARKET_DATASET.MSFT.prediction.confidence,
    },
    {
      ticker: 'GOOGL',
      price: MARKET_DATASET.GOOGL.summary.lastClose,
      change: MARKET_DATASET.GOOGL.summary.changePercent,
      target: MARKET_DATASET.GOOGL.watchlistTarget,
      signal: MARKET_DATASET.GOOGL.summary.signal.toUpperCase(),
      confidence: MARKET_DATASET.GOOGL.prediction.confidence,
    },
    {
      ticker: 'AMZN',
      price: MARKET_DATASET.AMZN.summary.lastClose,
      change: MARKET_DATASET.AMZN.summary.changePercent,
      target: MARKET_DATASET.AMZN.watchlistTarget,
      signal: MARKET_DATASET.AMZN.summary.signal.toUpperCase(),
      confidence: MARKET_DATASET.AMZN.prediction.confidence,
    },
  ]);

  const [newTicker, setNewTicker] = useState('');

  const removeFromWatchlist = (ticker: string) => {
    setWatchlist(watchlist.filter(item => item.ticker !== ticker));
  };

  const handleAddToWatchlist = (e: React.FormEvent) => {
    e.preventDefault();
    const ticker = newTicker.trim().toUpperCase();
    if (!ticker) return;

    if (!DEFAULT_TICKERS.includes(ticker)) {
      alert('Ticker not available in the static dataset.');
      return;
    }

    if (watchlist.some((item) => item.ticker === ticker)) {
      alert('Ticker already exists in your watchlist.');
      return;
    }

    const entry = MARKET_DATASET[ticker];
    setWatchlist([
      ...watchlist,
      {
        ticker,
        price: entry.summary.lastClose,
        change: entry.summary.changePercent,
        target: entry.watchlistTarget,
        signal: entry.summary.signal.toUpperCase(),
        confidence: entry.prediction.confidence,
      },
    ]);
    setNewTicker('');
  };

  const handleViewDetails = (item: WatchlistItem) => {
    const targetRoi = (((item.target - item.price) / item.price) * 100).toFixed(2);
    alert(
      `${item.ticker} Details\nPrice: $${item.price.toFixed(2)}\nTarget: $${item.target.toFixed(2)}\nSignal: ${item.signal}\nConfidence: ${item.confidence.toFixed(1)}%\nExpected ROI: ${targetRoi}%`
    );
  };

  return (
    <div className="watchlist-section">
      <div className="section-header">
        <h2>⭐ Watchlist</h2>
        <span className="badge">{watchlist.length} items</span>
      </div>

      {/* Add to Watchlist Form */}
      <form onSubmit={handleAddToWatchlist} className="add-watchlist-form">
        <div className="input-group">
          <input
            type="text"
            value={newTicker}
            onChange={(e) => setNewTicker(e.target.value)}
            placeholder="Add ticker (e.g., TSLA)"
            className="watchlist-input"
            maxLength={5}
          />
          <button type="submit" className="btn-add">
            + Add
          </button>
        </div>
      </form>

      {/* Watchlist Items */}
      <div className="watchlist-items">
        {watchlist.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <p>Your watchlist is empty</p>
            <p className="empty-subtext">Add stocks to track predictions</p>
          </div>
        ) : (
          watchlist.map((item) => (
            <div key={item.ticker} className="watchlist-item">
              <div className="item-header">
                <div className="ticker-info">
                  <h4>{item.ticker}</h4>
                  <span className="item-price">${item.price.toFixed(2)}</span>
                </div>
                <button
                  className="btn-remove"
                  type="button"
                  onClick={() => removeFromWatchlist(item.ticker)}
                  title="Remove from watchlist"
                >
                  ✕
                </button>
              </div>

              <div className="item-metrics">
                <div className="metric">
                  <span className="label">24h Change</span>
                  <span
                    className="value"
                    style={{ color: item.change >= 0 ? '#10b981' : '#ef4444' }}
                  >
                    {item.change >= 0 ? '↑' : '↓'} {Math.abs(item.change).toFixed(2)}%
                  </span>
                </div>
                <div className="metric">
                  <span className="label">Target</span>
                  <span className="value">${item.target.toFixed(2)}</span>
                </div>
                <div className="metric">
                  <span className="label">Confidence</span>
                  <span className="value" style={{ color: '#6366f1' }}>
                    {item.confidence.toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="item-footer">
                <span
                  className="signal-badge"
                  style={{
                    backgroundColor:
                      item.signal === 'BUY' ? '#10b981' :
                      item.signal === 'SELL' ? '#ef4444' : '#f59e0b'
                  }}
                >
                  {item.signal}
                </span>
                <button type="button" className="btn-details" onClick={() => handleViewDetails(item)}>
                  View Details →
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Quick Stats */}
      <div className="watchlist-stats">
        <div className="stat-card">
          <div className="stat-label">Avg Confidence</div>
          <div className="stat-value">
            {(watchlist.reduce((sum, item) => sum + item.confidence, 0) / watchlist.length || 0).toFixed(1)}%
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Buy Signals</div>
          <div className="stat-value">
            {watchlist.filter(item => item.signal === 'BUY').length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Target ROI</div>
          <div className="stat-value" style={{ color: '#10b981' }}>
            +{((watchlist.reduce((sum, item) => sum + ((item.target - item.price) / item.price), 0) / watchlist.length) * 100 || 0).toFixed(1)}%
          </div>
        </div>
      </div>
    </div>
  );
};

export default Watchlist;
