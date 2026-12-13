import React, { useState } from 'react';
import { AppType, AuthUser, NavButtonKey, NavButtonStyle } from '../types';
import { X, Check, Smartphone, Maximize2, Minimize2, Coins, Shield, LogOut, User as UserIcon, Navigation, Sparkles, Layers, FileText, HelpCircle } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { NavBarSelector } from './NavBarSelector';
import { formatAccountContact } from '../utils/savedAccounts';

interface AppSwitcherModalProps {
  currentApp: AppType;
  onSelectApp: (app: AppType) => void;
  onClose: () => void;
  isPhoneScreenFit?: boolean;
  onTogglePhoneScreenFit?: () => void;
  themePreference?: 'auto' | 'light' | 'dark';
  onSetThemePreference?: (pref: 'auto' | 'light' | 'dark') => void;
  authUser?: AuthUser | null;
  onOpenWallet?: () => void;
  onOpenAdmin?: () => void;
  onOpenProfile?: () => void;
  onLogout?: () => void;
  showNavigationBar?: boolean;
  onToggleNavigationBar?: () => void;
  selectedNavButtons?: NavButtonKey[];
  onToggleNavButton?: (btn: NavButtonKey) => void;
  navButtonStyle?: NavButtonStyle;
  onSelectNavButtonStyle?: (style: NavButtonStyle) => void;
  autoGenerateChatsEnabled?: boolean;
  onToggleAutoGenerateChats?: () => void;
  onAutoGenerateAppChats?: (target: AppType | 'all') => void;
  onOpenSmartCreator?: () => void;
  onOpenHelp?: () => void;
}

