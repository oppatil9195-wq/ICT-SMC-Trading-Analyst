import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import * as XLSX from 'xlsx';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_PAIRS,
  PropAccount,
  Trade,
  TradeScreenshot,
  UserProfile,
} from '../types/trading';
import {
  calculateDurationMinutes,
  computeTradeMath,
  getLocalDateString,
} from '../utils/tradingMath';

const LS_PREFIX = 'smc_journal_v1_';
const IDB_NAME = 'smc_journal_screenshots_db';
const IDB_STORE = 'screenshots';

export const DEFAULT_PROFILE: UserProfile = {
  userId: 'local_trader',
  displayName: 'SMC Trader',
  email: '',
  accountBalance: 10000,
  defaultRiskPct: 1.0,
  maxDailyRiskPct: 3.0,
  warningThresholdPct: 70,
  customPairs: [],
};

// --- ID HELPER ---
export function generateCleanId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// --- IMAGE COMPRESSION (< 400KB for Firestore & IndexedDB) ---
export async function compressChartScreenshot(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        const maxDim = 1100;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        let quality = 0.75;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 420000 && quality > 0.35) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

// --- INDEXEDDB FOR LOCAL SCREENSHOTS ---
function openScreenshotIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const database = req.result;
      if (!database.objectStoreNames.contains(IDB_STORE)) {
        database.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetAllScreenshots(): Promise<TradeScreenshot[]> {
  try {
    const database = await openScreenshotIdb();
    return await new Promise((resolve, reject) => {
      const tx = database.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as TradeScreenshot[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function idbPutScreenshot(shot: TradeScreenshot): Promise<void> {
  try {
    const database = await openScreenshotIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(shot);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

async function idbDeleteScreenshot(id: string): Promise<void> {
  try {
    const database = await openScreenshotIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

async function idbClearScreenshots(): Promise<void> {
  try {
    const database = await openScreenshotIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

// --- LOCAL STORAGE HELPERS ---
export function loadLocalState(): {
  profile: UserProfile;
  propAccounts: PropAccount[];
  trades: Trade[];
} {
  try {
    const rawProfile = localStorage.getItem(`${LS_PREFIX}profile`);
    const rawAccounts = localStorage.getItem(`${LS_PREFIX}propAccounts`);
    const rawTrades = localStorage.getItem(`${LS_PREFIX}trades`);

    const profile: UserProfile = rawProfile
      ? { ...DEFAULT_PROFILE, ...JSON.parse(rawProfile) }
      : { ...DEFAULT_PROFILE };
    const propAccounts: PropAccount[] = rawAccounts ? JSON.parse(rawAccounts) : [];
    const trades: Trade[] = rawTrades ? JSON.parse(rawTrades) : [];

    return { profile, propAccounts, trades };
  } catch {
    return { profile: { ...DEFAULT_PROFILE }, propAccounts: [], trades: [] };
  }
}

export function saveLocalProfile(profile: UserProfile): void {
  localStorage.setItem(`${LS_PREFIX}profile`, JSON.stringify(profile));
}

export function saveLocalPropAccounts(accounts: PropAccount[]): void {
  localStorage.setItem(`${LS_PREFIX}propAccounts`, JSON.stringify(accounts));
}

export function saveLocalTrades(trades: Trade[]): void {
  localStorage.setItem(`${LS_PREFIX}trades`, JSON.stringify(trades));
}

// --- PAYLOAD SANITIZERS FOR STRICT FIRESTORE RULES ---
function sanitizeProfilePayload(profile: UserProfile, uid: string, email: string, isCreate: boolean) {
  const base: Record<string, unknown> = {
    userId: uid,
    displayName: String(profile.displayName || 'SMC Trader').slice(0, 100),
    email: String(email || profile.email || '').slice(0, 200),
    accountBalance: Number(profile.accountBalance) || 10000,
    defaultRiskPct: Number(profile.defaultRiskPct) || 1,
    maxDailyRiskPct: Number(profile.maxDailyRiskPct) || 3,
    warningThresholdPct: Number(profile.warningThresholdPct) || 70,
    customPairs: Array.isArray(profile.customPairs)
      ? profile.customPairs.slice(0, 40).map((p) => String(p).toUpperCase().slice(0, 24))
      : [],
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.createdAt = serverTimestamp();
  }
  return base;
}

function sanitizePropAccountPayload(acc: PropAccount, uid: string, isCreate: boolean) {
  const base: Record<string, unknown> = {
    id: acc.id,
    userId: uid,
    firmName: String(acc.firmName || 'Prop Firm').slice(0, 100),
    accountSize: Number(acc.accountSize) || 0,
    accountType: acc.accountType,
    challengePhase: String(acc.challengePhase || '').slice(0, 60),
    startingBalance: Number(acc.startingBalance) || 0,
    currentBalance: Number(acc.currentBalance) || 0,
    highWaterMark: Number(acc.highWaterMark || acc.startingBalance) || 0,
    profitTargetPct: Number(acc.profitTargetPct) || 0,
    maxDailyDrawdownPct: Number(acc.maxDailyDrawdownPct) || 0,
    maxOverallDrawdownPct: Number(acc.maxOverallDrawdownPct) || 0,
    drawdownMode: acc.drawdownMode,
    minTradingDays: Number(acc.minTradingDays) || 0,
    consistencyRulePct: Number(acc.consistencyRulePct) || 0,
    status: acc.status,
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.createdAt = serverTimestamp();
  }
  return base;
}

function sanitizeTradePayload(trade: Trade, uid: string, isCreate: boolean) {
  const base: Record<string, unknown> = {
    id: trade.id,
    userId: uid,
    propAccountId: String(trade.propAccountId || '').slice(0, 128),
    date: String(trade.date || getLocalDateString()).slice(0, 20),
    session: trade.session,
    pair: String(trade.pair || 'EURUSD').toUpperCase().slice(0, 24),
    direction: trade.direction,
    entryPrice: Number(trade.entryPrice) || 0,
    stopLoss: Number(trade.stopLoss) || 0,
    takeProfit: Number(trade.takeProfit) || 0,
    exitPrice: Number(trade.exitPrice) || 0,
    lotSize: Number(trade.lotSize) || 0,
    riskPct: Number(trade.riskPct) || 0,
    riskAmount: Number(trade.riskAmount) || 0,
    accountBalanceBefore: Number(trade.accountBalanceBefore) || 0,
    accountBalanceAfter: Number(trade.accountBalanceAfter) || 0,
    plannedRR: Number(trade.plannedRR) || 0,
    actualRR: Number(trade.actualRR) || 0,
    rMultiple: Number(trade.rMultiple) || 0,
    pnlDollar: Number(trade.pnlDollar) || 0,
    pnlPct: Number(trade.pnlPct) || 0,
    result: trade.result,
    entryTime: String(trade.entryTime || '').slice(0, 10),
    exitTime: String(trade.exitTime || '').slice(0, 10),
    durationMinutes: Number(trade.durationMinutes) || 0,
    smcAnalysis: {
      weeklyBias: String(trade.smcAnalysis.weeklyBias || 'Bullish').slice(0, 30),
      dailyBias: String(trade.smcAnalysis.dailyBias || 'Bullish').slice(0, 30),
      h4Bias: String(trade.smcAnalysis.h4Bias || 'Bullish').slice(0, 30),
      marketStructure: String(trade.smcAnalysis.marketStructure || 'Bullish').slice(0, 30),
      structureEvents: (trade.smcAnalysis.structureEvents || []).slice(0, 15).map(String),
      pdArrayZone: String(trade.smcAnalysis.pdArrayZone || 'Discount').slice(0, 30),
      pdhPdl: String(trade.smcAnalysis.pdhPdl || 'Neither').slice(0, 40),
      pwhPwl: String(trade.smcAnalysis.pwhPwl || 'Neither').slice(0, 40),
      liquidityPools: String(trade.smcAnalysis.liquidityPools || '').slice(0, 300),
      htfPoi: String(trade.smcAnalysis.htfPoi || '').slice(0, 200),
      ltfConfirmation: String(trade.smcAnalysis.ltfConfirmation || '').slice(0, 200),
      entryTimeframe: String(trade.smcAnalysis.entryTimeframe || '5m').slice(0, 20),
      entryModels: (trade.smcAnalysis.entryModels || []).slice(0, 25).map(String),
      liquidityTaken: String(trade.smcAnalysis.liquidityTaken || '').slice(0, 120),
      displacementConfirmed: Boolean(trade.smcAnalysis.displacementConfirmed),
      msAlignment: String(trade.smcAnalysis.msAlignment || 'Aligned').slice(0, 30),
      dxyDirection: String(trade.smcAnalysis.dxyDirection || 'Neutral').slice(0, 30),
      us10yDirection: String(trade.smcAnalysis.us10yDirection || 'Neutral').slice(0, 30),
      newsEvent: String(trade.smcAnalysis.newsEvent || '').slice(0, 160),
      setupQuality: trade.smcAnalysis.setupQuality || 'A',
    },
    psychology: {
      emotionBefore: String(trade.psychology.emotionBefore || 'Calm').slice(0, 40),
      emotionDuring: String(trade.psychology.emotionDuring || 'Focused').slice(0, 40),
      emotionAfter: String(trade.psychology.emotionAfter || 'Calm').slice(0, 40),
      mistakes: (trade.psychology.mistakes || []).slice(0, 20).map(String),
      disciplineScore: Math.min(10, Math.max(1, Number(trade.psychology.disciplineScore) || 8)),
      executionGrade: trade.psychology.executionGrade || 'A',
      followedRules: Boolean(trade.psychology.followedRules),
      reviewStatus: trade.psychology.reviewStatus || 'Perfect execution',
      notes: String(trade.psychology.notes || '').slice(0, 4000),
      lessonsLearned: String(trade.psychology.lessonsLearned || '').slice(0, 4000),
    },
    screenshotIds: (trade.screenshotIds || []).slice(0, 10).map(String),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.createdAt = serverTimestamp();
  }
  return base;
}

// --- CLOUD + LOCAL UNIFIED SERVICE ---
export async function ensureCloudUserProfile(uid: string, displayName: string, email: string): Promise<UserProfile> {
  const userRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      return {
        ...DEFAULT_PROFILE,
        ...data,
        userId: uid,
      };
    }
    const local = loadLocalState().profile;
    const initial: UserProfile = {
      ...DEFAULT_PROFILE,
      ...local,
      userId: uid,
      displayName: displayName || local.displayName || 'SMC Trader',
      email: email || local.email || '',
    };
    await setDoc(userRef, sanitizeProfilePayload(initial, uid, email, true));
    return initial;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }
}

export async function loadCloudData(uid: string): Promise<{
  profile: UserProfile;
  propAccounts: PropAccount[];
  trades: Trade[];
  screenshots: TradeScreenshot[];
}> {
  const user = auth.currentUser;
  const profile = await ensureCloudUserProfile(uid, user?.displayName || 'SMC Trader', user?.email || '');

  const propPath = `users/${uid}/propAccounts`;
  const tradesPath = `users/${uid}/trades`;
  const shotsPath = `users/${uid}/tradeScreenshots`;

  let propAccounts: PropAccount[] = [];
  let trades: Trade[] = [];
  let screenshots: TradeScreenshot[] = [];

  try {
    const propQ = query(collection(db, propPath), where('userId', '==', uid), limit(100));
    const propSnap = await getDocs(propQ);
    propAccounts = propSnap.docs.map((d) => d.data() as PropAccount);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, propPath);
  }

  try {
    const tradesQ = query(collection(db, tradesPath), where('userId', '==', uid), limit(500));
    const tradesSnap = await getDocs(tradesQ);
    trades = tradesSnap.docs.map((d) => d.data() as Trade);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, tradesPath);
  }

  try {
    const shotsQ = query(collection(db, shotsPath), where('userId', '==', uid), limit(500));
    const shotsSnap = await getDocs(shotsQ);
    screenshots = shotsSnap.docs.map((d) => d.data() as TradeScreenshot);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, shotsPath);
  }

  return { profile, propAccounts, trades, screenshots };
}

export async function loadAllLocalScreenshots(): Promise<TradeScreenshot[]> {
  return idbGetAllScreenshots();
}

export async function persistProfile(profile: UserProfile, uid?: string | null): Promise<void> {
  saveLocalProfile(profile);
  if (!uid) return;
  const path = `users/${uid}`;
  try {
    const ref = doc(db, path);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const payload = sanitizeProfilePayload(profile, uid, profile.email, false);
      delete payload.userId;
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, sanitizeProfilePayload(profile, uid, profile.email, true));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function persistPropAccount(
  account: PropAccount,
  allAccounts: PropAccount[],
  uid?: string | null
): Promise<void> {
  saveLocalPropAccounts(allAccounts);
  if (!uid) return;
  const path = `users/${uid}/propAccounts/${account.id}`;
  try {
    const ref = doc(db, path);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const payload = sanitizePropAccountPayload(account, uid, false);
      delete payload.id;
      delete payload.userId;
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, sanitizePropAccountPayload(account, uid, true));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removePropAccount(
  accountId: string,
  remainingAccounts: PropAccount[],
  uid?: string | null
): Promise<void> {
  saveLocalPropAccounts(remainingAccounts);
  if (!uid) return;
  const path = `users/${uid}/propAccounts/${accountId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function persistTrade(
  trade: Trade,
  allTrades: Trade[],
  uid?: string | null
): Promise<void> {
  saveLocalTrades(allTrades);
  if (!uid) return;
  const path = `users/${uid}/trades/${trade.id}`;
  try {
    const ref = doc(db, path);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const payload = sanitizeTradePayload(trade, uid, false);
      delete payload.id;
      delete payload.userId;
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, sanitizeTradePayload(trade, uid, true));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeTrade(
  tradeId: string,
  remainingTrades: Trade[],
  screenshotIds: string[],
  uid?: string | null
): Promise<void> {
  saveLocalTrades(remainingTrades);
  for (const sid of screenshotIds) {
    await idbDeleteScreenshot(sid);
  }
  if (!uid) return;
  const path = `users/${uid}/trades/${tradeId}`;
  try {
    await deleteDoc(doc(db, path));
    for (const sid of screenshotIds) {
      await deleteDoc(doc(db, `users/${uid}/tradeScreenshots/${sid}`));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function persistScreenshot(shot: TradeScreenshot, uid?: string | null): Promise<void> {
  await idbPutScreenshot(shot);
  if (!uid) return;
  const path = `users/${uid}/tradeScreenshots/${shot.id}`;
  try {
    await setDoc(doc(db, path), {
      id: shot.id,
      userId: uid,
      tradeId: shot.tradeId,
      category: shot.category,
      caption: String(shot.caption || '').slice(0, 200),
      dataUrl: shot.dataUrl.slice(0, 450000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeScreenshot(screenshotId: string, uid?: string | null): Promise<void> {
  await idbDeleteScreenshot(screenshotId);
  if (!uid) return;
  const path = `users/${uid}/tradeScreenshots/${screenshotId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function migrateGuestDataToCloud(uid: string): Promise<void> {
  const local = loadLocalState();
  const localShots = await idbGetAllScreenshots();
  await ensureCloudUserProfile(uid, auth.currentUser?.displayName || 'SMC Trader', auth.currentUser?.email || '');

  for (const acc of local.propAccounts) {
    const ref = doc(db, `users/${uid}/propAccounts/${acc.id}`);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, sanitizePropAccountPayload(acc, uid, true));
    }
  }

  for (const tr of local.trades) {
    const ref = doc(db, `users/${uid}/trades/${tr.id}`);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, sanitizeTradePayload(tr, uid, true));
    }
  }

  for (const sh of localShots) {
    const ref = doc(db, `users/${uid}/tradeScreenshots/${sh.id}`);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        id: sh.id,
        userId: uid,
        tradeId: sh.tradeId,
        category: sh.category,
        caption: String(sh.caption || '').slice(0, 200),
        dataUrl: sh.dataUrl.slice(0, 450000),
        createdAt: serverTimestamp(),
      });
    }
  }
}

// --- EXPORT / IMPORT (CSV, EXCEL, JSON) ---
function flattenTradesForSpreadsheet(trades: Trade[], propAccounts: PropAccount[]) {
  return trades.map((t) => {
    const acc = propAccounts.find((a) => a.id === t.propAccountId);
    return {
      Date: t.date,
      Session: t.session,
      Pair: t.pair,
      Direction: t.direction,
      Result: t.result,
      PropAccount: acc ? `${acc.firmName} (${acc.challengePhase || acc.accountType})` : 'Personal',
      EntryPrice: t.entryPrice,
      StopLoss: t.stopLoss,
      TakeProfit: t.takeProfit,
      ExitPrice: t.exitPrice,
      LotSize: t.lotSize,
      RiskPct: t.riskPct,
      RiskAmount: t.riskAmount,
      BalanceBefore: t.accountBalanceBefore,
      BalanceAfter: t.accountBalanceAfter,
      PlannedRR: t.plannedRR,
      ActualRR: t.actualRR,
      RMultiple: t.rMultiple,
      PnLDollar: t.pnlDollar,
      PnLPct: t.pnlPct,
      EntryTime: t.entryTime,
      ExitTime: t.exitTime,
      DurationMinutes: t.durationMinutes,
      WeeklyBias: t.smcAnalysis.weeklyBias,
      DailyBias: t.smcAnalysis.dailyBias,
      H4Bias: t.smcAnalysis.h4Bias,
      MarketStructure: t.smcAnalysis.marketStructure,
      StructureEvents: t.smcAnalysis.structureEvents.join(', '),
      PDArrayZone: t.smcAnalysis.pdArrayZone,
      PDH_PDL: t.smcAnalysis.pdhPdl,
      PWH_PWL: t.smcAnalysis.pwhPwl,
      HTF_POI: t.smcAnalysis.htfPoi,
      LTF_Confirmation: t.smcAnalysis.ltfConfirmation,
      EntryTimeframe: t.smcAnalysis.entryTimeframe,
      EntryModels: t.smcAnalysis.entryModels.join(', '),
      LiquidityTaken: t.smcAnalysis.liquidityTaken,
      DisplacementConfirmed: t.smcAnalysis.displacementConfirmed ? 'Yes' : 'No',
      DXYDirection: t.smcAnalysis.dxyDirection,
      US10YDirection: t.smcAnalysis.us10yDirection,
      NewsEvent: t.smcAnalysis.newsEvent,
      SetupQuality: t.smcAnalysis.setupQuality,
      EmotionBefore: t.psychology.emotionBefore,
      EmotionDuring: t.psychology.emotionDuring,
      EmotionAfter: t.psychology.emotionAfter,
      Mistakes: t.psychology.mistakes.join(', '),
      DisciplineScore: t.psychology.disciplineScore,
      ExecutionGrade: t.psychology.executionGrade,
      FollowedRules: t.psychology.followedRules ? 'Yes' : 'No',
      ReviewStatus: t.psychology.reviewStatus,
      Notes: t.psychology.notes,
      LessonsLearned: t.psychology.lessonsLearned,
    };
  });
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    if (a.parentNode) {
      a.parentNode.removeChild(a);
    }
    URL.revokeObjectURL(url);
  }, 4000);
}

export function exportTradesCSV(trades: Trade[], propAccounts: PropAccount[]): void {
  const rows = flattenTradesForSpreadsheet(trades, propAccounts);
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, `smc-journal-trades-${getLocalDateString()}.csv`);
}

export function exportTradesExcel(trades: Trade[], propAccounts: PropAccount[]): void {
  const rows = flattenTradesForSpreadsheet(trades, propAccounts);
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'SMC Trades');
  const wbOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbOut], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, `smc-journal-trades-${getLocalDateString()}.xlsx`);
}

