import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  BiasDirection,
  EMOTION_OPTIONS,
  ENTRY_TIMEFRAMES,
  ExecutionGrade,
  MarketStructureType,
  MISTAKE_TAGS,
  PdZoneType,
  PropAccount,
  ReviewStatus,
  SCREENSHOT_CATEGORIES,
  ScreenshotCategory,
  SetupQuality,
  SMC_ENTRY_MODELS,
  STRUCTURE_EVENTS,
  Trade,
  TradeDirection,
  TradeResult,
  TradeScreenshot,
  TradingSession,
  UserProfile,
} from '../types/trading';
import {
  calculateDurationMinutes,
  calculatePositionSize,
  calculatePropAccountMetrics,
  computeLiveAccountBalance,
  computeTradeMath,
  formatDuration,
  getInstrumentSpec,
  getLocalDateString,
  getMt5DollarPerPipForStandardLot,
  getMt5MoveBreakdown,
} from '../utils/tradingMath';
import { compressChartScreenshot, generateCleanId } from '../services/dataService';

interface TradeJournalViewProps {
  uid: string;
  pairs: string[];
  profile: UserProfile;
  propAccounts: PropAccount[];
  trades: Trade[];
  existingScreenshots: TradeScreenshot[];
  editingTrade: Trade | null;
  riskPreset: {
    pair: string;
    direction: 'Buy' | 'Sell';
    entryPrice: number;
    stopLoss: number;
    takeProfit: number;
    lotSize: number;
    riskPct: number;
    accountBalance: number;
  } | null;
  onAddCustomPair: (pair: string) => void;
  onSaveTrade: (
    trade: Trade,
    screenshotsToSave: TradeScreenshot[],
    screenshotIdsToDelete: string[]
  ) => Promise<void>;
  onCancelEdit: () => void;
}

