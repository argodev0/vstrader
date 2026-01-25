import { useEffect, useState } from 'react';
import {
  getAccountBalance,
  getTopMarketData,
  getOpenOrders,
  buyLimit,
  sellLimit,
  cancelOrder,
  type AccountBalance,
  type MarketData,
  type OrderData,
} from '@/lib/exchanges/binance-utils';

interface ComponentState {
  loading: boolean;
  error: string | null;
}

export function BinanceIntegrationExample() {
  // Balance state
  const [balances, setBalances] = useState<AccountBalance[]>([]);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [balanceError, setBalanceError] = useState<string | null>(null);

  // Market data state
  const [topMarkets, setTopMarkets] = useState<MarketData[]>([]);
  const [marketsLoading, setMarketsLoading] = useState(false);
  const [marketsError, setMarketsError] = useState<string | null>(null);

  // Orders state
  const [openOrders, setOpenOrders] = useState<OrderData[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  // Fetch balance on mount
  useEffect(() => {
    fetchBalance();
    // Refresh balance every 30 seconds
    const interval = setInterval(fetchBalance, 30000);
    return () => clearInterval(interval);
  }, []);

  // Fetch market data on mount
  useEffect(() => {
    fetchTopMarkets();
    // Refresh market data every 5 seconds
    const interval = setInterval(fetchTopMarkets, 5000);
    return () => clearInterval(interval);
  }, []);

  // Fetch orders on mount
  useEffect(() => {
    fetchOpenOrders();
    // Refresh orders every 10 seconds
    const interval = setInterval(fetchOpenOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  // API Functions
  const fetchBalance = async () => {
    setBalanceLoading(true);
    setBalanceError(null);
    try {
      const account = await getAccountBalance();
      setBalances(account.balances);
    } catch (err) {
      setBalanceError(err instanceof Error ? err.message : 'Failed to fetch balance');
    } finally {
      setBalanceLoading(false);
    }
  };

  const fetchTopMarkets = async () => {
    setMarketsLoading(true);
    setMarketsError(null);
    try {
      const markets = await getTopMarketData(10);
      setTopMarkets(markets);
    } catch (err) {
      setMarketsError(err instanceof Error ? err.message : 'Failed to fetch markets');
    } finally {
      setMarketsLoading(false);
    }
  };

  const fetchOpenOrders = async () => {
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const orders = await getOpenOrders();
      setOpenOrders(orders);
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Failed to fetch orders');
    } finally {
      setOrdersLoading(false);
    }
  };

  // Trade Functions
  const handleBuyOrder = async (symbol: string, quantity: number, price: number) => {
    try {
      await buyLimit(symbol, quantity, price);
      await fetchOpenOrders();
      alert(`Buy order created for ${quantity} ${symbol} at ${price}`);
    } catch (err) {
      alert(`Error: ${err instanceof Error ? err.message : 'Failed to create order'}`);
    }
  };

  const handleSellOrder = async (symbol: string, quantity: number, price: number) => {
    try {
      await sellLimit(symbol, quantity, price);
      await fetchOpenOrders();
      alert(`Sell order created for ${quantity} ${symbol} at ${price}`);
    } catch (err) {
      alert(`Error: ${err instanceof Error ? err.message : 'Failed to create order'}`);
    }
  };

  const handleCancelOrder = async (symbol: string, orderId: string) => {
    try {
      await cancelOrder(symbol, orderId);
      await fetchOpenOrders();
      alert('Order cancelled successfully');
    } catch (err) {
      alert(`Error: ${err instanceof Error ? err.message : 'Failed to cancel order'}`);
    }
  };

  return (
    <div className="space-y-8 p-6">
      <h1 className="text-3xl font-bold">Binance Integration Dashboard</h1>

      {/* Balance Section */}
      <section className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">Account Balance</h2>
          <button
            onClick={fetchBalance}
            disabled={balanceLoading}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            {balanceLoading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        {balanceError && <div className="text-red-500 p-4 bg-red-50 rounded">{balanceError}</div>}

        {balanceLoading ? (
          <div>Loading balance...</div>
        ) : (
          <table className="w-full border-collapse border border-gray-300">
            <thead className="bg-gray-100">
              <tr>
                <th className="border border-gray-300 p-3 text-left">Asset</th>
                <th className="border border-gray-300 p-3 text-right">Free</th>
                <th className="border border-gray-300 p-3 text-right">Locked</th>
                <th className="border border-gray-300 p-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {balances.map((balance) => (
                <tr key={balance.asset} className="hover:bg-gray-50">
                  <td className="border border-gray-300 p-3 font-semibold">{balance.asset}</td>
                  <td className="border border-gray-300 p-3 text-right">{balance.free.toFixed(8)}</td>
                  <td className="border border-gray-300 p-3 text-right">{balance.locked.toFixed(8)}</td>
                  <td className="border border-gray-300 p-3 text-right font-semibold">
                    {balance.total.toFixed(8)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Market Data Section */}
      <section className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">Top Markets (by Volume)</h2>
          <button
            onClick={fetchTopMarkets}
            disabled={marketsLoading}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            {marketsLoading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        {marketsError && <div className="text-red-500 p-4 bg-red-50 rounded">{marketsError}</div>}

        {marketsLoading ? (
          <div>Loading markets...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {topMarkets.map((market) => {
              const changeColor = market.priceChangePercent >= 0 ? 'text-green-600' : 'text-red-600';
              const changeSymbol = market.priceChangePercent >= 0 ? '▲' : '▼';

              return (
                <div key={market.symbol} className="border border-gray-300 rounded p-4 hover:shadow-lg">
                  <h3 className="font-semibold text-lg">{market.symbol}</h3>
                  <div className="space-y-2 mt-2">
                    <div>
                      <span className="text-gray-600">Price:</span>
                      <span className="ml-2 font-semibold">${market.lastPrice.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">24h Change:</span>
                      <span className={`ml-2 font-semibold ${changeColor}`}>
                        {changeSymbol} {market.priceChangePercent.toFixed(2)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">High:</span>
                      <span className="ml-2">${market.highPrice.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Low:</span>
                      <span className="ml-2">${market.lowPrice.toFixed(2)}</span>
                    </div>
                    <div className="pt-2 space-x-2 flex">
                      <button
                        onClick={() => handleBuyOrder(market.symbol, 0.001, market.lastPrice * 0.98)}
                        className="px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600"
                      >
                        Buy
                      </button>
                      <button
                        onClick={() => handleSellOrder(market.symbol, 0.001, market.lastPrice * 1.02)}
                        className="px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600"
                      >
                        Sell
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Open Orders Section */}
      <section className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">Open Orders ({openOrders.length})</h2>
          <button
            onClick={fetchOpenOrders}
            disabled={ordersLoading}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            {ordersLoading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        {ordersError && <div className="text-red-500 p-4 bg-red-50 rounded">{ordersError}</div>}

        {ordersLoading ? (
          <div>Loading orders...</div>
        ) : openOrders.length === 0 ? (
          <div className="text-gray-500 p-4 bg-gray-50 rounded">No open orders</div>
        ) : (
          <table className="w-full border-collapse border border-gray-300">
            <thead className="bg-gray-100">
              <tr>
                <th className="border border-gray-300 p-3 text-left">Symbol</th>
                <th className="border border-gray-300 p-3 text-left">Side</th>
                <th className="border border-gray-300 p-3 text-right">Price</th>
                <th className="border border-gray-300 p-3 text-right">Qty</th>
                <th className="border border-gray-300 p-3 text-left">Status</th>
                <th className="border border-gray-300 p-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {openOrders.map((order) => {
                const sideColor = order.side === 'BUY' ? 'text-green-600' : 'text-red-600';
                return (
                  <tr key={order.orderId} className="hover:bg-gray-50">
                    <td className="border border-gray-300 p-3 font-semibold">{order.symbol}</td>
                    <td className={`border border-gray-300 p-3 font-semibold ${sideColor}`}>
                      {order.side}
                    </td>
                    <td className="border border-gray-300 p-3 text-right">${order.price.toFixed(2)}</td>
                    <td className="border border-gray-300 p-3 text-right">{order.origQty.toFixed(8)}</td>
                    <td className="border border-gray-300 p-3">{order.status}</td>
                    <td className="border border-gray-300 p-3 text-center">
                      <button
                        onClick={() => handleCancelOrder(order.symbol, order.orderId.toString())}
                        className="px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600"
                      >
                        Cancel
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
