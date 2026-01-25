'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { TradingChart } from '@/components/charts/TradingChart';

interface FuturesPair {
  symbol: string;
  pair: string;
  baseAsset: string;
  quoteAsset: string;
  contractType: string;
  pricePrecision: number;
  quantityPrecision: number;
  volume: number;
  quoteVolume: number;
  priceChangePercent: number;
  lastPrice: number;
}

interface HistoricalData {
  symbol: string;
  count: number;
  startTime: number | null;
  endTime: number | null;
}

interface Balance {
  asset: string;
  walletBalance: number;
  unrealizedProfit: number;
  marginBalance: number;
  availableBalance: number;
}

interface Position {
  symbol: string;
  positionAmt: number;
  entryPrice: number;
  markPrice: number;
  unrealizedProfit: number;
  leverage: number;
  side: string;
}

export default function FuturesPage() {
  const [pairs, setPairs] = useState<FuturesPair[]>([]);
  const [balance, setBalance] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<string>('');
  const [downloadedData, setDownloadedData] = useState<Map<string, any>>(new Map());
  const [selectedPair, setSelectedPair] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    fetchPairs();
    fetchBalance();
  }, []);

  const fetchPairs = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch('/api/market/futures-pairs');
      const data = await response.json();

      if (data.success) {
        setPairs(data.pairs);
        if (data.pairs.length > 0 && !selectedPair) {
          setSelectedPair(data.pairs[0].symbol);
        }
      } else {
        setError('Failed to load futures pairs');
      }
    } catch (err) {
      console.error('Error fetching pairs:', err);
      setError('Error fetching futures pairs');
    } finally {
      setLoading(false);
    }
  };

  const fetchBalance = async () => {
    try {
      const response = await fetch('/api/account/balance?type=futures');
      const data = await response.json();

      if (data.success) {
        setBalance(data);
      }
    } catch (err) {
      console.error('Error fetching balance:', err);
    }
  };

  const downloadHistoricalData = async (symbol: string, months: number = 6) => {
    try {
      setDownloadProgress(`Downloading ${months} months of data for ${symbol}...`);
      const response = await fetch(
        `/api/market/futures-history?symbol=${symbol}&months=${months}`
      );
      const data = await response.json();

      if (data.success) {
        setDownloadedData((prev) => new Map(prev).set(symbol, data));
        setDownloadProgress(`✓ Downloaded ${data.count} candles for ${symbol}`);
        return data;
      } else {
        setDownloadProgress(`✗ Failed to download ${symbol}: ${data.error}`);
      }
    } catch (err) {
      console.error('Error downloading data:', err);
      setDownloadProgress(`✗ Error downloading ${symbol}`);
    }
  };

  const downloadAllPairs = async () => {
    setDownloading(true);
    setDownloadProgress('Starting bulk download...');
    
    // Download top 20 pairs to avoid rate limits
    const topPairs = pairs.slice(0, 20);
    
    for (let i = 0; i < topPairs.length; i++) {
      const pair = topPairs[i];
      await downloadHistoricalData(pair.symbol, 6);
      setDownloadProgress(`Progress: ${i + 1}/${topPairs.length} pairs downloaded`);
      
      // Delay between downloads to respect rate limits
      if (i < topPairs.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    setDownloadProgress(`✓ Completed! Downloaded data for ${topPairs.length} pairs`);
    setDownloading(false);
  };

  const filteredPairs = pairs.filter((pair) =>
    pair.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
    pair.baseAsset.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatNumber = (num: number, decimals: number = 2) => {
    return num.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Binance Futures</h1>
          <p className="text-muted-foreground mt-1">
            {pairs.length} perpetual futures pairs • Sorted by 24h volume
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchBalance}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-medium transition-colors"
          >
            Refresh Balance
          </button>
          <button
            onClick={downloadAllPairs}
            disabled={downloading}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 rounded-lg text-white font-medium transition-colors"
          >
            {downloading ? 'Downloading...' : 'Download Top 20 Pairs'}
          </button>
        </div>
      </div>

      {/* Balance Card */}
      {balance && (
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Futures Account Balance</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Total Balance</p>
              <p className="text-2xl font-bold">
                ${formatNumber(balance.totalWalletBalance || 0)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Available</p>
              <p className="text-2xl font-bold">
                ${formatNumber(balance.totalAvailableBalance || 0)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Unrealized P&L</p>
              <p
                className={`text-2xl font-bold ${
                  (balance.totalUnrealizedProfit || 0) >= 0
                    ? 'text-green-500'
                    : 'text-red-500'
                }`}
              >
                ${formatNumber(balance.totalUnrealizedProfit || 0)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Margin Balance</p>
              <p className="text-2xl font-bold">
                ${formatNumber(balance.totalMarginBalance || 0)}
              </p>
            </div>
          </div>

          {/* Positions */}
          {balance.positions && balance.positions.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold mb-3">Open Positions</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left py-2">Symbol</th>
                      <th className="text-right py-2">Side</th>
                      <th className="text-right py-2">Size</th>
                      <th className="text-right py-2">Entry Price</th>
                      <th className="text-right py-2">Mark Price</th>
                      <th className="text-right py-2">P&L</th>
                      <th className="text-right py-2">Leverage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balance.positions.map((pos: Position) => (
                      <tr key={pos.symbol} className="border-b border-gray-800">
                        <td className="py-2">{pos.symbol}</td>
                        <td className={`text-right ${pos.side === 'LONG' ? 'text-green-500' : 'text-red-500'}`}>
                          {pos.side}
                        </td>
                        <td className="text-right">{formatNumber(Math.abs(pos.positionAmt), 3)}</td>
                        <td className="text-right">${formatNumber(pos.entryPrice)}</td>
                        <td className="text-right">${formatNumber(pos.markPrice)}</td>
                        <td className={`text-right ${pos.unrealizedProfit >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                          ${formatNumber(pos.unrealizedProfit)}
                        </td>
                        <td className="text-right">{pos.leverage}x</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Download Progress */}
      {downloadProgress && (
        <Card className="p-4">
          <p className="text-sm font-mono">{downloadProgress}</p>
        </Card>
      )}

      {/* Chart and Pairs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <Card className="lg:col-span-2 p-4">
          <div className="mb-4">
            <h2 className="text-xl font-semibold">{selectedPair}</h2>
            {downloadedData.has(selectedPair) && (
              <p className="text-sm text-muted-foreground">
                {downloadedData.get(selectedPair).count} candles loaded ({' '}
                {formatDate(downloadedData.get(selectedPair).startTime)} to{' '}
                {formatDate(downloadedData.get(selectedPair).endTime)})
              </p>
            )}
          </div>
          <div className="h-[500px]">
            {selectedPair && (
              <TradingChart
                symbol={selectedPair}
                timeframe="5m"
                klines={downloadedData.get(selectedPair)?.data}
              />
            )}
          </div>
          <div className="mt-4">
            <button
              onClick={() => downloadHistoricalData(selectedPair, 6)}
              disabled={downloading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 rounded-lg text-white text-sm font-medium transition-colors"
            >
              Download 6 Months Data
            </button>
          </div>
        </Card>

        {/* Pairs List */}
        <Card className="p-4">
          <div className="mb-4">
            <input
              type="text"
              placeholder="Search pairs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="space-y-1 max-h-[550px] overflow-y-auto">
            {loading ? (
              <p className="text-center py-4 text-muted-foreground">Loading pairs...</p>
            ) : error ? (
              <p className="text-center py-4 text-red-500">{error}</p>
            ) : (
              filteredPairs.map((pair) => (
                <button
                  key={pair.symbol}
                  onClick={() => setSelectedPair(pair.symbol)}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                    selectedPair === pair.symbol
                      ? 'bg-blue-600 text-white'
                      : 'hover:bg-gray-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{pair.symbol}</span>
                        {downloadedData.has(pair.symbol) && (
                          <span className="text-xs text-green-400">✓</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {pair.baseAsset}/{pair.quoteAsset}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">24h Vol</div>
                      <div className="text-sm font-medium">
                        ${(pair.quoteVolume / 1000000).toFixed(1)}M
                      </div>
                      <div className={`text-xs ${pair.priceChangePercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {pair.priceChangePercent >= 0 ? '+' : ''}{pair.priceChangePercent.toFixed(2)}%
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Downloaded Data Summary */}
      {downloadedData.size > 0 && (
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">
            Downloaded Data ({downloadedData.size} pairs)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from(downloadedData.entries()).map(([symbol, data]) => (
              <div
                key={symbol}
                className="p-4 bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-700 transition-colors"
                onClick={() => setSelectedPair(symbol)}
              >
                <p className="font-medium">{symbol}</p>
                <p className="text-sm text-muted-foreground">
                  {data.count.toLocaleString()} candles
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatDate(data.startTime)} to {formatDate(data.endTime)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
