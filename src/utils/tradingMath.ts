import {
  PropAccount,
  Trade,
  TradeDirection,
  TradeResult,
} from '../types/trading';

export type QuoteCurrencyType =
  | 'USD'
  | 'BASE_USD'
  | 'JPY_CROSS'
  | 'GBP_CROSS'
  | 'CAD_CROSS'
  | 'CHF_CROSS'
  | 'AUD_CROSS'
  | 'NZD_CROSS';

export interface InstrumentSpec {
  pair: string;
  contractSize: number; // MT5 standard 1.00 lot units (e.g. 100 oz Gold, 100000 FX, 1 BTC/Index)
  pipSize: number;
  mt5MoveUnit: number; // Standard reference move displayed for MT5 lot profit preview
  mt5MoveLabel: string;
  pipValuePerStandardLot: number; // USD value per pipSize for 1.00 standard lot (fallback)
  unitLabel: 'pips' | 'points';
  quoteType: QuoteCurrencyType;
}

const KNOWN_SPECS: Record<string, Omit<InstrumentSpec, 'pair'>> = {
  XAUUSD: {
    contractSize: 100,
    pipSize: 0.1,
    mt5MoveUnit: 1,
    mt5MoveLabel: '$1.00 move',
    pipValuePerStandardLot: 10,
    unitLabel: 'pips',
    quoteType: 'USD',
  },
  XAGUSD: {
    contractSize: 5000,
    pipSize: 0.01,
    mt5MoveUnit: 0.01,
    mt5MoveLabel: '0.01 (1 pip)',
    pipValuePerStandardLot: 50,
    unitLabel: 'pips',
    quoteType: 'USD',
  },
  EURUSD: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 10,
    unitLabel: 'pips',
    quoteType: 'USD',
  },
  GBPUSD: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 10,
    unitLabel: 'pips',
    quoteType: 'USD',
  },
  AUDUSD: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 10,
    unitLabel: 'pips',
    quoteType: 'USD',
  },
  NZDUSD: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 10,
    unitLabel: 'pips',
    quoteType: 'USD',
  },
  USDJPY: {
    contractSize: 100000,
    pipSize: 0.01,
    mt5MoveUnit: 0.01,
    mt5MoveLabel: '0.01 (1 pip)',
    pipValuePerStandardLot: 6.67,
    unitLabel: 'pips',
    quoteType: 'BASE_USD',
  },
  EURJPY: {
    contractSize: 100000,
    pipSize: 0.01,
    mt5MoveUnit: 0.01,
    mt5MoveLabel: '0.01 (1 pip)',
    pipValuePerStandardLot: 6.67,
    unitLabel: 'pips',
    quoteType: 'JPY_CROSS',
  },
  GBPJPY: {
    contractSize: 100000,
    pipSize: 0.01,
    mt5MoveUnit: 0.01,
    mt5MoveLabel: '0.01 (1 pip)',
    pipValuePerStandardLot: 6.67,
    unitLabel: 'pips',
    quoteType: 'JPY_CROSS',
  },
  AUDJPY: {
    contractSize: 100000,
    pipSize: 0.01,
    mt5MoveUnit: 0.01,
    mt5MoveLabel: '0.01 (1 pip)',
    pipValuePerStandardLot: 6.67,
    unitLabel: 'pips',
    quoteType: 'JPY_CROSS',
  },
  CADJPY: {
    contractSize: 100000,
    pipSize: 0.01,
    mt5MoveUnit: 0.01,
    mt5MoveLabel: '0.01 (1 pip)',
    pipValuePerStandardLot: 6.67,
    unitLabel: 'pips',
    quoteType: 'JPY_CROSS',
  },
  CHFJPY: {
    contractSize: 100000,
    pipSize: 0.01,
    mt5MoveUnit: 0.01,
    mt5MoveLabel: '0.01 (1 pip)',
    pipValuePerStandardLot: 6.67,
    unitLabel: 'pips',
    quoteType: 'JPY_CROSS',
  },
  NZDJPY: {
    contractSize: 100000,
    pipSize: 0.01,
    mt5MoveUnit: 0.01,
    mt5MoveLabel: '0.01 (1 pip)',
    pipValuePerStandardLot: 6.67,
    unitLabel: 'pips',
    quoteType: 'JPY_CROSS',
  },
  USDCAD: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 7.35,
    unitLabel: 'pips',
    quoteType: 'BASE_USD',
  },
  USDCHF: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 11.24,
    unitLabel: 'pips',
    quoteType: 'BASE_USD',
  },
  EURGBP: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 12.7,
    unitLabel: 'pips',
    quoteType: 'GBP_CROSS',
  },
  EURCAD: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 7.35,
    unitLabel: 'pips',
    quoteType: 'CAD_CROSS',
  },
  GBPCAD: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 7.35,
    unitLabel: 'pips',
    quoteType: 'CAD_CROSS',
  },
  AUDCAD: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 7.35,
    unitLabel: 'pips',
    quoteType: 'CAD_CROSS',
  },
  EURCHF: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 11.24,
    unitLabel: 'pips',
    quoteType: 'CHF_CROSS',
  },
  GBPCHF: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 11.24,
    unitLabel: 'pips',
    quoteType: 'CHF_CROSS',
  },
  EURAUD: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 6.5,
    unitLabel: 'pips',
    quoteType: 'AUD_CROSS',
  },
  GBPAUD: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 6.5,
    unitLabel: 'pips',
    quoteType: 'AUD_CROSS',
  },
  EURNZD: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 6.0,
    unitLabel: 'pips',
    quoteType: 'NZD_CROSS',
  },
  GBPNZD: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 6.0,
    unitLabel: 'pips',
    quoteType: 'NZD_CROSS',
  },
  AUDNZD: {
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 6.0,
    unitLabel: 'pips',
    quoteType: 'NZD_CROSS',
  },
  BTCUSD: {
    contractSize: 1,
    pipSize: 1.0,
    mt5MoveUnit: 1,
    mt5MoveLabel: '$1.00 move',
    pipValuePerStandardLot: 1,
    unitLabel: 'points',
    quoteType: 'USD',
  },
  ETHUSD: {
    contractSize: 1,
    pipSize: 1.0,
    mt5MoveUnit: 1,
    mt5MoveLabel: '$1.00 move',
    pipValuePerStandardLot: 1,
    unitLabel: 'points',
    quoteType: 'USD',
  },
  SOLUSD: {
    contractSize: 1,
    pipSize: 1.0,
    mt5MoveUnit: 1,
    mt5MoveLabel: '$1.00 move',
    pipValuePerStandardLot: 1,
    unitLabel: 'points',
    quoteType: 'USD',
  },
  NAS100: {
    contractSize: 1,
    pipSize: 1.0,
    mt5MoveUnit: 1,
    mt5MoveLabel: '1.0 pt move',
    pipValuePerStandardLot: 1,
    unitLabel: 'points',
    quoteType: 'USD',
  },
  USTEC: {
    contractSize: 1,
    pipSize: 1.0,
    mt5MoveUnit: 1,
    mt5MoveLabel: '1.0 pt move',
    pipValuePerStandardLot: 1,
    unitLabel: 'points',
    quoteType: 'USD',
  },
  US30: {
    contractSize: 1,
    pipSize: 1.0,
    mt5MoveUnit: 1,
    mt5MoveLabel: '1.0 pt move',
    pipValuePerStandardLot: 1,
    unitLabel: 'points',
    quoteType: 'USD',
  },
  SPX500: {
    contractSize: 1,
    pipSize: 1.0,
    mt5MoveUnit: 1,
    mt5MoveLabel: '1.0 pt move',
    pipValuePerStandardLot: 1,
    unitLabel: 'points',
    quoteType: 'USD',
  },
  US500: {
    contractSize: 1,
    pipSize: 1.0,
    mt5MoveUnit: 1,
    mt5MoveLabel: '1.0 pt move',
    pipValuePerStandardLot: 1,
    unitLabel: 'points',
    quoteType: 'USD',
  },
  GER40: {
    contractSize: 1,
    pipSize: 1.0,
    mt5MoveUnit: 1,
    mt5MoveLabel: '1.0 pt move',
    pipValuePerStandardLot: 1.08,
    unitLabel: 'points',
    quoteType: 'USD',
  },
  UK100: {
    contractSize: 1,
    pipSize: 1.0,
    mt5MoveUnit: 1,
    mt5MoveLabel: '1.0 pt move',
    pipValuePerStandardLot: 1.27,
    unitLabel: 'points',
    quoteType: 'GBP_CROSS',
  },
  USOIL: {
    contractSize: 1000,
    pipSize: 0.01,
    mt5MoveUnit: 0.01,
    mt5MoveLabel: '$0.01 move',
    pipValuePerStandardLot: 10,
    unitLabel: 'pips',
    quoteType: 'USD',
  },
};

