import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  BarChart3,
  BookOpen,
  Brain,
  Building2,
  Calculator,
  LayoutDashboard,
  ListOrdered,
  LogIn,
  Menu,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DashboardView } from './components/DashboardView';
import { TradeJournalView } from './components/TradeJournalView';
import { TradeLogView } from './components/TradeLogView';
import { PropFirmView } from './components/PropFirmView';
import { RiskToolsView } from './components/RiskToolsView';
import { AnalyticsView } from './components/AnalyticsView';
import { PsychologyView } from './components/PsychologyView';
import { SettingsView } from './components/SettingsView';
import { TradeReviewModal } from './components/TradeReviewModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  clearAllLocalData,
  DEFAULT_PROFILE,
  getAllAvailablePairs,
  loadAllLocalScreenshots,
  loadCloudData,
  loadLocalState,
  migrateGuestDataToCloud,
  persistProfile,
  persistPropAccount,
  persistScreenshot,
  persistTrade,
  removePropAccount,
  removeScreenshot,
  removeTrade,
  saveLocalPropAccounts,
  saveLocalTrades,
} from './services/dataService';
import {
  NavTab,
  PropAccount,
  ReviewStatus,
  Trade,
  TradeScreenshot,
  UserProfile,
} from './types/trading';
import {
  applyThemeCssVariables,
  loadThemePreferences,
  saveThemePreferences,
  ThemeId,
  ThemePreferences,
  THEMES,
} from './theme/themes';
import { ThemeEmblemSvg } from './components/ThemeEmblem';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'journal', label: 'Trade Journal', icon: BookOpen },
  { id: 'tradelog', label: 'Trade Log', icon: ListOrdered },
  { id: 'propfirm', label: 'Prop Firm', icon: Building2 },
  { id: 'risktools', label: 'Risk Tools', icon: Calculator },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'psychology', label: 'Psychology', icon: Brain },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [themePrefs, setThemePrefs] = useState<ThemePreferences>(() => {
    const initial = loadThemePreferences();
    applyThemeCssVariables(initial);
    return initial;
  });

  useEffect(() => {
    applyThemeCssVariables(themePrefs);
    saveThemePreferences(themePrefs);
  }, [themePrefs]);

  const handleUpdateThemePrefs = useCallback((next: ThemePreferences) => {
    setThemePrefs(next);
  }, []);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string>('Local Storage');

  const [profile, setProfile] = useState<UserProfile>(() => loadLocalState().profile);
  const [propAccounts, setPropAccounts] = useState<PropAccount[]>(
    () => loadLocalState().propAccounts
  );
  const [trades, setTrades] = useState<Trade[]>(() => loadLocalState().trades);
  const [screenshots, setScreenshots] = useState<TradeScreenshot[]>([]);

  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);
  const [reviewingTrade, setReviewingTrade] = useState<Trade | null>(null);
  const [riskPreset, setRiskPreset] = useState<{
    pair: string;
    direction: 'Buy' | 'Sell';
    entryPrice: number;
    stopLoss: number;
    takeProfit: number;
    lotSize: number;
    riskPct: number;
    accountBalance: number;
  } | null>(null);

  useEffect(() => {
    loadAllLocalScreenshots().then((shots) => {
      if (shots.length > 0) setScreenshots(shots);
    });
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (firebaseUser) {
        setCloudLoading(true);
        setSyncNotice('Syncing cloud...');
        try {
          await migrateGuestDataToCloud(firebaseUser.uid);
          const cloud = await loadCloudData(firebaseUser.uid);
          setProfile(cloud.profile);
          setPropAccounts(cloud.propAccounts);
          setTrades(cloud.trades);
          setScreenshots(cloud.screenshots);
          setSyncNotice('Cloud Synced');
        } catch (err) {
          console.error('Cloud load failed:', err);
          setSyncNotice('Sync Error');
        } finally {
          setCloudLoading(false);
        }
      } else {
        setSyncNotice('Local Storage');
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid || profile.userId || 'local_trader';
  const availablePairs = useMemo(() => getAllAvailablePairs(profile), [profile]);

  const handleSignIn = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Sign in failed:', err);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  const handleSaveProfile = useCallback(
    async (next: UserProfile) => {
      setProfile(next);
      await persistProfile(next, user?.uid);
    },
    [user]
  );

  const handleAddCustomPair = useCallback(
    async (pair: string) => {
      const clean = pair.trim().toUpperCase();
      if (!clean || availablePairs.includes(clean)) return;
      const next = { ...profile, customPairs: [...profile.customPairs, clean] };
      await handleSaveProfile(next);
    },
    [availablePairs, profile, handleSaveProfile]
  );

  const handleSavePropAccount = useCallback(
    async (acc: PropAccount) => {
      const exists = propAccounts.some((p) => p.id === acc.id);
      const next = exists
        ? propAccounts.map((p) => (p.id === acc.id ? acc : p))
        : [acc, ...propAccounts];
      setPropAccounts(next);
      if (!exists) {
        try {
          localStorage.setItem('smc_journal_active_account_id', acc.id);
        } catch {
          // ignore
        }
      }
      await persistPropAccount(acc, next, user?.uid);
    },
    [propAccounts, user]
  );

  const handleDeletePropAccount = useCallback(
    async (accountId: string) => {
      const next = propAccounts.filter((p) => p.id !== accountId);
      setPropAccounts(next);
      try {
        if (localStorage.getItem('smc_journal_active_account_id') === accountId) {
          localStorage.setItem('smc_journal_active_account_id', next[0]?.id || '');
        }
      } catch {
        // ignore
      }
      await removePropAccount(accountId, next, user?.uid);
    },
    [propAccounts, user]
  );

  const handleSaveTrade = useCallback(
    async (
      trade: Trade,
      shotsToSave: TradeScreenshot[],
      shotIdsToDelete: string[]
    ) => {
      const exists = trades.some((t) => t.id === trade.id);
      const nextTrades = exists
        ? trades.map((t) => (t.id === trade.id ? trade : t))
        : [trade, ...trades];
      setTrades(nextTrades);

      let nextShots = screenshots.filter((s) => !shotIdsToDelete.includes(s.id));
      for (const s of shotsToSave) {
        const idx = nextShots.findIndex((ex) => ex.id === s.id);
        if (idx >= 0) nextShots[idx] = s;
        else nextShots.push(s);
      }
      setScreenshots(nextShots);

      await persistTrade(trade, nextTrades, user?.uid);
      for (const s of shotsToSave) {
        await persistScreenshot(s, user?.uid);
      }
      for (const delId of shotIdsToDelete) {
        await removeScreenshot(delId, user?.uid);
      }

      if (reviewingTrade?.id === trade.id) {
        setReviewingTrade(trade);
      }
      setEditingTrade(null);
      setRiskPreset(null);
    },
    [trades, screenshots, user, reviewingTrade]
  );

  const handleDeleteTrade = useCallback(
    async (trade: Trade) => {
      const nextTrades = trades.filter((t) => t.id !== trade.id);
      const nextShots = screenshots.filter((s) => !trade.screenshotIds.includes(s.id));
      setTrades(nextTrades);
      setScreenshots(nextShots);
      if (reviewingTrade?.id === trade.id) setReviewingTrade(null);
      await removeTrade(trade.id, nextTrades, trade.screenshotIds, user?.uid);
    },
    [trades, screenshots, user, reviewingTrade]
  );

  const handleUpdateReviewStatus = useCallback(
    async (trade: Trade, reviewStatus: ReviewStatus) => {
      const updated: Trade = {
        ...trade,
        psychology: { ...trade.psychology, reviewStatus },
      };
      const nextTrades = trades.map((t) => (t.id === trade.id ? updated : t));
      setTrades(nextTrades);
      setReviewingTrade(updated);
      await persistTrade(updated, nextTrades, user?.uid);
    },
    [trades, user]
  );

  const handleImportTrades = useCallback(
    async (imported: Trade[]) => {
      const nextTrades = [...imported, ...trades];
      setTrades(nextTrades);
      saveLocalTrades(nextTrades);
      if (user?.uid) {
        for (const tr of imported) {
          await persistTrade(tr, nextTrades, user.uid);
        }
      }
    },
    [trades, user]
  );

  const handleRestoreBackup = useCallback(
    async (payload: {
      profile: UserProfile;
      propAccounts: PropAccount[];
      trades: Trade[];
      screenshots: TradeScreenshot[];
    }) => {
      const restoredProfile = { ...DEFAULT_PROFILE, ...payload.profile, userId: uid };
      setProfile(restoredProfile);
      setPropAccounts(payload.propAccounts);
      setTrades(payload.trades);
      setScreenshots(payload.screenshots);

      await persistProfile(restoredProfile, user?.uid);
      saveLocalPropAccounts(payload.propAccounts);
      saveLocalTrades(payload.trades);

      for (const acc of payload.propAccounts) {
        await persistPropAccount({ ...acc, userId: uid }, payload.propAccounts, user?.uid);
      }
      for (const tr of payload.trades) {
        await persistTrade({ ...tr, userId: uid }, payload.trades, user?.uid);
      }
      for (const sh of payload.screenshots) {
        await persistScreenshot({ ...sh, userId: uid }, user?.uid);
      }
    },
    [uid, user]
  );

  const handleResetAllData = useCallback(async () => {
    await clearAllLocalData();
    setProfile({ ...DEFAULT_PROFILE, userId: uid });
    setPropAccounts([]);
    setTrades([]);
    setScreenshots([]);
  }, [uid]);

  const activeTheme = THEMES[themePrefs.themeId] || THEMES.parchment;
  const activeBgPhoto = themePrefs.backgroundPhotos[activeTheme.id];

  return (
    <ErrorBoundary>
      <div
        className="min-h-screen relative flex flex-col lg:flex-row t-text"
        style={{
          backgroundColor: 'var(--t-bg-solid)',
          fontFamily: 'var(--t-font-body)',
        }}
      >
        {/* Per-Theme Custom Background Photo Layer (NO blur; shows cleanly to top) */}
        {activeBgPhoto && (
          <div
            aria-hidden="true"
            className="fixed inset-0 z-0 pointer-events-none bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: `url(${activeBgPhoto})`,
              opacity: Math.max(0.08, Math.min(1, themePrefs.photoVisibility / 100)),
            }}
          />
        )}

        {/* Candlestick Backdrop for Trading Terminal Theme (when no photo overrides) */}
        {!activeBgPhoto && activeTheme.hasCandlestickBackdrop && (
          <svg
            aria-hidden="true"
            className="fixed inset-0 w-full h-full z-0 pointer-events-none opacity-[0.09]"
            preserveAspectRatio="none"
            viewBox="0 0 1200 700"
          >
            <g stroke="#10B981" strokeWidth="1.5">
              {[
                { x: 60, h1: 420, h2: 520, b1: 445, b2: 495, up: true },
                { x: 130, h1: 390, h2: 470, b1: 410, b2: 455, up: true },
                { x: 200, h1: 410, h2: 490, b1: 420, b2: 465, up: false },
                { x: 270, h1: 360, h2: 460, b1: 380, b2: 435, up: true },
                { x: 340, h1: 310, h2: 410, b1: 330, b2: 385, up: true },
                { x: 410, h1: 330, h2: 420, b1: 345, b2: 395, up: false },
                { x: 480, h1: 280, h2: 380, b1: 300, b2: 355, up: true },
                { x: 550, h1: 240, h2: 330, b1: 260, b2: 310, up: true },
                { x: 620, h1: 260, h2: 360, b1: 275, b2: 335, up: false },
                { x: 690, h1: 290, h2: 385, b1: 305, b2: 360, up: false },
                { x: 760, h1: 220, h2: 320, b1: 240, b2: 295, up: true },
                { x: 830, h1: 180, h2: 275, b1: 200, b2: 250, up: true },
                { x: 900, h1: 140, h2: 240, b1: 165, b2: 215, up: true },
                { x: 970, h1: 160, h2: 250, b1: 175, b2: 225, up: false },
                { x: 1040, h1: 110, h2: 205, b1: 130, b2: 185, up: true },
                { x: 1110, h1: 85, h2: 175, b1: 105, b2: 155, up: true },
              ].map((c, idx) => (
                <g key={idx}>
                  <line
                    x1={c.x}
                    y1={c.h1}
                    x2={c.x}
                    y2={c.h2}
                    stroke={c.up ? '#10B981' : '#EF4444'}
                  />
                  <rect
                    x={c.x - 10}
                    y={c.b1}
                    width="20"
                    height={c.b2 - c.b1}
                    fill={c.up ? '#10B981' : '#EF4444'}
                    stroke="none"
                  />
                </g>
              ))}
            </g>
          </svg>
        )}

        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex relative z-10 flex-col w-64 shrink-0 t-sidebar border-r sticky top-0 h-screen justify-between p-5">
          <div className="space-y-6">
            {/* Brand Lockup with Theme SVG Emblem or Custom Circular Logo */}
            <div className="pb-4 border-b t-border flex items-center gap-3">
              <ThemeEmblemSvg
                themeId={themePrefs.themeId}
                customLogoUrl={themePrefs.customLogoUrl}
                className="w-10 h-10"
              />
              <div className="min-w-0">
                <div className="text-lg font-bold tracking-tight t-text font-display whitespace-nowrap truncate">
                  SMC Journal
                </div>
                <div className="text-[11px] t-text-muted truncate">
                  Forex &amp; ICT Execution Desk
                </div>
              </div>
            </div>

            {/* Primary Navigation */}
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      if (item.id !== 'journal') setEditingTrade(null);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                      active
                        ? 't-accent-chip font-semibold'
                        : 'border-transparent t-text-muted t-hover-row hover:text-[var(--t-text)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer: Quick Theme Selector & Account Sync */}
          <div className="pt-4 border-t t-border space-y-3 text-xs">
            <div>
              <label className="block text-[11px] t-text-muted mb-1">Theme</label>
              <select
                value={themePrefs.themeId}
                onChange={(e) =>
                  handleUpdateThemePrefs({
                    ...themePrefs,
                    themeId: e.target.value as ThemeId,
                  })
                }
                aria-label="Quick Theme Switcher"
                className="w-full t-input border rounded-lg px-2.5 py-1.5 text-xs"
              >
                {Object.values(THEMES).map((th) => (
                  <option key={th.id} value={th.id}>
                    {th.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between t-text-muted">
              <span>Storage</span>
              <span className="font-mono t-text">
                {cloudLoading ? 'Syncing...' : syncNotice}
              </span>
            </div>
            <div className="pt-1 space-y-2">
              <PWAInstallButton />
            </div>

            {authReady && !user && (
              <button
                onClick={handleSignIn}
                className="w-full px-3 py-2 t-card-alt border t-border t-text rounded-lg font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-colors t-hover-row"
              >
                <LogIn className="w-3.5 h-3.5 t-accent-text" />
                Sign in for Cloud Sync
              </button>
            )}
            {user && (
              <div className="text-[11px] t-text-muted truncate">{user.email}</div>
            )}
          </div>
        </aside>

        {/* Mobile Sticky Top Header */}
        <header className="lg:hidden relative z-40 sticky top-0 t-sidebar border-b px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <ThemeEmblemSvg
              themeId={themePrefs.themeId}
              customLogoUrl={themePrefs.customLogoUrl}
              className="w-8 h-8"
            />
            <div className="text-base font-bold t-text font-display whitespace-nowrap truncate">
              SMC Journal
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                setEditingTrade(null);
                setActiveTab('journal');
                setMobileMenuOpen(false);
              }}
              className="px-3 py-1.5 text-xs font-semibold t-accent-btn rounded-lg inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Trade
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation"
              className="p-2 t-card-alt border t-border t-text rounded-lg cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-x-0 top-[57px] z-30 t-sidebar border-b p-4 space-y-1.5 shadow-2xl">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium cursor-pointer border ${
                    active ? 't-accent-chip font-semibold' : 'border-transparent t-text'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <div className="pt-2">
              <PWAInstallButton />
            </div>
            {!user && (
              <button
                onClick={handleSignIn}
                className="w-full mt-2 px-3 py-2 t-card-alt border t-border t-text rounded-lg text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 t-accent-text" />
                Sign in with Google
              </button>
            )}
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="relative z-10 flex-1 min-w-0 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              profile={profile}
              propAccounts={propAccounts}
              trades={trades}
              onNavigate={setActiveTab}
              onReviewTrade={setReviewingTrade}
            />
          )}

          {activeTab === 'journal' && (
            <TradeJournalView
              uid={uid}
              pairs={availablePairs}
              profile={profile}
              propAccounts={propAccounts}
              trades={trades}
              existingScreenshots={screenshots}
              editingTrade={editingTrade}
              riskPreset={riskPreset}
              onAddCustomPair={handleAddCustomPair}
              onSaveTrade={handleSaveTrade}
              onCancelEdit={() => {
                setEditingTrade(null);
                setActiveTab('tradelog');
              }}
            />
          )}

          {activeTab === 'tradelog' && (
            <TradeLogView
              uid={uid}
              pairs={availablePairs}
              trades={trades}
              screenshots={screenshots}
              propAccounts={propAccounts}
              defaultBalance={profile.accountBalance}
              onReviewTrade={setReviewingTrade}
              onEditTrade={(trade) => {
                setEditingTrade(trade);
                setActiveTab('journal');
              }}
              onDeleteTrade={handleDeleteTrade}
              onImportTrades={handleImportTrades}
              onNavigateNewTrade={() => {
                setEditingTrade(null);
                setActiveTab('journal');
              }}
            />
          )}

          {activeTab === 'propfirm' && (
            <PropFirmView
              uid={uid}
              propAccounts={propAccounts}
              trades={trades}
              profile={profile}
              onSaveAccount={handleSavePropAccount}
              onDeleteAccount={handleDeletePropAccount}
            />
          )}

          {activeTab === 'risktools' && (
            <RiskToolsView
              pairs={availablePairs}
              profile={profile}
              propAccounts={propAccounts}
              trades={trades}
              onApplyToTrade={(preset) => {
                setEditingTrade(null);
                setRiskPreset(preset);
                setActiveTab('journal');
              }}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              pairs={availablePairs}
              trades={trades}
              propAccounts={propAccounts}
              startingBalance={profile.accountBalance}
              onReviewTrade={setReviewingTrade}
            />
          )}

          {activeTab === 'psychology' && (
            <PsychologyView trades={trades} onReviewTrade={setReviewingTrade} />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              user={user}
              profile={profile}
              propAccounts={propAccounts}
              trades={trades}
              screenshots={screenshots}
              themePrefs={themePrefs}
              onUpdateThemePrefs={handleUpdateThemePrefs}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onSaveProfile={handleSaveProfile}
              onRestoreBackup={handleRestoreBackup}
              onResetAllData={handleResetAllData}
            />
          )}
        </main>

        {/* Detailed Trade Review & Screenshot Comparison Modal */}
        {reviewingTrade && (
          <TradeReviewModal
            trade={reviewingTrade}
            screenshots={screenshots.filter((s) =>
              reviewingTrade.screenshotIds.includes(s.id)
            )}
            propAccounts={propAccounts}
            onClose={() => setReviewingTrade(null)}
            onEdit={(tr) => {
              setReviewingTrade(null);
              setEditingTrade(tr);
              setActiveTab('journal');
            }}
            onUpdateReviewStatus={handleUpdateReviewStatus}
          />
        )}

        <OfflineIndicator />
      </div>
    </ErrorBoundary>
  );
}
