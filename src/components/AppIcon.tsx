import React from 'react';
import { getStoredSystemIcons, resolveSystemAppLabel } from '../core/systemApps';

interface AppIconProps {
  packageName: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-7 h-7',   // 28px (matches 28.dp in TodayScreen.kt)
  md: 'w-11 h-11', // 44px (matches 44.dp in NativeHomeScreen.kt)
  lg: 'w-14 h-14', // 56px (matches 54.dp in TodayScreen.kt)
};

/**
 * Renders the original full-color app icon resolved by Android packageName
 * (or cached system icon data URI when provided by host environment).
 */
export const AppIcon: React.FC<AppIconProps> = ({ packageName, size = 'md' }) => {
  const sizeClass = SIZE_CLASSES[size];
  const storedIcons = React.useMemo(() => getStoredSystemIcons(), []);
  const customUrl = storedIcons[packageName];
  const label = resolveSystemAppLabel(packageName);

  if (customUrl) {
    return (
      <img
        src={customUrl}
        alt={label}
        className={`${sizeClass} shrink-0 rounded-2xl object-cover select-none`}
      />
    );
  }

  if (packageName === 'com.dopaminediet') {
    return (
      <img
        src="/assets/icon.png"
        alt="Dopamine Diet"
        className={`${sizeClass} shrink-0 rounded-2xl object-cover select-none`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} shrink-0 flex items-center justify-center select-none`}
      aria-hidden="true"
    >
      {renderOriginalBrandSvg(packageName, label)}
    </div>
  );
};

function renderOriginalBrandSvg(packageName: string, label: string): React.ReactNode {
  switch (packageName) {
    case 'com.instagram.android':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <defs>
            <radialGradient id="ig-grad-1" cx="30%" cy="107%" r="150%">
              <stop offset="0%" stopColor="#FDF497" />
              <stop offset="5%" stopColor="#FDF497" />
              <stop offset="45%" stopColor="#FD5949" />
              <stop offset="60%" stopColor="#D6249F" />
              <stop offset="90%" stopColor="#285AEB" />
            </radialGradient>
          </defs>
          <rect width="48" height="48" rx="12" fill="url(#ig-grad-1)" />
          <rect
            x="10.5"
            y="10.5"
            width="27"
            height="27"
            rx="7.5"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3"
          />
          <circle
            cx="24"
            cy="24"
            r="6.5"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3"
          />
          <circle cx="32" cy="16" r="1.8" fill="#FFFFFF" />
        </svg>
      );

    case 'com.google.android.youtube':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect x="2" y="9" width="44" height="30" rx="9" fill="#FF0000" />
          <polygon points="20,17 32,24 20,31" fill="#FFFFFF" />
        </svg>
      );

    case 'com.reddit.frontpage':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <circle cx="24" cy="24" r="22" fill="#FF4500" />
          <circle cx="32.5" cy="14" r="2.6" fill="#FFFFFF" />
          <path
            d="M24 18.5 L26.5 11.5 L31.5 13"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="13.5" cy="24" r="3" fill="#FFFFFF" />
          <circle cx="34.5" cy="24" r="3" fill="#FFFFFF" />
          <ellipse cx="24" cy="26.5" rx="11.5" ry="8.5" fill="#FFFFFF" />
          <circle cx="19.5" cy="25.5" r="2" fill="#FF4500" />
          <circle cx="28.5" cy="25.5" r="2" fill="#FF4500" />
          <path
            d="M19.5 30.5 Q24 33.5 28.5 30.5"
            fill="none"
            stroke="#FF4500"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'com.zhiliaoapp.musically':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect width="48" height="48" rx="12" fill="#0B0B0F" />
          {/* Cyan offset */}
          <path
            d="M28.5 11v16.5a6 6 0 1 1-4.8-5.9v3.6a2.6 2.6 0 1 0 1.8 2.5V11h3c.4 3.2 2.9 5.7 6 6v3.2c-2.5-.1-4.6-1-6-2.4z"
            fill="#25F4EE"
            transform="translate(-1.3, -1)"
          />
          {/* Pink offset */}
          <path
            d="M28.5 11v16.5a6 6 0 1 1-4.8-5.9v3.6a2.6 2.6 0 1 0 1.8 2.5V11h3c.4 3.2 2.9 5.7 6 6v3.2c-2.5-.1-4.6-1-6-2.4z"
            fill="#FE2C55"
            transform="translate(1.3, 1)"
          />
          {/* White core */}
          <path
            d="M28.5 11v16.5a6 6 0 1 1-4.8-5.9v3.6a2.6 2.6 0 1 0 1.8 2.5V11h3c.4 3.2 2.9 5.7 6 6v3.2c-2.5-.1-4.6-1-6-2.4z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'com.snapchat.android':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect width="48" height="48" rx="12" fill="#FFFC00" />
          <path
            d="M24 11c-4.4 0-7.5 3.1-7.5 7.4v3.4c-.9.3-2 .2-2.6.8-.5.5-.2 1.4.6 1.7 1 .4 1.8.8 1.5 2-.5 1.8-2.4 3.4-4.3 4.1-.6.2-.9.8-.6 1.3.4.7 1.8 1 3.1 1.3.5.1.7.7.8 1.3.2.6.8.7 1.5.6 1.1-.2 2.2-.2 3.3.4 1.3.7 2.6 1.5 4.2 1.5s2.9-.8 4.2-1.5c1.1-.6 2.2-.6 3.3-.4.7.1 1.3 0 1.5-.6.1-.6.3-1.2.8-1.3 1.3-.3 2.7-.6 3.1-1.3.3-.5 0-1.1-.6-1.3-1.9-.7-3.8-2.3-4.3-4.1-.3-1.2.5-1.6 1.5-2 .8-.3 1.1-1.2.6-1.7-.6-.6-1.7-.5-2.6-.8v-3.4C31.5 14.1 28.4 11 24 11z"
            fill="#FFFFFF"
            stroke="#000000"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'com.android.chrome':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <circle cx="24" cy="24" r="22" fill="#FFFFFF" />
          {/* Red top arc */}
          <path d="M24 2 A22 22 0 0 1 43 13 L24 13 A11 11 0 0 0 14.5 18.5 L5 13 A22 22 0 0 1 24 2 Z" fill="#EA4335" />
          {/* Yellow right/bottom arc */}
          <path d="M43 13 A22 22 0 0 1 24 46 L33.5 29.5 A11 11 0 0 0 24 13 L43 13 Z" fill="#FBBC05" />
          {/* Green left/bottom arc */}
          <path d="M24 46 A22 22 0 0 1 5 13 L14.5 29.5 A11 11 0 0 0 33.5 29.5 L24 46 Z" fill="#34A853" />
          {/* White ring + Blue center */}
          <circle cx="24" cy="24" r="10.5" fill="#FFFFFF" />
          <circle cx="24" cy="24" r="8.2" fill="#4285F4" />
        </svg>
      );

    case 'com.whatsapp':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect width="48" height="48" rx="12" fill="#25D366" />
          <path
            d="M24 10.5c-7.4 0-13.5 5.9-13.5 13.2 0 2.6.8 5.1 2.2 7.2L11 37.5l6.8-1.8c1.9 1.1 4.1 1.7 6.2 1.7 7.4 0 13.5-5.9 13.5-13.2S31.4 10.5 24 10.5z"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M19.5 18.2c-.4-.9-.8-.9-1.2-.9h-1c-.4 0-1 .2-1.4.7-.5.5-1.8 1.8-1.8 4.3s1.8 5 2.1 5.3c.3.4 3.5 5.6 8.6 7.6 4.2 1.7 5.1 1.4 6 1.3.9-.1 3-1.2 3.4-2.4.4-1.2.4-2.2.3-2.4-.1-.2-.5-.4-1-.6s-3-1.5-3.5-1.6c-.5-.2-.8-.3-1.2.3-.4.6-1.3 1.6-1.6 2-.3.3-.6.4-1.1.1-.5-.2-2.2-.8-4.2-2.6-1.5-1.4-2.6-3.1-2.9-3.6-.3-.5 0-.8.2-1 .2-.2.5-.6.8-.9.3-.3.4-.5.5-.9.2-.3.1-.7 0-.9-.2-.3-1-2.5-1.4-3.3z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'com.spotify.music':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <circle cx="24" cy="24" r="22" fill="#1DB954" />
          <path
            d="M14.5 19.2c6.2-1.8 14.8-1.5 20 1.4"
            fill="none"
            stroke="#0A0F0D"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M16.2 25.1c5.1-1.4 12.1-1.1 16.5 1.3"
            fill="none"
            stroke="#0A0F0D"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M18 30.6c4-1 9.4-.8 12.8 1"
            fill="none"
            stroke="#0A0F0D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'com.Slack':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect width="48" height="48" rx="12" fill="#FFFFFF" />
          {/* Blue */}
          <rect x="11" y="20" width="8" height="3.6" rx="1.8" fill="#36C5F0" />
          <path d="M17.2 12a1.8 1.8 0 1 1 1.8 1.8h-1.8V12z" fill="#36C5F0" />
          <rect x="20" y="11" width="3.6" height="8" rx="1.8" fill="#36C5F0" />
          {/* Green */}
          <rect x="24.4" y="11" width="3.6" height="8" rx="1.8" fill="#2EB67D" />
          <path d="M36 17.2a1.8 1.8 0 1 1-1.8 1.8v-1.8H36z" fill="#2EB67D" />
          <rect x="29" y="20" width="8" height="3.6" rx="1.8" fill="#2EB67D" />
          {/* Red */}
          <rect x="11" y="24.4" width="8" height="3.6" rx="1.8" fill="#E01E5A" />
          <path d="M12 30.8a1.8 1.8 0 1 1 1.8-1.8v1.8H12z" fill="#E01E5A" />
          <rect x="20" y="29" width="3.6" height="8" rx="1.8" fill="#E01E5A" />
          {/* Yellow */}
          <rect x="24.4" y="29" width="3.6" height="8" rx="1.8" fill="#ECB22E" />
          <path d="M30.8 36a1.8 1.8 0 1 1-1.8-1.8h1.8V36z" fill="#ECB22E" />
          <rect x="29" y="24.4" width="8" height="3.6" rx="1.8" fill="#ECB22E" />
        </svg>
      );

    case 'com.android.settings':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <circle cx="24" cy="24" r="22" fill="#455A64" />
          <path
            d="M27.3 11.4l1.1 2.7c.7.2 1.4.5 2 .9l2.7-1.1 2.6 2.6-1.1 2.7c.4.6.7 1.3.9 2l2.7 1.1v3.6l-2.7 1.1c-.2.7-.5 1.4-.9 2l1.1 2.7-2.6 2.6-2.7-1.1c-.6.4-1.3.7-2 .9l-1.1 2.7h-3.6l-1.1-2.7c-.7-.2-1.4-.5-2-.9l-2.7 1.1-2.6-2.6 1.1-2.7c-.4-.6-.7-1.3-.9-2l-2.7-1.1v-3.6l2.7-1.1c.2-.7.5-1.4.9-2l-1.1-2.7 2.6-2.6 2.7 1.1c.6-.4 1.3-.7 2-.9l1.1-2.7h3.6z"
            fill="#ECEFF1"
          />
          <circle cx="24" cy="24" r="4.5" fill="#455A64" />
        </svg>
      );

    case 'com.android.dialer':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <circle cx="24" cy="24" r="22" fill="#1A73E8" />
          <path
            d="M17.2 14.5c.6-.5 1.5-.4 2 .2l2.4 3c.4.5.4 1.3-.1 1.8l-1.5 1.5c1.1 2.2 2.8 3.9 5 5l1.5-1.5c.5-.5 1.3-.5 1.8-.1l3 2.4c.6.5.7 1.4.2 2l-1.6 2c-.7.8-1.8 1.2-2.9.9-6.6-1.6-11.8-6.8-13.4-13.4-.3-1.1.1-2.2.9-2.9l2-1.6z"
            fill="#FFFFFF"
          />
        </svg>
      );

    default: {
      const initial = (label.trim()[0] ?? 'A').toUpperCase();
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect width="48" height="48" rx="12" fill="#211D2B" />
          <text
            x="24"
            y="29"
            textAnchor="middle"
            fill="#D3C2FF"
            fontSize="18"
            fontWeight="700"
            fontFamily="sans-serif"
          >
            {initial}
          </text>
        </svg>
      );
    }
  }
}