export function getInstrumentSpec(pair: string): InstrumentSpec {
  const clean = (pair || 'XAUUSD').trim().toUpperCase();
  if (KNOWN_SPECS[clean]) {
    return { pair: clean, ...KNOWN_SPECS[clean] };
  }
  if (clean.includes('XAU') || clean.includes('GOLD')) {
    return { pair: clean, ...KNOWN_SPECS.XAUUSD };
  }
  if (clean.includes('XAG') || clean.includes('SILVER')) {
    return { pair: clean, ...KNOWN_SPECS.XAGUSD };
  }
  if (clean.endsWith('JPY')) {
    return {
      pair: clean,
      contractSize: 100000,
      pipSize: 0.01,
      mt5MoveUnit: 0.01,
      mt5MoveLabel: '0.01 (1 pip)',
      pipValuePerStandardLot: 6.67,
      unitLabel: 'pips',
      quoteType: clean.startsWith('USD') ? 'BASE_USD' : 'JPY_CROSS',
    };
  }
  if (clean.endsWith('CAD')) {
    return {
      pair: clean,
      contractSize: 100000,
      pipSize: 0.0001,
      mt5MoveUnit: 0.0001,
      mt5MoveLabel: '0.0001 (1 pip)',
      pipValuePerStandardLot: 7.35,
      unitLabel: 'pips',
      quoteType: clean.startsWith('USD') ? 'BASE_USD' : 'CAD_CROSS',
    };
  }
  if (clean.endsWith('CHF')) {
    return {
      pair: clean,
      contractSize: 100000,
      pipSize: 0.0001,
      mt5MoveUnit: 0.0001,
      mt5MoveLabel: '0.0001 (1 pip)',
      pipValuePerStandardLot: 11.24,
      unitLabel: 'pips',
      quoteType: clean.startsWith('USD') ? 'BASE_USD' : 'CHF_CROSS',
    };
  }
  if (clean.endsWith('GBP')) {
    return {
      pair: clean,
      contractSize: 100000,
      pipSize: 0.0001,
      mt5MoveUnit: 0.0001,
      mt5MoveLabel: '0.0001 (1 pip)',
      pipValuePerStandardLot: 12.7,
      unitLabel: 'pips',
      quoteType: 'GBP_CROSS',
    };
  }
  if (clean.endsWith('AUD')) {
    return {
      pair: clean,
      contractSize: 100000,
      pipSize: 0.0001,
      mt5MoveUnit: 0.0001,
      mt5MoveLabel: '0.0001 (1 pip)',
      pipValuePerStandardLot: 6.5,
      unitLabel: 'pips',
      quoteType: 'AUD_CROSS',
    };
  }
  if (clean.endsWith('NZD')) {
    return {
      pair: clean,
      contractSize: 100000,
      pipSize: 0.0001,
      mt5MoveUnit: 0.0001,
      mt5MoveLabel: '0.0001 (1 pip)',
      pipValuePerStandardLot: 6.0,
      unitLabel: 'pips',
      quoteType: 'NZD_CROSS',
    };
  }
  if (
    clean.includes('BTC') ||
    clean.includes('ETH') ||
    clean.includes('SOL') ||
    clean.includes('US30') ||
    clean.includes('NAS') ||
    clean.includes('SPX') ||
    clean.includes('US500') ||
    clean.includes('USTEC') ||
    clean.includes('GER') ||
    clean.includes('UK100')
  ) {
    return {
      pair: clean,
      contractSize: 1,
      pipSize: 1.0,
      mt5MoveUnit: 1,
      mt5MoveLabel: '1.0 pt move',
      pipValuePerStandardLot: 1,
      unitLabel: 'points',
      quoteType: 'USD',
    };
  }
  return {
    pair: clean,
    contractSize: 100000,
    pipSize: 0.0001,
    mt5MoveUnit: 0.0001,
    mt5MoveLabel: '0.0001 (1 pip)',
    pipValuePerStandardLot: 10,
    unitLabel: 'pips',
    quoteType: 'USD',
  };
}

