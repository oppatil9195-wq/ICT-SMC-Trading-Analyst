import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Calculator, CheckCircle2, ShieldAlert, TrendingUp } from 'lucide-react';
import { PropAccount, Trade, UserProfile } from '../types/trading';
import {
  calculatePositionSize,
  calculatePropAccountMetrics,
  computeLiveAccountBalance,
  getInstrumentSpec,
  getLocalDateString,
  getMt5DollarPerPipForStandardLot,
  getMt5MoveBreakdown,
} from '../utils/tradingMath';

interface RiskToolsViewProps {
  pairs: string[];
  profile: UserProfile;
  propAccounts: PropAccount[];
  trades: Trade[];
  onApplyToTrade?: (preset: {
    pair: string;
    direction: 'Buy' | 'Sell';
    entryPrice: number;
    stopLoss: number;
    takeProfit: number;
    lotSize: number;
    riskPct: number;
    accountBalance: number;
  }) => void;
}

export const RiskToolsView: React.FC<RiskToolsViewProps> = ({
  pairs,
  profile,
  propAccounts,
  trades,
  onApplyToTrade,
}) => {
  const [symbol, setSymbol] = useState(pairs[0] || 'XAUUSD');
  const spec = getInstrumentSpec(symbol);

  const [selectedPropId, setSelectedPropId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('smc_journal_active_account_id');
      if (saved && propAccounts.some((a) => a.id === saved)) return saved;
    } catch {
      // ignore
    }
    return propAccounts[0]?.id || '';
  });
  const [hasManualBalance, setHasManualBalance] = useState(false);

  const liveBalance = useMemo(
    () =>
      computeLiveAccountBalance(
        profile.accountBalance || 10000,
        selectedPropId,
        propAccounts,
        trades
      ),
    [profile.accountBalance, selectedPropId, propAccounts, trades]
  );

  const [accountBalance, setAccountBalance] = useState<number>(liveBalance);
  const [riskPct, setRiskPct] = useState<number>(profile.defaultRiskPct || 1.0);
  const [entryPrice, setEntryPrice] = useState<number>(2650.0);
  const [stopLoss, setStopLoss] = useState<number>(2644.0);
  const [takeProfit, setTakeProfit] = useState<number>(2668.0);
  const [pipSize, setPipSize] = useState<number>(spec.pipSize);
  const [pipValue, setPipValue] = useState<number>(() =>
    getMt5DollarPerPipForStandardLot(symbol, 2650.0)
  );
  const [hasCustomPipVal, setHasCustomPipVal] = useState(false);

  const [calcLotSize, setCalcLotSize] = useState<number>(0.01);

  useEffect(() => {
    if (!hasManualBalance) {
      setAccountBalance(liveBalance);
    }
  }, [liveBalance, hasManualBalance]);

  useEffect(() => {
    if (!hasCustomPipVal) {
      setPipValue(getMt5DollarPerPipForStandardLot(symbol, entryPrice));
    }
  }, [symbol, entryPrice, hasCustomPipVal]);

  const handleSymbolChange = (nextPair: string) => {
    setSymbol(nextPair);
    setHasCustomPipVal(false);
    const s = getInstrumentSpec(nextPair);
    setPipSize(s.pipSize);
    let refEntry = 1.085;
    if (nextPair === 'EURUSD' || nextPair === 'GBPUSD') {
      refEntry = 1.275;
      setEntryPrice(refEntry);
      setStopLoss(1.2735);
      setTakeProfit(1.2795);
    } else if (nextPair === 'USDJPY' || nextPair.endsWith('JPY')) {
      refEntry = 152.4;
      setEntryPrice(refEntry);
      setStopLoss(152.1);
      setTakeProfit(153.3);
    } else if (nextPair === 'XAUUSD') {
      refEntry = 2650.0;
      setEntryPrice(refEntry);
      setStopLoss(2644.0);
      setTakeProfit(2668.0);
    } else if (nextPair === 'XAGUSD') {
      refEntry = 31.2;
      setEntryPrice(refEntry);
      setStopLoss(30.95);
      setTakeProfit(31.95);
    } else if (nextPair === 'BTCUSD') {
      refEntry = 92500;
      setEntryPrice(refEntry);
      setStopLoss(91800);
      setTakeProfit(94600);
    } else {
      setEntryPrice(1.085);
      setStopLoss(1.0835);
      setTakeProfit(1.0895);
    }
    setPipValue(getMt5DollarPerPipForStandardLot(nextPair, refEntry));
  };

  const mt5Info = useMemo(
    () => getMt5MoveBreakdown(symbol, calcLotSize, entryPrice),
    [symbol, calcLotSize, entryPrice]
  );

  const posCalc = useMemo(
    () =>
      calculatePositionSize({
        accountBalance,
        riskPct,
        entryPrice,
        stopLoss,
        takeProfit,
        pipSize,
        pipValuePerStandardLot: pipValue,
      }),
    [accountBalance, riskPct, entryPrice, stopLoss, takeProfit, pipSize, pipValue]
  );

  const reverseRiskDollar = Number((posCalc.slPips * calcLotSize * pipValue).toFixed(2));
  const reverseRiskPct = accountBalance > 0 ? Number(((reverseRiskDollar / accountBalance) * 100).toFixed(2)) : 0;

  const todayStr = getLocalDateString();
  const todayTrades = trades.filter((t) => t.date === todayStr);
  const todayRiskUsedPct = Number(
    todayTrades.reduce((s, t) => s + (t.riskPct || 0), 0).toFixed(2)
  );
  const todayRiskUsedDollar = Number(
    todayTrades.reduce((s, t) => s + (t.riskAmount || 0), 0).toFixed(2)
  );
  const todayPnlDollar = Number(
    todayTrades.reduce((s, t) => s + (t.pnlDollar || 0), 0).toFixed(2)
  );

  const maxDailyRiskPct = profile.maxDailyRiskPct || 3.0;
  const projectedDailyRiskPct = Number((todayRiskUsedPct + riskPct).toFixed(2));
  const exceedsDailyLimit = projectedDailyRiskPct > maxDailyRiskPct;
  const singleTradeHighRisk = riskPct > 2.0;

  const selectedProp = propAccounts.find((a) => a.id === selectedPropId);
  const propMetrics = useMemo(
    () =>
      selectedProp
        ? calculatePropAccountMetrics(selectedProp, trades, todayStr, profile.warningThresholdPct)
        : null,
    [selectedProp, trades, todayStr, profile.warningThresholdPct]
  );

  const propRiskBreachRisk = propMetrics
    ? posCalc.riskAmount > propMetrics.dailyLossRemainingDollar ||
      posCalc.riskAmount > propMetrics.maxDrawdownRemainingDollar
    : false;

  const direction: 'Buy' | 'Sell' = entryPrice >= stopLoss ? 'Buy' : 'Sell';

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b t-border pb-4">
        <div>
          <h1 className="text-2xl font-semibold t-text tracking-tight">
            Risk Management Tools
          </h1>
          <p className="text-sm t-text-muted mt-1">
            Calculate lot sizing, pip distance, risk percentage, and validate daily drawdown limits before entry.
          </p>
        </div>

        {onApplyToTrade && (
          <button
            onClick={() =>
              onApplyToTrade({
                pair: symbol,
                direction,
                entryPrice,
                stopLoss,
                takeProfit,
                lotSize: posCalc.recommendedLotSize,
                riskPct,
                accountBalance,
              })
            }
            className="px-4 py-2 text-xs font-semibold t-accent-btn rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
          >
            <TrendingUp className="w-4 h-4" />
            Send to Trade Journal
          </button>
        )}
      </div>

      {/* Trade Risk Validation & Daily Risk Tracker Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="t-card border rounded-xl p-4">
          <div className="text-xs t-text-muted">Today&apos;s Risk Committed ({todayStr})</div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold t-text">
              {todayRiskUsedPct}% <span className="text-sm t-text-muted">/ {maxDailyRiskPct}%</span>
            </span>
            <span className="text-xs font-mono t-text-muted">
              ${todayRiskUsedDollar.toLocaleString()}
            </span>
          </div>
          <div
            className="w-full h-1.5 rounded-full mt-3 overflow-hidden"
            style={{ backgroundColor: 'var(--t-border-subtle)' }}
          >
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.min(100, (todayRiskUsedPct / maxDailyRiskPct) * 100)}%`,
                backgroundColor:
                  todayRiskUsedPct >= maxDailyRiskPct
                    ? 'var(--t-loss)'
                    : todayRiskUsedPct >= maxDailyRiskPct * 0.7
                    ? 'var(--t-warn)'
                    : 'var(--t-profit)',
              }}
            />
          </div>
          <div className="mt-2 text-xs t-text-muted flex justify-between">
            <span>{todayTrades.length} trades today</span>
            <span className={`font-mono ${todayPnlDollar >= 0 ? 't-profit' : 't-loss'}`}>
              Net: {todayPnlDollar >= 0 ? '+' : ''}${todayPnlDollar.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Risk Validation Status */}
        <div className="t-card border rounded-xl p-4 lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium t-text">Pre-Trade Risk Limit Validation</span>
            {!exceedsDailyLimit && !singleTradeHighRisk && !propRiskBreachRisk ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium t-profit">
                <CheckCircle2 className="w-4 h-4" />
                Risk Within Rules
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium t-warn">
                <AlertTriangle className="w-4 h-4" />
                Risk Alert Triggered
              </span>
            )}
          </div>

          <div className="mt-3 space-y-2 text-xs">
            {exceedsDailyLimit && (
              <div className="flex items-center gap-2 t-loss-box border rounded-lg px-3 py-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  Adding {riskPct}% brings today&apos;s total risk to {projectedDailyRiskPct}%, exceeding your {maxDailyRiskPct}% daily max limit.
                </span>
              </div>
            )}
            {singleTradeHighRisk && (
              <div className="flex items-center gap-2 t-warn-box border rounded-lg px-3 py-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  High single-trade risk ({riskPct}%). Standard institutional SMC risk is 0.5% to 1.0% per setup.
                </span>
              </div>
            )}
            {propRiskBreachRisk && selectedProp && propMetrics && (
              <div className="flex items-center gap-2 t-loss-box border rounded-lg px-3 py-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  Risk (${posCalc.riskAmount.toFixed(2)}) exceeds remaining {selectedProp.firmName} daily loss (${propMetrics.dailyLossRemainingDollar.toFixed(2)}) or max drawdown (${propMetrics.maxDrawdownRemainingDollar.toFixed(2)})!
                </span>
              </div>
            )}
            {!exceedsDailyLimit && !singleTradeHighRisk && !propRiskBreachRisk && (
              <p className="t-text-muted">
                Projected daily risk: <span className="font-mono t-text">{projectedDailyRiskPct}%</span> of <span className="font-mono t-text">{maxDailyRiskPct}%</span> max daily budget. Planned R:R is <span className="font-mono t-accent-text">1:{posCalc.riskRewardRatio}</span>.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Main Position Size & Lot Size Calculators */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 t-card border rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b t-border pb-3">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 t-accent-text" />
              <h2 className="text-base font-semibold t-text">Position Size &amp; Lot Size Calculator</h2>
            </div>
            <span className="text-xs font-mono t-text-muted">
              Direction: <strong className={direction === 'Buy' ? 't-profit' : 't-loss'}>{direction}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block t-text-muted mb-1.5">Symbol</label>
              <select
                value={symbol}
                onChange={(e) => handleSymbolChange(e.target.value)}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              >
                {pairs.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="t-text-muted">Account Balance ($)</label>
                {hasManualBalance ? (
                  <button
                    type="button"
                    onClick={() => {
                      setHasManualBalance(false);
                      setAccountBalance(liveBalance);
                    }}
                    className="text-[11px] t-accent-text hover:underline cursor-pointer"
                  >
                    Reset auto
                  </button>
                ) : (
                  <span className="text-[10px] t-profit font-medium">Auto-synced</span>
                )}
              </div>
              <input
                type="number"
                step="any"
                value={accountBalance}
                onChange={(e) => {
                  setHasManualBalance(true);
                  setAccountBalance(Number(e.target.value));
                }}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Risk Percentage (%)</label>
              <input
                type="number"
                step="0.1"
                min="0.05"
                value={riskPct}
                onChange={(e) => setRiskPct(Number(e.target.value))}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Entry Price</label>
              <input
                type="number"
                step="any"
                value={entryPrice}
                onChange={(e) => setEntryPrice(Number(e.target.value))}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Stop Loss</label>
              <input
                type="number"
                step="any"
                value={stopLoss}
                onChange={(e) => setStopLoss(Number(e.target.value))}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Take Profit</label>
              <input
                type="number"
                step="any"
                value={takeProfit}
                onChange={(e) => setTakeProfit(Number(e.target.value))}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Pip / Point Size</label>
              <input
                type="number"
                step="any"
                value={pipSize}
                onChange={(e) => setPipSize(Number(e.target.value))}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Pip Value ($ per 1.00 Lot)</label>
              <input
                type="number"
                step="any"
                value={pipValue}
                onChange={(e) => {
                  setHasCustomPipVal(true);
                  setPipValue(Number(e.target.value));
                }}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Validate Against Account</label>
              <select
                value={selectedPropId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedPropId(id);
                  setHasManualBalance(false);
                }}
                className="w-full t-input border rounded-lg px-3 py-2"
              >
                <option value="">Personal Balance (${computeLiveAccountBalance(profile.accountBalance || 10000, '', propAccounts, trades).toLocaleString()})</option>
                {propAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.firmName} (${calculatePropAccountMetrics(acc, trades, todayStr, profile.warningThresholdPct).equity.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="t-card-alt border rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="t-text-muted">
              MT5 {symbol} ({mt5Info.contractSize.toLocaleString()} units/lot · {mt5Info.moveLabel}):
            </span>
            <div className="flex flex-wrap gap-4">
              <span>0.01 lot = <strong className="t-accent-text">${mt5Info.dollarAt001.toFixed(2)}</strong></span>
              <span>0.05 lot = <strong className="t-accent-text">${mt5Info.dollarAt005.toFixed(2)}</strong></span>
              <span>1.00 lot = <strong className="t-accent-text">${mt5Info.dollarAt100.toFixed(2)}</strong></span>
            </div>
          </div>

          {/* Outputs Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t t-border">
            <div className="t-card-alt border rounded-lg p-3">
              <div className="text-[11px] t-text-muted">Recommended Lots</div>
              <div className="text-xl font-mono font-bold t-accent-text mt-1">
                {posCalc.recommendedLotSize.toFixed(2)}
              </div>
            </div>

            <div className="t-card-alt border rounded-lg p-3">
              <div className="text-[11px] t-text-muted">Risk Amount</div>
              <div className="text-xl font-mono font-semibold t-loss mt-1">
                ${posCalc.riskAmount.toLocaleString()}
              </div>
            </div>

            <div className="t-card-alt border rounded-lg p-3">
              <div className="text-[11px] t-text-muted">SL Distance</div>
              <div className="text-xl font-mono font-semibold t-text mt-1">
                {posCalc.slPips} <span className="text-xs t-text-muted">{spec.unitLabel}</span>
              </div>
            </div>

            <div className="t-card-alt border rounded-lg p-3">
              <div className="text-[11px] t-text-muted">Potential Profit</div>
              <div className="text-xl font-mono font-semibold t-profit mt-1">
                +${posCalc.potentialProfit.toLocaleString()}
              </div>
            </div>

            <div className="t-card-alt border rounded-lg p-3">
              <div className="text-[11px] t-text-muted">Risk : Reward</div>
              <div className="text-xl font-mono font-semibold t-text mt-1">
                1 : {posCalc.riskRewardRatio}
              </div>
            </div>
          </div>
        </div>

        {/* Reverse Risk % Calculator + Quick Lot Table */}
        <div className="space-y-6">
          <div className="t-card border rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold t-text border-b t-border pb-3">
              Risk Percentage Calculator
            </h2>
            <p className="text-xs t-text-muted">
              Already have a lot size in mind? Check your exact dollar &amp; percentage exposure for {symbol} ({posCalc.slPips} {spec.unitLabel} SL).
            </p>
            <div className="text-xs">
              <label className="block t-text-muted mb-1.5">Planned Lot Size</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={calcLotSize}
                onChange={(e) => setCalcLotSize(Number(e.target.value))}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="t-card-alt border rounded-lg p-3">
                <div className="text-[11px] t-text-muted">Calculated Risk %</div>
                <div
                  className={`text-lg font-mono font-semibold mt-1 ${
                    reverseRiskPct > 2 ? 't-loss' : 't-text'
                  }`}
                >
                  {reverseRiskPct}%
                </div>
              </div>
              <div className="t-card-alt border rounded-lg p-3">
                <div className="text-[11px] t-text-muted">Risk Exposure ($)</div>
                <div className="text-lg font-mono font-semibold t-text mt-1">
                  ${reverseRiskDollar.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          <div className="t-card border rounded-xl p-6 space-y-3">
            <h3 className="text-sm font-semibold t-text">Lot Risk Scale ({symbol})</h3>
            <div className="divide-y t-divide text-xs font-mono">
              {[0.25, 0.5, 1.0, 1.5, 2.0].map((pct) => {
                const res = calculatePositionSize({
                  accountBalance,
                  riskPct: pct,
                  entryPrice,
                  stopLoss,
                  takeProfit,
                  pipSize,
                  pipValuePerStandardLot: pipValue,
                });
                return (
                  <div key={pct} className="py-2 flex items-center justify-between">
                    <span className="t-text-muted">{pct.toFixed(2)}% Risk</span>
                    <span className="t-text">${res.riskAmount.toFixed(0)}</span>
                    <span className="t-accent-text font-semibold">{res.recommendedLotSize.toFixed(2)} lots</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
