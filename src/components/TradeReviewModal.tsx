import React, { useState } from 'react';
import {
  CheckCircle2,
  Columns2,
  Edit3,
  Maximize2,
  X,
  XCircle,
} from 'lucide-react';
import {
  PropAccount,
  ReviewStatus,
  Trade,
  TradeScreenshot,
} from '../types/trading';
import { formatDuration } from '../utils/tradingMath';

interface TradeReviewModalProps {
  trade: Trade;
  screenshots: TradeScreenshot[];
  propAccounts: PropAccount[];
  onClose: () => void;
  onEdit: (trade: Trade) => void;
  onUpdateReviewStatus: (trade: Trade, status: ReviewStatus) => Promise<void>;
}

const REVIEW_STATUSES: ReviewStatus[] = [
  'Perfect execution',
  'Valid setup but poor execution',
  'Invalid setup',
  'Missed trade',
  'No trade',
];

export const TradeReviewModal: React.FC<TradeReviewModalProps> = ({
  trade,
  screenshots,
  propAccounts,
  onClose,
  onEdit,
  onUpdateReviewStatus,
}) => {
  const [enlargedShot, setEnlargedShot] = useState<TradeScreenshot | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [leftShotId, setLeftShotId] = useState<string>(screenshots[0]?.id || '');
  const [rightShotId, setRightShotId] = useState<string>(
    screenshots[1]?.id || screenshots[0]?.id || ''
  );

  const propAccount = propAccounts.find((a) => a.id === trade.propAccountId);
  const leftShot = screenshots.find((s) => s.id === leftShotId) || screenshots[0];
  const rightShot = screenshots.find((s) => s.id === rightShotId) || screenshots[1] || screenshots[0];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div
        className="border t-border rounded-xl w-full max-w-5xl max-h-[92vh] overflow-y-auto shadow-2xl t-text"
        style={{ backgroundColor: 'var(--t-bg-solid)' }}
      >
        {/* Top Bar */}
        <div
          className="sticky top-0 z-20 border-b t-border px-6 py-4 flex flex-wrap items-center justify-between gap-3"
          style={{ backgroundColor: 'var(--t-bg-solid)' }}
        >
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-semibold t-text font-mono">
                {trade.pair} · {trade.direction}
              </h2>
              <span
                className={`text-sm font-mono font-semibold ${
                  trade.pnlDollar >= 0 ? 't-profit' : 't-loss'
                }`}
              >
                {trade.pnlDollar >= 0 ? '+' : ''}${trade.pnlDollar.toFixed(2)} ({trade.rMultiple >= 0 ? '+' : ''}{trade.rMultiple}R)
              </span>
            </div>
            <div className="text-xs t-text-muted mt-0.5">
              {trade.date} · {trade.session} Session · {trade.entryTime}–{trade.exitTime} ({formatDuration(trade.durationMinutes)})
              {propAccount ? ` · ${propAccount.firmName}` : ' · Personal Account'}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onEdit(trade)}
              className="px-3 py-1.5 text-xs font-medium t-card-alt border t-border t-text t-hover-row rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Trade
            </button>
            <button
              onClick={onClose}
              aria-label="Close review"
              className="p-2 t-text-muted hover:text-[var(--t-text)] rounded-lg border t-border cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Review Classification Selector */}
          <div className="t-card border rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="t-text-muted font-medium">Trade Review Classification</span>
              <span className="t-text-muted font-mono">
                Execution Grade: <strong className="t-text">{trade.psychology.executionGrade}</strong> · Discipline: <strong className="t-text">{trade.psychology.disciplineScore}/10</strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {REVIEW_STATUSES.map((st) => {
                const active = trade.psychology.reviewStatus === st;
                return (
                  <button
                    key={st}
                    onClick={() => onUpdateReviewStatus(trade, st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active ? 't-accent-btn border-transparent' : 't-input t-text-muted'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Planned vs Actual Execution Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="t-card border rounded-xl p-5 space-y-3 text-xs">
              <h3 className="text-sm font-semibold t-text border-b t-border pb-2">
                Original Trade Plan &amp; SMC Context
              </h3>
              <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                <div className="t-text-muted">HTF Bias (W / D / 4H)</div>
                <div className="t-text font-mono">
                  {trade.smcAnalysis.weeklyBias} / {trade.smcAnalysis.dailyBias} / {trade.smcAnalysis.h4Bias}
                </div>

                <div className="t-text-muted">Market Structure</div>
                <div className="t-text">
                  {trade.smcAnalysis.marketStructure} ({trade.smcAnalysis.structureEvents.join(', ') || '—'})
                </div>

                <div className="t-text-muted">PD Array Zone</div>
                <div className="t-text">{trade.smcAnalysis.pdArrayZone}</div>

                <div className="t-text-muted">PDH/PDL · PWH/PWL</div>
                <div className="t-text">{trade.smcAnalysis.pdhPdl} · {trade.smcAnalysis.pwhPwl}</div>

                <div className="t-text-muted">HTF POI</div>
                <div className="t-text">{trade.smcAnalysis.htfPoi || '—'}</div>

                <div className="t-text-muted">LTF Confirmation ({trade.smcAnalysis.entryTimeframe})</div>
                <div className="t-text">{trade.smcAnalysis.ltfConfirmation || '—'}</div>

                <div className="t-text-muted">Entry Models</div>
                <div className="t-accent-text">{trade.smcAnalysis.entryModels.join(', ') || '—'}</div>

                <div className="t-text-muted">Liquidity Taken</div>
                <div className="t-text">{trade.smcAnalysis.liquidityTaken || '—'}</div>

                <div className="t-text-muted">Macro (DXY / US10Y / News)</div>
                <div className="t-text">
                  {trade.smcAnalysis.dxyDirection} / {trade.smcAnalysis.us10yDirection}
                  {trade.smcAnalysis.newsEvent ? ` · ${trade.smcAnalysis.newsEvent}` : ''}
                </div>

                <div className="t-text-muted">Setup Quality</div>
                <div className="t-text font-mono font-semibold">{trade.smcAnalysis.setupQuality}</div>
              </div>
            </div>

            <div className="t-card border rounded-xl p-5 space-y-3 text-xs">
              <h3 className="text-sm font-semibold t-text border-b t-border pb-2">
                Actual Execution &amp; R:R Comparison
              </h3>

              <div className="grid grid-cols-2 gap-3 t-card-alt border rounded-lg p-3">
                <div>
                  <div className="t-text-muted">Planned R:R</div>
                  <div className="text-lg font-mono font-semibold t-text mt-0.5">
                    1 : {trade.plannedRR}
                  </div>
                </div>
                <div>
                  <div className="t-text-muted">Actual R-Multiple</div>
                  <div
                    className={`text-lg font-mono font-semibold mt-0.5 ${
                      trade.rMultiple >= 0 ? 't-profit' : 't-loss'
                    }`}
                  >
                    {trade.rMultiple >= 0 ? '+' : ''}{trade.rMultiple}R
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                <div className="t-text-muted">Entry / Exit Price</div>
                <div className="t-text font-mono">{trade.entryPrice} → {trade.exitPrice}</div>

                <div className="t-text-muted">Stop Loss / Take Profit</div>
                <div className="t-text font-mono">{trade.stopLoss} / {trade.takeProfit}</div>

                <div className="t-text-muted">Lot Size / Risk</div>
                <div className="t-text font-mono">
                  {trade.lotSize} lots · {trade.riskPct}% (${trade.riskAmount.toFixed(2)})
                </div>

                <div className="t-text-muted">Balance Impact</div>
                <div className="t-text font-mono">
                  ${trade.accountBalanceBefore.toLocaleString()} → ${trade.accountBalanceAfter.toLocaleString()}
                </div>

                <div className="t-text-muted">Followed Trading Rules</div>
                <div className="flex items-center gap-1.5">
                  {trade.psychology.followedRules ? (
                    <span className="t-profit inline-flex items-center gap-1 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Yes
                    </span>
                  ) : (
                    <span className="t-loss inline-flex items-center gap-1 font-medium">
                      <XCircle className="w-3.5 h-3.5" /> Rules Broken
                    </span>
                  )}
                </div>

                <div className="t-text-muted">Emotions (Pre / Mid / Post)</div>
                <div className="t-text">
                  {trade.psychology.emotionBefore} → {trade.psychology.emotionDuring} → {trade.psychology.emotionAfter}
                </div>

                <div className="t-text-muted">Mistakes Flagged</div>
                <div className={trade.psychology.mistakes.length > 0 ? 't-loss' : 't-profit'}>
                  {trade.psychology.mistakes.length > 0
                    ? trade.psychology.mistakes.join(', ')
                    : 'No mistakes recorded'}
                </div>
              </div>
            </div>
          </div>

          {/* Notes & Lessons Learned */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="t-card border rounded-xl p-5 space-y-2">
              <h3 className="text-sm font-semibold t-text">Trade Notes</h3>
              <p className="t-text-muted whitespace-pre-wrap leading-relaxed">
                {trade.psychology.notes || 'No execution notes recorded.'}
              </p>
            </div>
            <div className="t-card border rounded-xl p-5 space-y-2">
              <h3 className="text-sm font-semibold t-text">Lessons Learned</h3>
              <p className="t-text-muted whitespace-pre-wrap leading-relaxed">
                {trade.psychology.lessonsLearned || 'No lessons recorded yet.'}
              </p>
            </div>
          </div>

          {/* Screenshots Gallery & Side-by-Side Comparison */}
          <div className="t-card border rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b t-border pb-3">
              <h3 className="text-sm font-semibold t-text">
                Chart Screenshots ({screenshots.length})
              </h3>
              {screenshots.length >= 2 && (
                <button
                  onClick={() => setCompareMode(!compareMode)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border flex items-center gap-1.5 cursor-pointer ${
                    compareMode ? 't-accent-btn border-transparent' : 't-input t-text'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  {compareMode ? 'Exit Side-by-Side Compare' : 'Compare Before & After'}
                </button>
              )}
            </div>

            {screenshots.length === 0 ? (
              <p className="text-xs t-text-muted">
                No chart screenshots attached to this trade. Click &quot;Edit Trade&quot; to upload screenshots.
              </p>
            ) : compareMode ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <select
                    value={leftShot?.id || ''}
                    onChange={(e) => setLeftShotId(e.target.value)}
                    className="w-full t-input border rounded-lg px-3 py-1.5 text-xs"
                  >
                    {screenshots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.category} {s.caption ? `— ${s.caption}` : ''}
                      </option>
                    ))}
                  </select>
                  {leftShot && (
                    <img
                      src={leftShot.dataUrl}
                      alt={leftShot.category}
                      onClick={() => setEnlargedShot(leftShot)}
                      className="w-full rounded-lg border t-border cursor-zoom-in"
                    />
                  )}
                </div>

                <div className="space-y-2">
                  <select
                    value={rightShot?.id || ''}
                    onChange={(e) => setRightShotId(e.target.value)}
                    className="w-full t-input border rounded-lg px-3 py-1.5 text-xs"
                  >
                    {screenshots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.category} {s.caption ? `— ${s.caption}` : ''}
                      </option>
                    ))}
                  </select>
                  {rightShot && (
                    <img
                      src={rightShot.dataUrl}
                      alt={rightShot.category}
                      onClick={() => setEnlargedShot(rightShot)}
                      className="w-full rounded-lg border t-border cursor-zoom-in"
                    />
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {screenshots.map((shot) => (
                  <div
                    key={shot.id}
                    className="t-card-alt border rounded-lg overflow-hidden group"
                  >
                    <div
                      onClick={() => setEnlargedShot(shot)}
                      className="aspect-video relative cursor-zoom-in bg-black"
                    >
                      <img
                        src={shot.dataUrl}
                        alt={shot.caption || shot.category}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2 right-2 p-1.5 bg-black/70 text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity">
                        <Maximize2 className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <div className="p-2.5 text-xs">
                      <div className="t-accent-text font-medium">{shot.category}</div>
                      {shot.caption && (
                        <div className="t-text-muted truncate mt-0.5">{shot.caption}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Enlarged Fullscreen Lightbox */}
      {enlargedShot && (
        <div
          onClick={() => setEnlargedShot(null)}
          className="fixed inset-0 z-[60] bg-black/95 flex flex-col items-center justify-center p-4"
        >
          <div className="w-full max-w-6xl flex items-center justify-between text-xs text-slate-300 mb-3">
            <span>
              <strong className="text-white">{enlargedShot.category}</strong>
              {enlargedShot.caption ? ` · ${enlargedShot.caption}` : ''}
            </span>
            <button
              onClick={() => setEnlargedShot(null)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg cursor-pointer"
            >
              Close
            </button>
          </div>
          <img
            src={enlargedShot.dataUrl}
            alt={enlargedShot.category}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[85vh] object-contain rounded-lg border border-slate-800"
          />
        </div>
      )}
    </div>
  );
};