/**
 * Computes exact MT5 USD value per 1 pipSize for a 1.00 standard lot.
 * For USD-quoted pairs (XAUUSD, GBPUSD, EURUSD, BTCUSD), contractSize * pipSize is already in USD.
 * For USD-base pairs (USDJPY, USDCAD, USDCHF), divides by the quote rate when available.
 */
export function getMt5DollarPerPipForStandardLot(pair: string, refPrice?: number): number {
  const spec = getInstrumentSpec(pair);
  if (spec.quoteType === 'USD') {
    return Number((spec.contractSize * spec.pipSize).toFixed(4));
  }
  if (spec.quoteType === 'BASE_USD' && refPrice && refPrice > 0) {
    return Number(((spec.contractSize * spec.pipSize) / refPrice).toFixed(4));
  }
  return spec.pipValuePerStandardLot;
}

export interface Mt5MoveBreakdown {
  contractSize: number;
  moveUnit: number;
  moveLabel: string;
  dollarAt001: number;
  dollarAt005: number;
  dollarAtLot: number;
  dollarAt100: number;
}

export function getMt5MoveBreakdown(
  pair: string,
  lotSize: number,
  refPrice?: number
): Mt5MoveBreakdown {
  const spec = getInstrumentSpec(pair);
  const pipVal1Lot = getMt5DollarPerPipForStandardLot(pair, refPrice);
  const scale = spec.pipSize > 0 ? spec.mt5MoveUnit / spec.pipSize : 1;
  const per100 = pipVal1Lot * scale;

  return {
    contractSize: spec.contractSize,
    moveUnit: spec.mt5MoveUnit,
    moveLabel: spec.mt5MoveLabel,
    dollarAt001: Number((per100 * 0.01).toFixed(2)),
    dollarAt005: Number((per100 * 0.05).toFixed(2)),
    dollarAtLot: Number((per100 * Math.max(0, lotSize || 0)).toFixed(2)),
    dollarAt100: Number(per100.toFixed(2)),
  };
}

