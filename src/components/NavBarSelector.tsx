import React from 'react';
import { NavButtonKey, NavButtonStyle } from '../types';
import { Check } from 'lucide-react';

interface NavBarSelectorProps {
  selectedButtons: NavButtonKey[];
  onToggleButton: (btn: NavButtonKey) => void;
  buttonStyle?: NavButtonStyle;
  onSelectButtonStyle?: (style: NavButtonStyle) => void;
  isDarkMode?: boolean;
  accentHex?: string;
}

const NAV_BUTTON_OPTIONS: Array<{ id: NavButtonKey; label: string; icon: React.ReactNode }> = [
  {
    id: 'recents',
    label: 'Recents',
    icon: (
      <span className="inline-flex items-center gap-[1.5px]">
        <span className="w-[1.5px] h-2.5 bg-current rounded-full" />
        <span className="w-[1.5px] h-2.5 bg-current rounded-full" />
        <span className="w-[1.5px] h-2.5 bg-current rounded-full" />
      </span>
    )
  },
  {
    id: 'home',
    label: 'Home',
    icon: <span className="inline-block w-2.5 h-2.5 rounded-[3px] border-[1.6px] border-current" />
  },
  {
    id: 'back',
    label: 'Back',
    icon: (
      <svg className="w-3 h-3 stroke-current fill-none" viewBox="0 0 24 24" strokeWidth="2.4">
        <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
];

export const NavBarSelector: React.FC<NavBarSelectorProps> = ({
  selectedButtons,
  onToggleButton,
  buttonStyle = 'android',
  onSelectButtonStyle,
  isDarkMode = false,
  accentHex = '#0084fe'
}) => {
  return (
    <div className="mt-2 pt-2 border-t border-black/5 dark:border-white/10 space-y-2">
      {onSelectButtonStyle && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className={isDarkMode ? 'text-neutral-400 font-semibold' : 'text-neutral-500 font-semibold'}>
              Button Type Style:
            </span>
            <span className="font-bold opacity-85 uppercase text-[10px]">
              {buttonStyle === 'iphone' ? 'iPhone' : 'Android'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {([
              { id: 'android' as NavButtonStyle, label: 'Android Buttons' },
              { id: 'iphone' as NavButtonStyle, label: 'iPhone Bar' }
            ]).map((styleOpt) => {
              const active = buttonStyle === styleOpt.id;
              return (
                <button
                  key={styleOpt.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectButtonStyle(styleOpt.id);
                  }}
                  style={
                    active
                      ? {
                          borderColor: accentHex,
                          backgroundColor: `${accentHex}1A`,
                          color: isDarkMode ? '#ffffff' : accentHex
                        }
                      : undefined
                  }
                  className={`py-1.5 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                    active
                      ? ''
                      : isDarkMode
                        ? 'bg-neutral-800/80 border-neutral-700 text-neutral-400 hover:text-neutral-200'
                        : 'bg-neutral-50 border-neutral-200 text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  {styleOpt.id === 'android' ? (
                    <span className="inline-flex items-center gap-1 text-[10px]">||| □ ‹</span>
                  ) : (
                    <span className="inline-block w-5 h-[3px] rounded-full bg-current" />
                  )}
                  <span>{styleOpt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-[10.5px]">
        <span className={isDarkMode ? 'text-neutral-400 font-semibold' : 'text-neutral-500 font-semibold'}>
          Select navigation button(s) to display:
        </span>
        <span className="font-bold opacity-80">
          {selectedButtons.length}/3
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {NAV_BUTTON_OPTIONS.map((opt) => {
          const active = selectedButtons.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleButton(opt.id);
              }}
              style={active ? { borderColor: accentHex, backgroundColor: `${accentHex}1A`, color: isDarkMode ? '#ffffff' : accentHex } : undefined}
              className={`py-1.5 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                active
                  ? ''
                  : isDarkMode
                    ? 'bg-neutral-800/80 border-neutral-700 text-neutral-400 hover:text-neutral-200'
                    : 'bg-neutral-50 border-neutral-200 text-neutral-500 hover:text-neutral-800'
              }`}
            >
              {opt.icon}
              <span>{opt.label}</span>
              {active && <Check className="w-3 h-3 shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
