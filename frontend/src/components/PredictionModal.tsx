import { PredictionResponse, SummaryResponse } from '../api';
import StockChart from './StockChart';

interface PredictionModalProps {
  ticker: string;
  summary: SummaryResponse;
  prediction: PredictionResponse;
  onClose: () => void;
}

const PredictionModal = ({ ticker, summary, prediction, onClose }: PredictionModalProps) => {
  const isUp = prediction.direction.toUpperCase() === 'UP';

  const handlePrimaryAction = () => {
    const storageKey = 'ai_watch_intents';
    const raw = localStorage.getItem(storageKey);
    const current: string[] = raw ? JSON.parse(raw) : [];
    if (!current.includes(ticker)) {
      localStorage.setItem(storageKey, JSON.stringify([...current, ticker]));
    }
    alert(`${ticker} has been saved to your action list.`);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🤖 AI Prediction for {ticker}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {/* Main Prediction */}
          <div className="prediction-display">
            <div className="prediction-direction-large" style={{ color: isUp ? '#10b981' : '#ef4444' }}>
              {isUp ? '↑ GOING UP' : '↓ GOING DOWN'}
            </div>
            <div className="prediction-confidence">
              <div className="confidence-label">Confidence</div>
              <div className="confidence-bar">
                <div
                  className="confidence-fill"
                  style={{
                    width: `${prediction.confidence}%`,
                    backgroundColor: prediction.confidence > 70 ? '#10b981' : prediction.confidence > 50 ? '#f59e0b' : '#ef4444'
                  }}
                />
              </div>
              <div className="confidence-value">{prediction.confidence.toFixed(1)}%</div>
            </div>
          </div>

          <div className="modal-chart-wrap">
            <StockChart data={summary.priceHistory} ticker={ticker} variant="full" />
          </div>

          {/* Model Metrics */}
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Precision</div>
              <div className="metric-large-value">{prediction.precision.toFixed(2)}%</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Recall</div>
              <div className="metric-large-value">{prediction.recall.toFixed(2)}%</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Backtest ROI</div>
              <div className="metric-large-value" style={{ color: prediction.backtestRoi >= 0 ? '#10b981' : '#ef4444' }}>
                {prediction.backtestRoi.toFixed(2)}%
              </div>
            </div>
          </div>

          {/* Additional Info */}
          <div className="info-section">
            <div className="info-row">
              <span className="info-label">Model:</span>
              <span className="info-value">{prediction.model}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Target Date:</span>
              <span className="info-value">{prediction.targetDate}</span>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="disclaimer">
            ⚠️ This is an AI prediction based on historical data analysis. Always do your own research before making trading decisions.
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Close</button>
          <button className={`btn-primary ${isUp ? 'btn-up' : 'btn-down'}`} onClick={handlePrimaryAction}>
            {isUp ? '📈 Invest' : '📉 Avoid'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PredictionModal;
