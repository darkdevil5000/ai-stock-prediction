from datetime import date, datetime, timedelta
from pathlib import Path
import json
import re
from typing import List
import asyncio
import time

import numpy as np
import pandas as pd
import yfinance as yf
from fastapi import FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


class PricePoint(BaseModel):
    date: str
    close: float


class SummaryResponse(BaseModel):
    ticker: str
    lastClose: float
    changePercent: float
    signal: str
    priceHistory: List[PricePoint]


class PredictionResponse(BaseModel):
    direction: str
    confidence: float
    model: str
    targetDate: str
    precision: float
    recall: float
    backtestRoi: float


class AnalyticsResponse(BaseModel):
    ticker: str
    accuracy: float
    trades: int
    roi: float
    signal: str


class NotebookMetricsResponse(BaseModel):
    randomForestAccuracy: float
    xgboostAccuracy: float
    lstmAccuracy: float
    ensembleAccuracy: float
    twoStageValidationAccuracy: float
    twoStageTestAccuracy: float
    twoStageTestCoverage: float
    precisionFirstValidationAccuracy: float
    precisionFirstTestAccuracy: float
    precisionFirstTestCoverage: float


class AIAnalysisResponse(BaseModel):
    ticker: str
    resolvedTicker: str
    companyName: str
    sector: str
    industry: str
    exchange: str
    currency: str
    overview: str
    recommendation: str
    recommendationScore: float
    confidence: float
    keySignals: List[str]


app = FastAPI(title='AI Stock Market Prediction & Trading Insight API')
app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=False,
    allow_methods=['*'],
    allow_headers=['*'],
)


# WebSocket Connection Manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                pass


manager = ConnectionManager()

NOTEBOOK_PATH = Path(__file__).resolve().parents[1] / 'AI_Stock_Market_Prediction.ipynb'
DEFAULT_NOTEBOOK_METRICS = NotebookMetricsResponse(
    randomForestAccuracy=54.29,
    xgboostAccuracy=55.10,
    lstmAccuracy=51.02,
    ensembleAccuracy=55.10,
    twoStageValidationAccuracy=80.65,
    twoStageTestAccuracy=63.16,
    twoStageTestCoverage=7.76,
    precisionFirstValidationAccuracy=80.65,
    precisionFirstTestAccuracy=0.00,
    precisionFirstTestCoverage=1.22,
)


def next_business_date(start: date) -> date:
    candidate = start + timedelta(days=1)
    while candidate.weekday() >= 5:
        candidate += timedelta(days=1)
    return candidate


def _symbol_candidates(ticker: str) -> List[str]:
    t = ticker.upper().strip()
    candidates: List[str] = []

    # Index aliases
    if t in {'NIFTY', 'NIFTY50', 'NIFTY 50'}:
        candidates.append('^NSEI')
    if t in {'BANKNIFTY', 'NIFTYBANK'}:
        candidates.append('^NSEBANK')

    candidates.append(t)

    # NSE/BSE fallback for equities without explicit suffix
    if not t.startswith('^') and '.' not in t:
        candidates.append(f'{t}.NS')
        candidates.append(f'{t}.BO')

    # Remove duplicates while preserving order
    unique: List[str] = []
    for c in candidates:
        if c not in unique:
            unique.append(c)
    return unique


