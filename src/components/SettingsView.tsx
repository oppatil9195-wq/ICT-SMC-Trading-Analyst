import React, { useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Cloud,
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  LogIn,
  LogOut,
  Palette,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_PAIRS,
  PropAccount,
  Trade,
  TradeScreenshot,
  UserProfile,
} from '../types/trading';
import {
  exportFullBackupJSON,
  exportTradesCSV,
  exportTradesExcel,
} from '../services/dataService';
import {
  compressBackgroundPhoto,
  cropCircularLogo,
  ThemeId,
  ThemePreferences,
  THEMES,
} from '../theme/themes';
import { ThemeEmblemSvg } from './ThemeEmblem';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  user: User | null;
  profile: UserProfile;
  propAccounts: PropAccount[];
  trades: Trade[];
  screenshots: TradeScreenshot[];
  themePrefs: ThemePreferences;
  onUpdateThemePrefs: (next: ThemePreferences) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (next: UserProfile) => Promise<void>;
  onRestoreBackup: (payload: {
    profile: UserProfile;
    propAccounts: PropAccount[];
    trades: Trade[];
    screenshots: TradeScreenshot[];
  }) => Promise<void>;
  onResetAllData: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  profile,
  propAccounts,
  trades,
  screenshots,
  themePrefs,
  onUpdateThemePrefs,
  onSignIn,
  onSignOut,
  onSaveProfile,
  onRestoreBackup,
  onResetAllData,
}) => {
  const backupInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bgPhotoInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState(profile.displayName || 'SMC Trader');
  const [accountBalance, setAccountBalance] = useState(String(profile.accountBalance || 10000));
  const [defaultRiskPct, setDefaultRiskPct] = useState(String(profile.defaultRiskPct || 1));
  const [maxDailyRiskPct, setMaxDailyRiskPct] = useState(String(profile.maxDailyRiskPct || 3));
  const [warningThresholdPct, setWarningThresholdPct] = useState(
    String(profile.warningThresholdPct || 70)
  );
  const [newPair, setNewPair] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeTheme = THEMES[themePrefs.themeId] || THEMES.parchment;
  const activeBgPhoto = themePrefs.backgroundPhotos[activeTheme.id];

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveProfile({
      ...profile,
      displayName: displayName.trim() || 'SMC Trader',
      accountBalance: Number(accountBalance) || 10000,
      defaultRiskPct: Number(defaultRiskPct) || 1,
      maxDailyRiskPct: Number(maxDailyRiskPct) || 3,
      warningThresholdPct: Number(warningThresholdPct) || 70,
    });
    setFeedback('Trader settings saved.');
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const circular = await cropCircularLogo(file);
      onUpdateThemePrefs({ ...themePrefs, customLogoUrl: circular });
      setFeedback('Custom circular logo updated.');
    } catch {
      setFeedback('Could not process logo image.');
    } finally {
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleBgPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressBackgroundPhoto(file);
      onUpdateThemePrefs({
        ...themePrefs,
        backgroundPhotos: {
          ...themePrefs.backgroundPhotos,
          [themePrefs.themeId]: compressed,
        },
      });
      setFeedback(`Background photo set for ${activeTheme.name}.`);
    } catch {
      setFeedback('Could not process background photo.');
    } finally {
      if (bgPhotoInputRef.current) bgPhotoInputRef.current.value = '';
    }
  };

  const handleRemoveBgPhoto = () => {
    const nextPhotos = { ...themePrefs.backgroundPhotos };
    delete nextPhotos[themePrefs.themeId];
    onUpdateThemePrefs({ ...themePrefs, backgroundPhotos: nextPhotos });
    setFeedback(`Removed background photo for ${activeTheme.name}.`);
  };

  const handleAddPair = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPair.trim().toUpperCase();
    if (!clean) return;
    if (DEFAULT_PAIRS.includes(clean) || profile.customPairs.includes(clean)) {
      setNewPair('');
      return;
    }
    await onSaveProfile({
      ...profile,
      customPairs: [...profile.customPairs, clean],
    });
    setNewPair('');
    setFeedback(`Added custom pair ${clean}.`);
  };

  const handleRemoveCustomPair = async (pairToRemove: string) => {
    await onSaveProfile({
      ...profile,
      customPairs: profile.customPairs.filter((p) => p !== pairToRemove),
    });
  };

  const handleJsonRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.trades) || !parsed.profile) {
        setFeedback('Invalid backup JSON format.');
        return;
      }
      await onRestoreBackup({
        profile: parsed.profile,
        propAccounts: Array.isArray(parsed.propAccounts) ? parsed.propAccounts : [],
        trades: parsed.trades,
        screenshots: Array.isArray(parsed.screenshots) ? parsed.screenshots : [],
      });
      setFeedback(`Restored ${parsed.trades.length} trades from backup.`);
    } catch {
      setFeedback('Could not parse JSON backup file.');
    } finally {
      if (backupInputRef.current) backupInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl">
      <div className="border-b t-border pb-4">
        <h1 className="text-2xl font-semibold t-text tracking-tight">
          Settings, Theme &amp; Data Management
        </h1>
        <p className="text-sm t-text-muted mt-1">
          Switch themes, upload a circular emblem or background photo, configure risk rules, and manage cloud or file backups.
        </p>
      </div>

      {feedback && (
        <div className="t-profit-box border px-4 py-3 rounded-xl text-xs flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4" />
            {feedback}
          </span>
          <button onClick={() => setFeedback(null)} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Theme, Custom Circular Logo & Background Photo */}
      <section className="t-card border rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2.5 border-b t-border pb-3">
          <Palette className="w-4 h-4 t-accent-text" />
          <h2 className="text-base font-semibold t-text">Appearance, Themes &amp; Backdrop</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          {/* Theme Dropdown + Live Emblem Preview */}
          <div className="space-y-2">
            <label className="block t-text-muted font-medium">Theme</label>
            <div className="flex items-center gap-3">
              <ThemeEmblemSvg
                themeId={themePrefs.themeId}
                customLogoUrl={themePrefs.customLogoUrl}
                className="w-10 h-10"
              />
              <select
                value={themePrefs.themeId}
                onChange={(e) =>
                  onUpdateThemePrefs({
                    ...themePrefs,
                    themeId: e.target.value as ThemeId,
                  })
                }
                className="flex-1 t-input border rounded-lg px-3 py-2 text-xs"
              >
                {Object.values(THEMES).map((th) => (
                  <option key={th.id} value={th.id}>
                    {th.name} — {th.subtitle}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Custom Circular Logo Upload */}
          <div className="space-y-2">
            <label className="block t-text-muted font-medium">
              Custom Logo (Auto-cropped to circle)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
                id="custom-logo-input"
              />
              <label
                htmlFor="custom-logo-input"
                className="px-3.5 py-2 t-card-alt border t-border t-text t-hover-row rounded-lg font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 t-accent-text" />
                Upload Custom Logo
              </label>
              {themePrefs.customLogoUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateThemePrefs({ ...themePrefs, customLogoUrl: '' })
                  }
                  className="px-3 py-2 t-loss border t-loss-box rounded-lg cursor-pointer"
                >
                  Use Theme SVG
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Per-Theme Background Photo & Visibility Slider */}
        <div className="pt-4 border-t t-border space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-medium t-text">
                Background Photo for {activeTheme.name}
              </div>
              <div className="t-text-muted mt-0.5">
                Stored per theme. When a photo is active, cards &amp; sidebar become semi-transparent with zero blur.
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={bgPhotoInputRef}
                type="file"
                accept="image/*"
                onChange={handleBgPhotoUpload}
                className="hidden"
                id="bg-photo-input"
              />
              <label
                htmlFor="bg-photo-input"
                className="px-3.5 py-2 t-card-alt border t-border t-text t-hover-row rounded-lg font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5 t-accent-text" />
                {activeBgPhoto ? 'Replace Photo' : 'Upload Photo'}
              </label>
              {activeBgPhoto && (
                <button
                  type="button"
                  onClick={handleRemoveBgPhoto}
                  className="px-3 py-2 t-loss-box border rounded-lg cursor-pointer"
                >
                  Remove Photo
                </button>
              )}
            </div>
          </div>

          {activeBgPhoto && (
            <div className="t-card-alt border rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="t-text-muted font-medium">Photo Visibility</span>
                <span className="font-mono t-text">{themePrefs.photoVisibility}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={themePrefs.photoVisibility}
                onChange={(e) =>
                  onUpdateThemePrefs({
                    ...themePrefs,
                    photoVisibility: Number(e.target.value),
                  })
                }
                className="w-full cursor-pointer"
                style={{ accentColor: 'var(--t-accent)' }}
              />
            </div>
          )}
        </div>
      </section>

      {/* Cloud Sync Account */}
      <section className="t-card border rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Cloud className="w-5 h-5 t-accent-text mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold t-text">
                Cloud Storage &amp; Cross-Device Sync
              </h2>
              <p className="text-xs t-text-muted mt-1">
                {user
                  ? `Signed in as ${user.displayName || user.email} (${user.email}). Your trades, prop accounts, and compressed chart screenshots sync automatically to Firebase Cloud Firestore.`
                  : 'Currently saving locally in this browser (localStorage + IndexedDB). Sign in with Google to permanently sync across devices.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="w-48">
              <PWAInstallButton />
            </div>
            {user ? (
              <button
                onClick={onSignOut}
                className="px-4 py-2 text-xs font-medium t-card-alt border t-border t-text t-hover-row rounded-lg inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            ) : (
              <button
                onClick={onSignIn}
                className="px-4 py-2 text-xs font-semibold t-accent-btn rounded-lg inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" />
                Sign in with Google
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Account & Risk Defaults */}
      <form onSubmit={handleSaveSettings} className="t-card border rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold t-text border-b t-border pb-3">
          Default Account &amp; Risk Rules
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block t-text-muted mb-1.5">Trader Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block t-text-muted mb-1.5">Default Account Balance ($)</label>
            <input
              type="number"
              step="any"
              value={accountBalance}
              onChange={(e) => setAccountBalance(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block t-text-muted mb-1.5">Default Risk per Trade (%)</label>
            <input
              type="number"
              step="0.1"
              value={defaultRiskPct}
              onChange={(e) => setDefaultRiskPct(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block t-text-muted mb-1.5">Max Daily Risk Limit (%)</label>
            <input
              type="number"
              step="0.5"
              value={maxDailyRiskPct}
              onChange={(e) => setMaxDailyRiskPct(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block t-text-muted mb-1.5">Prop Drawdown Warning Threshold (%)</label>
            <input
              type="number"
              step="5"
              min="10"
              max="95"
              value={warningThresholdPct}
              onChange={(e) => setWarningThresholdPct(e.target.value)}
              className="w-full t-input border rounded-lg px-3 py-2 font-mono"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold t-accent-btn rounded-lg cursor-pointer"
          >
            Save Preferences
          </button>
        </div>
      </form>

      {/* Custom Trading Pairs */}
      <section className="t-card border rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold t-text border-b t-border pb-3">
          Trading Pairs &amp; Custom Instruments
        </h2>
        <div className="text-xs t-text-muted">
          Built-in Pairs: <span className="font-mono t-text">{DEFAULT_PAIRS.join(' · ')}</span>
        </div>

        <form onSubmit={handleAddPair} className="flex gap-2 max-w-sm text-xs">
          <input
            type="text"
            placeholder="Add custom pair (e.g. NAS100, EURJPY)"
            value={newPair}
            onChange={(e) => setNewPair(e.target.value)}
            className="flex-1 t-input border rounded-lg px-3 py-2 font-mono uppercase"
          />
          <button
            type="submit"
            className="px-4 py-2 t-accent-btn rounded-lg font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>

        {profile.customPairs.length > 0 && (
          <div className="divide-y t-divide border-t t-border pt-2 text-xs">
            {profile.customPairs.map((p) => (
              <div key={p} className="py-2 flex items-center justify-between">
                <span className="font-mono t-text">{p}</span>
                <button
                  onClick={() => handleRemoveCustomPair(p)}
                  className="t-loss hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Backup, Export & Restore */}
      <section className="t-card border rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold t-text border-b t-border pb-3">
          Backup, Restore &amp; Export
        </h2>
        <div className="flex flex-wrap gap-3 text-xs">
          <button
            onClick={() =>
              exportFullBackupJSON({ profile, propAccounts, trades, screenshots })
            }
            className="px-4 py-2.5 t-card-alt border t-border t-text t-hover-row rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 t-accent-text" />
            Export Full JSON Backup ({trades.length} trades + {screenshots.length} screenshots)
          </button>

          <input
            ref={backupInputRef}
            type="file"
            accept=".json"
            onChange={handleJsonRestore}
            className="hidden"
            id="restore-json-input"
          />
          <label
            htmlFor="restore-json-input"
            className="px-4 py-2.5 t-card-alt border t-border t-text t-hover-row rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4 t-profit" />
            Restore JSON Backup
          </label>

          <button
            onClick={() => exportTradesCSV(trades, propAccounts)}
            className="px-4 py-2.5 t-input border t-border t-text t-hover-row rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>

          <button
            onClick={() => exportTradesExcel(trades, propAccounts)}
            className="px-4 py-2.5 t-input border t-border t-text t-hover-row rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 t-profit" />
            Export Excel (.xlsx)
          </button>
        </div>

        <div className="pt-4 border-t t-border flex items-center justify-between text-xs">
          <span className="t-text-muted">
            Clear local browser cache and reset journal workspace.
          </span>
          <button
            onClick={() => {
              if (
                window.confirm(
                  'Reset local browser data? Export a JSON backup first if needed.'
                )
              ) {
                onResetAllData();
                setFeedback('Local data cleared.');
              }
            }}
            className="px-3 py-1.5 t-loss-box border rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Reset Local Data
          </button>
        </div>
      </section>
    </div>
  );
};