export function computeLiveAccountBalance(
  baseBalance: number,
  propAccountId: string,
  propAccounts: PropAccount[],
  trades: Trade[]
): number {
  if (propAccountId) {
    const acc = propAccounts.find((a) => a.id === propAccountId);
    if (acc) {
      return calculatePropAccountMetrics(acc, trades).equity;
    }
  }
  const personalNetPnl = trades
    .filter((t) => !t.propAccountId)
    .reduce((sum, t) => sum + (Number(t.pnlDollar) || 0), 0);
  return Number(((Number(baseBalance) || 0) + personalNetPnl).toFixed(2));
}

export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateDurationMinutes(entryTime: string, exitTime: string): number {
  if (!entryTime || !exitTime) return 0;
  const [eh, em] = entryTime.split(':').map(Number);
  const [xh, xm] = exitTime.split(':').map(Number);
  if (isNaN(eh) || isNaN(em) || isNaN(xh) || isNaN(xm)) return 0;
  let diff = (xh * 60 + xm) - (eh * 60 + em);
  if (diff < 0) diff += 24 * 60; // crossed midnight
  return diff;
}

export function formatDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return '0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export interface ComputedTradeMath {
  slPips: number;
  riskAmount: number;
  plannedRR: number;
  actualRR: number;
  rMultiple: number;
  pnlDollar: number;
  pnlPct: number;
  accountBalanceAfter: number;
  suggestedResult: TradeResult;
}

export function computeTradeMath(params: {
  pair: string;
  direction: TradeDirection;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  exitPrice: number;
  lotSize: number;
  riskPct: number;
  accountBalance: number;
  customPipValue?: number;
}): ComputedTradeMath {
  const {
    pair,
    direction,
    entryPrice,
    stopLoss,
    takeProfit,
    exitPrice,
    lotSize,
    riskPct,
    accountBalance,
    customPipValue,
  } = params;

  const spec = getInstrumentSpec(pair);
  const pipVal =
    customPipValue && customPipValue > 0
      ? customPipValue
      : getMt5DollarPerPipForStandardLot(pair, exitPrice || entryPrice);
  const dirSign = direction === 'Buy' ? 1 : -1;

  const hasEntryAndSl = entryPrice > 0 && stopLoss > 0;
  const hasEntryAndTp = entryPrice > 0 && takeProfit > 0;
  const hasEntryAndExit = entryPrice > 0 && exitPrice > 0;

  const riskPriceDist = hasEntryAndSl ? Math.abs(entryPrice - stopLoss) : 0;
  const slPips = hasEntryAndSl && spec.pipSize > 0 ? riskPriceDist / spec.pipSize : 0;

  // Planned R:R
  const rewardDist = hasEntryAndTp ? (takeProfit - entryPrice) * dirSign : 0;
  const plannedRR =
    hasEntryAndSl && hasEntryAndTp && riskPriceDist > 0
      ? Number((rewardDist / riskPriceDist).toFixed(2))
      : 0;

  // Actual R:R / R-Multiple
  const actualMove = hasEntryAndExit ? (exitPrice - entryPrice) * dirSign : 0;
  const rMultiple =
    hasEntryAndSl && hasEntryAndExit && riskPriceDist > 0
      ? Number((actualMove / riskPriceDist).toFixed(2))
      : 0;
  const actualRR = rMultiple;

  // Dollar risk & P&L using MT5 contract sizing
  const calcRiskFromLots = slPips > 0 && lotSize > 0 ? slPips * lotSize * pipVal : 0;
  const calcRiskFromPct = accountBalance > 0 && riskPct > 0 ? accountBalance * (riskPct / 100) : 0;
  const riskAmount = Number((calcRiskFromLots > 0 ? calcRiskFromLots : calcRiskFromPct).toFixed(2));

  let pnlDollar = 0;
  if (hasEntryAndExit) {
    if (lotSize > 0 && pipVal > 0 && spec.pipSize > 0) {
      const movePips = actualMove / spec.pipSize;
      pnlDollar = movePips * lotSize * pipVal;
    } else if (riskAmount > 0 && riskPriceDist > 0) {
      pnlDollar = rMultiple * riskAmount;
    }
  }
  pnlDollar = Number(pnlDollar.toFixed(2));

  const pnlPct =
    accountBalance > 0 ? Number(((pnlDollar / accountBalance) * 100).toFixed(2)) : 0;

  const accountBalanceAfter = Number((accountBalance + pnlDollar).toFixed(2));

  let suggestedResult: TradeResult = 'Breakeven';
  if (pnlDollar > 0.5) suggestedResult = 'Win';
  else if (pnlDollar < -0.5) suggestedResult = 'Loss';

  return {
    slPips: Number(slPips.toFixed(1)),
    riskAmount,
    plannedRR,
    actualRR,
    rMultiple,
    pnlDollar,
    pnlPct,
    accountBalanceAfter,
    suggestedResult,
  };
}