def load_ticker_data(ticker: str, days: int = 240, return_symbol: bool = False):
    import warnings
    ticker = ticker.upper().strip()
    if not ticker:
        raise HTTPException(status_code=400, detail='Ticker is required.')

    periods = [f'{days}d', f'{max(days, 730)}d', '5y']
    best_symbol = ''
    best_df: pd.DataFrame | None = None

    max_retries = 3
    for attempt in range(max_retries):
        try:
            for symbol in _symbol_candidates(ticker):
                for period in periods:
                    with warnings.catch_warnings():
                        warnings.simplefilter('ignore')
                        df = yf.download(symbol, period=period, interval='1d', progress=False)

                    if df is None or df.empty or (isinstance(df, pd.DataFrame) and len(df) < 10):
                        continue

                    if isinstance(df.columns, pd.MultiIndex):
                        df.columns = df.columns.droplevel(1)

                    if 'Close' not in df.columns:
                        continue

                    df.index = pd.to_datetime(df.index)

                    # Keep the best dataset length and prefer >=45 points for charting.
                    if best_df is None or len(df) > len(best_df):
                        best_df = df
                        best_symbol = symbol

                    if len(df) >= 45:
                        return (symbol, df) if return_symbol else df

            if best_df is not None:
                return (best_symbol, best_df) if return_symbol else best_df

            if attempt < max_retries - 1:
                time.sleep(1 + attempt)
                continue

            raise HTTPException(status_code=404, detail=f'No data available for {ticker}.')
        except HTTPException:
            raise
        except Exception as e:
            print(f"Attempt {attempt + 1}/{max_retries} - Error loading {ticker}: {e}")
            if attempt < max_retries - 1:
                time.sleep(1 + attempt)
            else:
                raise HTTPException(status_code=503, detail=f'Failed to fetch data for {ticker}')


def _company_info(symbol: str) -> dict:
    try:
        obj = yf.Ticker(symbol)
        info = obj.get_info() or {}
    except Exception:
        info = {}

    return {
        'companyName': info.get('longName') or info.get('shortName') or symbol,
        'sector': info.get('sector') or 'Unknown',
        'industry': info.get('industry') or 'Unknown',
        'exchange': info.get('exchange') or 'Unknown',
        'currency': info.get('currency') or 'USD',
        'overview': info.get('longBusinessSummary') or f'{symbol} is listed on Yahoo Finance. Detailed company profile is currently unavailable.',
    }


def _ai_recommendation(closes: pd.Series) -> tuple[str, float, float, List[str]]:
    last_close = float(closes.iloc[-1])
    sma20 = float(closes.rolling(20).mean().iloc[-1])
    sma50 = float(closes.rolling(50).mean().iloc[-1]) if len(closes) >= 50 else sma20

    delta = closes.diff()
    gain = (delta.where(delta > 0, 0)).rolling(window=14).mean()
    loss = (-delta.where(delta < 0, 0)).rolling(window=14).mean().replace(0, 1e-6)
    rsi = float((100 - (100 / (1 + (gain / loss)))).iloc[-1])

    score = 0.0
    signals: List[str] = []

    if last_close > sma20:
        score += 0.35
        signals.append('Price above 20-day trend line')
    else:
        signals.append('Price below 20-day trend line')

    if last_close > sma50:
        score += 0.30
        signals.append('Price above 50-day trend line')
    else:
        signals.append('Price below 50-day trend line')

    if rsi < 35:
        score += 0.25
        signals.append('RSI indicates oversold recovery zone')
    elif rsi <= 65:
        score += 0.18
        signals.append('RSI is in balanced momentum zone')
    else:
        score -= 0.1
        signals.append('RSI indicates overbought pressure')

    recent_ret = float((closes.iloc[-1] / closes.iloc[max(0, len(closes) - 6)] - 1) * 100)
    if recent_ret > 1.5:
        score += 0.1
        signals.append('Short-term momentum is positive')
    elif recent_ret < -1.5:
        score -= 0.1
        signals.append('Short-term momentum is negative')

    normalized = max(0.0, min(1.0, score))
    confidence = round(45 + normalized * 50, 1)

    if normalized >= 0.68:
        rec = 'BUY'
    elif normalized >= 0.45:
        rec = 'HOLD'
    else:
        rec = 'AVOID'

    return rec, round(normalized * 100, 2), confidence, signals


def format_price_history(df: pd.DataFrame, limit: int = 45) -> List[PricePoint]:
    rows = []
    for idx, row in df.tail(limit).iterrows():
        close_val = row['Close']
        close_float = float(close_val.item() if hasattr(close_val, 'item') else close_val)
        rows.append(PricePoint(date=idx.strftime('%Y-%m-%d'), close=close_float))
    return rows


