export type ThemeId = 'parchment' | 'spartan' | 'samurai' | 'warroom' | 'terminal';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  subtitle: string;
  isDark: boolean;
  fontDisplay: string;
  fontBody: string;
  bgHex: string;
  bgRgb: string;
  sidebarRgb: string;
  cardRgb: string;
  cardAltRgb: string;
  inputRgb: string;
  hoverRgb: string;
  borderHex: string;
  borderSubtleHex: string;
  textHex: string;
  textMutedHex: string;
  accentHex: string;
  accentHoverHex: string;
  accentTextHex: string;
  accentOnAccentHex: string;
  accentSoftBg: string;
  profitHex: string;
  profitBg: string;
  profitBorder: string;
  lossHex: string;
  lossBg: string;
  lossBorder: string;
  warnHex: string;
  warnBg: string;
  warnBorder: string;
  hasCandlestickBackdrop?: boolean;
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  parchment: {
    id: 'parchment',
    name: 'Classic Parchment',
    subtitle: 'Serif · Warm Beige Ledger',
    isDark: false,
    fontDisplay: "'Playfair Display', Georgia, serif",
    fontBody: "'Source Serif 4', Georgia, serif",
    bgHex: '#F3ECE1',
    bgRgb: '243, 236, 225',
    sidebarRgb: '236, 227, 213',
    cardRgb: '251, 248, 242',
    cardAltRgb: '245, 239, 229',
    inputRgb: '255, 253, 249',
    hoverRgb: '238, 229, 216',
    borderHex: '#D8CCBA',
    borderSubtleHex: '#E6DDD0',
    textHex: '#231D16',
    textMutedHex: '#695E52',
    accentHex: '#8C4A27',
    accentHoverHex: '#733B1E',
    accentTextHex: '#8C4A27',
    accentOnAccentHex: '#FFFDF9',
    accentSoftBg: 'rgba(140, 74, 39, 0.12)',
    profitHex: '#15803D',
    profitBg: 'rgba(21, 128, 61, 0.10)',
    profitBorder: 'rgba(21, 128, 61, 0.35)',
    lossHex: '#B91C1C',
    lossBg: 'rgba(185, 28, 28, 0.10)',
    lossBorder: 'rgba(185, 28, 28, 0.35)',
    warnHex: '#B45309',
    warnBg: 'rgba(180, 83, 9, 0.10)',
    warnBorder: 'rgba(180, 83, 9, 0.35)',
  },
  spartan: {
    id: 'spartan',
    name: 'Warrior / Spartan',
    subtitle: 'Black · Crimson & Gold',
    isDark: true,
    fontDisplay: "'Oswald', 'Outfit', sans-serif",
    fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
    bgHex: '#0F0A0B',
    bgRgb: '15, 10, 11',
    sidebarRgb: '22, 13, 15',
    cardRgb: '27, 17, 19',
    cardAltRgb: '19, 12, 14',
    inputRgb: '16, 10, 11',
    hoverRgb: '39, 23, 26',
    borderHex: '#462328',
    borderSubtleHex: '#31181C',
    textHex: '#F7EFE7',
    textMutedHex: '#B8A296',
    accentHex: '#C89B3C',
    accentHoverHex: '#D9AD4E',
    accentTextHex: '#E5BD60',
    accentOnAccentHex: '#160D0F',
    accentSoftBg: 'rgba(200, 155, 60, 0.16)',
    profitHex: '#34D399',
    profitBg: 'rgba(16, 185, 129, 0.14)',
    profitBorder: 'rgba(16, 185, 129, 0.35)',
    lossHex: '#F87171',
    lossBg: 'rgba(220, 38, 38, 0.16)',
    lossBorder: 'rgba(239, 68, 68, 0.40)',
    warnHex: '#FBBF24',
    warnBg: 'rgba(217, 119, 6, 0.16)',
    warnBorder: 'rgba(245, 158, 11, 0.40)',
  },
  samurai: {
    id: 'samurai',
    name: 'Samurai',
    subtitle: 'Washi Paper · Red Sun',
    isDark: false,
    fontDisplay: "'Playfair Display', Georgia, serif",
    fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
    bgHex: '#F2ECE1',
    bgRgb: '242, 236, 225',
    sidebarRgb: '234, 226, 213',
    cardRgb: '250, 247, 241',
    cardAltRgb: '244, 238, 228',
    inputRgb: '255, 253, 249',
    hoverRgb: '235, 226, 214',
    borderHex: '#D7CEC0',
    borderSubtleHex: '#E5DDD0',
    textHex: '#1D1A17',
    textMutedHex: '#635C54',
    accentHex: '#C2272D',
    accentHoverHex: '#A61E23',
    accentTextHex: '#B81D24',
    accentOnAccentHex: '#FFFFFF',
    accentSoftBg: 'rgba(194, 39, 45, 0.11)',
    profitHex: '#15803D',
    profitBg: 'rgba(21, 128, 61, 0.10)',
    profitBorder: 'rgba(21, 128, 61, 0.35)',
    lossHex: '#B91C1C',
    lossBg: 'rgba(185, 28, 28, 0.10)',
    lossBorder: 'rgba(185, 28, 28, 0.35)',
    warnHex: '#B45309',
    warnBg: 'rgba(180, 83, 9, 0.10)',
    warnBorder: 'rgba(180, 83, 9, 0.35)',
  },
  warroom: {
    id: 'warroom',
    name: 'War Room',
    subtitle: 'Olive Drab · Stencil Command',
    isDark: true,
    fontDisplay: "'Oswald', sans-serif",
    fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
    bgHex: '#141913',
    bgRgb: '20, 25, 19',
    sidebarRgb: '26, 33, 24',
    cardRgb: '32, 40, 30',
    cardAltRgb: '24, 30, 22',
    inputRgb: '18, 23, 17',
    hoverRgb: '42, 52, 39',
    borderHex: '#3B4837',
    borderSubtleHex: '#2C3629',
    textHex: '#EAECD9',
    textMutedHex: '#A5AE97',
    accentHex: '#CA8A04',
    accentHoverHex: '#EAB308',
    accentTextHex: '#FACC15',
    accentOnAccentHex: '#141913',
    accentSoftBg: 'rgba(202, 138, 4, 0.18)',
    profitHex: '#4ADE80',
    profitBg: 'rgba(34, 197, 94, 0.14)',
    profitBorder: 'rgba(34, 197, 94, 0.35)',
    lossHex: '#F87171',
    lossBg: 'rgba(239, 68, 68, 0.15)',
    lossBorder: 'rgba(239, 68, 68, 0.38)',
    warnHex: '#FBBF24',
    warnBg: 'rgba(245, 158, 11, 0.16)',
    warnBorder: 'rgba(245, 158, 11, 0.38)',
  },
  terminal: {
    id: 'terminal',
    name: 'Trading Terminal',
    subtitle: 'Phosphor Green · Monospace Desk',
    isDark: true,
    fontDisplay: "'JetBrains Mono', monospace",
    fontBody: "'JetBrains Mono', monospace",
    bgHex: '#050806',
    bgRgb: '5, 8, 6',
    sidebarRgb: '8, 14, 10',
    cardRgb: '11, 18, 14',
    cardAltRgb: '7, 12, 9',
    inputRgb: '5, 9, 7',
    hoverRgb: '17, 29, 21',
    borderHex: '#183324',
    borderSubtleHex: '#11241A',
    textHex: '#D8FDE6',
    textMutedHex: '#73A688',
    accentHex: '#10B981',
    accentHoverHex: '#059669',
    accentTextHex: '#34D399',
    accentOnAccentHex: '#04120B',
    accentSoftBg: 'rgba(16, 185, 129, 0.16)',
    profitHex: '#34D399',
    profitBg: 'rgba(16, 185, 129, 0.14)',
    profitBorder: 'rgba(16, 185, 129, 0.35)',
    lossHex: '#F87171',
    lossBg: 'rgba(239, 68, 68, 0.14)',
    lossBorder: 'rgba(239, 68, 68, 0.38)',
    warnHex: '#FBBF24',
    warnBg: 'rgba(245, 158, 11, 0.15)',
    warnBorder: 'rgba(245, 158, 11, 0.38)',
    hasCandlestickBackdrop: true,
  },
};