export interface PositionSizeResult {
  riskAmount: number;
  slDistancePrice: number;
  slPips: number;
  recommendedLotSize: number;
  tpPips: number;
  potentialProfit: number;
  riskRewardRatio: number;
}

export function calculatePositionSize(params: {
  accountBalance: number;
  riskPct: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  pipSize: number;
  pipValuePerStandardLot: number;
}): PositionSizeResult {
  const {
    accountBalance,
    riskPct,
    entryPrice,
    stopLoss,
    takeProfit,
    pipSize,
    pipValuePerStandardLot,
  } = params;

  const riskAmount = Math.max(0, accountBalance * (riskPct / 100));
  const hasEntryAndSl = entryPrice > 0 && stopLoss > 0;
  const slDistancePrice = hasEntryAndSl ? Math.abs(entryPrice - stopLoss) : 0;
  const slPips = hasEntryAndSl && pipSize > 0 ? slDistancePrice / pipSize : 0;

  const recommendedLotSize =
    slPips > 0 && pipValuePerStandardLot > 0
      ? riskAmount / (slPips * pipValuePerStandardLot)
      : 0;

  const tpDistance = entryPrice > 0 && takeProfit > 0 ? Math.abs(takeProfit - entryPrice) : 0;
  const tpPips = pipSize > 0 ? tpDistance / pipSize : 0;
  const riskRewardRatio = slDistancePrice > 0 && tpDistance > 0 ? tpDistance / slDistancePrice : 0;
  const potentialProfit = riskAmount * riskRewardRatio;

  return {
    riskAmount: Number(riskAmount.toFixed(2)),
    slDistancePrice: Number(slDistancePrice.toFixed(5)),
    slPips: Number(slPips.toFixed(1)),
    recommendedLotSize: Number(recommendedLotSize.toFixed(2)),
    tpPips: Number(tpPips.toFixed(1)),
    potentialProfit: Number(potentialProfit.toFixed(2)),
    riskRewardRatio: Number(riskRewardRatio.toFixed(2)),
  };
}

export interface PropAccountMetrics {
  dailyPnl: number;
  dailyRiskUsedDollar: number;
  dailyLossLimitDollar: number;
  dailyLossRemainingDollar: number;
  dailyLossUsedPctOfLimit: number;
  maxOverallDrawdownDollar: number;
  drawdownFloorBalance: number;
  maxDrawdownRemainingDollar: number;
  overallDrawdownUsedPctOfLimit: number;
  profitTargetDollar: number;
  currentProfitDollar: number;
  currentProfitPct: number;
  profitTargetRemainingDollar: number;
  profitProgressPct: number;
  equity: number;
  tradingDaysCount: number;
  bestDayProfit: number;
  consistencyPct: number;
  isDailyWarning: boolean;
  isOverallWarning: boolean;
  isBreached: boolean;
  breachReason: string | null;
}

