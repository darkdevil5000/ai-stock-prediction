import { useMemo, useState } from 'react';
import type { PricePoint } from '../api';

interface StockChartProps {
  data: PricePoint[];
  ticker?: string;
  variant?: 'mini' | 'full';
}

interface Candle {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const CHART_WIDTH = 980;
const CHART_HEIGHT = 420;
const PADDING_X = 56;
const PADDING_TOP = 24;
const PADDING_BOTTOM = 44;

type Timeframe = '1W' | '1M' | '3M' | 'ALL';

const timeframeToCount = (tf: Timeframe): number => {
  if (tf === '1W') return 7;
  if (tf === '1M') return 22;
  if (tf === '3M') return 66;
  return Number.MAX_SAFE_INTEGER;
};

type TvTimeframe = '1D' | '5D' | '1M' | '3M' | '6M' | 'YTD' | '1Y' | '5Y' | 'ALL';

const tvTimeframeToCount = (tf: TvTimeframe): number => {
  if (tf === '1D') return 2;
  if (tf === '5D') return 5;
  if (tf === '1M') return 22;
  if (tf === '3M') return 66;
  if (tf === '6M') return 132;
  if (tf === 'YTD') return 180;
  if (tf === '1Y') return 252;
  if (tf === '5Y') return 252 * 5;
  return Number.MAX_SAFE_INTEGER;
};

const buildCandles = (points: PricePoint[]): Candle[] => {
  if (points.length === 0) return [];
  return points.map((p, i) => {
    const prev = i === 0 ? p.close : points[i - 1].close;
    const drift = p.close - prev;
    const body = Math.max(Math.abs(drift), p.close * 0.0035);
    const open = Number((p.close - drift * 0.8).toFixed(2));
    const close = Number(p.close.toFixed(2));
    const wickTop = p.close * (0.004 + ((i % 4) * 0.001));
    const wickBottom = p.close * (0.004 + (((i + 2) % 4) * 0.001));
    const high = Number((Math.max(open, close) + wickTop).toFixed(2));
    const low = Number((Math.min(open, close) - wickBottom).toFixed(2));
    const volume = Math.round(180000 + (Math.abs(body) / Math.max(p.close, 1)) * 18000000 + (i % 9) * 16000);
    return { date: p.date, open, high, low, close, volume };
  });
};

const movingAverage = (candles: Candle[], window: number): number[] => {
  return candles.map((_, idx) => {
    const start = Math.max(0, idx - window + 1);
    const slice = candles.slice(start, idx + 1);
    const avg = slice.reduce((sum, c) => sum + c.close, 0) / slice.length;
    return avg;
  });
};

const StockChart = ({ data, ticker = 'TICKER', variant = 'mini' }: StockChartProps) => {
  const [timeframe, setTimeframe] = useState<Timeframe>('1M');
  const [tvTimeframe, setTvTimeframe] = useState<TvTimeframe>('1M');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [chartType, setChartType] = useState<'Candles' | 'Line'>('Candles');

  const candles = useMemo(() => buildCandles(data), [data]);

  const visible = useMemo(() => {
    const count = timeframeToCount(timeframe);
    if (count >= candles.length) return candles;
    return candles.slice(-count);
  }, [candles, timeframe]);

  const ma9 = useMemo(() => movingAverage(visible, 9), [visible]);
  const ma21 = useMemo(() => movingAverage(visible, 21), [visible]);

  const tvVisible = useMemo(() => {
    const count = tvTimeframeToCount(tvTimeframe);
    if (count >= candles.length) return candles;
    return candles.slice(-count);
  }, [candles, tvTimeframe]);

  const tvMa9 = useMemo(() => movingAverage(tvVisible, 9), [tvVisible]);
  const tvMa21 = useMemo(() => movingAverage(tvVisible, 21), [tvVisible]);

  const { minPrice, maxPrice, maxVolume } = useMemo(() => {
    if (visible.length === 0) return { minPrice: 0, maxPrice: 1, maxVolume: 1 };
    const minP = Math.min(...visible.map((c) => c.low));
    const maxP = Math.max(...visible.map((c) => c.high));
    const pad = (maxP - minP) * 0.08;
    const maxV = Math.max(...visible.map((c) => c.volume));
    return {
      minPrice: minP - pad,
      maxPrice: maxP + pad,
      maxVolume: maxV,
    };
  }, [visible]);

  if (visible.length === 0 || tvVisible.length === 0) {
    return <p className="chart-empty">No history data available.</p>;
  }

  const chartInnerHeight = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;
  const priceRegionHeight = chartInnerHeight * 0.75;
  const volumeRegionHeight = chartInnerHeight * 0.25;

  const candleStep = (CHART_WIDTH - PADDING_X * 2) / Math.max(visible.length, 1);
  const candleWidth = Math.max(4, candleStep * 0.62);

  const tvStep = (CHART_WIDTH - PADDING_X * 2) / Math.max(tvVisible.length, 1);
  const tvCandleWidth = Math.max(3, tvStep * 0.58);

  const yFromPrice = (price: number) => {
    const ratio = (price - minPrice) / Math.max(maxPrice - minPrice, 1e-6);
    return PADDING_TOP + (1 - ratio) * priceRegionHeight;
  };

  const yFromVolume = (volume: number) => {
    const ratio = volume / Math.max(maxVolume, 1);
    return PADDING_TOP + priceRegionHeight + (1 - ratio) * volumeRegionHeight;
  };

  const ma9Path = ma9
    .map((val, idx) => `${idx === 0 ? 'M' : 'L'} ${PADDING_X + idx * candleStep + candleStep / 2} ${yFromPrice(val)}`)
    .join(' ');

  const ma21Path = ma21
    .map((val, idx) => `${idx === 0 ? 'M' : 'L'} ${PADDING_X + idx * candleStep + candleStep / 2} ${yFromPrice(val)}`)
    .join(' ');

  const tvMinPrice = Math.min(...tvVisible.map((c) => c.low));
  const tvMaxPrice = Math.max(...tvVisible.map((c) => c.high));
  const tvPad = (tvMaxPrice - tvMinPrice) * 0.08;
  const tvFloor = tvMinPrice - tvPad;
  const tvCeil = tvMaxPrice + tvPad;
  const tvMaxVolume = Math.max(...tvVisible.map((c) => c.volume), 1);

  const tvYFromPrice = (price: number) => {
    const ratio = (price - tvFloor) / Math.max(tvCeil - tvFloor, 1e-6);
    return PADDING_TOP + (1 - ratio) * priceRegionHeight;
  };

  const tvYFromVolume = (volume: number) => {
    const ratio = volume / tvMaxVolume;
    return PADDING_TOP + priceRegionHeight + (1 - ratio) * volumeRegionHeight;
  };

  const tvMa9Path = tvMa9
    .map((val, idx) => `${idx === 0 ? 'M' : 'L'} ${PADDING_X + idx * tvStep + tvStep / 2} ${tvYFromPrice(val)}`)
    .join(' ');

  const tvMa21Path = tvMa21
    .map((val, idx) => `${idx === 0 ? 'M' : 'L'} ${PADDING_X + idx * tvStep + tvStep / 2} ${tvYFromPrice(val)}`)
    .join(' ');

  const closeLinePath = tvVisible
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${PADDING_X + idx * tvStep + tvStep / 2} ${tvYFromPrice(c.close)}`)
    .join(' ');

  const isMini = variant === 'mini';

  const activeCandle = hoveredIndex !== null ? tvVisible[hoveredIndex] : tvVisible[tvVisible.length - 1];
  const firstTv = tvVisible[0].close;
  const lastTv = tvVisible[tvVisible.length - 1].close;
  const netChange = lastTv - firstTv;
  const netPct = (netChange / Math.max(firstTv, 1e-6)) * 100;

  if (!isMini) {
    return (
      <div className="tv-like-wrap">
        <div className="tv-like-topbar">
          <div className="tv-like-symbol">{ticker} • 1D • NSE</div>
          <div className="tv-like-stats">
            O {activeCandle.open.toFixed(2)} H {activeCandle.high.toFixed(2)} L {activeCandle.low.toFixed(2)} C {activeCandle.close.toFixed(2)}
            <span className={netChange >= 0 ? 'tv-like-up' : 'tv-like-down'}>
              {netChange >= 0 ? ' +' : ' '}{netChange.toFixed(2)} ({netPct.toFixed(2)}%)
            </span>
          </div>
          <div className="tv-like-actions">
            <button type="button" className={`tv-type-btn ${chartType === 'Candles' ? 'active' : ''}`} onClick={() => setChartType('Candles')}>
              Candles
            </button>
            <button type="button" className={`tv-type-btn ${chartType === 'Line' ? 'active' : ''}`} onClick={() => setChartType('Line')}>
              Line
            </button>
          </div>
        </div>

        <div className="tv-like-main">
          <aside className="tv-like-left-rail" aria-label="Chart drawing tools">
            <button type="button">+</button>
            <button type="button">/</button>
            <button type="button">T</button>
            <button type="button">~</button>
            <button type="button">⊕</button>
            <button type="button">⌖</button>
          </aside>

          <div className="tv-like-chart-zone">
            <svg
              viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
              className="stock-chart tv-like-svg"
              onMouseLeave={() => setHoveredIndex(null)}
              aria-label={`${ticker} chart`}
            >
              <rect x={PADDING_X} y={PADDING_TOP} width={CHART_WIDTH - PADDING_X * 2} height={chartInnerHeight} fill="#ffffff" rx="8" />

              {Array.from({ length: 6 }).map((_, i) => {
                const y = PADDING_TOP + (priceRegionHeight / 5) * i;
                const price = tvCeil - ((tvCeil - tvFloor) / 5) * i;
                return (
                  <g key={`tv-grid-${i}`}>
                    <line x1={PADDING_X} y1={y} x2={CHART_WIDTH - PADDING_X} y2={y} stroke="rgba(148,163,184,0.35)" strokeDasharray="2 4" />
                    <text x={CHART_WIDTH - PADDING_X + 8} y={y + 4} fill="#64748b" fontSize="11">
                      {price.toFixed(2)}
                    </text>
                  </g>
                );
              })}

              {chartType === 'Line' ? (
                <path d={closeLinePath} fill="none" stroke="#2563eb" strokeWidth="2.2" />
              ) : (
                tvVisible.map((c, idx) => {
                  const x = PADDING_X + idx * tvStep + (tvStep - tvCandleWidth) / 2;
                  const bodyTop = tvYFromPrice(Math.max(c.open, c.close));
                  const bodyBottom = tvYFromPrice(Math.min(c.open, c.close));
                  const highY = tvYFromPrice(c.high);
                  const lowY = tvYFromPrice(c.low);
                  const isBull = c.close >= c.open;
                  const color = isBull ? '#0ea5a4' : '#ef4444';
                  const volY = tvYFromVolume(c.volume);
                  return (
                    <g key={c.date}>
                      <line x1={x + tvCandleWidth / 2} y1={highY} x2={x + tvCandleWidth / 2} y2={lowY} stroke={color} strokeWidth="1.4" />
                      <rect
                        x={x}
                        y={bodyTop}
                        width={tvCandleWidth}
                        height={Math.max(2, bodyBottom - bodyTop)}
                        fill={color}
                        opacity={hoveredIndex === idx ? 1 : 0.9}
                      />
                      <rect x={x} y={volY} width={tvCandleWidth} height={PADDING_TOP + chartInnerHeight - volY} fill={color} opacity="0.24" />
                      <rect
                        x={x - Math.max(1, tvStep * 0.18)}
                        y={PADDING_TOP}
                        width={tvStep + Math.max(2, tvStep * 0.36)}
                        height={chartInnerHeight}
                        fill="transparent"
                        onMouseEnter={() => setHoveredIndex(idx)}
                        style={{ cursor: 'crosshair' }}
                      />
                    </g>
                  );
                })
              )}

              <path d={tvMa9Path} fill="none" stroke="#eab308" strokeWidth="1.8" opacity="0.9" />
              <path d={tvMa21Path} fill="none" stroke="#7c3aed" strokeWidth="1.8" opacity="0.9" />

              {hoveredIndex !== null && (
                <line
                  x1={PADDING_X + hoveredIndex * tvStep + tvStep / 2}
                  y1={PADDING_TOP}
                  x2={PADDING_X + hoveredIndex * tvStep + tvStep / 2}
                  y2={PADDING_TOP + chartInnerHeight}
                  stroke="rgba(71,85,105,0.65)"
                  strokeDasharray="3 4"
                />
              )}

              {tvVisible.map((c, idx) => {
                if (idx % Math.max(1, Math.floor(tvVisible.length / 7)) !== 0) return null;
                return (
                  <text
                    key={`tv-x-${c.date}`}
                    x={PADDING_X + idx * tvStep + tvStep / 2}
                    y={CHART_HEIGHT - 12}
                    textAnchor="middle"
                    fill="#64748b"
                    fontSize="11"
                  >
                    {c.date.slice(5)}
                  </text>
                );
              })}
            </svg>

            {hoveredIndex !== null && (
              <div className="chart-tooltip tv-like-tooltip">
                <div className="tooltip-date">{tvVisible[hoveredIndex].date}</div>
                <div className="tooltip-price">O {tvVisible[hoveredIndex].open.toFixed(2)} H {tvVisible[hoveredIndex].high.toFixed(2)}</div>
                <div className="tooltip-price">L {tvVisible[hoveredIndex].low.toFixed(2)} C {tvVisible[hoveredIndex].close.toFixed(2)}</div>
              </div>
            )}
          </div>
        </div>

        <div className="tv-like-bottom-bar">
          {(['1D', '5D', '1M', '3M', '6M', 'YTD', '1Y', '5Y', 'ALL'] as TvTimeframe[]).map((tf) => (
            <button
              key={tf}
              type="button"
              className={`tv-bottom-tf-btn ${tvTimeframe === tf ? 'active' : ''}`}
              onClick={() => setTvTimeframe(tf)}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`tv-chart ${isMini ? 'tv-chart-mini' : 'tv-chart-full'}`}>
      {!isMini && (
        <div className="tv-toolbar">
          <div className="tv-title">{ticker} Price Action</div>
          <div className="tv-timeframes">
            {(['1W', '1M', '3M', 'ALL'] as Timeframe[]).map((tf) => (
              <button
                key={tf}
                type="button"
                className={`tv-timeframe-btn ${timeframe === tf ? 'active' : ''}`}
                onClick={() => setTimeframe(tf)}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="chart-shell tv-shell">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="stock-chart tv-svg"
          onMouseLeave={() => setHoveredIndex(null)}
          aria-label={`${ticker} trading chart`}
        >
          <defs>
            <linearGradient id="tvBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0b1220" />
              <stop offset="100%" stopColor="#090f1c" />
            </linearGradient>
          </defs>

          <rect x={PADDING_X} y={PADDING_TOP} width={CHART_WIDTH - PADDING_X * 2} height={chartInnerHeight} fill="url(#tvBg)" rx="8" />

          {Array.from({ length: 6 }).map((_, i) => {
            const y = PADDING_TOP + (priceRegionHeight / 5) * i;
            const price = maxPrice - ((maxPrice - minPrice) / 5) * i;
            return (
              <g key={`grid-${i}`}>
                <line x1={PADDING_X} y1={y} x2={CHART_WIDTH - PADDING_X} y2={y} stroke="rgba(148,163,184,0.14)" strokeDasharray="4 6" />
                <text x={CHART_WIDTH - PADDING_X + 8} y={y + 4} fill="#94a3b8" fontSize="11">
                  {price.toFixed(2)}
                </text>
              </g>
            );
          })}

          <path d={ma9Path} fill="none" stroke="#22d3ee" strokeWidth="2" opacity="0.95" />
          <path d={ma21Path} fill="none" stroke="#f59e0b" strokeWidth="2" opacity="0.95" />

          {visible.map((c, idx) => {
            const x = PADDING_X + idx * candleStep + (candleStep - candleWidth) / 2;
            const bodyTop = yFromPrice(Math.max(c.open, c.close));
            const bodyBottom = yFromPrice(Math.min(c.open, c.close));
            const highY = yFromPrice(c.high);
            const lowY = yFromPrice(c.low);
            const isBull = c.close >= c.open;
            const color = isBull ? '#22c55e' : '#ef4444';
            const volY = yFromVolume(c.volume);
            return (
              <g key={c.date}>
                <line x1={x + candleWidth / 2} y1={highY} x2={x + candleWidth / 2} y2={lowY} stroke={color} strokeWidth="1.5" opacity="0.9" />
                <rect
                  x={x}
                  y={bodyTop}
                  width={candleWidth}
                  height={Math.max(2, bodyBottom - bodyTop)}
                  rx="1"
                  fill={color}
                  opacity={hoveredIndex === idx ? 1 : 0.85}
                />
                <rect x={x} y={volY} width={candleWidth} height={PADDING_TOP + chartInnerHeight - volY} fill={color} opacity="0.3" />
                <rect
                  x={x - Math.max(1, candleStep * 0.18)}
                  y={PADDING_TOP}
                  width={candleStep + Math.max(2, candleStep * 0.36)}
                  height={chartInnerHeight}
                  fill="transparent"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  style={{ cursor: 'crosshair' }}
                />
              </g>
            );
          })}

          {hoveredIndex !== null && (
            <line
              x1={PADDING_X + hoveredIndex * candleStep + candleStep / 2}
              y1={PADDING_TOP}
              x2={PADDING_X + hoveredIndex * candleStep + candleStep / 2}
              y2={PADDING_TOP + chartInnerHeight}
              stroke="rgba(148,163,184,0.4)"
              strokeDasharray="3 5"
            />
          )}

          {!isMini &&
            visible.map((c, idx) => {
              if (idx % Math.max(1, Math.floor(visible.length / 6)) !== 0) return null;
              return (
                <text
                  key={`x-${c.date}`}
                  x={PADDING_X + idx * candleStep + candleStep / 2}
                  y={CHART_HEIGHT - 12}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="11"
                >
                  {c.date.slice(5)}
                </text>
              );
            })}
        </svg>
      </div>

      <div className="chart-legend tv-legend">
        <div className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#22c55e' }}></span>
          <span>Bull Candle</span>
        </div>
        <div className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#ef4444' }}></span>
          <span>Bear Candle</span>
        </div>
        <div className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#22d3ee' }}></span>
          <span>EMA 9</span>
        </div>
        <div className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#f59e0b' }}></span>
          <span>EMA 21</span>
        </div>
      </div>

      {hoveredIndex !== null && (
        <div className="chart-tooltip tv-tooltip">
          <div className="tooltip-date">{visible[hoveredIndex].date}</div>
          <div className="tooltip-price">O {visible[hoveredIndex].open.toFixed(2)} | H {visible[hoveredIndex].high.toFixed(2)}</div>
          <div className="tooltip-price">L {visible[hoveredIndex].low.toFixed(2)} | C {visible[hoveredIndex].close.toFixed(2)}</div>
        </div>
      )}
    </div>
  );
};

export default StockChart;
