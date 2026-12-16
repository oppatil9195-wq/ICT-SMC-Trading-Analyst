import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Edit3,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  DrawdownMode,
  PropAccount,
  PropAccountStatus,
  PropAccountType,
  Trade,
  UserProfile,
} from '../types/trading';
import { calculatePropAccountMetrics, getLocalDateString } from '../utils/tradingMath';
import { generateCleanId } from '../services/dataService';

interface PropFirmViewProps {
  uid: string;
  propAccounts: PropAccount[];
  trades: Trade[];
  profile: UserProfile;
  onSaveAccount: (account: PropAccount) => Promise<void>;
  onDeleteAccount: (accountId: string) => Promise<void>;
}

const POPULAR_FIRMS = ['FTMO', 'FundedNext', 'The5ers', 'Alpha Capital', 'Topstep', 'E8 Markets'];

export const PropFirmView: React.FC<PropFirmViewProps> = ({
  uid,
  propAccounts,
  trades,
  profile,
  onSaveAccount,
  onDeleteAccount,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [firmName, setFirmName] = useState('FTMO');
  const [accountSize, setAccountSize] = useState<string>('100000');
  const [accountType, setAccountType] = useState<PropAccountType>('Challenge');
  const [challengePhase, setChallengePhase] = useState('Phase 1');
  const [startingBalance, setStartingBalance] = useState<string>('100000');
  const [currentBalance, setCurrentBalance] = useState<string>('100000');
  const [profitTargetPct, setProfitTargetPct] = useState<string>('10');
  const [maxDailyDrawdownPct, setMaxDailyDrawdownPct] = useState<string>('5');
  const [maxOverallDrawdownPct, setMaxOverallDrawdownPct] = useState<string>('10');
  const [drawdownMode, setDrawdownMode] = useState<DrawdownMode>('Static');
  const [minTradingDays, setMinTradingDays] = useState<string>('4');
  const [consistencyRulePct, setConsistencyRulePct] = useState<string>('30');
  const [status, setStatus] = useState<PropAccountStatus>('Active');

  const todayStr = getLocalDateString();

  const openNewForm = () => {
    setEditingId(null);
    setFirmName('FTMO');
    setAccountSize('100000');
    setAccountType('Challenge');
    setChallengePhase('Phase 1');
    setStartingBalance('100000');
    setCurrentBalance('100000');
    setProfitTargetPct('10');
    setMaxDailyDrawdownPct('5');
    setMaxOverallDrawdownPct('10');
    setDrawdownMode('Static');
    setMinTradingDays('4');
    setConsistencyRulePct('30');
    setStatus('Active');
    setShowForm(true);
  };

  const openEditForm = (acc: PropAccount) => {
    setEditingId(acc.id);
    setFirmName(acc.firmName);
    setAccountSize(String(acc.accountSize));
    setAccountType(acc.accountType);
    setChallengePhase(acc.challengePhase);
    setStartingBalance(String(acc.startingBalance));
    setCurrentBalance(String(acc.currentBalance));
    setProfitTargetPct(String(acc.profitTargetPct));
    setMaxDailyDrawdownPct(String(acc.maxDailyDrawdownPct));
    setMaxOverallDrawdownPct(String(acc.maxOverallDrawdownPct));
    setDrawdownMode(acc.drawdownMode);
    setMinTradingDays(String(acc.minTradingDays));
    setConsistencyRulePct(String(acc.consistencyRulePct));
    setStatus(acc.status);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const startBal = Number(startingBalance) || Number(accountSize) || 10000;
    const currBal = Number(currentBalance) || startBal;
    const existingAcc = propAccounts.find((a) => a.id === editingId);

    const payload: PropAccount = {
      id: editingId || generateCleanId('prop'),
      userId: uid,
      firmName: firmName.trim() || 'Prop Firm',
      accountSize: Number(accountSize) || startBal,
      accountType,
      challengePhase: challengePhase.trim(),
      startingBalance: startBal,
      currentBalance: currBal,
      highWaterMark: Math.max(existingAcc?.highWaterMark || startBal, currBal),
      profitTargetPct: Number(profitTargetPct) || 0,
      maxDailyDrawdownPct: Number(maxDailyDrawdownPct) || 0,
      maxOverallDrawdownPct: Number(maxOverallDrawdownPct) || 0,
      drawdownMode,
      minTradingDays: Number(minTradingDays) || 0,
      consistencyRulePct: Number(consistencyRulePct) || 0,
      status,
    };

    await onSaveAccount(payload);
    setShowForm(false);
    setEditingId(null);
  };

  const enriched = useMemo(
    () =>
      propAccounts.map((acc) => ({
        account: acc,
        metrics: calculatePropAccountMetrics(acc, trades, todayStr, profile.warningThresholdPct),
      })),
    [propAccounts, trades, todayStr, profile.warningThresholdPct]
  );

  const totalFunding = enriched.reduce((s, e) => s + e.account.accountSize, 0);
  const totalNetProfit = enriched.reduce((s, e) => s + e.metrics.currentProfitDollar, 0);
  const alertCount = enriched.filter(
    (e) => e.metrics.isBreached || e.metrics.isDailyWarning || e.metrics.isOverallWarning
  ).length;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b t-border pb-4">
        <div>
          <h1 className="text-2xl font-semibold t-text tracking-tight">
            Prop Firm Accounts &amp; Drawdown Monitor
          </h1>
          <p className="text-sm t-text-muted mt-1">
            Track evaluation targets, static/trailing drawdowns, consistency rules, and breach limits across every prop account.
          </p>
        </div>

        <button
          onClick={openNewForm}
          className="px-4 py-2 text-xs font-semibold t-accent-btn rounded-lg transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Prop Account
        </button>
      </div>

      {/* Portfolio Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="t-card border rounded-xl p-4">
          <div className="text-xs t-text-muted">Total Prop Capital</div>
          <div className="text-2xl font-mono font-semibold t-text mt-1">
            ${totalFunding.toLocaleString()}
          </div>
          <div className="text-xs t-text-muted mt-1">
            {propAccounts.length} connected {propAccounts.length === 1 ? 'account' : 'accounts'}
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="text-xs t-text-muted">Combined Net P&amp;L</div>
          <div
            className={`text-2xl font-mono font-semibold mt-1 ${
              totalNetProfit >= 0 ? 't-profit' : 't-loss'
            }`}
          >
            {totalNetProfit >= 0 ? '+' : ''}${totalNetProfit.toLocaleString()}
          </div>
          <div className="text-xs t-text-muted mt-1">Across assigned prop trades</div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="text-xs t-text-muted">Risk &amp; Breach Alerts</div>
          <div
            className={`text-2xl font-mono font-semibold mt-1 ${
              alertCount > 0 ? 't-warn' : 't-profit'
            }`}
          >
            {alertCount}
          </div>
          <div className="text-xs t-text-muted mt-1">
            {alertCount > 0
              ? 'Accounts approaching or breaching limits'
              : 'All accounts operating safely'}
          </div>
        </div>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="t-card border rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b t-border pb-3">
            <h2 className="text-base font-semibold t-text">
              {editingId ? 'Edit Prop Firm Account' : 'Create Prop Firm Account'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 t-text-muted hover:text-[var(--t-text)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="t-text-muted self-center">Quick Presets:</span>
            {POPULAR_FIRMS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFirmName(f)}
                className={`px-2.5 py-1 rounded border cursor-pointer ${
                  firmName === f
                    ? 't-accent-chip font-medium'
                    : 't-input t-text-muted'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block t-text-muted mb-1.5">Prop Firm Name</label>
              <input
                type="text"
                required
                value={firmName}
                onChange={(e) => setFirmName(e.target.value)}
                className="w-full t-input border rounded-lg px-3 py-2"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Account Size ($)</label>
              <input
                type="number"
                required
                value={accountSize}
                onChange={(e) => {
                  setAccountSize(e.target.value);
                  if (!editingId) {
                    setStartingBalance(e.target.value);
                    setCurrentBalance(e.target.value);
                  }
                }}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Account Type</label>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as PropAccountType)}
                className="w-full t-input border rounded-lg px-3 py-2"
              >
                <option value="Challenge">Challenge</option>
                <option value="Verification">Verification</option>
                <option value="Funded">Funded</option>
                <option value="Personal">Personal</option>
                <option value="Demo">Demo</option>
              </select>
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Challenge Phase</label>
              <input
                type="text"
                placeholder="e.g. Phase 1, Phase 2, Live"
                value={challengePhase}
                onChange={(e) => setChallengePhase(e.target.value)}
                className="w-full t-input border rounded-lg px-3 py-2"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Starting Balance ($)</label>
              <input
                type="number"
                step="any"
                required
                value={startingBalance}
                onChange={(e) => setStartingBalance(e.target.value)}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Current Balance ($)</label>
              <input
                type="number"
                step="any"
                required
                value={currentBalance}
                onChange={(e) => setCurrentBalance(e.target.value)}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Profit Target (%)</label>
              <input
                type="number"
                step="0.5"
                value={profitTargetPct}
                onChange={(e) => setProfitTargetPct(e.target.value)}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Max Daily Drawdown (%)</label>
              <input
                type="number"
                step="0.5"
                value={maxDailyDrawdownPct}
                onChange={(e) => setMaxDailyDrawdownPct(e.target.value)}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Max Overall Drawdown (%)</label>
              <input
                type="number"
                step="0.5"
                value={maxOverallDrawdownPct}
                onChange={(e) => setMaxOverallDrawdownPct(e.target.value)}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Drawdown Mode</label>
              <select
                value={drawdownMode}
                onChange={(e) => setDrawdownMode(e.target.value as DrawdownMode)}
                className="w-full t-input border rounded-lg px-3 py-2"
              >
                <option value="Static">Static Drawdown</option>
                <option value="Trailing">Trailing Drawdown</option>
              </select>
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Minimum Trading Days</label>
              <input
                type="number"
                value={minTradingDays}
                onChange={(e) => setMinTradingDays(e.target.value)}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Consistency Rule (% Max Day)</label>
              <input
                type="number"
                value={consistencyRulePct}
                onChange={(e) => setConsistencyRulePct(e.target.value)}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block t-text-muted mb-1.5">Account Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PropAccountStatus)}
                className="w-full t-input border rounded-lg px-3 py-2"
              >
                <option value="Active">Active</option>
                <option value="Passed">Passed</option>
                <option value="Breached">Breached</option>
                <option value="Paused">Paused</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium t-card-alt border t-border t-text rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold t-accent-btn rounded-lg cursor-pointer"
            >
              {editingId ? 'Save Changes' : 'Create Account'}
            </button>
          </div>
        </form>
      )}

      {/* Prop Accounts List */}
      {enriched.length === 0 ? (
        <div className="t-card border rounded-xl p-10 text-center space-y-3">
          <Building2 className="w-8 h-8 t-text-muted mx-auto" />
          <div className="text-base font-medium t-text">No Prop Firm Accounts Added Yet</div>
          <p className="text-xs t-text-muted max-w-md mx-auto">
            Add your FTMO, FundedNext, The5ers, or personal accounts to automatically calculate daily drawdown buffers, trailing floors, and profit targets.
          </p>
          <button
            onClick={openNewForm}
            className="px-4 py-2 text-xs font-semibold t-accent-btn rounded-lg cursor-pointer inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add First Prop Account
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {enriched.map(({ account, metrics }) => {
            const consistencyViolation =
              account.consistencyRulePct > 0 && metrics.consistencyPct > account.consistencyRulePct;

            return (
              <div
                key={account.id}
                className="t-card border rounded-xl p-6 space-y-5"
              >
                {/* Top Header */}
                <div className="flex items-start justify-between gap-4 border-b t-border pb-4">
                  <div>
                    <h3 className="text-lg font-semibold t-text">{account.firmName}</h3>
                    <div className="text-xs t-text-muted mt-0.5 flex flex-wrap items-center gap-2">
                      <span>${account.accountSize.toLocaleString()}</span>
                      <span>·</span>
                      <span>{account.accountType}</span>
                      {account.challengePhase && (
                        <>
                          <span>·</span>
                          <span>{account.challengePhase}</span>
                        </>
                      )}
                      <span>·</span>
                      <span>{account.drawdownMode} DD</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs font-medium ${
                        metrics.isBreached
                          ? 't-loss'
                          : account.status === 'Passed'
                          ? 't-profit'
                          : metrics.isDailyWarning || metrics.isOverallWarning
                          ? 't-warn'
                          : 't-accent-text'
                      }`}
                    >
                      {metrics.isBreached ? 'Breached' : account.status}
                    </span>
                    <button
                      onClick={() => openEditForm(account)}
                      title="Edit account"
                      className="p-1.5 t-text-muted hover:text-[var(--t-text)] rounded border t-border cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete ${account.firmName} account?`)) {
                          onDeleteAccount(account.id);
                        }
                      }}
                      title="Delete account"
                      className="p-1.5 t-text-muted hover:text-[var(--t-loss)] rounded border t-border cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Warning / Breach Banners */}
                {metrics.isBreached && (
                  <div className="t-loss-box border rounded-lg px-3.5 py-2.5 text-xs flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>Breach Alert: {metrics.breachReason}</span>
                  </div>
                )}
                {(metrics.isDailyWarning || metrics.isOverallWarning) && !metrics.isBreached && (
                  <div className="t-warn-box border rounded-lg px-3.5 py-2.5 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      Drawdown Warning: {metrics.isDailyWarning ? `Daily loss at ${metrics.dailyLossUsedPctOfLimit}% of limit. ` : ''}
                      {metrics.isOverallWarning ? `Overall drawdown at ${metrics.overallDrawdownUsedPctOfLimit}% of limit.` : ''}
                    </span>
                  </div>
                )}

                {/* Key Equity Figures */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <div className="t-text-muted">Account Equity</div>
                    <div className="text-base font-mono font-semibold t-text mt-0.5">
                      ${metrics.equity.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="t-text-muted">Current Profit</div>
                    <div
                      className={`text-base font-mono font-semibold mt-0.5 ${
                        metrics.currentProfitDollar >= 0 ? 't-profit' : 't-loss'
                      }`}
                    >
                      {metrics.currentProfitPct >= 0 ? '+' : ''}{metrics.currentProfitPct}%
                    </div>
                  </div>
                  <div>
                    <div className="t-text-muted">Daily Risk Used</div>
                    <div className="text-base font-mono font-semibold t-text mt-0.5">
                      ${metrics.dailyRiskUsedDollar.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="t-text-muted">Trading Days</div>
                    <div className="text-base font-mono font-semibold t-text mt-0.5">
                      {metrics.tradingDaysCount} / {account.minTradingDays}
                    </div>
                  </div>
                </div>

                {/* Progress Meters */}
                <div className="space-y-3 text-xs">
                  {/* Daily Loss Remaining */}
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="t-text-muted">
                        Daily Loss Remaining ({account.maxDailyDrawdownPct}% limit = ${metrics.dailyLossLimitDollar.toLocaleString()})
                      </span>
                      <span className="font-mono t-text">
                        ${metrics.dailyLossRemainingDollar.toLocaleString()} left
                      </span>
                    </div>
                    <div
                      className="w-full h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--t-border-subtle)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, metrics.dailyLossUsedPctOfLimit)}%`,
                          backgroundColor:
                            metrics.dailyLossUsedPctOfLimit >= 100
                              ? 'var(--t-loss)'
                              : metrics.dailyLossUsedPctOfLimit >= 70
                              ? 'var(--t-warn)'
                              : 'var(--t-accent)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Max Drawdown Remaining */}
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="t-text-muted">
                        Max Drawdown Remaining (Floor: ${metrics.drawdownFloorBalance.toLocaleString()})
                      </span>
                      <span className="font-mono t-text">
                        ${metrics.maxDrawdownRemainingDollar.toLocaleString()} left
                      </span>
                    </div>
                    <div
                      className="w-full h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--t-border-subtle)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, metrics.overallDrawdownUsedPctOfLimit)}%`,
                          backgroundColor:
                            metrics.overallDrawdownUsedPctOfLimit >= 100
                              ? 'var(--t-loss)'
                              : metrics.overallDrawdownUsedPctOfLimit >= 70
                              ? 'var(--t-warn)'
                              : 'var(--t-text-muted)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Profit Target Remaining */}
                  {account.profitTargetPct > 0 && (
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="t-text-muted">
                          Profit Target Remaining ({account.profitTargetPct}% = ${metrics.profitTargetDollar.toLocaleString()})
                        </span>
                        <span className="font-mono t-profit">
                          ${metrics.profitTargetRemainingDollar.toLocaleString()} to go ({metrics.profitProgressPct}%)
                        </span>
                      </div>
                      <div
                        className="w-full h-1.5 rounded-full overflow-hidden"
                        style={{ backgroundColor: 'var(--t-border-subtle)' }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${metrics.profitProgressPct}%`,
                            backgroundColor: 'var(--t-profit)',
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Consistency Footer */}
                {account.consistencyRulePct > 0 && (
                  <div className="pt-2 border-t t-border flex items-center justify-between text-xs">
                    <span className="t-text-muted">
                      Consistency Rule (Max {account.consistencyRulePct}% single-day profit)
                    </span>
                    <span
                      className={`font-mono font-medium ${
                        consistencyViolation ? 't-warn' : 't-text'
                      }`}
                    >
                      Best Day: ${metrics.bestDayProfit.toLocaleString()} ({metrics.consistencyPct}%)
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
