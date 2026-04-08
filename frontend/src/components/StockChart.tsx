import { useState } from 'react';
import type { PricePoint } from '../api';

interface StockChartProps {
  data: PricePoint[];
}

const padding = 60;
const width = 900;
const height = 380;

const StockChart = ({ data }: StockChartProps) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (data.length === 0) {
    return <p className="chart-empty">No history data available.</p>;
  }

  const values = data.map((item) => item.close);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const stepX = (width - padding * 2) / Math.max(data.length - 1, 1);

  // Calculate moving averages
  const ma10 = data.map((_, index) => {
    const start = Math.max(0, index - 9);
    const end = index + 1;
    const slice = values.slice(start, end);
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  });

  const ma20 = data.map((_, index) => {
    const start = Math.max(0, index - 19);
    const end = index + 1;
    const slice = values.slice(start, end);
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  });

  // Calculate Bollinger Bands (20-period SMA with 2 std dev)
  const bollinger = data.map((_, index) => {
    const start = Math.max(0, index - 19);
    const end = index + 1;
    const slice = values.slice(start, end);
    const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
    const variance = slice.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / slice.length;
    const stdDev = Math.sqrt(variance);
    return {
      upper: mean + 2 * stdDev,
      middle: mean,
      lower: mean - 2 * stdDev,
    };
  });

  const ma10Points = data
    .map((_, index) => {
      const x = padding + index * stepX;
      const y = height - padding - ((ma10[index] - min) / range) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(' ');

  const ma20Points = data
    .map((_, index) => {
      const x = padding + index * stepX;
      const y = height - padding - ((ma20[index] - min) / range) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(' ');

  const bollingerUpperPoints = data
    .map((_, index) => {
      const x = padding + index * stepX;
      const y = height - padding - ((bollinger[index].upper - min) / range) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(' ');

  const bollingerLowerPoints = data
    .map((_, index) => {
      const x = padding + index * stepX;
      const y = height - padding - ((bollinger[index].lower - min) / range) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(' ');

  const points = data
    .map((item, index) => {
      const x = padding + index * stepX;
      const y = height - padding - ((item.close - min) / range) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(' ');

  // Grid lines
  const gridLines = 5;
  const gridStep = (height - padding * 2) / gridLines;

  return (
    <div className="chart-container">
      <div className="chart-shell">
        <svg viewBox={`0 0 ${width} ${height}`} className="stock-chart" aria-label="Stock price history" onMouseLeave={() => setHoveredIndex(null)}>
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="chartGradient2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Background */}
          <rect x={padding} y={padding} width={width - padding * 2} height={height - padding * 2} fill="rgba(15,23,42,0.3)" rx="8" />

          {/* Grid lines */}
          {Array.from({ length: gridLines + 1 }).map((_, i) => {
            const y = padding + i * gridStep;
            const price = max - (i * range) / gridLines;
            return (
              <g key={`grid-${i}`}>
                <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="rgba(148,163,184,0.1)" strokeWidth="1" strokeDasharray="4,4" />
                <text x={padding - 12} y={y + 4} fontSize="11" fill="#94a3b8" textAnchor="end">
                  ${price.toFixed(0)}
                </text>
              </g>
            );
          })}

          {/* Axes */}
          <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="#475569" strokeWidth="2" />
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#475569" strokeWidth="2" />

          {/* Bollinger Bands Fill */}
          <path
            d={`M ${bollingerUpperPoints} L ${bollingerLowerPoints.split(' ').reverse().join(' ')} Z`}
            fill="#6366f1"
            opacity="0.08"
          />

          {/* Bollinger Upper Band */}
          <path
            d={`M ${bollingerUpperPoints}`}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="1"
            opacity="0.5"
            strokeDasharray="3,3"
          />

          {/* Bollinger Lower Band */}
          <path
            d={`M ${bollingerLowerPoints}`}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="1"
            opacity="0.5"
            strokeDasharray="3,3"
          />

          {/* Moving Average 10 */}
          <path
            d={`M ${ma10Points}`}
            fill="none"
            stroke="#06b6d4"
            strokeWidth="2"
            opacity="0.8"
            strokeLinecap="round"
          />

          {/* Moving Average 20 */}
          <path
            d={`M ${ma20Points}`}
            fill="none"
            stroke="#10b981"
            strokeWidth="2"
            opacity="0.7"
            strokeLinecap="round"
            strokeDasharray="5,5"
          />

          {/* Price line */}
          <path d={`M ${points}`} fill="none" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

          {/* Gradient fill */}
          <path d={`M ${points} L ${width - padding},${height - padding} L ${padding},${height - padding} Z`} fill="url(#chartGradient)" opacity="0.6" />

          {/* Data points */}
          {data.map((item, index) => {
            const x = padding + index * stepX;
            const y = height - padding - ((item.close - min) / range) * (height - padding * 2);
            return (
              <g key={item.date}>
                <circle cx={x} cy={y} r="4" fill="#6366f1" opacity={hoveredIndex === index ? 1 : 0.5} className="data-point" />
                <circle cx={x} cy={y} r="2.5" fill="white" opacity={hoveredIndex === index ? 1 : 0} />
              </g>
            );
          })}

          {/* Hover area */}
          {data.map((item, index) => {
            const x = padding + index * stepX;
            return (
              <rect
                key={`hover-${item.date}`}
                x={x - stepX / 2}
                y={padding}
                width={stepX}
                height={height - padding * 2}
                fill="transparent"
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoveredIndex(index)}
              />
            );
          })}

          {/* Tooltip */}
          {hoveredIndex !== null && (
            <g>
              <line
                x1={padding + hoveredIndex * stepX}
                y1={padding}
                x2={padding + hoveredIndex * stepX}
                y2={height - padding}
                stroke="rgba(99,102,241,0.3)"
                strokeWidth="2"
              />
              <circle
                cx={padding + hoveredIndex * stepX}
                cy={height - padding - ((data[hoveredIndex].close - min) / range) * (height - padding * 2)}
                r="6"
                fill="#6366f1"
                stroke="white"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Legend */}
      <div className="chart-legend">
        <div className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#6366f1' }}></span>
          <span>Price</span>
        </div>
        <div className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#06b6d4' }}></span>
          <span>MA(10)</span>
        </div>
        <div className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#10b981' }}></span>
          <span>MA(20)</span>
        </div>
        <div className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#f59e0b' }}></span>
          <span>Bollinger Bands</span>
        </div>
      </div>
      {hoveredIndex !== null && (
        <div className="chart-tooltip">
          <div className="tooltip-date">{data[hoveredIndex].date}</div>
          <div className="tooltip-price">${data[hoveredIndex].close.toFixed(2)}</div>
        </div>
      )}
    </div>
  );
};

export default StockChart;
