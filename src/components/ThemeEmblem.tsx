import React from 'react';
import { ThemeId, THEMES } from '../theme/themes';

export const ThemeEmblemSvg: React.FC<{
  themeId: ThemeId;
  customLogoUrl?: string;
  className?: string;
}> = ({ themeId, customLogoUrl, className = 'w-9 h-9' }) => {
  if (customLogoUrl) {
    return (
      <img
        src={customLogoUrl}
        alt="Custom logo"
        className={`${className} rounded-full object-cover border border-[var(--t-border)] shrink-0`}
      />
    );
  }

  const palette = THEMES[themeId] || THEMES.parchment;

  if (themeId === 'spartan') {
    return (
      <svg viewBox="0 0 40 40" className={`${className} shrink-0`} fill="none">
        <circle cx="20" cy="20" r="19" fill="#1E1012" stroke="#C89B3C" strokeWidth="1.5" />
        <path
          d="M20 7C14 7 11 11.5 11 16.5V23L15.5 29V22.5L13.5 20.5V16.5C13.5 13 16.2 10.5 20 10.5C23.8 10.5 26.5 13 26.5 16.5V20.5L24.5 22.5V29L29 23V16.5C29 11.5 26 7 20 7Z"
          fill="#C89B3C"
        />
        <path d="M18.5 10.5H21.5V28.5L20 31L18.5 28.5V10.5Z" fill="#991B1B" />
        <path d="M14 5.5C16.5 4.2 23.5 4.2 26 5.5L24 8.5H16L14 5.5Z" fill="#B91C1C" />
      </svg>
    );
  }

  if (themeId === 'samurai') {
    return (
      <svg viewBox="0 0 40 40" className={`${className} shrink-0`} fill="none">
        <circle cx="20" cy="20" r="19" fill="#FAF7F1" stroke="#C2272D" strokeWidth="1.5" />
        <circle cx="20" cy="18" r="9.5" fill="#C2272D" />
        <path
          d="M11 22C11 17 15 14 20 14C25 14 29 17 29 22L32 25.5L28 26.5L26 24H14L12 26.5L8 25.5L11 22Z"
          fill="#1D1A17"
        />
        <path d="M20 9L23 14.5H17L20 9Z" fill="#D4AF37" />
        <path d="M13 27.5H27V30H13V27.5Z" fill="#1D1A17" />
      </svg>
    );
  }

  if (themeId === 'warroom') {
    return (
      <svg viewBox="0 0 40 40" className={`${className} shrink-0`} fill="none">
        <circle cx="20" cy="20" r="19" fill="#1D241B" stroke="#CA8A04" strokeWidth="1.5" />
        <circle cx="20" cy="20" r="14" stroke="#657359" strokeWidth="1" strokeDasharray="3 2" />
        <path
          d="M20 8.5L23.1 15.6L30.8 16.4L25 21.6L26.7 29.2L20 25.2L13.3 29.2L15 21.6L9.2 16.4L16.9 15.6L20 8.5Z"
          fill="#CA8A04"
        />
      </svg>
    );
  }

  if (themeId === 'terminal') {
    return (
      <svg viewBox="0 0 40 40" className={`${className} shrink-0`} fill="none">
        <circle cx="20" cy="20" r="19" fill="#060B08" stroke="#10B981" strokeWidth="1.5" />
        <line x1="12" y1="12" x2="12" y2="29" stroke="#10B981" strokeWidth="1.5" />
        <rect x="10" y="16" width="4" height="8" fill="#10B981" />
        <line x1="20" y1="9" x2="20" y2="26" stroke="#EF4444" strokeWidth="1.5" />
        <rect x="18" y="13" width="4" height="7" fill="#EF4444" />
        <line x1="28" y1="10" x2="28" y2="28" stroke="#34D399" strokeWidth="1.5" />
        <rect x="26" y="12" width="4" height="10" fill="#34D399" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 40 40" className={`${className} shrink-0`} fill="none">
      <circle cx="20" cy="20" r="19" fill="#EFE6D7" stroke={palette.accentHex} strokeWidth="1.5" />
      <circle cx="20" cy="20" r="14.5" stroke={palette.accentHex} strokeWidth="0.8" strokeOpacity="0.45" />
      <path
        d="M27.5 11.5C22.5 12 17 16.5 14 23.5L11.5 28.5L16.5 26C23.5 23 28 17.5 27.5 11.5Z"
        fill={palette.accentHex}
      />
      <path d="M13 27L23 17" stroke="#FFFDF9" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
};