export interface ThemePreferences {
  themeId: ThemeId;
  customLogoUrl: string;
  backgroundPhotos: Partial<Record<ThemeId, string>>;
  photoVisibility: number; // 0 to 100
}

const THEME_LS_KEY = 'smc_journal_theme_prefs_v1';

export const DEFAULT_THEME_PREFS: ThemePreferences = {
  themeId: 'parchment',
  customLogoUrl: '',
  backgroundPhotos: {},
  photoVisibility: 45,
};

export function loadThemePreferences(): ThemePreferences {
  try {
    const raw = localStorage.getItem(THEME_LS_KEY);
    if (!raw) return { ...DEFAULT_THEME_PREFS };
    const parsed = JSON.parse(raw);
    const themeId: ThemeId = THEMES[parsed.themeId as ThemeId] ? parsed.themeId : 'parchment';
    return {
      themeId,
      customLogoUrl: typeof parsed.customLogoUrl === 'string' ? parsed.customLogoUrl : '',
      backgroundPhotos: parsed.backgroundPhotos && typeof parsed.backgroundPhotos === 'object' ? parsed.backgroundPhotos : {},
      photoVisibility: typeof parsed.photoVisibility === 'number' ? Math.min(100, Math.max(5, parsed.photoVisibility)) : 45,
    };
  } catch {
    return { ...DEFAULT_THEME_PREFS };
  }
}