export function calculatePropAccountMetrics(
  account: PropAccount,
  trades: Trade[],
  todayStr: string = getLocalDateString(),
  warningThresholdPct = 70
): PropAccountMetrics {
  const accTrades = trades.filter((t) => t.propAccountId === account.id);
  const sorted = [...accTrades].sort((a, b) => a.date.localeCompare(b.date));

  const totalTradePnl = sorted.reduce((sum, t) => sum + t.pnlDollar, 0);
  // If user updated currentBalance manually or trades accrued, derive effective equity cleanly:
  // If account has assigned trades, compute startingBalance + totalTradePnl unless currentBalance was explicitly set higher/adjusted without trades.
  const equity = accTrades.length > 0
    ? Number((account.startingBalance + totalTradePnl).toFixed(2))
    : account.currentBalance;

  // High water mark across trades for trailing DD
  let hwm = Math.max(account.startingBalance, account.highWaterMark || account.startingBalance);
  let running = account.startingBalance;
  const dailyTotals = new Map<string, number>();

  for (const t of sorted) {
    running += t.pnlDollar;
    if (running > hwm) hwm = running;
    dailyTotals.set(t.date, (dailyTotals.get(t.date) || 0) + t.pnlDollar);
  }

  const dailyPnl = Number((dailyTotals.get(todayStr) || 0).toFixed(2));
  const dailyTrades = accTrades.filter((t) => t.date === todayStr);
  const dailyRiskUsedDollar = Number(
    dailyTrades.reduce((sum, t) => sum + Math.abs(t.riskAmount || 0), 0).toFixed(2)
  );

  // Daily Loss Limit (based on start-of-day balance or accountSize/startingBalance)
  const startOfDayBalance = equity - dailyPnl;
  const dailyLossLimitDollar = Number(
    (startOfDayBalance * (account.maxDailyDrawdownPct / 100)).toFixed(2)
  );
  const dailyLossIncurred = dailyPnl < 0 ? Math.abs(dailyPnl) : 0;
  const dailyLossRemainingDollar = Number(
    Math.max(0, dailyLossLimitDollar - dailyLossIncurred).toFixed(2)
  );
  const dailyLossUsedPctOfLimit =
    dailyLossLimitDollar > 0 ? (dailyLossIncurred / dailyLossLimitDollar) * 100 : 0;

  // Overall Drawdown
  const maxOverallDrawdownDollar = Number(
    (account.startingBalance * (account.maxOverallDrawdownPct / 100)).toFixed(2)
  );
  const drawdownFloorBalance =
    account.drawdownMode === 'Trailing'
      ? Number((hwm - maxOverallDrawdownDollar).toFixed(2))
      : Number((account.startingBalance - maxOverallDrawdownDollar).toFixed(2));

  const maxDrawdownRemainingDollar = Number(
    Math.max(0, equity - drawdownFloorBalance).toFixed(2)
  );
  const overallDrawdownIncurred =
    account.drawdownMode === 'Trailing'
      ? Math.max(0, hwm - equity)
      : Math.max(0, account.startingBalance - equity);
  const overallDrawdownUsedPctOfLimit =
    maxOverallDrawdownDollar > 0
      ? (overallDrawdownIncurred / maxOverallDrawdownDollar) * 100
      : 0;

  // Profit Target
  const profitTargetDollar = Number(
    (account.startingBalance * (account.profitTargetPct / 100)).toFixed(2)
  );
  const currentProfitDollar = Number((equity - account.startingBalance).toFixed(2));
  const currentProfitPct =
    account.startingBalance > 0
      ? Number(((currentProfitDollar / account.startingBalance) * 100).toFixed(2))
      : 0;
  const profitTargetRemainingDollar = Number(
    Math.max(0, profitTargetDollar - currentProfitDollar).toFixed(2)
  );
  const profitProgressPct =
    profitTargetDollar > 0
      ? Math.min(100, Math.max(0, (currentProfitDollar / profitTargetDollar) * 100))
      : 0;

  // Consistency rule
  const tradingDaysCount = dailyTotals.size;
  let bestDayProfit = 0;
  dailyTotals.forEach((v) => {
    if (v > bestDayProfit) bestDayProfit = v;
  });
  const consistencyPct =
    currentProfitDollar > 0 ? Number(((bestDayProfit / currentProfitDollar) * 100).toFixed(1)) : 0;

  let breachReason: string | null = null;
  if (account.status === 'Breached') {
    breachReason = 'Marked as breached';
  } else if (dailyLossLimitDollar > 0 && dailyLossIncurred >= dailyLossLimitDollar) {
    breachReason = 'Daily drawdown limit exceeded';
  } else if (maxOverallDrawdownDollar > 0 && equity <= drawdownFloorBalance) {
    breachReason = 'Maximum overall drawdown breached';
  }

  const isBreached = breachReason !== null;
  const isDailyWarning = !isBreached && dailyLossUsedPctOfLimit >= warningThresholdPct;
  const isOverallWarning = !isBreached && overallDrawdownUsedPctOfLimit >= warningThresholdPct;

  return {
    dailyPnl,
    dailyRiskUsedDollar,
    dailyLossLimitDollar,
    dailyLossRemainingDollar,
    dailyLossUsedPctOfLimit: Number(dailyLossUsedPctOfLimit.toFixed(1)),
    maxOverallDrawdownDollar,
    drawdownFloorBalance,
    maxDrawdownRemainingDollar,
    overallDrawdownUsedPctOfLimit: Number(overallDrawdownUsedPctOfLimit.toFixed(1)),
    profitTargetDollar,
    currentProfitDollar,
    currentProfitPct,
    profitTargetRemainingDollar,
    profitProgressPct: Number(profitProgressPct.toFixed(1)),
    equity,
    tradingDaysCount,
    bestDayProfit: Number(bestDayProfit.toFixed(2)),
    consistencyPct,
    isDailyWarning,
    isOverallWarning,
    isBreached,
    breachReason,
  };
}

