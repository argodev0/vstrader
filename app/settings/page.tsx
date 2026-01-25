'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui';
import { Key, Save, AlertCircle, CheckCircle, Shield, Wallet } from 'lucide-react';

interface ExchangeConfig {
  name: string;
  apiKey: string;
  apiSecret: string;
  isConnected: boolean;
  type: string;
}

export default function SettingsPage() {
  const [mounted, setMounted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  
  const [binanceConfig, setBinanceConfig] = useState({
    apiKey: '',
    apiSecret: '',
  });
  
  const [hyperliquidConfig, setHyperliquidConfig] = useState({
    walletAddress: '',
    privateKey: '',
  });

  const [riskSettings, setRiskSettings] = useState({
    maxPositionSize: 10000,
    dailyLossLimit: 2500,
    maxConcurrentBots: 8,
  });

  useEffect(() => {
    setMounted(true);
    // Load saved settings from localStorage
    const savedBinance = localStorage.getItem('binance_config');
    const savedHyperliquid = localStorage.getItem('hyperliquid_config');
    const savedRisk = localStorage.getItem('risk_settings');
    
    if (savedBinance) {
      try {
        const parsed = JSON.parse(savedBinance);
        setBinanceConfig(parsed);
      } catch (e) {}
    }
    if (savedHyperliquid) {
      try {
        const parsed = JSON.parse(savedHyperliquid);
        setHyperliquidConfig(parsed);
      } catch (e) {}
    }
    if (savedRisk) {
      try {
        const parsed = JSON.parse(savedRisk);
        setRiskSettings(parsed);
      } catch (e) {}
    }
  }, []);

  const saveConfiguration = () => {
    setSaving(true);
    setMessage(null);
    
    try {
      // Save to localStorage (in production, this would go to a secure backend)
      localStorage.setItem('binance_config', JSON.stringify(binanceConfig));
      localStorage.setItem('hyperliquid_config', JSON.stringify(hyperliquidConfig));
      localStorage.setItem('risk_settings', JSON.stringify(riskSettings));
      
      setMessage({ type: 'success', text: 'Configuration saved successfully!' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save configuration' });
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const accounts = [
    { 
      name: 'Binance', 
      balance: binanceConfig.apiKey ? 'Connected' : 'Not configured', 
      status: binanceConfig.apiKey ? 'Healthy' : 'Setup Required',
      type: 'API v3',
      connected: !!binanceConfig.apiKey,
    },
    { 
      name: 'Hyperliquid', 
      balance: hyperliquidConfig.walletAddress ? 'Connected' : 'Not configured', 
      status: hyperliquidConfig.walletAddress ? 'Healthy' : 'Setup Required',
      type: 'EVM Wallet',
      connected: !!hyperliquidConfig.walletAddress,
    },
    { 
      name: 'Paper Trading', 
      balance: '$10,000', 
      status: 'Simulation',
      type: 'Local',
      connected: true,
    },
  ];

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-6 duration-700">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-black">Account Settings</h2>
        <button 
          onClick={() => window.open('https://docs.binance.com/api-guide', '_blank')}
          className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
        >
          <Shield size={14} />
          Security Guide
        </button>
      </div>

      {/* Status Message */}
      {message && (
        <div className={`flex items-center gap-2 p-4 rounded-xl ${
          message.type === 'success' 
            ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
            : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
        }`}>
          {message.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span className="text-sm font-medium">{message.text}</span>
        </div>
      )}

      {/* Account Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {accounts.map((acc, i) => (
          <Card key={i} title={acc.name}>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Wallet size={20} className="text-slate-500" />
                <div className="text-lg font-bold font-mono tracking-tight">{acc.balance}</div>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-slate-800/50">
                <span className="text-[10px] text-slate-500 uppercase font-bold">{acc.type}</span>
                <div className="flex items-center space-x-1.5">
                  <div className={`w-2 h-2 rounded-full ${
                    acc.connected 
                      ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' 
                      : 'bg-amber-500'
                  }`}></div>
                  <span className={`text-xs font-medium ${
                    acc.connected ? 'text-emerald-400' : 'text-amber-400'
                  }`}>{acc.status}</span>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* API Configuration Section */}
      <Card title="Binance API Configuration">
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm flex items-start gap-3">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div>
              <strong>Security Notice:</strong> API keys are stored locally in your browser. 
              For production use, consider using a secure backend service.
              Never share your API secret or enable withdrawals on trading keys.
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-2">
                <Key size={12} className="inline mr-1" /> Binance API Key
              </label>
              <input
                type="password"
                value={binanceConfig.apiKey}
                onChange={(e) => setBinanceConfig({ ...binanceConfig, apiKey: e.target.value })}
                placeholder="Enter your API key..."
                className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-2">
                <Key size={12} className="inline mr-1" /> Binance API Secret
              </label>
              <input
                type="password"
                value={binanceConfig.apiSecret}
                onChange={(e) => setBinanceConfig({ ...binanceConfig, apiSecret: e.target.value })}
                placeholder="Enter your API secret..."
                className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-mono"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Hyperliquid Configuration */}
      <Card title="Hyperliquid Configuration">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-2">Wallet Address</label>
              <input
                type="text"
                value={hyperliquidConfig.walletAddress}
                onChange={(e) => setHyperliquidConfig({ ...hyperliquidConfig, walletAddress: e.target.value })}
                placeholder="0x..."
                className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-2">Private Key (optional)</label>
              <input
                type="password"
                value={hyperliquidConfig.privateKey}
                onChange={(e) => setHyperliquidConfig({ ...hyperliquidConfig, privateKey: e.target.value })}
                placeholder="For automated trading only..."
                className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-mono"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Risk Settings */}
      <Card title="Risk Management">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase mb-2">Max Position Size</div>
            <div className="flex items-center gap-2">
              <span className="text-slate-500">$</span>
              <input
                type="number"
                value={riskSettings.maxPositionSize}
                onChange={(e) => setRiskSettings({ ...riskSettings, maxPositionSize: parseInt(e.target.value) || 0 })}
                className="bg-transparent text-lg font-mono font-bold w-full outline-none"
              />
            </div>
            <div className="text-[10px] text-slate-600">per trade</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase mb-2">Daily Loss Limit</div>
            <div className="flex items-center gap-2">
              <span className="text-slate-500">$</span>
              <input
                type="number"
                value={riskSettings.dailyLossLimit}
                onChange={(e) => setRiskSettings({ ...riskSettings, dailyLossLimit: parseInt(e.target.value) || 0 })}
                className="bg-transparent text-lg font-mono font-bold text-rose-400 w-full outline-none"
              />
            </div>
            <div className="text-[10px] text-slate-600">auto-stop</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800">
            <div className="text-[10px] text-slate-500 uppercase mb-2">Max Concurrent Bots</div>
            <input
              type="number"
              value={riskSettings.maxConcurrentBots}
              onChange={(e) => setRiskSettings({ ...riskSettings, maxConcurrentBots: parseInt(e.target.value) || 1 })}
              className="bg-transparent text-lg font-mono font-bold w-full outline-none"
            />
            <div className="text-[10px] text-slate-600">active limit</div>
          </div>
        </div>
      </Card>

      {/* Save Button */}
      <button 
        onClick={saveConfiguration}
        disabled={saving}
        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {saving ? (
          <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
        ) : (
          <>
            <Save size={18} />
            Save Configuration
          </>
        )}
      </button>
    </div>
  );
}