export const AppSwitcherModal: React.FC<AppSwitcherModalProps> = ({
  currentApp,
  onSelectApp,
  onClose,
  isPhoneScreenFit,
  onTogglePhoneScreenFit,
  themePreference,
  onSetThemePreference,
  authUser,
  onOpenWallet,
  onOpenAdmin,
  onOpenProfile,
  onLogout,
  showNavigationBar = false,
  onToggleNavigationBar,
  selectedNavButtons = ['recents', 'home', 'back'],
  onToggleNavButton,
  navButtonStyle = 'android',
  onSelectNavButtonStyle,
  autoGenerateChatsEnabled = false,
  onToggleAutoGenerateChats,
  onAutoGenerateAppChats,
  onOpenSmartCreator,
  onOpenHelp
}) => {
  const [viewFilter, setViewFilter] = useState<'all' | 'iphone' | 'android'>('all');

  const showIphoneSection = viewFilter === 'all' || viewFilter === 'iphone';
  const showAndroidSection = viewFilter === 'all' || viewFilter === 'android';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs select-none overflow-y-auto overscroll-contain"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm max-h-[90dvh] flex flex-col overflow-hidden bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Header + Platform Tabs */}
        <div className="shrink-0 px-5 pt-5 pb-3 border-b border-neutral-100 dark:border-neutral-800 space-y-3 bg-white dark:bg-neutral-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-[#0084fe]">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-base text-neutral-900 dark:text-white leading-tight">
                  Switch Apps (8)
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  View &amp; switch iPhone and Android apps
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 flex items-center justify-center text-neutral-500 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-neutral-100 dark:bg-neutral-800">
            <button
              type="button"
              onClick={() => setViewFilter('all')}
              className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                viewFilter === 'all'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              All Apps (8)
            </button>
            <button
              type="button"
              onClick={() => setViewFilter('iphone')}
              className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                viewFilter === 'iphone'
                  ? 'bg-white dark:bg-neutral-900 text-[#0084fe] shadow-xs'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              iPhone (5)
            </button>
            <button
              type="button"
              onClick={() => setViewFilter('android')}
              className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                viewFilter === 'android'
                  ? 'bg-white dark:bg-neutral-900 text-[#1dab61] dark:text-[#3ddc84] shadow-xs'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              Android (3)
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y no-scrollbar p-5 pt-3.5">
          {/* App options */}
          <div className="space-y-3">
            {showIphoneSection && (
              <>
                {/* IPHONE DIVIDER SECTION */}
                <div className="flex items-center gap-2.5 pt-0.5 pb-0.5">
                  <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#0084fe] flex items-center gap-1.5">
                    <span>iPhone Apps (5)</span>
                  </span>
                  <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
                </div>

                {/* 1. Messenger App */}
                <div
                  onClick={() => {
                    onSelectApp('messenger');
                    onClose();
                  }}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition ${
                    currentApp === 'messenger'
                      ? 'bg-blue-50/60 dark:bg-blue-950/30 border-[#0084fe] shadow-xs'
                      : 'bg-neutral-50 dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#00c6ff] to-[#0078ff] flex items-center justify-center shadow-md shrink-0">
                      <svg className="w-7 h-7 fill-white" viewBox="0 0 24 24">
                        <path d="M12 2C6.477 2 2 6.145 2 11.258c0 2.914 1.455 5.518 3.735 7.205V22l3.385-1.859c.924.256 1.902.396 2.88.396 5.523 0 10-4.145 10-9.258C22 6.145 17.523 2 12 2z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-1.5">
                        <span>Messenger</span>
                        <span className="text-[10px] bg-[#0084fe]/15 text-[#0084fe] px-1.5 py-0.2 rounded font-semibold">
                          iPHONE
                        </span>
                      </h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Chats with Paska, SMP Tri Sakti &amp; Stories
                      </p>
                    </div>
                  </div>

                  {currentApp === 'messenger' && (
                    <div className="w-6 h-6 rounded-full bg-[#0084fe] text-white flex items-center justify-center shadow-xs shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}
                </div>

                {/* 2. WhatsApp Business App */}
                <div
                  onClick={() => {
                    onSelectApp('whatsapp');
                    onClose();
                  }}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition ${
                    currentApp === 'whatsapp'
                      ? 'bg-green-50/60 dark:bg-green-950/30 border-[#25d366] shadow-xs'
                      : 'bg-neutral-50 dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-[#25d366] flex items-center justify-center shadow-md shrink-0">
                      <svg className="w-7 h-7 fill-white" viewBox="0 0 24 24">
                        <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.529 1.764.78 2.791.78 3.181 0 5.767-2.586 5.768-5.766 0-3.18-2.586-5.766-5.768-5.766zm9.969 5.766c0 5.485-4.457 9.943-9.969 9.943-1.69 0-3.32-.43-4.78-1.229l-5.251 1.348 1.405-5.118c-.899-1.528-1.374-3.267-1.374-4.944 0-5.485 4.457-9.938 9.969-9.938s10 4.453 10 9.938z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-1.5">
                        <span>WhatsApp Business</span>
                        <span className="text-[10px] bg-[#25d366]/20 text-[#128c7e] dark:text-[#25d366] px-1.5 py-0.2 rounded font-semibold">
                          iPHONE
                        </span>
                      </h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Chats with Alvin Gladston &amp; Tools
                      </p>
                    </div>
                  </div>

                  {currentApp === 'whatsapp' && (
                    <div className="w-6 h-6 rounded-full bg-[#25d366] text-white flex items-center justify-center shadow-xs shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}
                </div>

                {/* 3. Telegram App */}
                <div
                  onClick={() => {
                    onSelectApp('telegram');
                    onClose();
                  }}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition ${
                    currentApp === 'telegram'
                      ? 'bg-sky-50/60 dark:bg-sky-950/30 border-[#229ed9] shadow-xs'
                      : 'bg-neutral-50 dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#2AABEE] to-[#229ED9] flex items-center justify-center shadow-md shrink-0">
                      <svg className="w-6 h-6 fill-white ml-[-1px] mt-[1px]" viewBox="0 0 24 24">
                        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-1.5">
                        <span>Telegram</span>
                        <span className="text-[10px] bg-[#229ed9]/20 text-[#229ed9] px-1.5 py-0.2 rounded font-semibold">
                          iPHONE
                        </span>
                      </h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Chats with Zara, Saved Messages &amp; Channels
                      </p>
                    </div>
                  </div>

                  {currentApp === 'telegram' && (
                    <div className="w-6 h-6 rounded-full bg-[#229ed9] text-white flex items-center justify-center shadow-xs shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}
                </div>

                {/* 4. iMessage App */}
                <div
                  onClick={() => {
                    onSelectApp('imessage');
                    onClose();
                  }}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition ${
                    currentApp === 'imessage'
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-[#34c759] shadow-xs'
                      : 'bg-neutral-50 dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#5ef178] to-[#27c847] flex items-center justify-center shadow-md shrink-0">
                      <svg className="w-7 h-7 fill-white" viewBox="0 0 24 24">
                        <path d="M12 3C6.48 3 2 6.58 2 11c0 2.13 1.04 4.06 2.74 5.49-.18 1.24-.81 2.52-1.66 3.31-.23.21-.09.6.22.58 1.9-.12 3.55-.84 4.69-1.56C9.24 19.26 10.59 19.5 12 19.5c5.52 0 10-3.58 10-8S17.52 3 12 3z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-1.5">
                        <span>iMessage</span>
                        <span className="text-[10px] bg-[#34c759]/20 text-[#1d9f3e] dark:text-[#4ade80] px-1.5 py-0.2 rounded font-semibold">
                          iPHONE
                        </span>
                      </h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Pinned SMS, Encrypted Blue Bubbles &amp; Voice
                      </p>
                    </div>
                  </div>

                  {currentApp === 'imessage' && (
                    <div className="w-6 h-6 rounded-full bg-[#34c759] text-white flex items-center justify-center shadow-xs shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}
                </div>

                {/* 5. TikTok Chat App */}
                <div
                  onClick={() => {
                    onSelectApp('tiktok');
                    onClose();
                  }}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition ${
                    currentApp === 'tiktok'
                      ? 'bg-rose-50/70 dark:bg-rose-950/30 border-[#fe2c55] shadow-xs'
                      : 'bg-neutral-50 dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-neutral-950 flex items-center justify-center shadow-md relative overflow-hidden shrink-0">
                      <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z"
                          fill="#25F4EE"
                          transform="translate(-0.7, -0.5)"
                        />
                        <path
                          d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z"
                          fill="#FE2C55"
                          transform="translate(0.7, 0.5)"
                        />
                        <path
                          d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z"
                          fill="#FFFFFF"
                        />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-1.5">
                        <span>TikTok Chat</span>
                        <span className="text-[10px] bg-[#fe2c55]/15 text-[#fe2c55] px-1.5 py-0.2 rounded font-semibold">
                          iPHONE
                        </span>
                      </h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        DM Inbox, Profile, Voice Notes &amp; Quick Reactions
                      </p>
                    </div>
                  </div>

                  {currentApp === 'tiktok' && (
                    <div className="w-6 h-6 rounded-full bg-[#fe2c55] text-white flex items-center justify-center shadow-xs shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}
                </div>
              </>
            )}

            {showAndroidSection && (
              <>
                {/* ANDROID DIVIDER SECTION */}
                <div className={`flex items-center gap-2.5 pb-0.5 ${viewFilter === 'all' ? 'pt-2' : 'pt-0.5'}`}>
                  <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#1dab61] dark:text-[#3ddc84] flex items-center gap-1.5">
                    <span>Android Apps (3)</span>
                  </span>
                  <div className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
                </div>

                {/* 6. WhatsApp (Android) */}
                <div
                  onClick={() => {
                    onSelectApp('whatsapp_android');
                    onClose();
                  }}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition ${
                    currentApp === 'whatsapp_android'
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-[#1dab61] shadow-xs'
                      : 'bg-neutral-50 dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-[#1dab61] flex items-center justify-center shadow-md relative shrink-0">
                      <svg className="w-7 h-7 fill-white" viewBox="0 0 24 24">
                        <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.529 1.764.78 2.791.78 3.181 0 5.767-2.586 5.768-5.766 0-3.18-2.586-5.766-5.768-5.766zm9.969 5.766c0 5.485-4.457 9.943-9.969 9.943-1.69 0-3.32-.43-4.78-1.229l-5.251 1.348 1.405-5.118c-.899-1.528-1.374-3.267-1.374-4.944 0-5.485 4.457-9.938 9.969-9.938s10 4.453 10 9.938z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-1.5">
                        <span>WhatsApp</span>
                        <span className="text-[10px] bg-[#1dab61]/15 text-[#146c43] dark:text-[#3ddc84] px-1.5 py-0.2 rounded font-semibold">
                          ANDROID
                        </span>
                      </h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Chats, Updates, Communities, Calls &amp; Light/Dark
                      </p>
                    </div>
                  </div>

                  {currentApp === 'whatsapp_android' && (
                    <div className="w-6 h-6 rounded-full bg-[#1dab61] text-white flex items-center justify-center shadow-xs shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}
                </div>

                {/* 7. TikTok (Android) */}
                <div
                  onClick={() => {
                    onSelectApp('tiktok_android');
                    onClose();
                  }}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition ${
                    currentApp === 'tiktok_android'
                      ? 'bg-rose-50/70 dark:bg-rose-950/35 border-[#fe2c55] shadow-xs'
                      : 'bg-neutral-50 dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-neutral-950 flex items-center justify-center shadow-md relative overflow-hidden shrink-0">
                      <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z"
                          fill="#25F4EE"
                          transform="translate(-0.7, -0.5)"
                        />
                        <path
                          d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z"
                          fill="#FE2C55"
                          transform="translate(0.7, 0.5)"
                        />
                        <path
                          d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z"
                          fill="#FFFFFF"
                        />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-1.5">
                        <span>TikTok</span>
                        <span className="text-[10px] bg-[#fe2c55]/15 text-[#fe2c55] px-1.5 py-0.2 rounded font-semibold">
                          ANDROID
                        </span>
                      </h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Android Inbox, Notes Strip, DMs &amp; Profile
                      </p>
                    </div>
                  </div>

                  {currentApp === 'tiktok_android' && (
                    <div className="w-6 h-6 rounded-full bg-[#fe2c55] text-white flex items-center justify-center shadow-xs shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}
                </div>

                {/* 8. Telegram (Android) */}
                <div
                  onClick={() => {
                    onSelectApp('telegram_android');
                    onClose();
                  }}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition ${
                    currentApp === 'telegram_android'
                      ? 'bg-sky-50/70 dark:bg-sky-950/35 border-[#2481cc] shadow-xs'
                      : 'bg-neutral-50 dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-[#2481cc] flex items-center justify-center shadow-md relative shrink-0">
                      <svg className="w-6 h-6 fill-white ml-[-1px] mt-[1px]" viewBox="0 0 24 24">
                        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-1.5">
                        <span>Telegram</span>
                        <span className="text-[10px] bg-[#2481cc]/15 text-[#2481cc] dark:text-[#64b5f6] px-1.5 py-0.2 rounded font-semibold">
                          ANDROID
                        </span>
                      </h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Material Header, Compose FAB, Groups &amp; Light/Dark
                      </p>
                    </div>
                  </div>

                  {currentApp === 'telegram_android' && (
                    <div className="w-6 h-6 rounded-full bg-[#2481cc] text-white flex items-center justify-center shadow-xs shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Light / Dark / Auto Display Mode */}
          {onSetThemePreference && (
            <div className="mt-4 pt-3.5 border-t border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                  Display Theme
                </span>
                <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 capitalize">
                  {themePreference || 'auto'} mode
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['auto', 'light', 'dark'] as const).map((pref) => (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => onSetThemePreference(pref)}
                    className={`py-1.5 px-2 rounded-xl border text-xs font-bold capitalize transition cursor-pointer ${
                      themePreference === pref
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900'
                        : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    {pref}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Screen Display & Phone Screen Fit Mode Setting */}
          {onTogglePhoneScreenFit && (
            <div className="mt-4 pt-3.5 border-t border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                  Display &amp; Screen Fit
                </span>
                <span className="text-[11px] font-semibold text-[#0084fe]">
                  {isPhoneScreenFit ? 'Fit Phone Screen (Native)' : 'Phone Frame Mockup'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isPhoneScreenFit) onTogglePhoneScreenFit();
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    isPhoneScreenFit
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900 shadow-sm'
                      : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Fit Phone Screen</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isPhoneScreenFit) onTogglePhoneScreenFit();
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    !isPhoneScreenFit
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900 shadow-sm'
                      : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100'
                  }`}
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Phone Frame</span>
                </button>
              </div>
            </div>
          )}

          {/* Navigation Buttons Toggle (Default OFF across all apps) */}
          {onToggleNavigationBar && (
            <div className="mt-4 pt-3.5 border-t border-neutral-100 dark:border-neutral-800">
              <div
                onClick={onToggleNavigationBar}
                className="flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                    <Navigation className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 block leading-tight">
                      Navigation Buttons
                    </span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {showNavigationBar ? 'On for all apps (Recents, Home, Back)' : 'Off (Default)'}
                    </span>
                  </div>
                </div>
                <div
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                    showNavigationBar ? 'bg-[#0084fe] justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
                  }`}
                >
                  <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </div>
              </div>
              {showNavigationBar && onToggleNavButton && (
                <NavBarSelector
                  selectedButtons={selectedNavButtons}
                  onToggleButton={onToggleNavButton}
                  buttonStyle={navButtonStyle}
                  onSelectButtonStyle={onSelectNavButtonStyle}
                  accentHex="#0084fe"
                />
              )}
            </div>
          )}

          {/* Auto-Generate Users & Chats across all apps */}
          {(onAutoGenerateAppChats || onToggleAutoGenerateChats) && (
            <div className="mt-4 pt-3.5 border-t border-neutral-100 dark:border-neutral-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                  <span>Auto-Generate Users &amp; Chats</span>
                </span>
                {onToggleAutoGenerateChats && (
                  <button
                    type="button"
                    onClick={onToggleAutoGenerateChats}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition cursor-pointer ${
                      autoGenerateChatsEnabled
                        ? 'bg-[#34c759] text-white'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    {autoGenerateChatsEnabled ? 'Live: ON' : 'Live: OFF'}
                  </button>
                )}
              </div>
              {onAutoGenerateAppChats && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onAutoGenerateAppChats(currentApp);
                    }}
                    className="py-2 px-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold flex items-center justify-center gap-1.5 hover:opacity-85 transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>This App</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAutoGenerateAppChats('all');
                    }}
                    className="py-2 px-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>All 8 Apps</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Smart Conversation Creator Standalone Studio & Help Center */}
          {(onOpenSmartCreator || onOpenHelp) && (
            <div className="mt-4 pt-3.5 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
              {onOpenSmartCreator && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSmartCreator();
                  }}
                  className="w-full p-3 rounded-2xl bg-gradient-to-r from-[#0084fe]/12 via-indigo-500/12 to-purple-500/12 border border-[#0084fe]/30 flex items-center justify-between text-left hover:opacity-90 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#0084fe] text-white flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-neutral-900 dark:text-white truncate">
                        Smart Conversation Creator
                      </div>
                      <div className="text-[10.5px] text-neutral-500 dark:text-neutral-400 truncate">
                        Copy AI prompts &amp; import multi-day conversations
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-[#0084fe] text-white shrink-0">
                    Open
                  </span>
                </button>
              )}

              {onOpenHelp && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenHelp();
                  }}
                  className="w-full p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 flex items-center justify-between text-left hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <HelpCircle className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-neutral-900 dark:text-white truncate">
                        Help &amp; How to Use Guide
                      </div>
                      <div className="text-[10.5px] text-neutral-500 dark:text-neutral-400 truncate">
                        Step-by-step topics &amp; visual directions for all features
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-600 text-white shrink-0">
                    Help
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Account, Credits Wallet, Admin & Sign Out */}
          {authUser && (
            <div className="mt-4 pt-3.5 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-500 truncate">{formatAccountContact(authUser)}</span>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  {authUser.role === 'admin' ? 'Admin · ∞ Credits' : `${authUser.credits} Credits`}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {onOpenProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProfile();
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition cursor-pointer"
                  >
                    <UserIcon className="w-3.5 h-3.5" />
                    <span>Profile</span>
                  </button>
                )}
                {onOpenWallet && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenWallet();
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-amber-500/25 transition cursor-pointer"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>Credits</span>
                  </button>
                )}
                {authUser.role === 'admin' && onOpenAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdmin();
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#007aff] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#0066d6] transition cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Admin</span>
                  </button>
                )}
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLogout();
                    }}
                    className="py-2 px-3 rounded-xl bg-red-500/10 text-red-600 text-xs font-bold flex items-center justify-center gap-1 hover:bg-red-500/20 transition cursor-pointer"
                    title="Sign Out"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <PWAInstallButton variant="compact" className="w-full" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