export interface GroupStat {
  label: string;
  trades: number;
  wins: number;
  losses: number;
  winRate: number;
  netPnl: number;
  avgR: number;
}

export interface EquityPoint {
  index: number;
  date: string;
  pair: string;
  pnl: number;
  cumulativePnl: number;
  drawdownDollar: number;
  drawdownPct: number;
}

export interface AnalyticsSummary {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  breakevenTrades: number;
  winRate: number;
  profitFactor: number;
  totalNetProfit: number;
  grossProfit: number;
  grossLoss: number;
  avgWin: number;
  avgLoss: number;
  avgR: number;
  maxDrawdownDollar: number;
  maxDrawdownPct: number;
  expectancyDollar: number;
  expectancyR: number;
  bestPair: string;
  worstPair: string;
  bestSession: string;
  bestEntryModel: string;
  bestSetupQuality: string;
  equityCurve: EquityPoint[];
  dailyPnlMap: Record<string, { pnl: number; count: number; trades: Trade[] }>;
  byPair: GroupStat[];
  bySession: GroupStat[];
  byEntryModel: GroupStat[];
  bySetupQuality: GroupStat[];
  byDirection: GroupStat[];
}

function buildGroupStats(items: { key: string; trade: Trade }[]): GroupStat[] {
  const map = new Map<string, Trade[]>();
  for (const item of items) {
    const k = item.key || 'Unspecified';
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(item.trade);
  }
  const result: GroupStat[] = [];
  map.forEach((groupTrades, label) => {
    const wins = groupTrades.filter((t) => t.result === 'Win' || (t.result !== 'Loss' && t.pnlDollar > 0)).length;
    const losses = groupTrades.filter((t) => t.result === 'Loss' || t.pnlDollar < 0).length;
    const decided = wins + losses;
    const netPnl = groupTrades.reduce((s, t) => s + t.pnlDollar, 0);
    const totalR = groupTrades.reduce((s, t) => s + t.rMultiple, 0);
    result.push({
      label,
      trades: groupTrades.length,
      wins,
      losses,
      winRate: decided > 0 ? Number(((wins / decided) * 100).toFixed(1)) : 0,
      netPnl: Number(netPnl.toFixed(2)),
      avgR: groupTrades.length > 0 ? Number((totalR / groupTrades.length).toFixed(2)) : 0,
    });
  });
  return result.sort((a, b) => b.netPnl - a.netPnl);
}