export const TradeJournalView: React.FC<TradeJournalViewProps> = ({
  uid,
  pairs,
  profile,
  propAccounts,
  trades,
  existingScreenshots,
  editingTrade,
  riskPreset,
  onAddCustomPair,
  onSaveTrade,
  onCancelEdit,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [date, setDate] = useState(getLocalDateString());
  const [session, setSession] = useState<TradingSession>('New York');
  const [pair, setPair] = useState(pairs[0] || 'XAUUSD');
  const [customPairText, setCustomPairText] = useState('');
  const [showCustomPairInput, setShowCustomPairInput] = useState(false);

  const [propAccountId, setPropAccountId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('smc_journal_active_account_id');
      if (saved && propAccounts.some((a) => a.id === saved)) return saved;
    } catch {
      // ignore
    }
    return '';
  });
  const [hasManuallyEditedBalance, setHasManuallyEditedBalance] = useState(false);

  const [direction, setDirection] = useState<TradeDirection>('Buy');
  const [entryPrice, setEntryPrice] = useState<string>('');
  const [stopLoss, setStopLoss] = useState<string>('');
  const [takeProfit, setTakeProfit] = useState<string>('');
  const [exitPrice, setExitPrice] = useState<string>('');
  const [lotSize, setLotSize] = useState<string>('0.01');
  const [riskPct, setRiskPct] = useState<string>(String(profile.defaultRiskPct || 1));
  const [accountBalance, setAccountBalance] = useState<string>(() =>
    String(
      computeLiveAccountBalance(
        profile.accountBalance || 10000,
        '',
        propAccounts,
        trades
      )
    )
  );
  const [entryTime, setEntryTime] = useState('');
  const [exitTime, setExitTime] = useState('');
  const [manualPnlOverride, setManualPnlOverride] = useState<string>('');
  const [resultOverride, setResultOverride] = useState<TradeResult | 'auto'>('auto');

  const [weeklyBias, setWeeklyBias] = useState<BiasDirection>('Bullish');
  const [dailyBias, setDailyBias] = useState<BiasDirection>('Bullish');
  const [h4Bias, setH4Bias] = useState<BiasDirection>('Bullish');
  const [marketStructure, setMarketStructure] = useState<MarketStructureType>('Bullish');
  const [structureEvents, setStructureEvents] = useState<string[]>([]);
  const [pdArrayZone, setPdArrayZone] = useState<PdZoneType>('Discount');
  const [pdhPdl, setPdhPdl] = useState('Neither');
  const [pwhPwl, setPwhPwl] = useState('Neither');
  const [liquidityPools, setLiquidityPools] = useState('');
  const [htfPoi, setHtfPoi] = useState('');
  const [ltfConfirmation, setLtfConfirmation] = useState('');
  const [entryTimeframe, setEntryTimeframe] = useState('5m');
  const [entryModels, setEntryModels] = useState<string[]>([]);
  const [liquidityTaken, setLiquidityTaken] = useState('');
  const [displacementConfirmed, setDisplacementConfirmed] = useState(true);
  const [msAlignment, setMsAlignment] = useState<'Aligned' | 'Counter-Trend' | 'Internal'>('Aligned');
  const [dxyDirection, setDxyDirection] = useState<'Bullish' | 'Bearish' | 'Neutral'>('Neutral');
  const [us10yDirection, setUs10yDirection] = useState<'Bullish' | 'Bearish' | 'Neutral'>('Neutral');
  const [newsEvent, setNewsEvent] = useState('');
  const [setupQuality, setSetupQuality] = useState<SetupQuality>('A+');

  const [emotionBefore, setEmotionBefore] = useState('Calm');
  const [emotionDuring, setEmotionDuring] = useState('Focused');
  const [emotionAfter, setEmotionAfter] = useState('Confident');
  const [mistakes, setMistakes] = useState<string[]>([]);
  const [disciplineScore, setDisciplineScore] = useState<number>(9);
  const [executionGrade, setExecutionGrade] = useState<ExecutionGrade>('A');
  const [followedRules, setFollowedRules] = useState<boolean>(true);
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>('Perfect execution');
  const [notes, setNotes] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');

  const [pendingShots, setPendingShots] = useState<TradeScreenshot[]>([]);
  const [deletedShotIds, setDeletedShotIds] = useState<string[]>([]);
  const [shotCategory, setShotCategory] = useState<ScreenshotCategory>('Before entry');
  const [shotCaption, setShotCaption] = useState('');
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (editingTrade) {
      setDate(editingTrade.date);
      setSession(editingTrade.session);
      setPair(editingTrade.pair);
      setPropAccountId(editingTrade.propAccountId || '');
      setHasManuallyEditedBalance(true);
      setDirection(editingTrade.direction);
      setEntryPrice(editingTrade.entryPrice ? String(editingTrade.entryPrice) : '');
      setStopLoss(editingTrade.stopLoss ? String(editingTrade.stopLoss) : '');
      setTakeProfit(editingTrade.takeProfit ? String(editingTrade.takeProfit) : '');
      setExitPrice(editingTrade.exitPrice ? String(editingTrade.exitPrice) : '');
      setLotSize(editingTrade.lotSize ? String(editingTrade.lotSize) : '');
      setRiskPct(editingTrade.riskPct ? String(editingTrade.riskPct) : '');
      setAccountBalance(String(editingTrade.accountBalanceBefore));
      setEntryTime(editingTrade.entryTime || '');
      setExitTime(editingTrade.exitTime || '');
      setManualPnlOverride(String(editingTrade.pnlDollar));
      setResultOverride(editingTrade.result);

      setWeeklyBias(editingTrade.smcAnalysis.weeklyBias);
      setDailyBias(editingTrade.smcAnalysis.dailyBias);
      setH4Bias(editingTrade.smcAnalysis.h4Bias);
      setMarketStructure(editingTrade.smcAnalysis.marketStructure);
      setStructureEvents(editingTrade.smcAnalysis.structureEvents || []);
      setPdArrayZone(editingTrade.smcAnalysis.pdArrayZone);
      setPdhPdl(editingTrade.smcAnalysis.pdhPdl);
      setPwhPwl(editingTrade.smcAnalysis.pwhPwl);
      setLiquidityPools(editingTrade.smcAnalysis.liquidityPools);
      setHtfPoi(editingTrade.smcAnalysis.htfPoi);
      setLtfConfirmation(editingTrade.smcAnalysis.ltfConfirmation);
      setEntryTimeframe(editingTrade.smcAnalysis.entryTimeframe);
      setEntryModels(editingTrade.smcAnalysis.entryModels || []);
      setLiquidityTaken(editingTrade.smcAnalysis.liquidityTaken);
      setDisplacementConfirmed(editingTrade.smcAnalysis.displacementConfirmed);
      setMsAlignment(editingTrade.smcAnalysis.msAlignment);
      setDxyDirection(editingTrade.smcAnalysis.dxyDirection);
      setUs10yDirection(editingTrade.smcAnalysis.us10yDirection);
      setNewsEvent(editingTrade.smcAnalysis.newsEvent);
      setSetupQuality(editingTrade.smcAnalysis.setupQuality);

      setEmotionBefore(editingTrade.psychology.emotionBefore);
      setEmotionDuring(editingTrade.psychology.emotionDuring);
      setEmotionAfter(editingTrade.psychology.emotionAfter);
      setMistakes(editingTrade.psychology.mistakes || []);
      setDisciplineScore(editingTrade.psychology.disciplineScore);
      setExecutionGrade(editingTrade.psychology.executionGrade);
      setFollowedRules(editingTrade.psychology.followedRules);
      setReviewStatus(editingTrade.psychology.reviewStatus);
      setNotes(editingTrade.psychology.notes);
      setLessonsLearned(editingTrade.psychology.lessonsLearned);

      const linked = existingScreenshots.filter((s) =>
        editingTrade.screenshotIds.includes(s.id)
      );
      setPendingShots(linked);
      setDeletedShotIds([]);
    }
  }, [editingTrade, existingScreenshots]);

  // Sync active account choice if a prop account was added/deleted outside Trade Journal
  useEffect(() => {
    if (editingTrade) return;
    try {
      const saved = localStorage.getItem('smc_journal_active_account_id');
      if (saved !== null) {
        if (saved === '' || propAccounts.some((a) => a.id === saved)) {
          setPropAccountId(saved);
        } else {
          setPropAccountId(propAccounts[0]?.id || '');
        }
      }
    } catch {
      // ignore
    }
  }, [propAccounts, editingTrade]);

  const liveAutoBalance = useMemo(
    () =>
      computeLiveAccountBalance(
        profile.accountBalance || 10000,
        propAccountId,
        propAccounts,
        trades
      ),
    [profile.accountBalance, propAccountId, propAccounts, trades]
  );

  // Auto-populate live balance whenever Settings / Prop Account / Trades change
  useEffect(() => {
    if (!editingTrade && !riskPreset && !hasManuallyEditedBalance) {
      setAccountBalance(String(liveAutoBalance));
    }
  }, [liveAutoBalance, editingTrade, riskPreset, hasManuallyEditedBalance]);

  useEffect(() => {
    if (riskPreset && !editingTrade) {
      setPair(riskPreset.pair);
      setDirection(riskPreset.direction);
      setEntryPrice(riskPreset.entryPrice ? String(riskPreset.entryPrice) : '');
      setStopLoss(riskPreset.stopLoss ? String(riskPreset.stopLoss) : '');
      setTakeProfit(riskPreset.takeProfit ? String(riskPreset.takeProfit) : '');
      setLotSize(riskPreset.lotSize ? String(riskPreset.lotSize) : '0.01');
      setRiskPct(String(riskPreset.riskPct));
      setAccountBalance(String(riskPreset.accountBalance));
      setHasManuallyEditedBalance(true);
      setManualPnlOverride('');
      setResultOverride('auto');
    }
  }, [riskPreset, editingTrade]);

  const numEntry = parseFloat(entryPrice) || 0;
  const numSL = parseFloat(stopLoss) || 0;
  const numTP = parseFloat(takeProfit) || 0;
  const numExit = parseFloat(exitPrice) || 0;
  const numLot = parseFloat(lotSize) || 0;
  const numRiskPct = parseFloat(riskPct) || 0;
  const numBalance =
    accountBalance.trim() === '' ? liveAutoBalance : parseFloat(accountBalance) || 0;

  const mt5Breakdown = useMemo(
    () => getMt5MoveBreakdown(pair, numLot, numExit || numEntry),
    [pair, numLot, numExit, numEntry]
  );

  const computed = useMemo(
    () =>
      computeTradeMath({
        pair,
        direction,
        entryPrice: numEntry,
        stopLoss: numSL,
        takeProfit: numTP,
        exitPrice: numExit,
        lotSize: numLot,
        riskPct: numRiskPct,
        accountBalance: numBalance,
      }),
    [pair, direction, numEntry, numSL, numTP, numExit, numLot, numRiskPct, numBalance]
  );

  const effectivePnl =
    manualPnlOverride.trim() !== '' && !isNaN(Number(manualPnlOverride))
      ? Number(Number(manualPnlOverride).toFixed(2))
      : computed.pnlDollar;

  const effectivePnlPct =
    numBalance > 0 ? Number(((effectivePnl / numBalance) * 100).toFixed(2)) : 0;

  const effectiveBalanceAfter = Number((numBalance + effectivePnl).toFixed(2));

  const effectiveResult: TradeResult =
    resultOverride !== 'auto'
      ? resultOverride
      : effectivePnl > 0.5
      ? 'Win'
      : effectivePnl < -0.5
      ? 'Loss'
      : 'Breakeven';

  const durationMinutes = useMemo(
    () => calculateDurationMinutes(entryTime, exitTime),
    [entryTime, exitTime]
  );

  const effectiveDate = date.trim() || getLocalDateString();
  const sameDayRiskUsed = trades
    .filter((t) => t.date === effectiveDate && t.id !== editingTrade?.id)
    .reduce((s, t) => s + (t.riskPct || 0), 0);
  const projectedDailyRisk = Number((sameDayRiskUsed + numRiskPct).toFixed(2));
  const exceedsDailyRiskLimit = projectedDailyRisk > (profile.maxDailyRiskPct || 3);

  const selectedProp = propAccounts.find((a) => a.id === propAccountId);
  const propMetrics = useMemo(
    () =>
      selectedProp
        ? calculatePropAccountMetrics(
            selectedProp,
            trades,
            effectiveDate,
            profile.warningThresholdPct
          )
        : null,
    [selectedProp, trades, effectiveDate, profile.warningThresholdPct]
  );

  const handleSelectPropAccount = (id: string) => {
    setPropAccountId(id);
    setHasManuallyEditedBalance(false);
    try {
      localStorage.setItem('smc_journal_active_account_id', id);
    } catch {
      // ignore
    }
    if (!editingTrade) {
      const nextBal = computeLiveAccountBalance(
        profile.accountBalance || 10000,
        id,
        propAccounts,
        trades
      );
      setAccountBalance(String(nextBal));
    }
  };

  const handleAutoLotSize = () => {
    const spec = getInstrumentSpec(pair);
    const pipVal = getMt5DollarPerPipForStandardLot(pair, numExit || numEntry);
    const res = calculatePositionSize({
      accountBalance: numBalance,
      riskPct: numRiskPct,
      entryPrice: numEntry,
      stopLoss: numSL,
      takeProfit: numTP,
      pipSize: spec.pipSize,
      pipValuePerStandardLot: pipVal,
    });
    if (res.recommendedLotSize > 0) {
      setLotSize(res.recommendedLotSize.toFixed(2));
    }
  };

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    if (list.includes(item)) {
      setList(list.filter((i) => i !== item));
    } else {
      setList([...list, item]);
    }
  };

  const handleAddCustomPairClick = () => {
    const clean = customPairText.trim().toUpperCase();
    if (!clean) return;
    onAddCustomPair(clean);
    setPair(clean);
    setCustomPairText('');
    setShowCustomPairInput(false);
  };

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsCompressing(true);
    try {
      const nextShots: TradeScreenshot[] = [];
      const tradeId = editingTrade?.id || 'pending';
      for (let i = 0; i < files.length && pendingShots.length + nextShots.length < 10; i++) {
        const dataUrl = await compressChartScreenshot(files[i]);
        nextShots.push({
          id: generateCleanId('shot'),
          userId: uid,
          tradeId,
          category: shotCategory,
          caption: shotCaption.trim() || files[i].name.replace(/\.[^/.]+$/, ''),
          dataUrl,
          createdAt: new Date().toISOString(),
        });
      }
      setPendingShots((prev) => [...prev, ...nextShots]);
      setShotCaption('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } finally {
      setIsCompressing(false);
    }
  };

  const handleRemoveShot = (id: string) => {
    setPendingShots((prev) => prev.filter((s) => s.id !== id));
    if (editingTrade?.screenshotIds.includes(id)) {
      setDeletedShotIds((prev) => [...prev, id]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveFeedback(null);

    try {
      const tradeId = editingTrade?.id || generateCleanId('tr');
      const finalizedShots = pendingShots.map((s) => ({ ...s, tradeId }));
      const safeDate = date.trim() || getLocalDateString();
      const safePair = (pair || pairs[0] || 'XAUUSD').trim().toUpperCase();

      const tradeObj: Trade = {
        id: tradeId,
        userId: uid,
        propAccountId,
        date: safeDate,
        session,
        pair: safePair,
        direction,
        entryPrice: numEntry,
        stopLoss: numSL,
        takeProfit: numTP,
        exitPrice: numExit,
        lotSize: numLot,
        riskPct: numRiskPct,
        riskAmount: computed.riskAmount,
        accountBalanceBefore: numBalance,
        accountBalanceAfter: effectiveBalanceAfter,
        plannedRR: computed.plannedRR,
        actualRR: computed.actualRR,
        rMultiple: computed.rMultiple,
        pnlDollar: effectivePnl,
        pnlPct: effectivePnlPct,
        result: effectiveResult,
        entryTime: entryTime || '',
        exitTime: exitTime || '',
        durationMinutes,
        smcAnalysis: {
          weeklyBias,
          dailyBias,
          h4Bias,
          marketStructure,
          structureEvents,
          pdArrayZone,
          pdhPdl,
          pwhPwl,
          liquidityPools,
          htfPoi,
          ltfConfirmation,
          entryTimeframe,
          entryModels,
          liquidityTaken,
          displacementConfirmed,
          msAlignment,
          dxyDirection,
          us10yDirection,
          newsEvent,
          setupQuality,
        },
        psychology: {
          emotionBefore,
          emotionDuring,
          emotionAfter,
          mistakes,
          disciplineScore,
          executionGrade,
          followedRules,
          reviewStatus,
          notes,
          lessonsLearned,
        },
        screenshotIds: finalizedShots.map((s) => s.id),
      };

      await onSaveTrade(tradeObj, finalizedShots, deletedShotIds);
      setSaveFeedback(editingTrade ? 'Trade updated successfully.' : 'Trade saved to journal.');

      if (!editingTrade) {
        setHasManuallyEditedBalance(false);
        setEntryPrice('');
        setStopLoss('');
        setTakeProfit('');
        setExitPrice('');
        setEntryTime('');
        setExitTime('');
        setPendingShots([]);
        setDeletedShotIds([]);
        setManualPnlOverride('');
        setResultOverride('auto');
        setNotes('');
        setLessonsLearned('');
        setMistakes([]);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b t-border pb-4">
        <div>
          <h1 className="text-2xl font-semibold t-text tracking-tight">
            {editingTrade ? `Edit Trade — ${editingTrade.pair}` : 'New SMC / ICT Trade Entry'}
          </h1>
          <p className="text-sm t-text-muted mt-1">
            Record execution parameters, multi-timeframe SMC confluences, screenshots, and psychology.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {editingTrade && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-4 py-2 text-xs font-medium t-card-alt border t-border t-text rounded-lg transition-colors cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 text-xs font-semibold t-accent-btn disabled:opacity-60 rounded-lg transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving Trade...' : editingTrade ? 'Update Trade' : 'Save Trade Entry'}
          </button>
        </div>
      </div>

      {saveFeedback && (
        <div className="t-profit-box border px-4 py-3 rounded-xl text-xs flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4" />
            {saveFeedback}
          </span>
          <button type="button" onClick={() => setSaveFeedback(null)} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Risk / Drawdown Guard Alert */}
      {(exceedsDailyRiskLimit || (propMetrics && (propMetrics.isDailyWarning || propMetrics.isBreached))) && (
        <div className="t-warn-box border px-4 py-3 rounded-xl text-xs flex items-center gap-3">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <div className="space-y-0.5">
            {exceedsDailyRiskLimit && (
              <div>
                Daily risk warning: This trade brings {date} cumulative risk to {projectedDailyRisk}% (Limit: {profile.maxDailyRiskPct}%).
              </div>
            )}
            {propMetrics && propMetrics.isBreached && (
              <div className="t-loss font-medium">
                Prop Account Alert: {selectedProp?.firmName} is currently breached ({propMetrics.breachReason}).
              </div>
            )}
            {propMetrics && propMetrics.isDailyWarning && !propMetrics.isBreached && (
              <div>
                Prop Account Warning: {selectedProp?.firmName} has only ${propMetrics.dailyLossRemainingDollar.toFixed(2)} daily loss buffer remaining.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Live Calculated Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 t-card border rounded-xl p-4">
        <div>
          <div className="text-[11px] t-text-muted">Net P&amp;L ($)</div>
          <div className={`text-lg font-mono font-semibold mt-0.5 ${effectivePnl >= 0 ? 't-profit' : 't-loss'}`}>
            {effectivePnl >= 0 ? '+' : ''}${effectivePnl.toFixed(2)}
          </div>
        </div>
        <div>
          <div className="text-[11px] t-text-muted">Net P&amp;L (%)</div>
          <div className={`text-lg font-mono font-semibold mt-0.5 ${effectivePnlPct >= 0 ? 't-profit' : 't-loss'}`}>
            {effectivePnlPct >= 0 ? '+' : ''}{effectivePnlPct}%
          </div>
        </div>
        <div>
          <div className="text-[11px] t-text-muted">Planned R:R</div>
          <div className="text-lg font-mono font-semibold t-text mt-0.5">
            1 : {computed.plannedRR}
          </div>
        </div>
        <div>
          <div className="text-[11px] t-text-muted">Actual R-Multiple</div>
          <div className={`text-lg font-mono font-semibold mt-0.5 ${computed.rMultiple >= 0 ? 't-profit' : 't-loss'}`}>
            {computed.rMultiple >= 0 ? '+' : ''}{computed.rMultiple}R
          </div>
        </div>
        <div>
          <div className="text-[11px] t-text-muted">Risk Amount</div>
          <div className="text-lg font-mono font-semibold t-text mt-0.5">
            ${computed.riskAmount.toFixed(2)}
          </div>
        </div>
        <div>
          <div className="text-[11px] t-text-muted">New Balance</div>
          <div className="text-lg font-mono font-semibold t-accent-text mt-0.5">
            ${effectiveBalanceAfter.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="text-[11px] t-text-muted">Duration / Result</div>
          <div className="text-sm font-mono font-semibold t-text mt-1">
            {formatDuration(durationMinutes)} ·{' '}
            <span
              className={
                effectiveResult === 'Win'
                  ? 't-profit'
                  : effectiveResult === 'Loss'
                  ? 't-loss'
                  : 't-text-muted'
              }
            >
              {effectiveResult}
            </span>
          </div>
        </div>
      </div>

      {/* SECTION 1: EXECUTION & POSITION DETAILS */}
      <section className="t-card border rounded-xl p-6 space-y-5">
        <div className="border-b t-border pb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold t-text">1. Trade Execution &amp; Financials</h2>
            <p className="text-[11px] t-text-muted mt-0.5">
              All fields are optional — fill only what you need and save anytime.
            </p>
          </div>
          <span className="text-xs font-mono t-accent-text">
            MT5 Contract: {mt5Breakdown.contractSize.toLocaleString()} units/lot
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block t-text-muted mb-1.5">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Trading Session</label>
            <div className="grid grid-cols-3 gap-1 t-input border rounded-lg p-1">
              {(['Asian', 'London', 'New York'] as TradingSession[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSession(s)}
                  className={`py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    session === s ? 't-accent-btn' : 't-text-muted'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="t-text-muted">Trading Pair</label>
              <button
                type="button"
                onClick={() => setShowCustomPairInput(!showCustomPairInput)}
                className="text-[11px] t-accent-text hover:underline cursor-pointer"
              >
                {showCustomPairInput ? 'Cancel' : '+ Custom pair'}
              </button>
            </div>
            {showCustomPairInput ? (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={customPairText}
                  onChange={(e) => setCustomPairText(e.target.value)}
                  placeholder="e.g. NAS100"
                  className="flex-1 t-input border rounded-lg px-3 py-2 font-mono uppercase"
                />
                <button
                  type="button"
                  onClick={handleAddCustomPairClick}
                  className="px-3 py-2 t-accent-btn rounded-lg font-medium cursor-pointer"
                >
                  Add
                </button>
              </div>
            ) : (
              <select
                value={pair}
                onChange={(e) => setPair(e.target.value)}
                className="w-full t-input border rounded-lg px-3 py-2 font-mono"
              >
                {pairs.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Direction</label>
            <div className="grid grid-cols-2 gap-1 t-input border rounded-lg p-1">
              {(['Buy', 'Sell'] as TradeDirection[]).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => setDirection(dir)}
                  className={`py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer border ${
                    direction === dir
                      ? dir === 'Buy'
                        ? 't-profit-box'
                        : 't-loss-box'
                      : 'border-transparent t-text-muted'
                  }`}
                >
                  {dir}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Account</label>
            <select
              value={propAccountId}
              onChange={(e) => handleSelectPropAccount(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              <option value="">Personal Account (${computeLiveAccountBalance(profile.accountBalance || 10000, '', propAccounts, trades).toLocaleString()})</option>
              {propAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.firmName} · {acc.challengePhase || acc.accountType} (${calculatePropAccountMetrics(acc, trades, effectiveDate, profile.warningThresholdPct).equity.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="t-text-muted">Account Balance ($)</label>
              {hasManuallyEditedBalance && !editingTrade ? (
                <button
                  type="button"
                  onClick={() => {
                    setHasManuallyEditedBalance(false);
                    setAccountBalance(String(liveAutoBalance));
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
              placeholder={String(liveAutoBalance)}
              value={accountBalance}
              onChange={(e) => {
                setHasManuallyEditedBalance(true);
                setAccountBalance(e.target.value);
              }}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Entry Time</label>
            <input
              type="time"
              value={entryTime}
              onChange={(e) => setEntryTime(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Exit Time</label>
            <input
              type="time"
              value={exitTime}
              onChange={(e) => setExitTime(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Entry Price</label>
            <input
              type="number"
              step="any"
              placeholder="Optional"
              value={entryPrice}
              onChange={(e) => setEntryPrice(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Stop Loss</label>
            <input
              type="number"
              step="any"
              placeholder="Optional"
              value={stopLoss}
              onChange={(e) => setStopLoss(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Take Profit</label>
            <input
              type="number"
              step="any"
              placeholder="Optional"
              value={takeProfit}
              onChange={(e) => setTakeProfit(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Exit Price</label>
            <input
              type="number"
              step="any"
              placeholder="Optional"
              value={exitPrice}
              onChange={(e) => setExitPrice(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Risk Percentage (%)</label>
            <input
              type="number"
              step="0.05"
              placeholder="Optional"
              value={riskPct}
              onChange={(e) => setRiskPct(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between mb-1.5">
              <label className="t-text-muted">MT5 Lot Size</label>
              <button
                type="button"
                onClick={handleAutoLotSize}
                className="text-[11px] t-accent-text hover:underline cursor-pointer"
              >
                Auto from risk %
              </button>
            </div>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="0.01"
              value={lotSize}
              onChange={(e) => setLotSize(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
            <div className="flex flex-wrap gap-1 mt-1.5">
              {['0.01', '0.02', '0.05', '0.10', '0.25', '0.50', '1.00'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLotSize(preset)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono border cursor-pointer transition-colors ${
                    lotSize === preset ? 't-accent-chip font-semibold' : 't-input t-text-muted'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Manual P&amp;L ($) Override</label>
            <input
              type="number"
              step="any"
              placeholder={`Auto: $${computed.pnlDollar}`}
              value={manualPnlOverride}
              onChange={(e) => setManualPnlOverride(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Trade Result</label>
            <select
              value={resultOverride}
              onChange={(e) => setResultOverride(e.target.value as TradeResult | 'auto')}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              <option value="auto">Auto ({effectiveResult})</option>
              <option value="Win">Win</option>
              <option value="Loss">Loss</option>
              <option value="Breakeven">Breakeven</option>
              <option value="CTC">CTC (Closed To Cost)</option>
            </select>
          </div>
        </div>

        {/* Live MT5 Lot Value Reference Bar */}
        <div className="t-card-alt border rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span className="t-text-muted">
            MT5 {pair} ({mt5Breakdown.moveLabel}):
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <span className="t-text">
              0.01 lot = <strong className="t-accent-text">${mt5Breakdown.dollarAt001.toFixed(2)}</strong>
            </span>
            <span className="t-text">
              0.05 lot = <strong className="t-accent-text">${mt5Breakdown.dollarAt005.toFixed(2)}</strong>
            </span>
            <span className="t-text">
              1.00 lot = <strong className="t-accent-text">${mt5Breakdown.dollarAt100.toFixed(2)}</strong>
            </span>
            {numLot > 0 && (
              <span className="t-profit font-semibold">
                Current {numLot} lot = ${mt5Breakdown.dollarAtLot.toFixed(2)} / {mt5Breakdown.moveLabel}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 2: SMC & ICT TRADE ANALYSIS */}
      <section className="t-card border rounded-xl p-6 space-y-5">
        <div className="border-b t-border pb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold t-text">2. SMC &amp; ICT Technical Analysis</h2>
          <div className="flex items-center gap-2 text-xs">
            <span className="t-text-muted">Setup Quality:</span>
            {(['A+', 'A', 'B', 'C'] as SetupQuality[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setSetupQuality(q)}
                className={`px-2.5 py-1 rounded font-mono font-semibold border transition-colors cursor-pointer ${
                  setupQuality === q ? 't-accent-btn border-transparent' : 't-input t-text-muted'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block t-text-muted mb-1.5">Weekly Bias</label>
            <select
              value={weeklyBias}
              onChange={(e) => setWeeklyBias(e.target.value as BiasDirection)}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              <option value="Bullish">Bullish</option>
              <option value="Bearish">Bearish</option>
              <option value="Range">Range</option>
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Daily Bias</label>
            <select
              value={dailyBias}
              onChange={(e) => setDailyBias(e.target.value as BiasDirection)}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              <option value="Bullish">Bullish</option>
              <option value="Bearish">Bearish</option>
              <option value="Range">Range</option>
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">4H Bias</label>
            <select
              value={h4Bias}
              onChange={(e) => setH4Bias(e.target.value as BiasDirection)}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              <option value="Bullish">Bullish</option>
              <option value="Bearish">Bearish</option>
              <option value="Range">Range</option>
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Market Structure</label>
            <select
              value={marketStructure}
              onChange={(e) => setMarketStructure(e.target.value as MarketStructureType)}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              <option value="Bullish">Bullish</option>
              <option value="Bearish">Bearish</option>
              <option value="Consolidation">Consolidation</option>
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Premium / Discount Zone</label>
            <select
              value={pdArrayZone}
              onChange={(e) => setPdArrayZone(e.target.value as PdZoneType)}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              <option value="Discount">Discount</option>
              <option value="Premium">Premium</option>
              <option value="Equilibrium">Equilibrium</option>
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Previous Day High / Low (PDH/PDL)</label>
            <select
              value={pdhPdl}
              onChange={(e) => setPdhPdl(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              <option value="PDL Swept">PDL Swept</option>
              <option value="PDH Swept">PDH Swept</option>
              <option value="Targeting PDH">Targeting PDH</option>
              <option value="Targeting PDL">Targeting PDL</option>
              <option value="Both">Both Swept</option>
              <option value="Neither">Neither</option>
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Previous Week High / Low (PWH/PWL)</label>
            <select
              value={pwhPwl}
              onChange={(e) => setPwhPwl(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              <option value="PWL Swept">PWL Swept</option>
              <option value="PWH Swept">PWH Swept</option>
              <option value="Targeting PWH">Targeting PWH</option>
              <option value="Targeting PWL">Targeting PWL</option>
              <option value="Both">Both Swept</option>
              <option value="Neither">Neither</option>
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Entry Timeframe</label>
            <select
              value={entryTimeframe}
              onChange={(e) => setEntryTimeframe(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            >
              {ENTRY_TIMEFRAMES.map((tf) => (
                <option key={tf} value={tf}>{tf}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Structure Events Multi-select */}
        <div className="text-xs space-y-2">
          <label className="block t-text-muted">Structure Events (BOS / CHOCH / MSS)</label>
          <div className="flex flex-wrap gap-2">
            {STRUCTURE_EVENTS.map((ev) => {
              const active = structureEvents.includes(ev);
              return (
                <button
                  key={ev}
                  type="button"
                  onClick={() => toggleItem(structureEvents, setStructureEvents, ev)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    active ? 't-accent-chip font-semibold' : 't-input t-text-muted'
                  }`}
                >
                  {ev}
                </button>
              );
            })}
          </div>
        </div>

        {/* Entry Models Multi-select */}
        <div className="text-xs space-y-2">
          <label className="block t-text-muted">
            SMC / ICT Entry Model &amp; Confluences ({entryModels.length} selected)
          </label>
          <div className="flex flex-wrap gap-2">
            {SMC_ENTRY_MODELS.map((model) => {
              const active = entryModels.includes(model);
              return (
                <button
                  key={model}
                  type="button"
                  onClick={() => toggleItem(entryModels, setEntryModels, model)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    active ? 't-profit-box font-semibold' : 't-input t-text-muted'
                  }`}
                >
                  {model}
                </button>
              );
            })}
          </div>
        </div>

        {/* Specific POI, Liquidity, Macro & News */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block t-text-muted mb-1.5">Higher Timeframe POI (HTF POI)</label>
            <input
              type="text"
              placeholder="e.g. 4H Bullish OB + Daily FVG"
              value={htfPoi}
              onChange={(e) => setHtfPoi(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">LTF Confirmation</label>
            <input
              type="text"
              placeholder="e.g. 1m CISD + iFVG displacement"
              value={ltfConfirmation}
              onChange={(e) => setLtfConfirmation(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Liquidity Pools</label>
            <input
              type="text"
              placeholder="e.g. Asian Low + Equal Lows"
              value={liquidityPools}
              onChange={(e) => setLiquidityPools(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Liquidity Taken</label>
            <input
              type="text"
              placeholder="e.g. London Session Low SSL"
              value={liquidityTaken}
              onChange={(e) => setLiquidityTaken(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Market Structure Alignment</label>
            <select
              value={msAlignment}
              onChange={(e) => setMsAlignment(e.target.value as 'Aligned' | 'Counter-Trend' | 'Internal')}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              <option value="Aligned">Aligned with HTF</option>
              <option value="Internal">Internal Retracement</option>
              <option value="Counter-Trend">Counter-Trend Scalp</option>
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Displacement Confirmed</label>
            <button
              type="button"
              onClick={() => setDisplacementConfirmed(!displacementConfirmed)}
              className={`w-full px-3 py-2 rounded-lg border font-medium text-left transition-colors cursor-pointer ${
                displacementConfirmed ? 't-profit-box' : 't-input t-text-muted'
              }`}
            >
              {displacementConfirmed ? 'Yes — Energetic Displacement Present' : 'No Displacement'}
            </button>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">DXY Direction</label>
            <select
              value={dxyDirection}
              onChange={(e) => setDxyDirection(e.target.value as 'Bullish' | 'Bearish' | 'Neutral')}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              <option value="Bullish">Bullish</option>
              <option value="Bearish">Bearish</option>
              <option value="Neutral">Neutral / Unchecked</option>
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">US10Y Yield Direction</label>
            <select
              value={us10yDirection}
              onChange={(e) => setUs10yDirection(e.target.value as 'Bullish' | 'Bearish' | 'Neutral')}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              <option value="Bullish">Bullish (Rising Yields)</option>
              <option value="Bearish">Bearish (Falling Yields)</option>
              <option value="Neutral">Neutral / Unchecked</option>
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">News Event</label>
            <input
              type="text"
              placeholder="e.g. CPI, NFP, FOMC, No Red Folder"
              value={newsEvent}
              onChange={(e) => setNewsEvent(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            />
          </div>
        </div>
      </section>

      {/* SECTION 3: CHART SCREENSHOT MANAGEMENT */}
      <section className="t-card border rounded-xl p-6 space-y-4">
        <div className="border-b t-border pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold t-text">3. Categorized Chart Screenshots</h2>
            <p className="text-xs t-text-muted mt-0.5">
              Attach before/after execution charts, HTF bias markups, and SL/TP management screenshots (auto-compressed).
            </p>
          </div>
          <span className="text-xs font-mono t-text-muted">{pendingShots.length} / 10 attached</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs items-end">
          <div>
            <label className="block t-text-muted mb-1.5">Screenshot Category</label>
            <select
              value={shotCategory}
              onChange={(e) => setShotCategory(e.target.value as ScreenshotCategory)}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              {SCREENSHOT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Caption (Optional)</label>
            <input
              type="text"
              placeholder="e.g. 15m NY Killzone sweep & FVG entry"
              value={shotCaption}
              onChange={(e) => setShotCaption(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleScreenshotUpload}
              className="hidden"
              id="chart-upload-input"
            />
            <label
              htmlFor="chart-upload-input"
              className="w-full px-4 py-2 t-card-alt border t-border t-text t-hover-row rounded-lg font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Camera className="w-4 h-4 t-accent-text" />
              {isCompressing ? 'Compressing...' : 'Upload Chart Screenshots'}
            </label>
          </div>
        </div>

        {pendingShots.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {pendingShots.map((shot) => (
              <div
                key={shot.id}
                className="t-card-alt border rounded-lg overflow-hidden"
              >
                <div className="aspect-video bg-black relative">
                  <img
                    src={shot.dataUrl}
                    alt={shot.caption || shot.category}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveShot(shot.id)}
                    aria-label="Remove screenshot"
                    className="absolute top-2 right-2 p-1.5 bg-black/75 hover:bg-red-600 text-white rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-2.5 text-xs flex items-center justify-between gap-2">
                  <div className="truncate">
                    <span className="t-accent-text font-medium">{shot.category}</span>
                    {shot.caption && (
                      <span className="t-text-muted"> · {shot.caption}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 4: TRADING PSYCHOLOGY, MISTAKES & REVIEW */}
      <section className="t-card border rounded-xl p-6 space-y-5">
        <div className="border-b t-border pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-base font-semibold t-text">4. Trading Psychology, Mistakes &amp; Review</h2>
          <div className="flex items-center gap-3 text-xs">
            <label className="t-text-muted">Review Classification:</label>
            <select
              value={reviewStatus}
              onChange={(e) => setReviewStatus(e.target.value as ReviewStatus)}
              className="t-input border rounded-lg px-2.5 py-1.5"
            >
              <option value="Perfect execution">Perfect execution</option>
              <option value="Valid setup but poor execution">Valid setup but poor execution</option>
              <option value="Invalid setup">Invalid setup</option>
              <option value="Missed trade">Missed trade</option>
              <option value="No trade">No trade</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
          <div>
            <label className="block t-text-muted mb-1.5">Emotion Before Entry</label>
            <select
              value={emotionBefore}
              onChange={(e) => setEmotionBefore(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              {EMOTION_OPTIONS.map((em) => (
                <option key={em} value={em}>{em}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Emotion During Trade</label>
            <select
              value={emotionDuring}
              onChange={(e) => setEmotionDuring(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              {EMOTION_OPTIONS.map((em) => (
                <option key={em} value={em}>{em}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Emotion After Trade</label>
            <select
              value={emotionAfter}
              onChange={(e) => setEmotionAfter(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            >
              {EMOTION_OPTIONS.map((em) => (
                <option key={em} value={em}>{em}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Discipline Score ({disciplineScore}/10)</label>
            <input
              type="range"
              min={1}
              max={10}
              value={disciplineScore}
              onChange={(e) => setDisciplineScore(Number(e.target.value))}
              className="w-full mt-2"
              style={{ accentColor: 'var(--t-accent)' }}
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Execution Grade</label>
            <select
              value={executionGrade}
              onChange={(e) => setExecutionGrade(e.target.value as ExecutionGrade)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            >
              {(['A+', 'A', 'B', 'C', 'D', 'F'] as ExecutionGrade[]).map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Followed Trading Rules?</label>
            <div className="grid grid-cols-2 gap-1 t-input border rounded-lg p-1">
              <button
                type="button"
                onClick={() => setFollowedRules(true)}
                className={`py-1.5 rounded text-xs font-medium cursor-pointer border ${
                  followedRules ? 't-profit-box' : 'border-transparent t-text-muted'
                }`}
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setFollowedRules(false)}
                className={`py-1.5 rounded text-xs font-medium cursor-pointer border ${
                  !followedRules ? 't-loss-box' : 'border-transparent t-text-muted'
                }`}
              >
                No
              </button>
            </div>
          </div>
        </div>

        {/* Mistakes Checklist */}
        <div className="text-xs space-y-2">
          <label className="block t-text-muted">
            Mistakes Made ({mistakes.length === 0 ? 'None recorded' : `${mistakes.length} flagged`})
          </label>
          <div className="flex flex-wrap gap-2">
            {MISTAKE_TAGS.map((m) => {
              const active = mistakes.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleItem(mistakes, setMistakes, m)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    active ? 't-loss-box font-semibold' : 't-input t-text-muted'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes & Lessons Learned */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block t-text-muted mb-1.5">Trade Plan &amp; Execution Notes</label>
            <textarea
              rows={4}
              placeholder="Write your narrative: liquidity draw, entry trigger, partial management..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block t-text-muted mb-1.5">Lessons Learned &amp; Actionable Adjustments</label>
            <textarea
              rows={4}
              placeholder="What did this trade teach you? How will you execute better next time?"
              value={lessonsLearned}
              onChange={(e) => setLessonsLearned(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            />
          </div>
        </div>
      </section>

      <div className="flex items-center justify-end gap-3">
        {editingTrade && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="px-4 py-2.5 text-xs font-medium t-card-alt border t-border t-text rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <X className="w-4 h-4" />
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSaving}
          className="px-6 py-2.5 text-xs font-semibold t-accent-btn rounded-lg transition-colors cursor-pointer flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          {isSaving ? 'Saving...' : editingTrade ? 'Save Changes' : 'Save Trade Entry'}
        </button>
      </div>
    </form>
  );
};
