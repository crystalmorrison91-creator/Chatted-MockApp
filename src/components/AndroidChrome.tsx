import React from 'react';

interface AndroidStatusBarProps {
  time?: string;
  battery?: number;
  isDarkMode?: boolean;
  bgClassName?: string;
}

export const AndroidStatusBar: React.FC<AndroidStatusBarProps> = ({
  time = '4:05',
  battery = 20,
  isDarkMode = false,
  bgClassName
}) => {
  const defaultBg = isDarkMode ? 'bg-[#0b141a] text-white' : 'bg-white text-[#111b21]';
  return (
    <div
      className={`shrink-0 px-4 pt-2 pb-1 flex items-center justify-between text-[12px] font-medium select-none z-20 ${
        bgClassName || defaultBg
      }`}
    >
      {/* Left: Time + Notification icons matching Samsung One UI / Android */}
      <div className="flex items-center gap-1.5">
        <span className="font-semibold tracking-tight tabular-nums">{time}</span>
        <div className="flex items-center gap-1 opacity-75">
          <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border border-current text-[8px] font-bold leading-none">
            b
          </span>
          <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border border-current text-[8px] leading-none">
            💬
          </span>
          <span className="w-1 h-1 rounded-full bg-current" />
        </div>
      </div>

      {/* Right: Hotspot / 4G+ / Signal Bars / Pill Battery */}
      <div className="flex items-center gap-1.5">
        {/* Hotspot ring */}
        <svg className="w-3.5 h-3.5 stroke-current fill-none opacity-85" viewBox="0 0 24 24" strokeWidth="2">
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
          <path d="M8.5 15.5a5 5 0 0 1 0-7" strokeLinecap="round" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" strokeLinecap="round" />
          <path d="M5.5 18.5a9.2 9.2 0 0 1 0-13" strokeLinecap="round" />
          <path d="M18.5 5.5a9.2 9.2 0 0 1 0 13" strokeLinecap="round" />
        </svg>

        {/* 4G+ */}
        <span className="text-[9px] font-extrabold leading-none tracking-tighter">4G+</span>

        {/* Cellular Signal Bars */}
        <svg className="w-3.5 h-3 fill-current" viewBox="0 0 16 12">
          <rect x="1" y="9" width="2" height="3" rx="0.5" />
          <rect x="4.5" y="7" width="2" height="5" rx="0.5" />
          <rect x="8" y="4.5" width="2" height="7.5" rx="0.5" />
          <rect x="11.5" y="1.5" width="2" height="10.5" rx="0.5" opacity="0.35" />
        </svg>

        {/* Samsung/Android Battery Pill */}
        <div
          className={`px-1.5 py-[1px] rounded-full text-[10px] font-bold leading-tight flex items-center gap-0.5 ${
            isDarkMode ? 'bg-white/20 text-white' : 'bg-black/15 text-[#111b21]'
          }`}
        >
          <span>{battery}</span>
        </div>
      </div>
    </div>
  );
};

interface AndroidNavBarProps {
  isDarkMode?: boolean;
  visibleButtons?: Array<'recents' | 'home' | 'back'>;
  buttonStyle?: 'android' | 'iphone';
  bgHex?: string;
  borderHex?: string;
  textHex?: string;
  onBack?: () => void;
  onHome?: () => void;
  onRecents?: () => void;
}

export const AndroidNavBar: React.FC<AndroidNavBarProps> = ({
  isDarkMode = false,
  visibleButtons = ['recents', 'home', 'back'],
  buttonStyle = 'android',
  bgHex,
  borderHex,
  textHex,
  onBack,
  onHome,
  onRecents
}) => {
  const showRecents = visibleButtons.includes('recents');
  const showHome = visibleButtons.includes('home');
  const showBack = visibleButtons.includes('back');
  const count = (showRecents ? 1 : 0) + (showHome ? 1 : 0) + (showBack ? 1 : 0);

  if (count === 0) return null;

  const customStyle: React.CSSProperties | undefined =
    bgHex || borderHex || textHex
      ? {
          ...(bgHex ? { backgroundColor: bgHex } : {}),
          ...(borderHex ? { borderTopColor: borderHex } : {}),
          ...(textHex ? { color: textHex } : {})
        }
      : undefined;

  if (buttonStyle === 'iphone') {
    return (
      <div
        style={customStyle}
        className={`shrink-0 h-8 px-6 flex items-center justify-between select-none border-t z-20 ${
          isDarkMode
            ? 'bg-[#0b141a] border-white/[0.06] text-white/80'
            : 'bg-white border-black/[0.05] text-neutral-700'
        }`}
      >
        <div className="w-12 flex items-center justify-start">
          {showBack && (
            <button
              type="button"
              onClick={onBack}
              className="p-1.5 opacity-60 hover:opacity-100 transition cursor-pointer"
              title="Back"
            >
              <svg className="w-4 h-4 stroke-current fill-none" viewBox="0 0 24 24" strokeWidth="2.2">
                <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>

        <div className="flex-1 flex items-center justify-center">
          {(showHome || count > 0) && (
            <button
              type="button"
              onClick={onHome || onRecents}
              className="py-2 px-4 opacity-85 hover:opacity-100 transition cursor-pointer flex items-center justify-center"
              title="Home Indicator"
            >
              <span className="block w-28 sm:w-32 h-[4.5px] rounded-full bg-current" />
            </button>
          )}
        </div>

        <div className="w-12 flex items-center justify-end">
          {showRecents && (
            <button
              type="button"
              onClick={onRecents || onHome}
              className="p-1.5 opacity-60 hover:opacity-100 transition cursor-pointer"
              title="Switch Apps"
            >
              <div className="w-3.5 h-3.5 rounded-[4px] border-[1.7px] border-current opacity-85" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      style={customStyle}
      className={`shrink-0 h-9 px-10 flex items-center ${
        count === 1 ? 'justify-center' : count === 2 ? 'justify-around' : 'justify-between'
      } select-none border-t z-20 ${
        isDarkMode
          ? 'bg-[#0b141a] border-white/[0.06] text-white/60'
          : 'bg-white border-black/[0.05] text-neutral-500'
      }`}
    >
      {showRecents && (
        <button
          type="button"
          onClick={onRecents || onHome}
          className="p-2 hover:opacity-100 opacity-75 transition cursor-pointer"
          title="Recents / Switch Apps"
        >
          <div className="flex items-center gap-[2.5px]">
            <span className="w-[1.8px] h-3 bg-current rounded-full" />
            <span className="w-[1.8px] h-3 bg-current rounded-full" />
            <span className="w-[1.8px] h-3 bg-current rounded-full" />
          </div>
        </button>
      )}
      {showHome && (
        <button
          type="button"
          onClick={onHome}
          className="p-2 hover:opacity-100 opacity-75 transition cursor-pointer"
          title="Home"
        >
          <div className="w-3.5 h-3.5 rounded-[4px] border-[1.8px] border-current" />
        </button>
      )}
      {showBack && (
        <button
          type="button"
          onClick={onBack}
          className="p-2 hover:opacity-100 opacity-75 transition cursor-pointer"
          title="Back"
        >
          <svg className="w-4 h-4 stroke-current fill-none" viewBox="0 0 24 24" strokeWidth="2">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
    </div>
  );
};
