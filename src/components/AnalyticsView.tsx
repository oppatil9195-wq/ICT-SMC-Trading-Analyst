import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  AnalyticsFilters,
  PropAccount,
  SMC_ENTRY_MODELS,
  Trade,
  TRADING_SESSIONS,
} from '../types/trading';
import { calculateAnalytics, GroupStat } from '../utils/tradingMath';

interface AnalyticsViewProps {
  pairs: string[];
  trades: Trade[];
  propAccounts: PropAccount[];
  startingBalance: number;
  onReviewTrade: (trade: Trade) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  pairs,
  trades,
  propAccounts,
  startingBalance,
  onReviewTrade,
}) => {
  const [filters, setFilters] = useState<AnalyticsFilters>({
    startDate: '',
    endDate: '',
    pair: '',
    session: '',
    direction: '',
    entryModel: '',
    propAccountId: '',
  });

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const filteredTrades = useMemo(() => {
    return trades.filter((t) => {
      if (filters.startDate && t.date < filters.startDate) return false;
      if (filters.endDate && t.date > filters.endDate) return false;
      if (filters.pair && t.pair !== filters.pair) return false;
      if (filters.session && t.session !== filters.session) return false;
      if (filters.direction && t.direction !== filters.direction) return false;
      if (filters.propAccountId && t.propAccountId !== filters.propAccountId) return false;
      if (filters.entryModel && !t.smcAnalysis.entryModels.includes(filters.entryModel)) return false;
      return true;
    });
  }, [trades, filters]);

  const stats = useMemo(
    () => calculateAnalytics(filteredTrades, startingBalance),
    [filteredTrades, startingBalance]
  );

  const svgW = 860;
  const eqH = 220;
  const ddH = 95;
  const padX = 48;
  const padY = 20;

  const eqPts = stats.equityCurve;
  const minEq = Math.min(0, ...eqPts.map((p) => p.cumulativePnl));
  const maxEq = Math.max(100, ...eqPts.map((p) => p.cumulativePnl));
  const eqRange = maxEq - minEq || 100;

  const maxDD = Math.max(100, ...eqPts.map((p) => p.drawdownDollar));

  const getX = (i: number) =>
    eqPts.length <= 1
      ? padX
      : padX + (i / (eqPts.length - 1)) * (svgW - padX * 2);

  const getEqY = (val: number) =>
    eqH - padY - ((val - minEq) / eqRange) * (eqH - padY * 2);

  const getDdY = (ddVal: number) =>
    10 + (ddVal / maxDD) * (ddH - 22);

  const eqLinePath = eqPts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getEqY(p.cumulativePnl).toFixed(1)}`)
    .join(' ');
  const eqZeroY = getEqY(0);
  const eqAreaPath =
    eqPts.length > 1
      ? `${eqLinePath} L ${getX(eqPts.length - 1).toFixed(1)} ${eqZeroY.toFixed(1)} L ${getX(0).toFixed(1)} ${eqZeroY.toFixed(1)} Z`
      : '';

  const ddLinePath = eqPts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getDdY(p.drawdownDollar).toFixed(1)}`)
    .join(' ');
  const ddAreaPath =
    eqPts.length > 1
      ? `M ${getX(0).toFixed(1)} 10 ` +
        eqPts.map((p, i) => `L ${getX(i).toFixed(1)} ${getDdY(p.drawdownDollar).toFixed(1)}`).join(' ') +
        ` L ${getX(eqPts.length - 1).toFixed(1)} 10 Z`
      : '';

  const monthPrefix = `${calYear}-${String(calMonth + 1).padStart(2, '0')}`;
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(calYear, calMonth, 1).getDay();
  const monthLabel = new Date(calYear, calMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const monthTotalPnl = Object.entries(stats.dailyPnlMap)
    .filter(([d]) => d.startsWith(monthPrefix))
    .reduce((sum, [, val]) => sum + val.pnl, 0);

  const prevMonth = () => {
    if (calMonth === 0) {
      setCalYear((y) => y - 1);
      setCalMonth(11);
    } else {
      setCalMonth((m) => m - 1);
    }
    setSelectedDay(null);
  };

  const nextMonth = () => {
    if (calMonth === 11) {
      setCalYear((y) => y + 1);
      setCalMonth(0);
    } else {
      setCalMonth((m) => m + 1);
    }
    setSelectedDay(null);
  };

  const renderGroupList = (title: string, rows: GroupStat[]) => (
    <div className="t-card border rounded-xl p-5 space-y-3">
      <h3 className="text-sm font-semibold t-text border-b t-border pb-2">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-xs t-text-muted">No trade data in current filter.</p>
      ) : (
        <div className="divide-y t-divide text-xs">
          {rows.slice(0, 8).map((r) => (
            <div key={r.label} className="py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-medium t-text truncate">{r.label}</div>
                <div className="t-text-muted font-mono text-[11px]">
                  {r.trades} trades · {r.winRate}% WR · {r.avgR >= 0 ? '+' : ''}{r.avgR}R avg
                </div>
              </div>
              <div
                className={`font-mono font-semibold whitespace-nowrap ${
                  r.netPnl >= 0 ? 't-profit' : 't-loss'
                }`}
              >
                {r.netPnl >= 0 ? '+' : ''}${r.netPnl.toFixed(2)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const hoveredPoint = hoveredIdx !== null ? eqPts[hoveredIdx] : null;

  return (
    <div className="space-y-6 pb-10">
      <div className="border-b t-border pb-4">
        <h1 className="text-2xl font-semibold t-text tracking-tight">
          Performance Analytics &amp; Equity Curve
        </h1>
        <p className="text-sm t-text-muted mt-1">
          Filter metrics by date range, pair, session, direction, SMC/ICT entry model, and prop firm account.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="t-card border rounded-xl p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 text-xs">
        <input
          type="date"
          value={filters.startDate}
          onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
          aria-label="Filter start date"
          className="t-input border rounded-lg px-2.5 py-2 font-mono"
        />
        <input
          type="date"
          value={filters.endDate}
          onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          aria-label="Filter end date"
          className="t-input border rounded-lg px-2.5 py-2 font-mono"
        />
        <select
          value={filters.pair}
          onChange={(e) => setFilters({ ...filters, pair: e.target.value })}
          className="t-input border rounded-lg px-2.5 py-2 font-mono"
        >
          <option value="">All Pairs</option>
          {pairs.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select
          value={filters.session}
          onChange={(e) => setFilters({ ...filters, session: e.target.value })}
          className="t-input border rounded-lg px-2.5 py-2"
        >
          <option value="">All Sessions</option>
          {TRADING_SESSIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={filters.direction}
          onChange={(e) => setFilters({ ...filters, direction: e.target.value })}
          className="t-input border rounded-lg px-2.5 py-2"
        >
          <option value="">Buy &amp; Sell</option>
          <option value="Buy">Buy</option>
          <option value="Sell">Sell</option>
        </select>
        <select
          value={filters.entryModel}
          onChange={(e) => setFilters({ ...filters, entryModel: e.target.value })}
          className="t-input border rounded-lg px-2.5 py-2"
        >
          <option value="">All SMC Models</option>
          {SMC_ENTRY_MODELS.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        <select
          value={filters.propAccountId}
          onChange={(e) => setFilters({ ...filters, propAccountId: e.target.value })}
          className="t-input border rounded-lg px-2.5 py-2"
        >
          <option value="">All Accounts</option>
          {propAccounts.map((a) => (
            <option key={a.id} value={a.id}>{a.firmName}</option>
          ))}
        </select>
      </div>

      {/* Complete Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 text-xs">
        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Total Net Profit</div>
          <div className={`text-xl font-mono font-semibold mt-1 ${stats.totalNetProfit >= 0 ? 't-profit' : 't-loss'}`}>
            {stats.totalNetProfit >= 0 ? '+' : ''}${stats.totalNetProfit.toLocaleString()}
          </div>
          <div className="text-[11px] t-text-muted mt-1">
            {stats.totalTrades} trades ({stats.winningTrades}W / {stats.losingTrades}L / {stats.breakevenTrades}BE)
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Win Rate · Profit Factor</div>
          <div className="text-xl font-mono font-semibold t-text mt-1">
            {stats.winRate}% · {stats.profitFactor}
          </div>
          <div className="text-[11px] t-text-muted mt-1">
            Gross +${stats.grossProfit.toFixed(0)} / -${stats.grossLoss.toFixed(0)}
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Avg Win / Avg Loss</div>
          <div className="text-lg font-mono font-semibold mt-1">
            <span className="t-profit">+${stats.avgWin.toFixed(0)}</span>
            <span className="t-text-muted"> / </span>
            <span className="t-loss">-${stats.avgLoss.toFixed(0)}</span>
          </div>
          <div className="text-[11px] t-text-muted mt-1">
            Avg R-Multiple: {stats.avgR >= 0 ? '+' : ''}{stats.avgR}R
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Expectancy · Max Drawdown</div>
          <div className="text-lg font-mono font-semibold mt-1">
            <span className={stats.expectancyDollar >= 0 ? 't-profit' : 't-loss'}>
              {stats.expectancyDollar >= 0 ? '+' : ''}${stats.expectancyDollar.toFixed(0)}
            </span>
            <span className="t-text-muted"> · </span>
            <span className="t-loss">-${stats.maxDrawdownDollar.toFixed(0)}</span>
          </div>
          <div className="text-[11px] t-text-muted mt-1">
            Max DD: {stats.maxDrawdownPct}% · Exp: {stats.expectancyR}R/trade
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Best Trading Pair</div>
          <div className="text-base font-mono font-semibold t-profit mt-1">
            {stats.bestPair}
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Worst Trading Pair</div>
          <div className="text-base font-mono font-semibold t-loss mt-1">
            {stats.worstPair}
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Best Session</div>
          <div className="text-base font-semibold t-accent-text mt-1">
            {stats.bestSession}
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Best Model · Quality</div>
          <div className="text-sm font-semibold t-text mt-1 truncate">
            {stats.bestEntryModel} · {stats.bestSetupQuality}
          </div>
        </div>
      </div>

      {/* Equity Curve & Drawdown Chart */}
      <div className="t-card border rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold t-text">Equity Curve &amp; Drawdown</h2>
            <p className="text-xs t-text-muted">
              {hoveredPoint
                ? `${hoveredPoint.date} ${hoveredPoint.pair ? `(${hoveredPoint.pair})` : ''} — Cumulative: $${hoveredPoint.cumulativePnl.toFixed(2)} · Drawdown: -$${hoveredPoint.drawdownDollar.toFixed(2)} (${hoveredPoint.drawdownPct}%)`
                : 'Hover points to inspect per-trade cumulative equity and peak-to-trough drawdown.'}
            </p>
          </div>
          <div className="text-xs font-mono t-text-muted">
            Net: <strong className={stats.totalNetProfit >= 0 ? 't-profit' : 't-loss'}>${stats.totalNetProfit.toFixed(2)}</strong>
          </div>
        </div>

        {eqPts.length < 2 ? (
          <div className="py-10 text-center text-xs t-text-muted border border-dashed t-border rounded-lg">
            Log at least 1 closed trade to render your equity and drawdown curves.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg viewBox={`0 0 ${svgW} ${eqH + ddH + 16}`} className="w-full h-auto min-w-[600px]">
              <line x1={padX} y1={eqZeroY} x2={svgW - padX} y2={eqZeroY} stroke="var(--t-border)" strokeDasharray="4 4" />
              <text x={padX - 6} y={eqZeroY + 4} textAnchor="end" fill="var(--t-text-muted)" fontSize="10" fontFamily="monospace">
                $0
              </text>
              <text x={padX - 6} y={getEqY(maxEq) + 4} textAnchor="end" fill="var(--t-text-muted)" fontSize="10" fontFamily="monospace">
                ${maxEq.toFixed(0)}
              </text>

              {eqAreaPath && (
                <path
                  d={eqAreaPath}
                  fill={stats.totalNetProfit >= 0 ? 'var(--t-profit)' : 'var(--t-loss)'}
                  fillOpacity="0.14"
                />
              )}
              <path
                d={eqLinePath}
                fill="none"
                stroke={stats.totalNetProfit >= 0 ? 'var(--t-profit)' : 'var(--t-loss)'}
                strokeWidth="2.5"
              />

              {/* Drawdown Sub-Panel */}
              <g transform={`translate(0, ${eqH + 10})`}>
                <line x1={padX} y1={10} x2={svgW - padX} y2={10} stroke="var(--t-border-subtle)" />
                <text x={padX - 6} y={14} textAnchor="end" fill="var(--t-text-muted)" fontSize="9" fontFamily="monospace">
                  DD 0
                </text>
                <text x={padX - 6} y={ddH - 12} textAnchor="end" fill="var(--t-loss)" fontSize="9" fontFamily="monospace">
                  -${maxDD.toFixed(0)}
                </text>
                {ddAreaPath && <path d={ddAreaPath} fill="var(--t-loss)" fillOpacity="0.16" />}
                <path d={ddLinePath} fill="none" stroke="var(--t-loss)" strokeWidth="1.5" />
              </g>

              {eqPts.map((pt, idx) => (
                <circle
                  key={idx}
                  cx={getX(idx)}
                  cy={getEqY(pt.cumulativePnl)}
                  r={hoveredIdx === idx ? 5.5 : 3.5}
                  fill="var(--t-bg-solid)"
                  stroke={pt.cumulativePnl >= 0 ? 'var(--t-profit)' : 'var(--t-loss)'}
                  strokeWidth="2"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              ))}
            </svg>
          </div>
        )}
      </div>

      {/* Daily P&L Calendar */}
      <div className="t-card border rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold t-text">Daily P&amp;L Calendar</h2>
            <p className="text-xs t-text-muted">
              {monthLabel} Net:{' '}
              <strong className={`font-mono ${monthTotalPnl >= 0 ? 't-profit' : 't-loss'}`}>
                {monthTotalPnl >= 0 ? '+' : ''}${monthTotalPnl.toFixed(2)}
              </strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={prevMonth}
              aria-label="Previous month"
              className="p-2 t-card-alt border t-border t-text t-hover-row rounded-lg cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono t-text min-w-[130px] text-center">
              {monthLabel}
            </span>
            <button
              onClick={nextMonth}
              aria-label="Next month"
              className="p-2 t-card-alt border t-border t-text t-hover-row rounded-lg cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 text-xs">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="text-center t-text-muted font-medium py-1">
              {d}
            </div>
          ))}

          {Array.from({ length: firstDayOfWeek }).map((_, i) => (
            <div key={`empty-${i}`} className="h-20 rounded-lg t-card-alt opacity-40 border t-border-subtle" />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dateStr = `${monthPrefix}-${String(dayNum).padStart(2, '0')}`;
            const dayInfo = stats.dailyPnlMap[dateStr];
            const isSelected = selectedDay === dateStr;

            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => setSelectedDay(dayInfo ? dateStr : null)}
                className={`h-20 p-2 rounded-lg border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                  isSelected
                    ? 't-accent-chip ring-1 ring-[var(--t-accent)]'
                    : dayInfo
                    ? dayInfo.pnl >= 0
                      ? 't-profit-box'
                      : 't-loss-box'
                    : 't-card-alt border t-border-subtle'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono t-text">{dayNum}</span>
                  {dayInfo && (
                    <span className="text-[10px] font-mono t-text-muted">{dayInfo.count}T</span>
                  )}
                </div>
                {dayInfo && (
                  <div
                    className={`font-mono font-semibold text-xs truncate ${
                      dayInfo.pnl >= 0 ? 't-profit' : 't-loss'
                    }`}
                  >
                    {dayInfo.pnl >= 0 ? '+' : ''}${dayInfo.pnl.toFixed(0)}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {selectedDay && stats.dailyPnlMap[selectedDay] && (
          <div className="mt-4 pt-4 border-t t-border space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold t-text">
                Trades on {selectedDay} ({stats.dailyPnlMap[selectedDay].count})
              </span>
              <button
                onClick={() => setSelectedDay(null)}
                className="t-text-muted hover:text-[var(--t-text)] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {stats.dailyPnlMap[selectedDay].trades.map((tr) => (
                <button
                  key={tr.id}
                  onClick={() => onReviewTrade(tr)}
                  className="t-card-alt border t-border t-hover-row rounded-lg p-3 text-left flex items-center justify-between cursor-pointer"
                >
                  <div>
                    <div className="font-mono font-semibold t-text">
                      {tr.pair} · {tr.direction}
                    </div>
                    <div className="t-text-muted text-[11px]">
                      {tr.session} · {tr.smcAnalysis.entryModels[0] || 'SMC'}
                    </div>
                  </div>
                  <div
                    className={`font-mono font-semibold ${
                      tr.pnlDollar >= 0 ? 't-profit' : 't-loss'
                    }`}
                  >
                    {tr.pnlDollar >= 0 ? '+' : ''}${tr.pnlDollar.toFixed(2)}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Category Breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {renderGroupList('Performance by Pair', stats.byPair)}
        {renderGroupList('Performance by Session', stats.bySession)}
        {renderGroupList('Performance by SMC / ICT Entry Model', stats.byEntryModel)}
        {renderGroupList('Performance by Setup Quality', stats.bySetupQuality)}
      </div>
    </div>
  );
};
