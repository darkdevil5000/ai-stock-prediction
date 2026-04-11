import { useEffect, useState } from 'react';

export interface PriceUpdate {
  ticker: string;
  price: number;
  changePercent: number;
  signal: string;
  timestamp: string;
}

export const useRealtimePrices = (tickers: string[]) => {
  const [prices, setPrices] = useState<Map<string, PriceUpdate>>(new Map());
  const [isConnected, setIsConnected] = useState(false);

  const resolveBackendUrl = () => {
    const envUrl = (import.meta.env.VITE_BACKEND_URL || '').trim();
    const prodUrl = 'https://backend-seven-umber-77.vercel.app';
    const host = window.location.hostname;
    const isLocalHost = host === 'localhost' || host === '127.0.0.1';

    if (!isLocalHost) {
      if (!envUrl || envUrl.includes('localhost') || envUrl.includes('127.0.0.1')) {
        return prodUrl;
      }
      return envUrl;
    }

    return envUrl || 'http://localhost:8001';
  };

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const backendUrl = resolveBackendUrl();
    const wsUrl = `${protocol}//${backendUrl.replace('http://', '').replace('https://', '')}/ws/prices`;

    console.log(`Connecting to WebSocket: ${wsUrl}`);
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      setIsConnected(true);
      console.log('✅ WebSocket connected');
    };

    ws.onmessage = (event) => {
      try {
        const update: PriceUpdate = JSON.parse(event.data);
        if (tickers.includes(update.ticker)) {
          setPrices((prev) => {
            const newMap = new Map(prev);
            newMap.set(update.ticker, update);
            return newMap;
          });
        }
      } catch (error) {
        console.error('Failed to parse price update:', error);
      }
    };

    ws.onerror = (error) => {
      setIsConnected(false);
      console.error('WebSocket error:', error);
    };

    ws.onclose = () => {
      setIsConnected(false);
      console.log('WebSocket disconnected');
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, []);

  return { prices, isConnected };
};
