import { useState } from 'react';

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
    { ticker: 'AAPL', price: 253.5, change: -2.07, target: 265, signal: 'BUY', confidence: 94.2 },
    { ticker: 'MSFT', price: 432.8, change: 1.45, target: 445, signal: 'BUY', confidence: 91.8 },
    { ticker: 'GOOGL', price: 178.9, change: 0.32, target: 185, signal: 'HOLD', confidence: 89.5 },
    { ticker: 'AMZN', price: 189.2, change: 2.15, target: 200, signal: 'BUY', confidence: 92.1 },
  ]);

  const [newTicker, setNewTicker] = useState('');

  const removeFromWatchlist = (ticker: string) => {
    setWatchlist(watchlist.filter(item => item.ticker !== ticker));
  };

  const handleAddToWatchlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTicker.trim()) {
      // In a real app, you'd fetch actual data
      setWatchlist([...watchlist, {
        ticker: newTicker.toUpperCase(),
        price: Math.random() * 500,
        change: (Math.random() - 0.5) * 5,
        target: Math.random() * 500,
        signal: ['BUY', 'SELL', 'HOLD'][Math.floor(Math.random() * 3)],
        confidence: 85 + Math.random() * 10,
      }]);
      setNewTicker('');
    }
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
                <button className="btn-details">View Details →</button>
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