export function exportFullBackupJSON(data: {
  profile: UserProfile;
  propAccounts: PropAccount[];
  trades: Trade[];
  screenshots: TradeScreenshot[];
}): void {
  const payload = {
    app: 'SMC Journal',
    version: 1,
    exportedAt: new Date().toISOString(),
    ...data,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, `smc-journal-backup-${getLocalDateString()}.json`);
}

export async function parseSpreadsheetImport(
  file: File,
  uid: string,
  defaultBalance: number
): Promise<Trade[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const firstSheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet);

  return rows.map((r) => {
    const pair = String(r.Pair || r.pair || r.Symbol || 'EURUSD').toUpperCase().trim();
    const rawDir = String(r.Direction || r.direction || r.Side || 'Buy').trim();
    const direction = rawDir.toLowerCase().includes('sell') || rawDir.toLowerCase().includes('short') ? 'Sell' : 'Buy';
    const entryPrice = Number(r.EntryPrice || r.entryPrice || r.Entry || 0);
    const stopLoss = Number(r.StopLoss || r.stopLoss || r.SL || 0);
    const takeProfit = Number(r.TakeProfit || r.takeProfit || r.TP || 0);
    const exitPrice = Number(r.ExitPrice || r.exitPrice || r.Exit || 0);
    const lotSize = Number(r.LotSize || r.lotSize || r.Lots || 0.1);
    const riskPct = Number(r.RiskPct || r.riskPct || 1);
    const balBefore = Number(r.BalanceBefore || r.accountBalanceBefore || defaultBalance);

    const math = computeTradeMath({
      pair,
      direction,
      entryPrice,
      stopLoss,
      takeProfit,
      exitPrice,
      lotSize,
      riskPct,
      accountBalance: balBefore,
    });

    const pnlDollar = r.PnLDollar !== undefined ? Number(r.PnLDollar) : math.pnlDollar;
    const entryTime = String(r.EntryTime || '08:30');
    const exitTime = String(r.ExitTime || '10:00');
    const rawResult = String(r.Result || math.suggestedResult);
    const result = (['Win', 'Loss', 'Breakeven', 'CTC'].includes(rawResult) ? rawResult : math.suggestedResult) as Trade['result'];
    const rawSession = String(r.Session || 'New York');
    const session = (['Asian', 'London', 'New York'].includes(rawSession) ? rawSession : 'New York') as Trade['session'];

    return {
      id: generateCleanId('tr'),
      userId: uid,
      propAccountId: '',
      date: String(r.Date || r.date || getLocalDateString()).slice(0, 10),
      session,
      pair,
      direction,
      entryPrice,
      stopLoss,
      takeProfit,
      exitPrice,
      lotSize,
      riskPct,
      riskAmount: Number(r.RiskAmount || math.riskAmount),
      accountBalanceBefore: balBefore,
      accountBalanceAfter: Number((balBefore + pnlDollar).toFixed(2)),
      plannedRR: Number(r.PlannedRR || math.plannedRR),
      actualRR: Number(r.ActualRR || math.actualRR),
      rMultiple: Number(r.RMultiple || math.rMultiple),
      pnlDollar,
      pnlPct: balBefore > 0 ? Number(((pnlDollar / balBefore) * 100).toFixed(2)) : 0,
      result,
      entryTime,
      exitTime,
      durationMinutes: Number(r.DurationMinutes || calculateDurationMinutes(entryTime, exitTime)),
      smcAnalysis: {
        weeklyBias: (String(r.WeeklyBias || 'Bullish') as Trade['smcAnalysis']['weeklyBias']),
        dailyBias: (String(r.DailyBias || 'Bullish') as Trade['smcAnalysis']['dailyBias']),
        h4Bias: (String(r.H4Bias || 'Bullish') as Trade['smcAnalysis']['h4Bias']),
        marketStructure: (String(r.MarketStructure || 'Bullish') as Trade['smcAnalysis']['marketStructure']),
        structureEvents: r.StructureEvents ? String(r.StructureEvents).split(',').map((s) => s.trim()).filter(Boolean) : ['BOS'],
        pdArrayZone: (String(r.PDArrayZone || 'Discount') as Trade['smcAnalysis']['pdArrayZone']),
        pdhPdl: String(r.PDH_PDL || 'Neither'),
        pwhPwl: String(r.PWH_PWL || 'Neither'),
        liquidityPools: '',
        htfPoi: String(r.HTF_POI || ''),
        ltfConfirmation: String(r.LTF_Confirmation || ''),
        entryTimeframe: String(r.EntryTimeframe || '5m'),
        entryModels: r.EntryModels ? String(r.EntryModels).split(',').map((s) => s.trim()).filter(Boolean) : ['Order Block'],
        liquidityTaken: String(r.LiquidityTaken || ''),
        displacementConfirmed: String(r.DisplacementConfirmed || 'Yes').toLowerCase() === 'yes',
        msAlignment: 'Aligned',
        dxyDirection: 'Neutral',
        us10yDirection: 'Neutral',
        newsEvent: String(r.NewsEvent || ''),
        setupQuality: (['A+', 'A', 'B', 'C'].includes(String(r.SetupQuality)) ? String(r.SetupQuality) : 'A') as Trade['smcAnalysis']['setupQuality'],
      },
      psychology: {
        emotionBefore: String(r.EmotionBefore || 'Calm'),
        emotionDuring: String(r.EmotionDuring || 'Focused'),
        emotionAfter: String(r.EmotionAfter || 'Calm'),
        mistakes: r.Mistakes ? String(r.Mistakes).split(',').map((s) => s.trim()).filter(Boolean) : [],
        disciplineScore: Number(r.DisciplineScore || 8),
        executionGrade: (['A+', 'A', 'B', 'C', 'D', 'F'].includes(String(r.ExecutionGrade)) ? String(r.ExecutionGrade) : 'A') as Trade['psychology']['executionGrade'],
        followedRules: String(r.FollowedRules || 'Yes').toLowerCase() !== 'no',
        reviewStatus: 'Perfect execution',
        notes: String(r.Notes || ''),
        lessonsLearned: String(r.LessonsLearned || ''),
      },
      screenshotIds: [],
    };
  });
}

export async function clearAllLocalData(): Promise<void> {
  localStorage.removeItem(`${LS_PREFIX}profile`);
  localStorage.removeItem(`${LS_PREFIX}propAccounts`);
  localStorage.removeItem(`${LS_PREFIX}trades`);
  await idbClearScreenshots();
}

export function getAllAvailablePairs(profile: UserProfile): string[] {
  const merged = new Set([...DEFAULT_PAIRS, ...(profile.customPairs || [])]);
  return Array.from(merged);
}