export function calculateAnalytics(trades: Trade[], startingCapital = 10000): AnalyticsSummary {
  const sorted = [...trades].sort((a, b) => {
    const d = a.date.localeCompare(b.date);
    if (d !== 0) return d;
    return (a.entryTime || '').localeCompare(b.entryTime || '');
  });

  const totalTrades = sorted.length;
  const winningList = sorted.filter((t) => t.result === 'Win' || (t.result !== 'Loss' && t.pnlDollar > 0));
  const losingList = sorted.filter((t) => t.result === 'Loss' || t.pnlDollar < 0);
  const breakevenTrades = totalTrades - winningList.length - losingList.length;

  const winningTrades = winningList.length;
  const losingTrades = losingList.length;
  const decided = winningTrades + losingTrades;
  const winRate = decided > 0 ? Number(((winningTrades / decided) * 100).toFixed(1)) : 0;

  const grossProfit = winningList.reduce((s, t) => s + Math.max(0, t.pnlDollar), 0);
  const grossLoss = losingList.reduce((s, t) => s + Math.abs(Math.min(0, t.pnlDollar)), 0);
  const totalNetProfit = Number(sorted.reduce((s, t) => s + t.pnlDollar, 0).toFixed(2));

  const profitFactor =
    grossLoss > 0
      ? Number((grossProfit / grossLoss).toFixed(2))
      : grossProfit > 0
      ? 99.9
      : 0;

  const avgWin = winningTrades > 0 ? Number((grossProfit / winningTrades).toFixed(2)) : 0;
  const avgLoss = losingTrades > 0 ? Number((grossLoss / losingTrades).toFixed(2)) : 0;

  const totalR = sorted.reduce((s, t) => s + t.rMultiple, 0);
  const avgR = totalTrades > 0 ? Number((totalR / totalTrades).toFixed(2)) : 0;

  const winProb = decided > 0 ? winningTrades / decided : 0;
  const lossProb = decided > 0 ? losingTrades / decided : 0;
  const expectancyDollar = Number((winProb * avgWin - lossProb * avgLoss).toFixed(2));
  const avgWinR = winningTrades > 0 ? winningList.reduce((s, t) => s + t.rMultiple, 0) / winningTrades : 0;
  const avgLossR = losingTrades > 0 ? Math.abs(losingList.reduce((s, t) => s + t.rMultiple, 0) / losingTrades) : 0;
  const expectancyR = Number((winProb * avgWinR - lossProb * avgLossR).toFixed(2));

  // Equity curve & Max drawdown
  let cumulative = 0;
  let peakEquity = startingCapital;
  let maxDrawdownDollar = 0;
  let maxDrawdownPct = 0;

  const equityCurve: EquityPoint[] = [
    {
      index: 0,
      date: 'Start',
      pair: '',
      pnl: 0,
      cumulativePnl: 0,
      drawdownDollar: 0,
      drawdownPct: 0,
    },
  ];

  const dailyPnlMap: Record<string, { pnl: number; count: number; trades: Trade[] }> = {};

  sorted.forEach((t, idx) => {
    cumulative += t.pnlDollar;
    const eq = startingCapital + cumulative;
    if (eq > peakEquity) peakEquity = eq;
    const ddDollar = Math.max(0, peakEquity - eq);
    const ddPct = peakEquity > 0 ? (ddDollar / peakEquity) * 100 : 0;
    if (ddDollar > maxDrawdownDollar) maxDrawdownDollar = ddDollar;
    if (ddPct > maxDrawdownPct) maxDrawdownPct = ddPct;

    equityCurve.push({
      index: idx + 1,
      date: t.date,
      pair: t.pair,
      pnl: t.pnlDollar,
      cumulativePnl: Number(cumulative.toFixed(2)),
      drawdownDollar: Number(ddDollar.toFixed(2)),
      drawdownPct: Number(ddPct.toFixed(2)),
    });

    if (!dailyPnlMap[t.date]) {
      dailyPnlMap[t.date] = { pnl: 0, count: 0, trades: [] };
    }
    dailyPnlMap[t.date].pnl = Number((dailyPnlMap[t.date].pnl + t.pnlDollar).toFixed(2));
    dailyPnlMap[t.date].count += 1;
    dailyPnlMap[t.date].trades.push(t);
  });

  const byPair = buildGroupStats(sorted.map((t) => ({ key: t.pair, trade: t })));
  const bySession = buildGroupStats(sorted.map((t) => ({ key: t.session, trade: t })));
  const bySetupQuality = buildGroupStats(sorted.map((t) => ({ key: t.smcAnalysis.setupQuality, trade: t })));
  const byDirection = buildGroupStats(sorted.map((t) => ({ key: t.direction, trade: t })));

  const entryModelItems: { key: string; trade: Trade }[] = [];
  for (const t of sorted) {
    if (t.smcAnalysis.entryModels.length === 0) {
      entryModelItems.push({ key: 'Unspecified', trade: t });
    } else {
      for (const m of t.smcAnalysis.entryModels) {
        entryModelItems.push({ key: m, trade: t });
      }
    }
  }
  const byEntryModel = buildGroupStats(entryModelItems);

  return {
    totalTrades,
    winningTrades,
    losingTrades,
    breakevenTrades,
    winRate,
    profitFactor,
    totalNetProfit,
    grossProfit: Number(grossProfit.toFixed(2)),
    grossLoss: Number(grossLoss.toFixed(2)),
    avgWin,
    avgLoss,
    avgR,
    maxDrawdownDollar: Number(maxDrawdownDollar.toFixed(2)),
    maxDrawdownPct: Number(maxDrawdownPct.toFixed(2)),
    expectancyDollar,
    expectancyR,
    bestPair: byPair[0]?.label || '—',
    worstPair: byPair.length > 0 ? byPair[byPair.length - 1].label : '—',
    bestSession: bySession[0]?.label || '—',
    bestEntryModel: byEntryModel[0]?.label || '—',
    bestSetupQuality: bySetupQuality[0]?.label || '—',
    equityCurve,
    dailyPnlMap,
    byPair,
    bySession,
    byEntryModel,
    bySetupQuality,
    byDirection,
  };
}
