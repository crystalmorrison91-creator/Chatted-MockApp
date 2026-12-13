import React from 'react';
import { User, AppType, AuthUser, ThemePreference, NavButtonKey, NavButtonStyle } from '../types';
import { Avatar } from './Avatar';
import { showToast } from '../utils/toast';
import {
  QrCode,
  Key,
  Lock,
  Bell,
  HardDrive,
  HelpCircle,
  Users,
  Star,
  Laptop,
  Layers,
  ChevronRight,
  Moon,
  Sun,
  Volume2,
  Smartphone,
  Coins,
  Shield,
  Crown,
  LogOut,
  User as UserIcon,
  Camera,
  Edit3,
  Shuffle,
  Check,
  X,
  Navigation,
  Sparkles,
  FileText
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { NavBarSelector } from './NavBarSelector';
import {
  compressImageFileToDataUrl,
  DEFAULT_PROFILE_NAME,
  getRandomAvatarUrl
} from '../utils/randomUsers';
import { formatAccountContact } from '../utils/savedAccounts';
import { applyAppTextScale, readAppTextScale } from '../utils/textSize';

interface WhatsAppSettingsTabProps {
  currentUser: User;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  themePreference?: ThemePreference;
  onSetThemePreference?: (pref: ThemePreference) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSwitchApp: (app: AppType) => void;
  onOpenAppSwitcher?: () => void;
  isPhoneScreenFit?: boolean;
  onTogglePhoneScreenFit?: () => void;
  authUser?: AuthUser | null;
  onOpenWallet?: () => void;
  onOpenAdmin?: () => void;
  onOpenProfile?: () => void;
  onUpdatePersonalAvatar?: (url: string) => void;
  onUpdatePersonalProfile?: (updates: {
    name?: string;
    avatar?: string;
    handle?: string;
    scope?: 'app' | 'all';
    appType?: AppType;
    resetToGlobal?: boolean;
  }) => void;
  appType?: AppType;
  hasCustomAppProfile?: boolean;
  onLogout?: () => void;
  showNavigationBar?: boolean;
  onToggleNavigationBar?: () => void;
  selectedNavButtons?: NavButtonKey[];
  onToggleNavButton?: (btn: NavButtonKey) => void;
  navButtonStyle?: NavButtonStyle;
  onSelectNavButtonStyle?: (style: NavButtonStyle) => void;
  onAutoGenerateChats?: () => void;
  onOpenSmartCreator?: () => void;
  onOpenHelp?: () => void;
}

export const WhatsAppSettingsTab: React.FC<WhatsAppSettingsTabProps> = ({
  currentUser,
  isDarkMode,
  onToggleDarkMode,
  themePreference = 'auto',
  onSetThemePreference,
  soundEnabled,
  onToggleSound,
  onSwitchApp,
  onOpenAppSwitcher,
  isPhoneScreenFit,
  onTogglePhoneScreenFit,
  authUser,
  onOpenWallet,
  onOpenAdmin,
  onOpenProfile,
  onUpdatePersonalAvatar,
  onUpdatePersonalProfile,
  appType = 'whatsapp',
  hasCustomAppProfile = false,
  onLogout,
  showNavigationBar = false,
  onToggleNavigationBar,
  selectedNavButtons = ['recents', 'home', 'back'],
  onToggleNavButton,
  navButtonStyle = 'android',
  onSelectNavButtonStyle,
  onAutoGenerateChats,
  onOpenSmartCreator,
  onOpenHelp
}) => {
  const personalAvatarInputRef = React.useRef<HTMLInputElement>(null);
  const [editingIdentity, setEditingIdentity] = React.useState(false);
  const [draftName, setDraftName] = React.useState(currentUser.name || DEFAULT_PROFILE_NAME);
  const [profileScope, setProfileScope] = React.useState<'app' | 'all'>('app');
  const [textSize, setTextSize] = React.useState<number>(() => readAppTextScale());

  const handleTextSizeChange = (value: number) => {
    setTextSize(applyAppTextScale(value));
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 360, 0.85);
      if (onUpdatePersonalProfile) {
        onUpdatePersonalProfile({ avatar: dataUrl, scope: profileScope, appType });
      } else {
        onUpdatePersonalAvatar?.(dataUrl);
      }
    } catch {
      showToast('Could not upload image', '⚠️');
    }
    e.target.value = '';
  };

  const handleRandomAvatar = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextUrl = getRandomAvatarUrl(currentUser.avatar ? [currentUser.avatar] : []);
    if (onUpdatePersonalProfile) {
      onUpdatePersonalProfile({ avatar: nextUrl, scope: profileScope, appType });
    } else {
      onUpdatePersonalAvatar?.(nextUrl);
    }
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const trimmed = draftName.trim() || DEFAULT_PROFILE_NAME;
    onUpdatePersonalProfile?.({ name: trimmed, scope: profileScope, appType });
    setEditingIdentity(false);
  };

  const displayProfileName = currentUser.name || authUser?.displayName || DEFAULT_PROFILE_NAME;
  const displayAvatar = currentUser.avatar || authUser?.photoUrl || getRandomAvatarUrl();
  const appScopeLabel = appType === 'whatsapp_android' ? 'WA Android' : 'WhatsApp';

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 text-neutral-900 dark:text-white pb-32 no-scrollbar">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-3xl font-extrabold tracking-tight">Settings</h1>
      </div>

      {/* Profile Card */}
      <div
        onClick={() => {
          if (!editingIdentity) onOpenProfile?.();
        }}
        className={`bg-white dark:bg-neutral-900 rounded-2xl p-4 border border-neutral-200/80 dark:border-neutral-800 shadow-2xs space-y-3 ${
          onOpenProfile && !editingIdentity ? 'cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition' : ''
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="relative shrink-0">
              <Avatar src={displayAvatar} name={displayProfileName} size="lg" />
              {(onUpdatePersonalAvatar || onUpdatePersonalProfile) && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      personalAvatarInputRef.current?.click();
                    }}
                    className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#25d366] text-white flex items-center justify-center border border-white dark:border-neutral-900 shadow-xs hover:scale-105 transition cursor-pointer"
                    title="Change profile photo across all apps"
                  >
                    <Camera className="w-3 h-3" />
                  </button>
                  <input
                    ref={personalAvatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFile}
                    className="hidden"
                  />
                </>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold text-neutral-900 dark:text-white truncate flex items-center gap-1.5">
                <span className="truncate">{displayProfileName}</span>
                {authUser?.isPremium && <Crown className="w-4 h-4 text-amber-500 shrink-0" />}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                {formatAccountContact(authUser) || 'Hey there! I am using WhatsApp.'}
              </p>
              {onOpenProfile && (
                <p className="text-[11px] font-semibold text-[#25d366] mt-0.5">
                  Tap to edit profile, claim free credits & VIP
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            {(onUpdatePersonalProfile || onUpdatePersonalAvatar) && (
              <>
                <button
                  type="button"
                  onClick={handleRandomAvatar}
                  className="w-8 h-8 rounded-full bg-[#f2f2f7] dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 flex items-center justify-center hover:bg-neutral-200 dark:hover:bg-neutral-700 transition cursor-pointer"
                  title="Use random profile image"
                >
                  <Shuffle className="w-4 h-4" />
                </button>
                {onUpdatePersonalProfile && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDraftName(displayProfileName);
                      setEditingIdentity((prev) => !prev);
                    }}
                    className="w-8 h-8 rounded-full bg-[#25d366]/15 text-[#128c7e] dark:text-[#25d366] flex items-center justify-center hover:bg-[#25d366]/25 transition cursor-pointer"
                    title="Edit profile name across all apps"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                showToast("Profile QR Code copied to clipboard", "📱");
              }}
              className="w-8 h-8 rounded-full bg-[#f2f2f7] dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 flex items-center justify-center hover:bg-neutral-200 transition cursor-pointer"
              title="QR Code"
            >
              <QrCode className="w-4 h-4" />
            </button>
          </div>
        </div>

        {onUpdatePersonalProfile && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2 text-[11px]"
          >
            <div className="flex items-center gap-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 p-0.5">
              <button
                type="button"
                onClick={() => setProfileScope('app')}
                className={`px-2 py-0.5 rounded-md font-bold transition cursor-pointer ${
                  profileScope === 'app'
                    ? 'bg-white dark:bg-neutral-700 text-[#128c7e] dark:text-[#25d366] shadow-2xs'
                    : 'text-neutral-500'
                }`}
              >
                {appScopeLabel} Only
              </button>
              <button
                type="button"
                onClick={() => setProfileScope('all')}
                className={`px-2 py-0.5 rounded-md font-bold transition cursor-pointer ${
                  profileScope === 'all'
                    ? 'bg-white dark:bg-neutral-700 text-[#128c7e] dark:text-[#25d366] shadow-2xs'
                    : 'text-neutral-500'
                }`}
              >
                All Apps
              </button>
            </div>
            {hasCustomAppProfile ? (
              <button
                type="button"
                onClick={() => onUpdatePersonalProfile({ appType, scope: 'app', resetToGlobal: true })}
                className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                Reset to Global
              </button>
            ) : (
              <span className="text-[10px] text-neutral-400">
                {profileScope === 'app' ? `This app only` : 'Applies to all 8 apps'}
              </span>
            )}
          </div>
        )}

        {editingIdentity && onUpdatePersonalProfile && (
          <form
            onSubmit={handleSaveName}
            onClick={(e) => e.stopPropagation()}
            className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder={DEFAULT_PROFILE_NAME}
              className="flex-1 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold outline-none focus:border-[#25d366]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-[#25d366] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
            <button
              type="button"
              onClick={() => setEditingIdentity(false)}
              className="p-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-500 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        )}
      </div>

      {/* Credits Wallet & Admin Controls */}
      {authUser && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden shadow-2xs">
          {onOpenProfile && (
            <div
              onClick={onOpenProfile}
              className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-[#25d366] text-white flex items-center justify-center">
                  <UserIcon className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-sm font-medium text-neutral-900 dark:text-white block">
                    My App Profile & Subscription
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    {authUser.isPremium ? 'VIP Active · Claim free coins & edit profile' : 'Claim daily free credits & free trial'}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-neutral-400" />
            </div>
          )}
          {onOpenWallet && (
            <div
              onClick={onOpenWallet}
              className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center">
                  <Coins className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-sm font-medium text-neutral-900 dark:text-white block">
                    Chat Credits & Top Up
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    {authUser.role === 'admin'
                      ? 'Unlimited Admin Balance'
                      : `${authUser.credits} credits remaining`}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-neutral-400" />
            </div>
          )}

          {authUser.role === 'admin' && onOpenAdmin && (
            <div
              onClick={onOpenAdmin}
              className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-[#007aff] text-white flex items-center justify-center">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-sm font-bold text-[#007aff] block">
                    Admin Control Center
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    Pricing, deposits, premium chat & all chats
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#007aff]" />
            </div>
          )}

          {onLogout && (
            <div
              onClick={onLogout}
              className="flex items-center justify-between p-3.5 hover:bg-red-50 dark:hover:bg-red-950/20 cursor-pointer transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-red-500 text-white flex items-center justify-center">
                  <LogOut className="w-4 h-4" />
                </div>
                <span className="text-sm font-medium text-red-600 dark:text-red-400">
                  Sign Out
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-red-400" />
            </div>
          )}
        </div>
      )}

      {/* Install App to Home Screen */}
      <PWAInstallButton variant="card" />

      {/* App Switcher Banner */}
      <div
        onClick={() => (onOpenAppSwitcher ? onOpenAppSwitcher() : onSwitchApp('messenger'))}
        className="bg-gradient-to-r from-[#0084fe]/15 via-blue-500/10 to-indigo-500/15 border border-[#0084fe]/30 rounded-2xl p-3 flex items-center justify-between cursor-pointer hover:bg-[#0084fe]/20 transition"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#0084fe] text-white flex items-center justify-center shadow-xs">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold text-[#0064e0] dark:text-blue-400 block">
              Switch Application (8 Apps · iPhone &amp; Android)
            </span>
            <span className="text-[11px] text-neutral-600 dark:text-neutral-300">
              Messenger, WhatsApp, Telegram, iMessage, TikTok &amp; Android
            </span>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#0084fe]" />
      </div>

      {/* Group 1: Broadcast & Linked Devices */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden shadow-2xs">
        <div
          onClick={() => showToast("Broadcast lists: 0 active lists", "📢")}
          className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#007aff] text-white flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium text-neutral-900 dark:text-white">
              Broadcast Lists
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </div>

        <div
          onClick={() => showToast("Starred messages: 1 message with Alvin", "⭐")}
          className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#ff9500] text-white flex items-center justify-center">
              <Star className="w-4 h-4 fill-current" />
            </div>
            <span className="text-sm font-medium text-neutral-900 dark:text-white">
              Starred Messages
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </div>

        <div
          onClick={() => showToast("Google Chrome macOS is linked & active", "💻")}
          className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#34c759] text-white flex items-center justify-center">
              <Laptop className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium text-neutral-900 dark:text-white">
              Linked Devices
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </div>
      </div>

      {/* Group 2: Account & Privacy */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden shadow-2xs">
        <div
          onClick={() => showToast("Account security & Two-Step Verification: Active", "🔑")}
          className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#007aff] text-white flex items-center justify-center">
              <Key className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium text-neutral-900 dark:text-white">
              Account
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </div>

        <div
          onClick={() => showToast("Privacy: End-to-end encrypted chats enabled", "🔒")}
          className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#5856d6] text-white flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium text-neutral-900 dark:text-white">
              Privacy
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </div>

        {/* Auto Switch Device Theme */}
        {onSetThemePreference && (
          <div
            onClick={() =>
              onSetThemePreference(themePreference === 'auto' ? (isDarkMode ? 'dark' : 'light') : 'auto')
            }
            className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                <Laptop className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-medium text-neutral-900 dark:text-white block leading-tight">
                  Auto Theme (Device)
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {themePreference === 'auto'
                    ? `Matches device (${isDarkMode ? 'Dark' : 'Light'})`
                    : 'Manual override'}
                </span>
              </div>
            </div>
            <div
              className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
                themePreference === 'auto' ? 'bg-[#25d366] justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
              }`}
            >
              <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
            </div>
          </div>
        )}

        {/* Dark Mode Toggle */}
        <div
          onClick={onToggleDarkMode}
          className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-neutral-800 dark:bg-neutral-700 text-white flex items-center justify-center">
              {isDarkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </div>
            <div>
              <span className="text-sm font-medium text-neutral-900 dark:text-white block leading-tight">
                Dark Mode
              </span>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {themePreference === 'auto' ? `Auto (${isDarkMode ? 'Dark' : 'Light'})` : isDarkMode ? 'On' : 'Off'}
              </span>
            </div>
          </div>
          <div
            className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
              isDarkMode ? 'bg-[#25d366] justify-end' : 'bg-neutral-300 justify-start'
            }`}
          >
            <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
          </div>
        </div>

        {/* Audio Effects Toggle */}
        <div
          onClick={onToggleSound}
          className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#ff2d55] text-white flex items-center justify-center">
              <Volume2 className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium text-neutral-900 dark:text-white">
              Sound Effects
            </span>
          </div>
          <div
            className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
              soundEnabled ? 'bg-[#25d366] justify-end' : 'bg-neutral-300 justify-start'
            }`}
          >
            <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
          </div>
        </div>

        {/* App text size */}
        <div className="p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#128c7e] text-white flex items-center justify-center font-bold text-sm">
                A
              </div>
              <div>
                <span className="text-sm font-medium text-neutral-900 dark:text-white block leading-tight">
                  Text size
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Adjust text across the app
                </span>
              </div>
            </div>
            <span className="text-sm font-semibold tabular-nums text-[#128c7e] dark:text-[#25d366]">
              {textSize}%
            </span>
          </div>
          <input
            type="range"
            min={80}
            max={140}
            step={5}
            value={textSize}
            onChange={(event) => handleTextSizeChange(Number(event.target.value))}
            aria-label="App text size"
            className="mt-3 w-full accent-[#25d366] cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-neutral-500 dark:text-neutral-400">
            <span>Small</span>
            <span>Default</span>
            <span>Large</span>
          </div>
        </div>

        {/* Phone Screen Fit Toggle */}
        {onTogglePhoneScreenFit && (
          <div
            onClick={onTogglePhoneScreenFit}
            className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#34c759] text-white flex items-center justify-center">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-medium text-neutral-900 dark:text-white block leading-tight">
                  Phone Screen View
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {isPhoneScreenFit ? 'Fits phone screen (no frame)' : 'Phone frame mockup'}
                </span>
              </div>
            </div>
            <div
              className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
                isPhoneScreenFit ? 'bg-[#25d366] justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
              }`}
            >
              <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
            </div>
          </div>
        )}

        {/* Navigation Buttons Toggle (Default OFF across all apps) */}
        {onToggleNavigationBar && (
          <div className="p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition">
            <div
              onClick={onToggleNavigationBar}
              className="flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-sky-500 text-white flex items-center justify-center">
                  <Navigation className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-sm font-medium text-neutral-900 dark:text-white block leading-tight">
                    Navigation Buttons
                  </span>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {showNavigationBar ? 'On (Back, Home & Switch Apps bar)' : 'Off (Default)'}
                  </span>
                </div>
              </div>
              <div
                className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
                  showNavigationBar ? 'bg-[#25d366] justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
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
                isDarkMode={isDarkMode}
                accentHex="#25d366"
              />
            )}
          </div>
        )}

        {/* Auto-Generate Users & Chats */}
        {onAutoGenerateChats && (
          <div
            onClick={onAutoGenerateChats}
            className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-medium text-neutral-900 dark:text-white block leading-tight">
                  Auto-Generate Users &amp; Chats
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Instantly add random contacts &amp; conversations
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-400" />
          </div>
        )}

        {/* Smart Conversation Creator */}
        {onOpenSmartCreator && (
          <div
            onClick={onOpenSmartCreator}
            className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#0084fe] text-white flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-medium text-neutral-900 dark:text-white block leading-tight">
                  Smart Conversation Creator
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Import script &amp; auto-replace uploaded photos
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-400" />
          </div>
        )}

        <div
          onClick={() => showToast("Notifications: Sound & Banners enabled", "🔔")}
          className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#ff3b30] text-white flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium text-neutral-900 dark:text-white">
              Notifications
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </div>

        <div
          onClick={() => showToast("Storage: 1.2 GB used of 64 GB", "💾")}
          className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#34c759] text-white flex items-center justify-center">
              <HardDrive className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium text-neutral-900 dark:text-white">
              Storage and Data
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </div>
      </div>

      {/* Group 3: Help */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden shadow-2xs">
        <div
          onClick={() =>
            onOpenHelp ? onOpenHelp() : showToast("Help Center: WhatsApp FAQ & Support v2.26.1", "ℹ️")
          }
          className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#007aff] text-white flex items-center justify-center">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-medium text-neutral-900 dark:text-white block">
                Help
              </span>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                How to Use · Step-by-step topics &amp; visual guides
              </span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </div>
      </div>
    </div>
  );
};