def _extract_percent_value(text: str, pattern: str) -> float:
    match = re.search(pattern, text)
    if not match:
        raise ValueError(f'Pattern not found: {pattern}')
    return float(match.group(1))


def load_notebook_metrics() -> NotebookMetricsResponse:
    if not NOTEBOOK_PATH.exists():
        return DEFAULT_NOTEBOOK_METRICS

    with NOTEBOOK_PATH.open('r', encoding='utf-8') as f:
        notebook = json.load(f)

    text_parts: List[str] = []
    for cell in notebook.get('cells', []):
        for output in cell.get('outputs', []):
            if output.get('output_type') == 'stream' and output.get('name') == 'stdout':
                stream_text = output.get('text', [])
                if isinstance(stream_text, list):
                    text_parts.extend(stream_text)
                elif isinstance(stream_text, str):
                    text_parts.append(stream_text)

    joined = '\n'.join(text_parts)

    rf_acc = _extract_percent_value(joined, r'Random Forest\\s+([0-9]+\\.[0-9]+)%')
    xgb_acc = _extract_percent_value(joined, r'XGBoost\\s+([0-9]+\\.[0-9]+)%')
    lstm_acc = _extract_percent_value(joined, r'LSTM\\s+([0-9]+\\.[0-9]+)%')
    ens_acc = _extract_percent_value(joined, r'Ensemble\\s+([0-9]+\\.[0-9]+)%')

    two_val_acc = _extract_percent_value(joined, r'Validation policy accuracy\\s+:\\s+([0-9]+\\.[0-9]+)%')
    two_test_acc = _extract_percent_value(joined, r'Test policy accuracy\\s+:\\s+([0-9]+\\.[0-9]+)%')
    two_test_cov = _extract_percent_value(joined, r'Test policy coverage\\s+:\\s+([0-9]+\\.[0-9]+)%')

    precision_val_acc = _extract_percent_value(joined, r'Validation accuracy\\s+:\\s+([0-9]+\\.[0-9]+)%')
    precision_test_acc = _extract_percent_value(joined, r'Test accuracy\\s+:\\s+([0-9]+\\.[0-9]+)%')
    precision_test_cov = _extract_percent_value(joined, r'Test coverage\\s+:\\s+([0-9]+\\.[0-9]+)%')

    return NotebookMetricsResponse(
        randomForestAccuracy=rf_acc,
        xgboostAccuracy=xgb_acc,
        lstmAccuracy=lstm_acc,
        ensembleAccuracy=ens_acc,
        twoStageValidationAccuracy=two_val_acc,
        twoStageTestAccuracy=two_test_acc,
        twoStageTestCoverage=two_test_cov,
        precisionFirstValidationAccuracy=precision_val_acc,
        precisionFirstTestAccuracy=precision_test_acc,
        precisionFirstTestCoverage=precision_test_cov,
    )


@app.get('/api/summary', response_model=SummaryResponse)
async def get_summary(ticker: str = Query(..., min_length=1, max_length=10)):
    try:
        resolved_ticker, df = load_ticker_data(ticker, return_symbol=True)
        closes = df['Close'].dropna()
        if len(closes) < 10:
            raise HTTPException(status_code=400, detail='Not enough data for summary.')

        last_close = float(closes.iloc[-1].item() if hasattr(closes.iloc[-1], 'item') else closes.iloc[-1])
        previous_close = float(closes.iloc[-2].item() if hasattr(closes.iloc[-2], 'item') else closes.iloc[-2])
        change_percent = round((last_close - previous_close) / previous_close * 100, 2)

        sma10_val = closes.rolling(10).mean().iloc[-1]
        sma10 = float(sma10_val.item() if hasattr(sma10_val, 'item') else sma10_val)
        sma50_val = closes.rolling(50).mean().iloc[-1] if len(closes) >= 50 else sma10
        sma50 = float(sma50_val.item() if hasattr(sma50_val, 'item') else sma50_val)

        if last_close > sma10 and last_close > sma50:
            signal = 'Strong Buy'
        elif last_close > sma10:
            signal = 'Buy'
        elif last_close < sma10 and last_close < sma50:
            signal = 'Sell'
        else:
            signal = 'Hold'

        return SummaryResponse(
            ticker=resolved_ticker,
            lastClose=last_close,
            changePercent=change_percent,
            signal=signal,
            priceHistory=format_price_history(df, limit=45),
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'Error: {str(e)}')


