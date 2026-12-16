export type NavTab =
  | 'dashboard'
  | 'journal'
  | 'tradelog'
  | 'propfirm'
  | 'risktools'
  | 'analytics'
  | 'psychology'
  | 'settings';

export type TradingSession = 'Asian' | 'London' | 'New York';
export type TradeDirection = 'Buy' | 'Sell';
export type TradeResult = 'Win' | 'Loss' | 'Breakeven' | 'CTC';
export type BiasDirection = 'Bullish' | 'Bearish' | 'Range';
export type MarketStructureType = 'Bullish' | 'Bearish' | 'Consolidation';
export type PdZoneType = 'Premium' | 'Discount' | 'Equilibrium';
export type SetupQuality = 'A+' | 'A' | 'B' | 'C';
export type ExecutionGrade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
export type ReviewStatus =
  | 'Perfect execution'
  | 'Valid setup but poor execution'
  | 'Invalid setup'
  | 'Missed trade'
  | 'No trade';

export type ScreenshotCategory =
  | 'Before entry'
  | 'Entry confirmation'
  | 'Stop Loss and Take Profit'
  | 'After trade closure'
  | 'Higher Timeframe analysis';

export const DEFAULT_PAIRS: string[] = [
  'XAUUSD',
  'XAGUSD',
  'EURUSD',
  'GBPUSD',
  'USDJPY',
  'BTCUSD',
];

export const TRADING_SESSIONS: TradingSession[] = ['Asian', 'London', 'New York'];

export const STRUCTURE_EVENTS: string[] = [
  'BOS',
  'CHOCH',
  'MSS',
  'Internal BOS',
  'Swing Failure',
];

export const SMC_ENTRY_MODELS: string[] = [
  'Order Block',
  'Fair Value Gap',
  'Breaker Block',
  'Mitigation Block',
  'Liquidity Sweep',
  'Equal Highs and Equal Lows',
  'MSS',
  'CISD',
  'IDM',
  'iFVG',
  'OTE',
  'SMT Divergence',
  'AMD / Power of Three',
  'Judas Swing',
  'Killzone',
];

export const MISTAKE_TAGS: string[] = [
  'Fear',
  'Greed',
  'FOMO',
  'Revenge trading',
  'Overtrading',
  'Early entry',
  'Late entry',
  'Premature exit',
  'Moving Stop Loss',
  'Breaking trading rules',
];

export const SCREENSHOT_CATEGORIES: ScreenshotCategory[] = [
  'Before entry',
  'Entry confirmation',
  'Stop Loss and Take Profit',
  'After trade closure',
  'Higher Timeframe analysis',
];

export const EMOTION_OPTIONS: string[] = [
  'Calm',
  'Confident',
  'Focused',
  'Neutral',
  'Anxious',
  'Fearful',
  'Greedy',
  'Impatient',
  'FOMO',
  'Frustrated',
  'Overconfident',
  'Relieved',
];

export const ENTRY_TIMEFRAMES: string[] = [
  '1m',
  '3m',
  '5m',
  '15m',
  '30m',
  '1H',
  '4H',
  'Daily',
];

export interface SmcAnalysis {
  weeklyBias: BiasDirection;
  dailyBias: BiasDirection;
  h4Bias: BiasDirection;
  marketStructure: MarketStructureType;
  structureEvents: string[];
  pdArrayZone: PdZoneType;
  pdhPdl: string;
  pwhPwl: string;
  liquidityPools: string;
  htfPoi: string;
  ltfConfirmation: string;
  entryTimeframe: string;
  entryModels: string[];
  liquidityTaken: string;
  displacementConfirmed: boolean;
  msAlignment: 'Aligned' | 'Counter-Trend' | 'Internal';
  dxyDirection: 'Bullish' | 'Bearish' | 'Neutral';
  us10yDirection: 'Bullish' | 'Bearish' | 'Neutral';
  newsEvent: string;
  setupQuality: SetupQuality;
}

export interface PsychologyProfile {
  emotionBefore: string;
  emotionDuring: string;
  emotionAfter: string;
  mistakes: string[];
  disciplineScore: number;
  executionGrade: ExecutionGrade;
  followedRules: boolean;
  reviewStatus: ReviewStatus;
  notes: string;
  lessonsLearned: string;
}

export interface TradeScreenshot {
  id: string;
  userId: string;
  tradeId: string;
  category: ScreenshotCategory;
  caption: string;
  dataUrl: string;
  createdAt?: string | number;
}

export interface Trade {
  id: string;
  userId: string;
  propAccountId: string;
  date: string; // YYYY-MM-DD
  session: TradingSession;
  pair: string;
  direction: TradeDirection;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  exitPrice: number;
  lotSize: number;
  riskPct: number;
  riskAmount: number;
  accountBalanceBefore: number;
  accountBalanceAfter: number;
  plannedRR: number;
  actualRR: number;
  rMultiple: number;
  pnlDollar: number;
  pnlPct: number;
  result: TradeResult;
  entryTime: string;
  exitTime: string;
  durationMinutes: number;
  smcAnalysis: SmcAnalysis;
  psychology: PsychologyProfile;
  screenshotIds: string[];
  createdAt?: string | number;
  updatedAt?: string | number;
}

export type PropAccountType = 'Challenge' | 'Verification' | 'Funded' | 'Personal' | 'Demo';
export type DrawdownMode = 'Static' | 'Trailing';
export type PropAccountStatus = 'Active' | 'Passed' | 'Breached' | 'Paused';

export interface PropAccount {
  id: string;
  userId: string;
  firmName: string;
  accountSize: number;
  accountType: PropAccountType;
  challengePhase: string;
  startingBalance: number;
  currentBalance: number;
  highWaterMark: number;
  profitTargetPct: number;
  maxDailyDrawdownPct: number;
  maxOverallDrawdownPct: number;
  drawdownMode: DrawdownMode;
  minTradingDays: number;
  consistencyRulePct: number;
  status: PropAccountStatus;
  createdAt?: string | number;
  updatedAt?: string | number;
}

export interface UserProfile {
  userId: string;
  displayName: string;
  email: string;
  accountBalance: number;
  defaultRiskPct: number;
  maxDailyRiskPct: number;
  warningThresholdPct: number;
  customPairs: string[];
  createdAt?: string | number;
  updatedAt?: string | number;
}

export interface AnalyticsFilters {
  startDate: string;
  endDate: string;
  pair: string;
  session: string;
  direction: string;
  entryModel: string;
  propAccountId: string;
}
