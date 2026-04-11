import { useState } from 'react';
import { SummaryResponse, PredictionResponse } from '../api';
import StockChart from './StockChart';

interface StockCardProps {
  summary: SummaryResponse;
  prediction: PredictionResponse;
  onAIClick: () => void;
  onSelect?: () => void;
  isSelected?: boolean;
  loading?: boolean;
}

const StockCard = ({ summary, prediction, onAIClick, onSelect, isSelected = false, loading = false }: StockCardProps) => {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div className={`stock-card ${isSelected ? 'stock-card-selected' : ''}`} onClick={onSelect}>
      {/* Header */}
      <div className="stock-card-header">
        <div className="stock-info">
          <h3 className="stock-ticker">{summary.ticker}</h3>
          <p className="stock-price">${summary.lastClose.toFixed(2)}</p>
          <p
            className="stock-change"
            style={{ color: summary.changePercent >= 0 ? '#10b981' : '#ef4444' }}
          >
            {summary.changePercent >= 0 ? '↑' : '↓'} {Math.abs(summary.changePercent).toFixed(2)}%
          </p>
        </div>
        <div className="stock-signal">
          <div
            className="signal-badge"
            style={{
              backgroundColor:
                summary.signal === 'Strong Buy' ? '#10b981' :
                summary.signal === 'Buy' ? '#34d399' :
                summary.signal === 'Sell' ? '#ef4444' : '#f59e0b'
            }}
          >
            {summary.signal}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="stock-chart-mini">
        <StockChart data={summary.priceHistory} ticker={summary.ticker} variant="mini" />
      </div>

      {/* Metrics Grid */}
      <div className="stock-metrics">
        <div className="metric-item">
          <span className="metric-label">Precision</span>
          <span className="metric-value">{prediction.precision.toFixed(1)}%</span>
        </div>
        <div className="metric-item">
          <span className="metric-label">Recall</span>
          <span className="metric-value">{prediction.recall.toFixed(1)}%</span>
        </div>
        <div className="metric-item">
          <span className="metric-label">Backtest ROI</span>
          <span className="metric-value" style={{ color: prediction.backtestRoi >= 0 ? '#10b981' : '#ef4444' }}>
            {prediction.backtestRoi.toFixed(2)}%
          </span>
        </div>
        <div className="metric-item">
          <span className="metric-label">Confidence</span>
          <span className="metric-value">{prediction.confidence.toFixed(1)}%</span>
        </div>
      </div>

      {/* Prediction Box */}
      <div className="prediction-box">
        <div className="prediction-content">
          <span className="prediction-label">Next Day Prediction</span>
          <div
            className="prediction-direction"
            style={{ color: prediction.direction.toUpperCase() === 'UP' ? '#10b981' : '#ef4444' }}
          >
            {prediction.direction.toUpperCase() === 'UP' ? '↑ UP' : '↓ DOWN'}
          </div>
        </div>
        <button
          className="ai-button"
          onClick={(e) => {
            e.stopPropagation();
            onAIClick();
          }}
          disabled={loading}
        >
          {loading ? '⏳' : '🤖'} AI
        </button>
      </div>

      {/* Footer */}
      <div className="stock-card-footer">
        <button
          className="details-btn"
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setShowDetails(!showDetails);
          }}
        >
          {showDetails ? 'Hide Details' : 'Show Details'}
        </button>
      </div>

      {/* Details Panel */}
      {showDetails && (
        <div className="details-panel">
          <div className="detail-row">
            <span className="detail-label">Model</span>
            <span className="detail-value">{prediction.model}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Target Date</span>
            <span className="detail-value">{prediction.targetDate}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Data Points</span>
            <span className="detail-value">{summary.priceHistory.length} days</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockCard;
