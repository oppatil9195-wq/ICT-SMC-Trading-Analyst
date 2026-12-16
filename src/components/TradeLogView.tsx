import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  PropAccount,
  SMC_ENTRY_MODELS,
  Trade,
  TradeScreenshot,
  TRADING_SESSIONS,
} from '../types/trading';
import {
  exportTradesCSV,
  exportTradesExcel,
  parseSpreadsheetImport,
} from '../services/dataService';
import { formatDuration } from '../utils/tradingMath';

interface TradeLogViewProps {
  uid: string;
  pairs: string[];
  trades: Trade[];
  screenshots: TradeScreenshot[];
  propAccounts: PropAccount[];
  defaultBalance: number;
  onReviewTrade: (trade: Trade) => void;
  onEditTrade: (trade: Trade) => void;
  onDeleteTrade: (trade: Trade) => Promise<void>;
  onImportTrades: (imported: Trade[]) => Promise<void>;
  onNavigateNewTrade: () => void;
}

export const TradeLogView: React.FC<TradeLogViewProps> = ({
  uid,
  pairs,
  trades,
  screenshots,
  propAccounts,
  defaultBalance,
  onReviewTrade,
  onEditTrade,
  onDeleteTrade,
  onImportTrades,
  onNavigateNewTrade,
}) => {
  const importInputRef = useRef<HTMLInputElement>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterPair, setFilterPair] = useState('');
  const [filterSession, setFilterSession] = useState('');
  const [filterDirection, setFilterDirection] = useState('');
  const [filterResult, setFilterResult] = useState('');
  const [filterModel, setFilterModel] = useState('');
  const [filterPropId, setFilterPropId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const filteredTrades = useMemo(() => {
    return [...trades]
      .filter((t) => {
        if (filterPair && t.pair !== filterPair) return false;
        if (filterSession && t.session !== filterSession) return false;
        if (filterDirection && t.direction !== filterDirection) return false;
        if (filterResult && t.result !== filterResult) return false;
        if (filterPropId && t.propAccountId !== filterPropId) return false;
        if (filterModel && !t.smcAnalysis.entryModels.includes(filterModel)) return false;
        if (startDate && t.date < startDate) return false;
        if (endDate && t.date > endDate) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const hit =
            t.pair.toLowerCase().includes(q) ||
            t.smcAnalysis.htfPoi.toLowerCase().includes(q) ||
            t.smcAnalysis.entryModels.some((m) => m.toLowerCase().includes(q)) ||
            t.psychology.notes.toLowerCase().includes(q) ||
            t.psychology.lessonsLearned.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const d = b.date.localeCompare(a.date);
        if (d !== 0) return d;
        return (b.entryTime || '').localeCompare(a.entryTime || '');
      });
  }, [
    trades,
    filterPair,
    filterSession,
    filterDirection,
    filterResult,
    filterModel,
    filterPropId,
    startDate,
    endDate,
    searchQuery,
  ]);

  const filteredNetPnl = filteredTrades.reduce((s, t) => s + t.pnlDollar, 0);
  const hasFilters = Boolean(
    searchQuery ||
      filterPair ||
      filterSession ||
      filterDirection ||
      filterResult ||
      filterModel ||
      filterPropId ||
      startDate ||
      endDate
  );

  const resetFilters = () => {
    setSearchQuery('');
    setFilterPair('');
    setFilterSession('');
    setFilterDirection('');
    setFilterResult('');
    setFilterModel('');
    setFilterPropId('');
    setStartDate('');
    setEndDate('');
  };

  const handleSpreadsheetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseSpreadsheetImport(file, uid, defaultBalance);
      if (parsed.length === 0) {
        setImportNotice('No trade rows detected in the uploaded spreadsheet.');
      } else {
        await onImportTrades(parsed);
        setImportNotice(`Imported ${parsed.length} trades from ${file.name}.`);
      }
    } catch {
      setImportNotice('Failed to parse file. Upload a valid CSV or Excel (.xlsx) trade export.');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header & Export/Import Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b t-border pb-4">
        <div>
          <h1 className="text-2xl font-semibold t-text tracking-tight">
            Trade Log &amp; Review Ledger
          </h1>
          <p className="text-sm t-text-muted mt-1">
            Search, filter, inspect execution screenshots, and export your complete SMC trade history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={() => exportTradesCSV(filteredTrades, propAccounts)}
            className="px-3 py-2 t-card t-hover-row border t-border t-text rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => exportTradesExcel(filteredTrades, propAccounts)}
            className="px-3 py-2 t-card t-hover-row border t-border t-text rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 t-profit" />
            Export Excel
          </button>

          <input
            ref={importInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleSpreadsheetUpload}
            className="hidden"
            id="import-spreadsheet-input"
          />
          <label
            htmlFor="import-spreadsheet-input"
            className="px-3 py-2 t-card t-hover-row border t-border t-text rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 t-accent-text" />
            Import CSV / Excel
          </label>
        </div>
      </div>

      {importNotice && (
        <div className="t-accent-chip border px-4 py-2.5 rounded-xl text-xs flex items-center justify-between">
          <span>{importNotice}</span>
          <button onClick={() => setImportNotice(null)} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="t-card border rounded-xl p-4 space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 t-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search pair, POI, entry model, notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full t-input border rounded-lg pl-9 pr-3 py-2"
            />
          </div>

          <select
            value={filterPair}
            onChange={(e) => setFilterPair(e.target.value)}
            className="t-input border rounded-lg px-3 py-2 font-mono"
          >
            <option value="">All Pairs</option>
            {pairs.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select
            value={filterSession}
            onChange={(e) => setFilterSession(e.target.value)}
            className="t-input border rounded-lg px-3 py-2"
          >
            <option value="">All Sessions</option>
            {TRADING_SESSIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={filterModel}
            onChange={(e) => setFilterModel(e.target.value)}
            className="t-input border rounded-lg px-3 py-2"
          >
            <option value="">All Entry Models</option>
            {SMC_ENTRY_MODELS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-center">
          <select
            value={filterDirection}
            onChange={(e) => setFilterDirection(e.target.value)}
            className="t-input border rounded-lg px-3 py-2"
          >
            <option value="">Buy &amp; Sell</option>
            <option value="Buy">Buy Only</option>
            <option value="Sell">Sell Only</option>
          </select>

          <select
            value={filterResult}
            onChange={(e) => setFilterResult(e.target.value)}
            className="t-input border rounded-lg px-3 py-2"
          >
            <option value="">All Results</option>
            <option value="Win">Win</option>
            <option value="Loss">Loss</option>
            <option value="Breakeven">Breakeven</option>
            <option value="CTC">CTC</option>
          </select>

          <select
            value={filterPropId}
            onChange={(e) => setFilterPropId(e.target.value)}
            className="t-input border rounded-lg px-3 py-2"
          >
            <option value="">All Accounts</option>
            {propAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>{acc.firmName}</option>
            ))}
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="t-input border rounded-lg px-3 py-2 font-mono"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="t-input border rounded-lg px-3 py-2 font-mono"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between pt-2 border-t t-border t-text-muted">
          <div>
            Showing <strong className="t-text font-mono">{filteredTrades.length}</strong> of{' '}
            <span className="font-mono">{trades.length}</span> trades · Filtered Net P&amp;L:{' '}
            <strong className={`font-mono ${filteredNetPnl >= 0 ? 't-profit' : 't-loss'}`}>
              {filteredNetPnl >= 0 ? '+' : ''}${filteredNetPnl.toFixed(2)}
            </strong>
          </div>
          {hasFilters && (
            <button onClick={resetFilters} className="t-accent-text hover:underline cursor-pointer">
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Trades Table */}
      {trades.length === 0 ? (
        <div className="t-card border rounded-xl p-10 text-center space-y-3">
          <div className="text-base font-medium t-text">No Trades Logged Yet</div>
          <p className="text-xs t-text-muted max-w-md mx-auto">
            Log your first SMC / ICT setup to populate your trade ledger, screenshot gallery, and performance analytics.
          </p>
          <button
            onClick={onNavigateNewTrade}
            className="px-4 py-2 text-xs font-semibold t-accent-btn rounded-lg cursor-pointer"
          >
            Log First Trade
          </button>
        </div>
      ) : (
        <div className="t-card border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b t-border t-text-muted t-card-alt">
                  <th className="py-3 px-4 font-medium">Date · Session</th>
                  <th className="py-3 px-3 font-medium">Pair · Side</th>
                  <th className="py-3 px-3 font-medium">Setup &amp; Quality</th>
                  <th className="py-3 px-3 font-medium text-right">Lots · Risk</th>
                  <th className="py-3 px-3 font-medium text-right">Planned / Actual R</th>
                  <th className="py-3 px-3 font-medium text-right">P&amp;L ($ / %)</th>
                  <th className="py-3 px-3 font-medium">Review</th>
                  <th className="py-3 px-3 font-medium text-center">Charts</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y t-divide">
                {filteredTrades.map((t) => {
                  const shotCount = t.screenshotIds.filter((id) =>
                    screenshots.some((s) => s.id === id)
                  ).length;

                  return (
                    <tr
                      key={t.id}
                      onClick={() => onReviewTrade(t)}
                      className="t-hover-row transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono t-text">{t.date}</div>
                        <div className="t-text-muted text-[11px]">
                          {t.session} · {formatDuration(t.durationMinutes)}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-mono font-semibold t-text">{t.pair}</div>
                        <div
                          className={`text-[11px] font-medium ${
                            t.direction === 'Buy' ? 't-profit' : 't-loss'
                          }`}
                        >
                          {t.direction} · {t.result}
                        </div>
                      </td>

                      <td className="py-3 px-3 max-w-[210px]">
                        <div className="t-text truncate">
                          {t.smcAnalysis.entryModels.slice(0, 2).join(', ') || 'SMC Setup'}
                        </div>
                        <div className="t-text-muted text-[11px] truncate">
                          Quality {t.smcAnalysis.setupQuality} · {t.smcAnalysis.entryTimeframe}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                        <div className="t-text">{t.lotSize} lots</div>
                        <div className="t-text-muted text-[11px]">{t.riskPct}%</div>
                      </td>

                      <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                        <div className="t-text-muted">1:{t.plannedRR}</div>
                        <div
                          className={`text-[11px] font-semibold ${
                            t.rMultiple >= 0 ? 't-profit' : 't-loss'
                          }`}
                        >
                          {t.rMultiple >= 0 ? '+' : ''}{t.rMultiple}R
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                        <div
                          className={`font-semibold ${
                            t.pnlDollar >= 0 ? 't-profit' : 't-loss'
                          }`}
                        >
                          {t.pnlDollar >= 0 ? '+' : ''}${t.pnlDollar.toFixed(2)}
                        </div>
                        <div className="text-[11px] t-text-muted">
                          {t.pnlPct >= 0 ? '+' : ''}{t.pnlPct}%
                        </div>
                      </td>

                      <td className="py-3 px-3 max-w-[160px]">
                        <div className="t-text truncate">{t.psychology.reviewStatus}</div>
                        <div className="text-[11px] t-text-muted">
                          Grade {t.psychology.executionGrade} · {t.psychology.disciplineScore}/10
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center font-mono t-text-muted">
                        {shotCount > 0 ? `${shotCount}` : '—'}
                      </td>

                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => onReviewTrade(t)}
                            title="Review Trade"
                            className="p-1.5 t-text-muted hover:text-[var(--t-accent-text)] rounded border t-border cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onEditTrade(t)}
                            title="Edit Trade"
                            className="p-1.5 t-text-muted hover:text-[var(--t-text)] rounded border t-border cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`Delete ${t.pair} trade on ${t.date}?`)) {
                                onDeleteTrade(t);
                              }
                            }}
                            title="Delete Trade"
                            className="p-1.5 t-text-muted hover:text-[var(--t-loss)] rounded border t-border cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredTrades.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-8 text-center t-text-muted">
                      No trades match the active filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
