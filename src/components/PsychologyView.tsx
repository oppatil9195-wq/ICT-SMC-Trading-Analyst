import React, { useMemo, useState } from 'react';
import { Eye } from 'lucide-react';
import { MISTAKE_TAGS, Trade } from '../types/trading';

interface PsychologyViewProps {
  trades: Trade[];
  onReviewTrade: (trade: Trade) => void;
}

export const PsychologyView: React.FC<PsychologyViewProps> = ({ trades, onReviewTrade }) => {
  const [emotionPhase, setEmotionPhase] = useState<'before' | 'during' | 'after'>('before');

  const summary = useMemo(() => {
    const count = trades.length;
    const avgDiscipline =
      count > 0
        ? Number(
            (trades.reduce((s, t) => s + (t.psychology.disciplineScore || 0), 0) / count).toFixed(1)
          )
        : 0;
    const followedCount = trades.filter((t) => t.psychology.followedRules).length;
    const ruleAdherencePct = count > 0 ? Number(((followedCount / count) * 100).toFixed(1)) : 0;

    const mistakeStats = MISTAKE_TAGS.map((tag) => {
      const matched = trades.filter((t) => t.psychology.mistakes.includes(tag));
      const pnl = matched.reduce((s, t) => s + t.pnlDollar, 0);
      return {
        tag,
        count: matched.length,
        netPnl: Number(pnl.toFixed(2)),
      };
    })
      .filter((m) => m.count > 0)
      .sort((a, b) => a.netPnl - b.netPnl);

    const ruleBrokenTrades = trades.filter((t) => !t.psychology.followedRules);
    const ruleBrokenPnl = Number(
      ruleBrokenTrades.reduce((s, t) => s + t.pnlDollar, 0).toFixed(2)
    );

    const gradeCounts: Record<string, number> = { 'A+': 0, A: 0, B: 0, C: 0, D: 0, F: 0 };
    trades.forEach((t) => {
      gradeCounts[t.psychology.executionGrade] =
        (gradeCounts[t.psychology.executionGrade] || 0) + 1;
    });

    const reviewCounts = new Map<string, number>();
    trades.forEach((t) => {
      const k = t.psychology.reviewStatus;
      reviewCounts.set(k, (reviewCounts.get(k) || 0) + 1);
    });

    const emotionMap = new Map<string, { count: number; wins: number; pnl: number }>();
    trades.forEach((t) => {
      const em =
        emotionPhase === 'before'
          ? t.psychology.emotionBefore
          : emotionPhase === 'during'
          ? t.psychology.emotionDuring
          : t.psychology.emotionAfter;
      const cur = emotionMap.get(em) || { count: 0, wins: 0, pnl: 0 };
      cur.count += 1;
      if (t.result === 'Win' || t.pnlDollar > 0) cur.wins += 1;
      cur.pnl = Number((cur.pnl + t.pnlDollar).toFixed(2));
      emotionMap.set(em, cur);
    });

    const emotionRows = Array.from(emotionMap.entries())
      .map(([emotion, val]) => ({
        emotion,
        ...val,
        winRate: val.count > 0 ? Number(((val.wins / val.count) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      avgDiscipline,
      ruleAdherencePct,
      followedCount,
      ruleBrokenTrades: ruleBrokenTrades.length,
      ruleBrokenPnl,
      mistakeStats,
      gradeCounts,
      reviewCounts: Array.from(reviewCounts.entries()),
      emotionRows,
    };
  }, [trades, emotionPhase]);

  const lessonsFeed = useMemo(
    () =>
      [...trades]
        .filter((t) => t.psychology.lessonsLearned || t.psychology.notes || t.psychology.mistakes.length > 0)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [trades]
  );

  return (
    <div className="space-y-6 pb-10">
      <div className="border-b t-border pb-4">
        <h1 className="text-2xl font-semibold t-text tracking-tight">
          Trading Psychology &amp; Mistake Audit
        </h1>
        <p className="text-sm t-text-muted mt-1">
          Identify recurring behavioral leaks, track discipline scores, and quantify the dollar impact of emotional mistakes.
        </p>
      </div>

      {/* Top Psychology KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Average Discipline Score</div>
          <div className="text-2xl font-mono font-semibold t-accent-text mt-1">
            {summary.avgDiscipline} <span className="text-sm t-text-muted">/ 10</span>
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Rule Adherence Rate</div>
          <div className="text-2xl font-mono font-semibold t-profit mt-1">
            {summary.ruleAdherencePct}%
          </div>
          <div className="text-[11px] t-text-muted mt-1">
            {summary.followedCount} of {trades.length} trades followed plan
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Cost of Breaking Rules</div>
          <div
            className={`text-2xl font-mono font-semibold mt-1 ${
              summary.ruleBrokenPnl >= 0 ? 't-text' : 't-loss'
            }`}
          >
            {summary.ruleBrokenPnl >= 0 ? '+' : ''}${summary.ruleBrokenPnl.toLocaleString()}
          </div>
          <div className="text-[11px] t-text-muted mt-1">
            Across {summary.ruleBrokenTrades} rule-breaking trades
          </div>
        </div>

        <div className="t-card border rounded-xl p-4">
          <div className="t-text-muted">Execution Grade Mix</div>
          <div className="flex items-center gap-2 mt-2 font-mono text-xs">
            {Object.entries(summary.gradeCounts).map(([grade, count]) => (
              <div key={grade} className="text-center">
                <div className="t-text-muted">{grade}</div>
                <div className="t-text font-semibold">{count}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mistakes Cost Matrix + Emotion Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="t-card border rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold t-text border-b t-border pb-3">
            Mistake Frequency &amp; P&amp;L Impact
          </h2>
          {summary.mistakeStats.length === 0 ? (
            <p className="text-xs t-text-muted">
              No execution mistakes flagged yet. Tag mistakes when logging or editing trades to expose recurring leaks.
            </p>
          ) : (
            <div className="divide-y t-divide text-xs">
              {summary.mistakeStats.map((m) => (
                <div key={m.tag} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium t-text">{m.tag}</div>
                    <div className="t-text-muted font-mono text-[11px]">
                      Triggered {m.count} {m.count === 1 ? 'time' : 'times'}
                    </div>
                  </div>
                  <div
                    className={`font-mono font-semibold ${
                      m.netPnl >= 0 ? 't-profit' : 't-loss'
                    }`}
                  >
                    {m.netPnl >= 0 ? '+' : ''}${m.netPnl.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="t-card border rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b t-border pb-3">
            <h2 className="text-base font-semibold t-text">Performance by Emotional State</h2>
            <div className="flex gap-1 t-input border rounded-lg p-1 text-xs">
              {(['before', 'during', 'after'] as const).map((ph) => (
                <button
                  key={ph}
                  onClick={() => setEmotionPhase(ph)}
                  className={`px-2.5 py-1 rounded capitalize cursor-pointer ${
                    emotionPhase === ph ? 't-accent-btn' : 't-text-muted'
                  }`}
                >
                  {ph}
                </button>
              ))}
            </div>
          </div>

          {summary.emotionRows.length === 0 ? (
            <p className="text-xs t-text-muted">Log trades to correlate emotional states with profitability.</p>
          ) : (
            <div className="divide-y t-divide text-xs">
              {summary.emotionRows.map((row) => (
                <div key={row.emotion} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium t-text">{row.emotion}</div>
                    <div className="t-text-muted font-mono text-[11px]">
                      {row.count} trades · {row.winRate}% win rate
                    </div>
                  </div>
                  <div
                    className={`font-mono font-semibold ${
                      row.pnl >= 0 ? 't-profit' : 't-loss'
                    }`}
                  >
                    {row.pnl >= 0 ? '+' : ''}${row.pnl.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lessons Learned Feed */}
      <div className="t-card border rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold t-text border-b t-border pb-3">
          Execution Notes &amp; Lessons Learned Journal
        </h2>
        {lessonsFeed.length === 0 ? (
          <p className="text-xs t-text-muted">
            Your post-trade reflections and lessons learned will appear here for structured review.
          </p>
        ) : (
          <div className="divide-y t-divide">
            {lessonsFeed.map((t) => (
              <div key={t.id} className="py-4 first:pt-0 last:pb-0 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="t-text font-semibold">{t.date}</span>
                    <span className="t-text-muted">·</span>
                    <span className="t-accent-text font-semibold">{t.pair} {t.direction}</span>
                    <span className="t-text-muted">·</span>
                    <span className={t.pnlDollar >= 0 ? 't-profit' : 't-loss'}>
                      {t.pnlDollar >= 0 ? '+' : ''}${t.pnlDollar.toFixed(2)}
                    </span>
                    <span className="t-text-muted">·</span>
                    <span className="t-text">Discipline {t.psychology.disciplineScore}/10</span>
                  </div>
                  <button
                    onClick={() => onReviewTrade(t)}
                    className="t-accent-text hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Open Review
                  </button>
                </div>

                {t.psychology.mistakes.length > 0 && (
                  <div className="t-loss">
                    Mistakes: {t.psychology.mistakes.join(', ')}
                  </div>
                )}
                {t.psychology.notes && (
                  <p className="t-text leading-relaxed">{t.psychology.notes}</p>
                )}
                {t.psychology.lessonsLearned && (
                  <p className="t-accent-text leading-relaxed">
                    <strong>Lesson:</strong> {t.psychology.lessonsLearned}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