@app.get('/api/prediction', response_model=PredictionResponse)
async def get_prediction(ticker: str = Query(..., min_length=1, max_length=10)):
    try:
        df = load_ticker_data(ticker)
        closes = df['Close'].dropna()
        if len(closes) < 20:
            raise HTTPException(status_code=400, detail='Not enough data for prediction.')

        daily_returns = closes.pct_change().dropna()
        latest_return_val = daily_returns.iloc[-1]
        latest_return = float(latest_return_val.item() if hasattr(latest_return_val, 'item') else latest_return_val)
        direction = 'Up' if latest_return >= 0 else 'Down'

        volatility = float(daily_returns.std())
        momentum = float(abs(latest_return) / max(volatility, 0.001))

        delta = closes.diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=14).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=14).mean()
        rs = gain / loss.replace(0, 0.001)
        rsi = 100 - (100 / (1 + rs))

        sma20 = closes.rolling(20).mean()
        last_close = float(closes.iloc[-1].item() if hasattr(closes.iloc[-1], 'item') else closes.iloc[-1])
        last_sma20 = float(sma20.iloc[-1].item() if hasattr(sma20.iloc[-1], 'item') else sma20.iloc[-1])
        trend_strength = abs((last_close - last_sma20) / max(last_sma20, 0.001))

        momentum_score = min(momentum * 50, 40)
        last_rsi = float(rsi.iloc[-1].item() if hasattr(rsi.iloc[-1], 'item') else rsi.iloc[-1])
        rsi_score = abs(last_rsi - 50) / 5 if not pd.isna(last_rsi) else 5
        trend_score = min(trend_strength * 100, 20)

        confidence = float(min(max(momentum_score + rsi_score + trend_score + 30, 40), 95))

        model_label = 'Trend Heuristic'
        target_date = next_business_date(datetime.utcnow().date()).isoformat()

        shifted_signals = np.where(daily_returns.shift(1).fillna(0) >= 0, 1, -1)[1:]
        actuals = np.where(daily_returns[1:] >= 0, 1, -1)
        if len(actuals) == 0:
            precision = 50.0
            recall = 50.0
        else:
            hits = int(np.sum(shifted_signals == actuals))
            precision = round(100.0 * hits / len(actuals), 2)
            recall = precision

        strategy_returns = np.where(shifted_signals >= 0, daily_returns[1:], -daily_returns[1:])
        backtest_roi = round(float(np.sum(strategy_returns)) * 100, 2)

        return PredictionResponse(
            direction=direction,
            confidence=round(confidence, 1),
            model=model_label,
            targetDate=target_date,
            precision=precision,
            recall=recall,
            backtestRoi=backtest_roi,
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'Error: {str(e)}')


