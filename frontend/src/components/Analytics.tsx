import { useState, useEffect } from 'react';
import { fetchAllAnalytics, fetchNotebookMetrics, AnalyticsResponse, NotebookMetricsResponse } from '../api';

const PieChart = ({
  data,
  title,
  size = 160
}: {
  data: Array<{ label: string; value: number; color: string }>;
  title: string;
  size?: number;
}) => {
  const radius = size / 2 - 20;
  const cx = size / 2;
  const cy = size / 2;
  const total = data.reduce((sum, item) => sum + item.value, 0);

  let currentAngle = -Math.PI / 2;
  const slices: Array<{
    label: string;
    path: string;
    color: string;
    value: number;
    percentage: string;
  }> = [];

  if (total === 0) {
    return <div className="pie-chart-wrapper"><h4>{title}</h4><p>No data</p></div>;
  }

  data.forEach((item) => {
    const sliceAngle = (item.value / total) * 2 * Math.PI;
    const endAngle = currentAngle + sliceAngle;

    const x1 = cx + radius * Math.cos(currentAngle);
    const y1 = cy + radius * Math.sin(currentAngle);
    const x2 = cx + radius * Math.cos(endAngle);
    const y2 = cy + radius * Math.sin(endAngle);

    const largeArc = sliceAngle > Math.PI ? 1 : 0;
    const path = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;

    slices.push({
      label: item.label,
      path,
      color: item.color,
      value: item.value,
      percentage: ((item.value / total) * 100).toFixed(1),
    });

    currentAngle = endAngle;
  });

  return (
    <div className="pie-chart-wrapper">
      <h4>{title}</h4>
      <svg viewBox={`0 0 ${size} ${size}`} className="pie-chart">
        {slices.map((slice, idx) => (
          <path key={idx} d={slice.path} fill={slice.color} opacity="0.85" stroke="#0f1729" strokeWidth="2" />
        ))}
      </svg>
      <div className="pie-legend">
        {slices.map((slice, idx) => (
          <div key={idx} className="pie-legend-item">
            <span className="pie-color-box" style={{ backgroundColor: slice.color }}></span>
            <span className="pie-label">{slice.label}</span>
            <span className="pie-value">{slice.percentage}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const Analytics = () => {
  const [timePeriod, setTimePeriod] = useState('month');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsResponse[]>([]);
  const [notebookMetrics, setNotebookMetrics] = useState<NotebookMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        setLoading(true);
        const [data, notebook] = await Promise.all([
          fetchAllAnalytics(),
          fetchNotebookMetrics(),
        ]);
        setAnalyticsData(data);
        setNotebookMetrics(notebook);
        setError(null);
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Failed to load analytics';
        setError(errorMsg);
        console.error('Analytics error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, []);

  // Calculate performance metrics from real data
  const performanceMetrics = analyticsData.length > 0 ? [
    {
      label: 'Win Rate',
      value: `${(analyticsData.filter(d => d.accuracy > 80).length / analyticsData.length * 100).toFixed(1)}%`,
      color: '#10b981'
    },
    {
      label: 'Avg ROI',
      value: `${(analyticsData.reduce((sum, d) => sum + d.roi, 0) / analyticsData.length).toFixed(2)}%`,
      color: '#6366f1'
    },
    {
      label: 'Trades',
      value: `${analyticsData.reduce((sum, d) => sum + d.trades, 0)}`,
      color: '#f59e0b'
    },
    {
      label: 'Accuracy',
      value: `${(analyticsData.reduce((sum, d) => sum + d.accuracy, 0) / analyticsData.length).toFixed(2)}%`,
      color: '#8b5cf6'
    },
  ] : [];

  return (
    <div className="analytics-section">
      <div className="section-header">
        <h2>📊 Analytics Dashboard</h2>
        <div className="period-selector">
          {['week', 'month', 'year'].map((period) => (
            <button
              key={period}
              className={`period-btn ${timePeriod === period ? 'active' : ''}`}
              onClick={() => setTimePeriod(period)}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading analytics data...</p>
        </div>
      )}

      {error && (
        <div className="error-card" style={{ margin: '20px' }}>
          <p>❌ {error}</p>
        </div>
      )}

      {!loading && !error && analyticsData.length > 0 && (
        <>
          {notebookMetrics && (
            <div className="analytics-table-container" style={{ marginBottom: '20px' }}>
              <h3>Latest Notebook Model Metrics</h3>
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Model/Policy</th>
                    <th>Accuracy</th>
                    <th>Coverage</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Random Forest</strong></td>
                    <td>{notebookMetrics.randomForestAccuracy.toFixed(2)}%</td>
                    <td>100.00%</td>
                  </tr>
                  <tr>
                    <td><strong>XGBoost</strong></td>
                    <td>{notebookMetrics.xgboostAccuracy.toFixed(2)}%</td>
                    <td>100.00%</td>
                  </tr>
                  <tr>
                    <td><strong>LSTM</strong></td>
                    <td>{notebookMetrics.lstmAccuracy.toFixed(2)}%</td>
                    <td>100.00%</td>
                  </tr>
                  <tr>
                    <td><strong>Ensemble</strong></td>
                    <td>{notebookMetrics.ensembleAccuracy.toFixed(2)}%</td>
                    <td>100.00%</td>
                  </tr>
                  <tr>
                    <td><strong>Two-stage policy (test)</strong></td>
                    <td>{notebookMetrics.twoStageTestAccuracy.toFixed(2)}%</td>
                    <td>{notebookMetrics.twoStageTestCoverage.toFixed(2)}%</td>
                  </tr>
                  <tr>
                    <td><strong>Precision-first policy (test)</strong></td>
                    <td>{notebookMetrics.precisionFirstTestAccuracy.toFixed(2)}%</td>
                    <td>{notebookMetrics.precisionFirstTestCoverage.toFixed(2)}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Performance Cards */}
          <div className="performance-cards">
            {performanceMetrics.map((metric, idx) => (
              <div key={idx} className="performance-card" style={{ borderLeftColor: metric.color }}>
                <div className="metric-label">{metric.label}</div>
                <div className="metric-large-value" style={{ color: metric.color }}>
                  {metric.value}
                </div>
              </div>
            ))}
          </div>

          {/* Pie Charts Row */}
          <div className="pie-charts-container">
            <PieChart
              title="Signal Distribution"
              data={[
                {
                  label: 'Strong Buy',
                  value: analyticsData.filter((d) => d.signal === 'Strong Buy').length,
                  color: '#10b981',
                },
                {
                  label: 'Buy',
                  value: analyticsData.filter((d) => d.signal === 'Buy').length,
                  color: '#34d399',
                },
                {
                  label: 'Hold',
                  value: analyticsData.filter((d) => d.signal === 'Hold').length,
                  color: '#f59e0b',
                },
                {
                  label: 'Sell',
                  value: analyticsData.filter((d) => d.signal === 'Sell').length,
                  color: '#ef4444',
                },
              ]}
            />
            <PieChart
              title="ROI Distribution"
              data={[
                {
                  label: 'High (>10%)',
                  value: analyticsData.filter((d) => d.roi > 10).length,
                  color: '#10b981',
                },
                {
                  label: 'Medium (5-10%)',
                  value: analyticsData.filter((d) => d.roi >= 5 && d.roi <= 10).length,
                  color: '#6366f1',
                },
                {
                  label: 'Low (<5%)',
                  value: analyticsData.filter((d) => d.roi < 5).length,
                  color: '#f59e0b',
                },
              ]}
            />
            <PieChart
              title="Accuracy Distribution"
              data={[
                {
                  label: 'Excellent (>93%)',
                  value: analyticsData.filter((d) => d.accuracy > 93).length,
                  color: '#10b981',
                },
                {
                  label: 'Good (90-93%)',
                  value: analyticsData.filter((d) => d.accuracy >= 90 && d.accuracy <= 93).length,
                  color: '#6366f1',
                },
                {
                  label: 'Fair (<90%)',
                  value: analyticsData.filter((d) => d.accuracy < 90).length,
                  color: '#f59e0b',
                },
              ]}
            />
          </div>

          {/* Model Accuracy Table */}
          <div className="analytics-table-container">
            <h3>Model Performance by Stock</h3>
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Ticker</th>
                  <th>Accuracy</th>
                  <th>Trades</th>
                  <th>ROI</th>
                  <th>Signal</th>
                </tr>
              </thead>
              <tbody>
                {analyticsData.map((row) => (
                  <tr key={row.ticker}>
                    <td>
                      <strong>{row.ticker}</strong>
                    </td>
                    <td>
                      <div className="accuracy-bar">
                        <div
                          className="accuracy-fill"
                          style={{ width: `${Math.min(row.accuracy, 100)}%` }}
                        ></div>
                      </div>
                      <span>{row.accuracy.toFixed(1)}%</span>
                    </td>
                    <td>{row.trades}</td>
                    <td style={{ color: row.roi > 0 ? '#10b981' : '#ef4444' }}>
                      {row.roi > 0 ? '+' : ''}{row.roi.toFixed(2)}%
                    </td>
                    <td>
                      <span
                        className="signal-badge-small"
                        style={{
                          backgroundColor:
                            row.signal === 'Strong Buy' ? '#10b981' :
                            row.signal === 'Buy' ? '#34d399' :
                            row.signal === 'Sell' ? '#ef4444' : '#f59e0b'
                        }}
                      >
                        {row.signal}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Chart Placeholder */}
          <div className="analytics-chart">
            <h3>Accuracy Trend</h3>
            <div className="chart-placeholder">
              <svg viewBox="0 0 400 200" style={{ width: '100%' }}>
                <defs>
                  <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {/* Simplified chart background */}
                <path
                  d="M 10 80 L 50 60 L 90 70 L 130 40 L 170 50 L 210 30 L 250 45 L 290 35 L 330 55 L 370 25 L 390 35 L 390 200 L 10 200 Z"
                  fill="url(#chartGrad)"
                />
                <polyline
                  points="10,80 50,60 90,70 130,40 170,50 210,30 250,45 290,35 330,55 370,25 390,35"
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth="2"
                />
              </svg>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Analytics;
