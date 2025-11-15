"use client";

import { useState } from "react";

interface Position {
  id: string;
  type: "LONG" | "SHORT";
  entryPrice: number;
  quantity: number;
  leverage: number;
  margin: number;
  currentPrice: number;
  pnl: number;
  status: "OPEN" | "CLOSED";
  timestamp: Date;
}

export default function PerpsDemo() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [formData, setFormData] = useState({
    price: "50000",
    quantity: "2",
    leverage: "5",
    isLong: true
  });

  const [showFeatures, setShowFeatures] = useState(false);

  const calculatePnL = (entry: number, current: number, qty: number, isLong: boolean) => {
    const diff = isLong ? (current - entry) : (entry - current);
    return (diff * qty);
  };

  const handleOpenPosition = () => {
    const price = parseFloat(formData.price);
    const qty = parseFloat(formData.quantity);
    const leverage = parseFloat(formData.leverage);
    const margin = (price * qty) / leverage;

    const newPosition: Position = {
      id: Math.random().toString(36).substr(2, 9),
      type: formData.isLong ? "LONG" : "SHORT",
      entryPrice: price,
      quantity: qty,
      leverage,
      margin,
      currentPrice: price,
      pnl: 0,
      status: "OPEN",
      timestamp: new Date()
    };

    setPositions([newPosition, ...positions]);
  };

  const updateCurrentPrice = (positionId: string, newPrice: number) => {
    setPositions(positions.map(pos => {
      if (pos.id === positionId && pos.status === "OPEN") {
        const pnl = calculatePnL(pos.entryPrice, newPrice, pos.quantity, pos.type === "LONG");
        return { ...pos, currentPrice: newPrice, pnl };
      }
      return pos;
    }));
  };

  const closePosition = (positionId: string) => {
    setPositions(positions.map(pos => 
      pos.id === positionId ? { ...pos, status: "CLOSED" as const } : pos
    ));
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-5xl font-bold gradient-text">Private Perpetuals</h1>
        <p className="text-xl text-gray-300 max-w-3xl mx-auto">
          Experience encrypted trading where positions, strategies, and PnL remain completely private using Arcium MPC
        </p>
        <div className="flex justify-center gap-4">
          <span className="px-4 py-2 bg-green-500/20 border border-green-500/50 rounded-full text-sm font-semibold">
            ✓ No Front-Running
          </span>
          <span className="px-4 py-2 bg-purple-500/20 border border-purple-500/50 rounded-full text-sm font-semibold">
            ✓ No Copy-Trading
          </span>
          <span className="px-4 py-2 bg-blue-500/20 border border-purple-500/50 rounded-full text-sm font-semibold">
            ✓ No Targeted Liquidations
          </span>
        </div>
      </div>

      {/* Privacy Features Toggle */}
      <div className="gradient-border">
        <div className="p-6">
          <button 
            onClick={() => setShowFeatures(!showFeatures)}
            className="w-full flex items-center justify-between text-left"
          >
            <h2 className="text-2xl font-bold text-purple-300">🔐 How Privacy Works</h2>
            <span className="text-2xl">{showFeatures ? "−" : "+"}</span>
          </button>
          
          {showFeatures && (
            <div className="mt-6 grid md:grid-cols-2 gap-6">
              <div className="p-4 bg-green-950/30 border border-green-500/30 rounded-lg">
                <h3 className="font-bold text-green-300 mb-3">✅ Encrypted On-Chain</h3>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li>• Entry prices (encrypted with x25519)</li>
                  <li>• Position sizes (MPC computation)</li>
                  <li>• Leverage levels (hidden from MEV)</li>
                  <li>• PnL calculations (private settlement)</li>
                  <li>• Liquidation prices (no targeted attacks)</li>
                  <li>• Trading strategies (can't be copied)</li>
                </ul>
              </div>
              <div className="p-4 bg-purple-950/30 border border-purple-500/30 rounded-lg">
                <h3 className="font-bold text-purple-300 mb-3">🔒 How It Works</h3>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li>• <strong>Step 1:</strong> Encrypt inputs with your ephemeral key</li>
                  <li>• <strong>Step 2:</strong> Submit to Arcium MPC network</li>
                  <li>• <strong>Step 3:</strong> MPC nodes compute encrypted result</li>
                  <li>• <strong>Step 4:</strong> Callback with encrypted output</li>
                  <li>• <strong>Step 5:</strong> Only you can decrypt with your key</li>
                  <li>• <strong>Result:</strong> Complete trading privacy!</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Demo Warning */}
      <div className="p-4 bg-yellow-950/30 border border-yellow-500/50 rounded-lg">
        <div className="flex items-start gap-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <h3 className="font-bold text-yellow-300 mb-1">Demo Mode</h3>
            <p className="text-sm text-gray-300">
              This is a frontend demonstration showing the UI/UX. To interact with the actual on-chain program, 
              you need to build the program, deploy it, and update the Program ID in the environment variables.
              Run the test suite to see real encrypted perp operations!
            </p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Open Position Form */}
        <div className="gradient-border">
          <div className="p-6 space-y-6">
            <h2 className="text-2xl font-bold text-purple-300">Open Position</h2>
            
            <div className="space-y-4">
              {/* Direction Toggle */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">Direction</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setFormData({ ...formData, isLong: true })}
                    className={`p-3 rounded-lg font-semibold transition-all ${
                      formData.isLong
                        ? "bg-green-500/30 border-2 border-green-500"
                        : "bg-slate-800 border border-slate-700 hover:border-slate-600"
                    }`}
                  >
                    📈 LONG
                  </button>
                  <button
                    onClick={() => setFormData({ ...formData, isLong: false })}
                    className={`p-3 rounded-lg font-semibold transition-all ${
                      !formData.isLong
                        ? "bg-red-500/30 border-2 border-red-500"
                        : "bg-slate-800 border border-slate-700 hover:border-slate-600"
                    }`}
                  >
                    📉 SHORT
                  </button>
                </div>
              </div>

              {/* Entry Price */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">Entry Price</label>
                <input
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full p-3 rounded-lg bg-slate-900 border border-purple-500/30 focus:border-purple-500 focus:outline-none"
                  placeholder="50000"
                />
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">Quantity (Contracts)</label>
                <input
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="w-full p-3 rounded-lg bg-slate-900 border border-purple-500/30 focus:border-purple-500 focus:outline-none"
                  placeholder="2"
                />
              </div>

              {/* Leverage */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Leverage: {formData.leverage}x
                </label>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={formData.leverage}
                  onChange={(e) => setFormData({ ...formData, leverage: e.target.value })}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>1x</span>
                  <span>25x</span>
                  <span>50x</span>
                  <span>100x</span>
                </div>
              </div>

              {/* Position Summary */}
              <div className="p-4 bg-slate-900/50 rounded-lg space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Notional:</span>
                  <span className="font-bold">
                    ${(parseFloat(formData.price) * parseFloat(formData.quantity)).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Required Margin:</span>
                  <span className="font-bold text-purple-300">
                    ${((parseFloat(formData.price) * parseFloat(formData.quantity)) / parseFloat(formData.leverage)).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Est. Liquidation Price:</span>
                  <span>
                    ${(parseFloat(formData.price) * (formData.isLong ? 0.9 : 1.1)).toLocaleString()}
                  </span>
                </div>
              </div>

              <button
                onClick={handleOpenPosition}
                className="w-full p-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 rounded-lg font-bold text-lg transition-all hover:scale-105"
              >
                🔐 Open Encrypted Position
              </button>

              <p className="text-xs text-center text-gray-500">
                All position data will be encrypted with MPC before submission
              </p>
            </div>
          </div>
        </div>

        {/* Positions List */}
        <div className="gradient-border">
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-purple-300">Your Positions</h2>
              <span className="text-sm text-gray-400">
                {positions.filter(p => p.status === "OPEN").length} Open
              </span>
            </div>

            {positions.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <div className="text-6xl mb-4">📊</div>
                <p>No positions yet</p>
                <p className="text-sm">Open your first encrypted position!</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {positions.map((position) => (
                  <div
                    key={position.id}
                    className={`p-4 rounded-lg border ${
                      position.status === "OPEN"
                        ? position.type === "LONG"
                          ? "bg-green-950/20 border-green-500/30"
                          : "bg-red-950/20 border-red-500/30"
                        : "bg-slate-900/50 border-slate-700"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xl ${
                            position.type === "LONG" ? "text-green-400" : "text-red-400"
                          }`}>
                            {position.type === "LONG" ? "📈" : "📉"} {position.type}
                          </span>
                          <span className="text-xs px-2 py-1 rounded bg-purple-500/30 text-purple-300">
                            {position.leverage}x
                          </span>
                          <span className={`text-xs px-2 py-1 rounded ${
                            position.status === "OPEN"
                              ? "bg-green-500/30 text-green-300"
                              : "bg-gray-500/30 text-gray-300"
                          }`}>
                            {position.status}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {position.timestamp.toLocaleTimeString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-lg font-bold ${
                          position.pnl > 0 ? "text-green-400" :
                          position.pnl < 0 ? "text-red-400" :
                          "text-gray-400"
                        }`}>
                          {position.pnl >= 0 ? "+" : ""}${position.pnl.toFixed(2)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {position.pnl !== 0 && `${((position.pnl / position.margin) * 100).toFixed(2)}%`}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-xs mb-3">
                      <div>
                        <div className="text-gray-500">Entry</div>
                        <div className="font-semibold">${position.entryPrice.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Current</div>
                        <div className="font-semibold">${position.currentPrice.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Quantity</div>
                        <div className="font-semibold">{position.quantity}</div>
                      </div>
                    </div>

                    {position.status === "OPEN" && (
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="New price"
                          className="flex-1 p-2 rounded bg-slate-900 border border-purple-500/30 text-sm"
                          onBlur={(e) => {
                            const newPrice = parseFloat(e.target.value);
                            if (newPrice > 0) {
                              updateCurrentPrice(position.id, newPrice);
                              e.target.value = "";
                            }
                          }}
                        />
                        <button
                          onClick={() => closePosition(position.id)}
                          className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 rounded text-sm font-semibold"
                        >
                          Close
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Features Comparison */}
      <div className="gradient-border">
        <div className="p-8">
          <h2 className="text-3xl font-bold text-center mb-8 gradient-text">
            Why Private Perps Matter
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                title: "Traditional Perps",
                icon: "❌",
                color: "red",
                features: [
                  "Positions visible on-chain",
                  "Strategies can be copied",
                  "Vulnerable to MEV attacks",
                  "Targeted liquidations",
                  "Front-running possible"
                ]
              },
              {
                title: "Private Perps",
                icon: "✅",
                color: "green",
                features: [
                  "Positions encrypted",
                  "Strategies remain private",
                  "MEV-protected trades",
                  "Hidden liquidation prices",
                  "No front-running"
                ]
              },
              {
                title: "Use Cases",
                icon: "🎯",
                color: "purple",
                features: [
                  "Institutional trading",
                  "Whale protection",
                  "Strategy development",
                  "Market making",
                  "Professional trading"
                ]
              }
            ].map((col, idx) => (
              <div key={idx} className={`p-6 bg-${col.color}-950/20 border border-${col.color}-500/30 rounded-lg`}>
                <div className="text-4xl mb-4">{col.icon}</div>
                <h3 className={`text-xl font-bold mb-4 text-${col.color}-300`}>{col.title}</h3>
                <ul className="space-y-2">
                  {col.features.map((feature, i) => (
                    <li key={i} className="text-sm text-gray-300 flex items-start">
                      <span className="mr-2">•</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