@app.get('/api/analytics', response_model=AnalyticsResponse)
async def get_analytics(ticker: str = Query(..., min_length=1, max_length=10)):
    try:
        resolved_ticker, df = load_ticker_data(ticker, days=520, return_symbol=True)
        closes = df['Close'].dropna()
        if len(closes) < 20:
            raise HTTPException(status_code=400, detail='Not enough data for analytics.')

        sma10_val = closes.rolling(10).mean().iloc[-1]
        sma10 = float(sma10_val.item() if hasattr(sma10_val, 'item') else sma10_val)
        sma50_val = closes.rolling(50).mean().iloc[-1] if len(closes) >= 50 else sma10
        sma50 = float(sma50_val.item() if hasattr(sma50_val, 'item') else sma50_val)
        last_close = float(closes.iloc[-1].item() if hasattr(closes.iloc[-1], 'item') else closes.iloc[-1])

        if last_close > sma10 and last_close > sma50:
            signal = 'Strong Buy'
        elif last_close > sma10:
            signal = 'Buy'
        elif last_close < sma10 and last_close < sma50:
            signal = 'Sell'
        else:
            signal = 'Hold'

        daily_returns = closes.pct_change().dropna()
        shifted_signals = np.where(daily_returns.shift(1).fillna(0) >= 0, 1, -1)[1:]
        actuals = np.where(daily_returns[1:] >= 0, 1, -1)

        if len(actuals) > 0:
            hits = int(np.sum(shifted_signals == actuals))
            accuracy = round(100.0 * hits / len(actuals), 2)
        else:
            accuracy = 50.0

        trades = int(np.sum(np.abs(np.diff(shifted_signals))) / 2) + 1 if len(shifted_signals) > 1 else 1

        strategy_returns = np.where(shifted_signals >= 0, daily_returns[1:], -daily_returns[1:])
        roi = round(float(np.sum(strategy_returns)) * 100, 2)

        return AnalyticsResponse(
            ticker=resolved_ticker,
            accuracy=accuracy,
            trades=trades,
            roi=roi,
            signal=signal,
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'Error: {str(e)}')


@app.get('/api/analytics/all')
async def get_analytics_all(tickers: str = Query('AAPL,MSFT,GOOGL,AMZN,NVDA,TSLA,META,NFLX,JPM,V,WMT,JNJ,PG,KO,BA,GE')):
    try:
        ticker_list = [t.strip() for t in tickers.split(',')]
        results = []

        for ticker in ticker_list:
            try:
                analytics = await get_analytics(ticker)
                results.append(analytics)
            except Exception as e:
                print(f"Error fetching analytics for {ticker}: {e}")
                continue

        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'Error: {str(e)}')


@app.get('/api/notebook-metrics', response_model=NotebookMetricsResponse)
async def get_notebook_metrics():
    try:
        return load_notebook_metrics()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'Failed to load notebook metrics: {str(e)}')


@app.get('/api/ai-analysis', response_model=AIAnalysisResponse)
async def get_ai_analysis(ticker: str = Query(..., min_length=1, max_length=20)):
    try:
        resolved_ticker, df = load_ticker_data(ticker, days=760, return_symbol=True)
        closes = df['Close'].dropna()
        if len(closes) < 30:
            raise HTTPException(status_code=400, detail='Not enough data for AI analysis.')

        info = _company_info(resolved_ticker)
        recommendation, score, confidence, signals = _ai_recommendation(closes)

        return AIAnalysisResponse(
            ticker=ticker.upper(),
            resolvedTicker=resolved_ticker,
            companyName=info['companyName'],
            sector=info['sector'],
            industry=info['industry'],
            exchange=info['exchange'],
            currency=info['currency'],
            overview=info['overview'],
            recommendation=recommendation,
            recommendationScore=score,
            confidence=confidence,
            keySignals=signals,
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'Failed to generate AI analysis: {str(e)}')


@app.websocket("/ws/prices")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        tickers = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'TSLA', 'META', 'NFLX', 'JPM', 'V', 'WMT', 'JNJ', 'PG', 'KO', 'BA', 'GE']

        while True:
            for ticker in tickers:
                try:
                    summary = await get_summary(ticker)
                    await manager.broadcast({
                        "ticker": ticker,
                        "price": summary.lastClose,
                        "changePercent": summary.changePercent,
                        "signal": summary.signal,
                        "timestamp": datetime.utcnow().isoformat()
                    })
                except Exception as e:
                    print(f"Error fetching {ticker}: {e}")
                    continue

            await asyncio.sleep(5)
    except WebSocketDisconnect:
        manager.disconnect(websocket)


if __name__ == '__main__':
    import uvicorn
    uvicorn.run(app, host='127.0.0.1', port=8001)
