import { useEffect, useState } from 'react';
import { fetchAIAnalysis, PredictionResponse, SummaryResponse, type AIAnalysisResponse } from '../api';
import StockChart from './StockChart';

interface PredictionModalProps {
  ticker: string;
  summary: SummaryResponse;
  prediction: PredictionResponse;
  onClose: () => void;
}

const PredictionModal = ({ ticker, summary, prediction, onClose }: PredictionModalProps) => {
  const isUp = prediction.direction.toUpperCase() === 'UP';
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(true);
  const [aiError, setAiError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setAiLoading(true);
    setAiError(null);

    fetchAIAnalysis(ticker)
      .then((data) => {
        if (active) {
          setAiAnalysis(data);
        }
      })
      .catch((error) => {
        if (active) {
          setAiError(error instanceof Error ? error.message : 'AI analysis unavailable');
        }
      })
      .finally(() => {
        if (active) {
          setAiLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [ticker]);

  const handlePrimaryAction = () => {
    const storageKey = 'ai_watch_intents';
    const raw = localStorage.getItem(storageKey);
    const current: string[] = raw ? JSON.parse(raw) : [];
    if (!current.includes(ticker)) {
      localStorage.setItem(storageKey, JSON.stringify([...current, ticker]));
    }
    setActionMessage(`${ticker} has been added to your AI action list.`);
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

          <div className="ai-analysis-box">
            <div className="ai-analysis-title">AI Company Analysis</div>
            {aiLoading ? (
              <div className="ai-analysis-loading">Analyzing company fundamentals and trend behavior...</div>
            ) : aiError ? (
              <div className="ai-analysis-error">{aiError}</div>
            ) : aiAnalysis ? (
              <>
                <div className="ai-analysis-headline-row">
                  <div>
                    <div className="ai-company-name">{aiAnalysis.companyName}</div>
                    <div className="ai-company-meta">
                      {aiAnalysis.sector} • {aiAnalysis.industry} • {aiAnalysis.exchange}
                    </div>
                  </div>
                  <div className={`ai-rec-chip ai-rec-${aiAnalysis.recommendation.toLowerCase()}`}>
                    {aiAnalysis.recommendation}
                  </div>
                </div>
                <p className="ai-overview">{aiAnalysis.overview}</p>
                <div className="ai-scores-row">
                  <span>AI Score: {aiAnalysis.recommendationScore.toFixed(1)}%</span>
                  <span>Confidence: {aiAnalysis.confidence.toFixed(1)}%</span>
                </div>
                <ul className="ai-signal-list">
                  {aiAnalysis.keySignals.map((signal) => (
                    <li key={signal}>{signal}</li>
                  ))}
                </ul>
              </>
            ) : null}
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
            ⚠️ This AI guidance is informational and based on historical/market signals. Always verify fundamentals and risk before trading.
          </div>
          {actionMessage && <div className="ai-action-toast">{actionMessage}</div>}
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
