import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Eye,
  Plus,
} from 'lucide-react';
import { NavTab, PropAccount, Trade, UserProfile } from '../types/trading';
import {
  calculateAnalytics,
  calculatePropAccountMetrics,
  getLocalDateString,
} from '../utils/tradingMath';

interface DashboardViewProps {
  profile: UserProfile;
  propAccounts: PropAccount[];
  trades: Trade[];
  onNavigate: (tab: NavTab) => void;
  onReviewTrade: (trade: Trade) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  propAccounts,
  trades,
  onNavigate,
  onReviewTrade,
}) => {
  const todayStr = getLocalDateString();
  const stats = useMemo(
    () => calculateAnalytics(trades, profile.accountBalance || 10000),
    [trades, profile.accountBalance]
  );

  const todayTrades = trades.filter((t) => t.date === todayStr);
  const todayPnl = todayTrades.reduce((s, t) => s + t.pnlDollar, 0);
  const todayRiskUsedPct = todayTrades.reduce((s, t) => s + (t.riskPct || 0), 0);

  const propHealth = useMemo(
    () =>
      propAccounts.map((acc) => ({
        account: acc,
        metrics: calculatePropAccountMetrics(acc, trades, todayStr, profile.warningThresholdPct),
      })),
    [propAccounts, trades, todayStr, profile.warningThresholdPct]
  );

  const warningProps = propHealth.filter(
    (p) => p.metrics.isBreached || p.metrics.isDailyWarning || p.metrics.isOverallWarning
  );

  const recentTrades = useMemo(
    () =>
      [...trades]
        .sort((a, b) => {
          const d = b.date.localeCompare(a.date);
          if (d !== 0) return d;
          return (b.entryTime || '').localeCompare(a.entryTime || '');
        })
        .slice(0, 6),
    [trades]
  );

  const pts = stats.equityCurve;
  const w = 680;
  const h = 180;
  const pad = 24;
  const minV = Math.min(0, ...pts.map((p) => p.cumulativePnl));
  const maxV = Math.max(100, ...pts.map((p) => p.cumulativePnl));
  const range = maxV - minV || 100;
  const getX = (i: number) =>
    pts.length <= 1 ? pad : pad + (i / (pts.length - 1)) * (w - pad * 2);
  const getY = (v: number) => h - pad - ((v - minV) / range) * (h - pad * 2);
  const eqPath = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.cumulativePnl).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-6 pb-10">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b t-border pb-4">
        <div>
          <h1 className="text-2xl font-semibold t-text tracking-tight">
            Trading Performance Overview
          </h1>
          <p className="text-sm t-text-muted mt-1">
            Monitor SMC execution expectancy, prop firm drawdown buffers, and daily risk limits.
          </p>
        </div>

        <button
          onClick={() => onNavigate('journal')}
          className="px-4 py-2.5 text-xs font-semibold t-accent-btn rounded-lg transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Log SMC Trade
        </button>
      </div>

      {/* Drawdown / Risk Alerts */}
      {warningProps.length > 0 && (
        <div className="t-warn-box border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <strong>Prop Account Alert:</strong> {warningProps.length}{' '}
              {warningProps.length === 1 ? 'account is' : 'accounts are'} approaching or breaching daily/overall drawdown limits.
            </span>
          </div>
          <button
            onClick={() => onNavigate('propfirm')}
            className="font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap underline"
          >
            Inspect Prop Accounts <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Total Net Profit</div>
          <div
            className={`text-2xl font-mono font-semibold mt-1.5 ${
              stats.totalNetProfit >= 0 ? 't-profit' : 't-loss'
            }`}
          >
            {stats.totalNetProfit >= 0 ? '+' : ''}${stats.totalNetProfit.toLocaleString()}
          </div>
          <div className="text-[11px] t-text-muted mt-1">
            {stats.totalTrades} closed trades · Today:{' '}
            <span className={todayPnl >= 0 ? 't-profit' : 't-loss'}>
              {todayPnl >= 0 ? '+' : ''}${todayPnl.toFixed(0)}
            </span>
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Win Rate · Profit Factor</div>
          <div className="text-2xl font-mono font-semibold t-text mt-1.5">
            {stats.winRate}% <span className="text-sm t-text-muted">/ {stats.profitFactor}</span>
          </div>
          <div className="text-[11px] t-text-muted mt-1">
            {stats.winningTrades} Wins · {stats.losingTrades} Losses
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Avg R-Multiple · Expectancy</div>
          <div
            className={`text-2xl font-mono font-semibold mt-1.5 ${
              stats.avgR >= 0 ? 't-profit' : 't-loss'
            }`}
          >
            {stats.avgR >= 0 ? '+' : ''}{stats.avgR}R
          </div>
          <div className="text-[11px] t-text-muted mt-1">
            Expectancy: {stats.expectancyDollar >= 0 ? '+' : ''}${stats.expectancyDollar.toFixed(2)}/trade
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Daily Risk Budget Used</div>
          <div
            className={`text-2xl font-mono font-semibold mt-1.5 ${
              todayRiskUsedPct > profile.maxDailyRiskPct ? 't-loss' : 't-accent-text'
            }`}
          >
            {todayRiskUsedPct.toFixed(2)}%{' '}
            <span className="text-sm t-text-muted">/ {profile.maxDailyRiskPct}%</span>
          </div>
          <div className="text-[11px] t-text-muted mt-1">
            Base Capital: ${profile.accountBalance.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Main Split: Equity Curve + Top Edge Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 t-card border rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold t-text">Equity Curve</h2>
            <button
              onClick={() => onNavigate('analytics')}
              className="text-xs t-accent-text hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Full Analytics <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {pts.length < 2 ? (
            <div className="py-12 text-center border border-dashed t-border rounded-lg space-y-3">
              <div className="text-sm t-text font-medium">No Equity Curve Data Yet</div>
              <p className="text-xs t-text-muted">
                Record your first SMC/ICT trade to generate real-time equity and drawdown curves.
              </p>
              <button
                onClick={() => onNavigate('journal')}
                className="px-4 py-2 text-xs font-semibold t-accent-btn rounded-lg cursor-pointer"
              >
                Log First Trade
              </button>
            </div>
          ) : (
            <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-48 overflow-visible">
              <line
                x1={pad}
                y1={getY(0)}
                x2={w - pad}
                y2={getY(0)}
                stroke="var(--t-border)"
                strokeDasharray="4 4"
              />
              <path
                d={eqPath}
                fill="none"
                stroke={stats.totalNetProfit >= 0 ? 'var(--t-profit)' : 'var(--t-loss)'}
                strokeWidth="2.5"
              />
              {pts.map((pt, idx) => (
                <circle
                  key={idx}
                  cx={getX(idx)}
                  cy={getY(pt.cumulativePnl)}
                  r="3.5"
                  fill="var(--t-bg-solid)"
                  stroke={pt.cumulativePnl >= 0 ? 'var(--t-profit)' : 'var(--t-loss)'}
                  strokeWidth="2"
                />
              ))}
            </svg>
          )}
        </div>

        {/* SMC Edge Summary & Prop Accounts */}
        <div className="t-card border rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b t-border pb-3">
            <h2 className="text-base font-semibold t-text">Edge &amp; Prop Summary</h2>
            <button
              onClick={() => onNavigate('propfirm')}
              className="text-xs t-accent-text hover:underline cursor-pointer"
            >
              Manage Prop
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1">
              <span className="t-text-muted">Best Pair</span>
              <span className="font-mono font-semibold t-profit">{stats.bestPair}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="t-text-muted">Best Session</span>
              <span className="font-semibold t-accent-text">{stats.bestSession}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="t-text-muted">Best Entry Model</span>
              <span className="font-semibold t-text truncate max-w-[160px]">{stats.bestEntryModel}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="t-text-muted">Max Drawdown</span>
              <span className="font-mono t-loss">-${stats.maxDrawdownDollar.toFixed(2)} ({stats.maxDrawdownPct}%)</span>
            </div>
          </div>

          <div className="pt-3 border-t t-border space-y-2.5">
            <div className="text-xs font-medium t-text flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 t-accent-text" />
              Active Prop Accounts ({propHealth.length})
            </div>
            {propHealth.length === 0 ? (
              <p className="text-xs t-text-muted">
                No prop firm accounts added. Track evaluation challenges in the Prop Firm tab.
              </p>
            ) : (
              <div className="space-y-2">
                {propHealth.slice(0, 3).map(({ account, metrics }) => (
                  <div
                    key={account.id}
                    className="t-card-alt border rounded-lg p-3 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-medium t-text">{account.firmName}</div>
                      <div className="text-[11px] t-text-muted">
                        DD Left: ${metrics.maxDrawdownRemainingDollar.toLocaleString()}
                      </div>
                    </div>
                    <div
                      className={`font-mono font-semibold ${
                        metrics.currentProfitPct >= 0 ? 't-profit' : 't-loss'
                      }`}
                    >
                      {metrics.currentProfitPct >= 0 ? '+' : ''}{metrics.currentProfitPct}%
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Trades Table */}
      <div className="t-card border rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b t-border flex items-center justify-between">
          <h2 className="text-base font-semibold t-text">Recent Trades</h2>
          <button
            onClick={() => onNavigate('tradelog')}
            className="text-xs t-accent-text hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            View All Trades <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTrades.length === 0 ? (
          <div className="p-8 text-center text-xs t-text-muted">
            No recent trades recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b t-border t-text-muted t-card-alt">
                  <th className="py-2.5 px-4 font-medium">Date</th>
                  <th className="py-2.5 px-3 font-medium">Pair · Side</th>
                  <th className="py-2.5 px-3 font-medium">Session · Model</th>
                  <th className="py-2.5 px-3 font-medium text-right">R-Multiple</th>
                  <th className="py-2.5 px-3 font-medium text-right">P&amp;L</th>
                  <th className="py-2.5 px-4 font-medium text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y t-divide">
                {recentTrades.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => onReviewTrade(t)}
                    className="t-hover-row transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono t-text-muted">{t.date}</td>
                    <td className="py-3 px-3 font-mono font-semibold t-text">
                      {t.pair} ·{' '}
                      <span className={t.direction === 'Buy' ? 't-profit' : 't-loss'}>
                        {t.direction}
                      </span>
                    </td>
                    <td className="py-3 px-3 t-text-muted">
                      {t.session} · {t.smcAnalysis.entryModels[0] || 'SMC'}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono font-semibold ${
                        t.rMultiple >= 0 ? 't-profit' : 't-loss'
                      }`}
                    >
                      {t.rMultiple >= 0 ? '+' : ''}{t.rMultiple}R
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono font-semibold ${
                        t.pnlDollar >= 0 ? 't-profit' : 't-loss'
                      }`}
                    >
                      {t.pnlDollar >= 0 ? '+' : ''}${t.pnlDollar.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center gap-1 t-accent-text">
                        <Eye className="w-3.5 h-3.5" /> Inspect
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