export function saveThemePreferences(prefs: ThemePreferences): void {
  try {
    localStorage.setItem(THEME_LS_KEY, JSON.stringify(prefs));
  } catch {
    // handle quota safely
  }
}

export function applyThemeCssVariables(prefs: ThemePreferences): void {
  const palette = THEMES[prefs.themeId] || THEMES.parchment;
  const root = document.documentElement;
  const hasPhoto = Boolean(prefs.backgroundPhotos[palette.id]);

  // When a background photo is active, cards & sidebar become semi-transparent (NO blur)
  // Higher photoVisibility -> more transparent surfaces so photo shines clearly
  const vis = Math.min(100, Math.max(5, prefs.photoVisibility)) / 100;
  const cardAlpha = hasPhoto ? Math.max(0.45, Math.min(0.92, 0.96 - vis * 0.45)) : 1;
  const sidebarAlpha = hasPhoto ? Math.max(0.48, Math.min(0.94, 0.97 - vis * 0.44)) : 1;
  const altAlpha = hasPhoto ? Math.max(0.4, Math.min(0.88, cardAlpha - 0.06)) : 1;

  if (palette.isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  root.style.colorScheme = palette.isDark ? 'dark' : 'light';
  root.style.setProperty('--t-font-display', palette.fontDisplay);
  root.style.setProperty('--t-font-body', palette.fontBody);
  root.style.setProperty('--t-bg', hasPhoto ? `rgba(${palette.bgRgb}, 0.25)` : palette.bgHex);
  root.style.setProperty('--t-bg-solid', palette.bgHex);
  root.style.setProperty('--t-sidebar', `rgba(${palette.sidebarRgb}, ${sidebarAlpha.toFixed(2)})`);
  root.style.setProperty('--t-card', `rgba(${palette.cardRgb}, ${cardAlpha.toFixed(2)})`);
  root.style.setProperty('--t-card-alt', `rgba(${palette.cardAltRgb}, ${altAlpha.toFixed(2)})`);
  root.style.setProperty('--t-input', `rgba(${palette.inputRgb}, ${hasPhoto ? 0.85 : 1})`);
  root.style.setProperty('--t-hover', `rgba(${palette.hoverRgb}, ${hasPhoto ? 0.85 : 1})`);
  root.style.setProperty('--t-border', palette.borderHex);
  root.style.setProperty('--t-border-subtle', palette.borderSubtleHex);
  root.style.setProperty('--t-text', palette.textHex);
  root.style.setProperty('--t-text-muted', palette.textMutedHex);
  root.style.setProperty('--t-accent', palette.accentHex);
  root.style.setProperty('--t-accent-hover', palette.accentHoverHex);
  root.style.setProperty('--t-accent-text', palette.accentTextHex);
  root.style.setProperty('--t-accent-on-accent', palette.accentOnAccentHex);
  root.style.setProperty('--t-accent-soft', palette.accentSoftBg);
  root.style.setProperty('--t-profit', palette.profitHex);
  root.style.setProperty('--t-profit-bg', palette.profitBg);
  root.style.setProperty('--t-profit-border', palette.profitBorder);
  root.style.setProperty('--t-loss', palette.lossHex);
  root.style.setProperty('--t-loss-bg', palette.lossBg);
  root.style.setProperty('--t-loss-border', palette.lossBorder);
  root.style.setProperty('--t-warn', palette.warnHex);
  root.style.setProperty('--t-warn-bg', palette.warnBg);
  root.style.setProperty('--t-warn-border', palette.warnBorder);
}

// Crop uploaded logo into a clean circle PNG/JPEG dataUrl (max 256x256)
export function cropCircularLogo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read logo file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas error'));
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

// Compress background photo cleanly so it fits comfortably in localStorage
export function compressBackgroundPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read background photo'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const maxDim = 1600;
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
        if (!ctx) return reject(new Error('Canvas error'));
        ctx.drawImage(img, 0, 0, w, h);
        let quality = 0.78;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 650000 && quality > 0.35) {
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
