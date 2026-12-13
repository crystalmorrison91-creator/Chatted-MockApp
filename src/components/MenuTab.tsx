import React from 'react';
import { User, AppType, AuthUser, ThemePreference, NavButtonKey, NavButtonStyle } from '../types';
import { Avatar } from './Avatar';
import {
  Moon,
  Sun,
  Volume2,
  VolumeX,
  Smartphone,
  Monitor,
  Shield,
  HelpCircle,
  Radio,
  ChevronRight,
  QrCode,
  Coins,
  Crown,
  LogOut,
  User as UserIcon,
  Lock,
  Laptop,
  Camera,
  Edit3,
  Shuffle,
  Check,
  X,
  Navigation,
  Sparkles,
  FileText
} from 'lucide-react';
import { showToast } from '../utils/toast';
import { PWAInstallButton } from './PWAInstallButton';
import { NavBarSelector } from './NavBarSelector';
import {
  compressImageFileToDataUrl,
  DEFAULT_PROFILE_NAME,
  getRandomAvatarUrl
} from '../utils/randomUsers';
import { formatAccountContact } from '../utils/savedAccounts';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';

interface MenuTabProps {
  currentUser: User;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  themePreference?: ThemePreference;
  onSetThemePreference?: (pref: ThemePreference) => void;
  isDesktopView: boolean;
  onToggleDesktopView: () => void;
  isPhoneScreenFit?: boolean;
  onTogglePhoneScreenFit?: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  activeStatus: boolean;
  onToggleActiveStatus: () => void;
  onSwitchApp?: (app: AppType) => void;
  onOpenAppSwitcher?: () => void;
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

export const MenuTab: React.FC<MenuTabProps> = ({
  currentUser,
  isDarkMode,
  onToggleDarkMode,
  themePreference = 'auto',
  onSetThemePreference,
  isDesktopView,
  onToggleDesktopView,
  isPhoneScreenFit,
  onTogglePhoneScreenFit,
  soundEnabled,
  onToggleSound,
  activeStatus,
  onToggleActiveStatus,
  onSwitchApp,
  onOpenAppSwitcher,
  authUser,
  onOpenWallet,
  onOpenAdmin,
  onOpenProfile,
  onUpdatePersonalAvatar,
  onUpdatePersonalProfile,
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

  useDeviceBackHandler(
    editingIdentity,
    () => {
      setEditingIdentity(false);
    },
    BACK_PRIORITY.INBOX_SUBMODAL
  );

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 360, 0.85);
      if (onUpdatePersonalProfile) {
        onUpdatePersonalProfile({ avatar: dataUrl, scope: profileScope, appType: 'messenger' });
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
      onUpdatePersonalProfile({ avatar: nextUrl, scope: profileScope, appType: 'messenger' });
    } else {
      onUpdatePersonalAvatar?.(nextUrl);
    }
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const trimmed = draftName.trim() || DEFAULT_PROFILE_NAME;
    onUpdatePersonalProfile?.({ name: trimmed, scope: profileScope, appType: 'messenger' });
    setEditingIdentity(false);
  };

  const displayProfileName = currentUser.name || authUser?.displayName || DEFAULT_PROFILE_NAME;
  const displayAvatar = currentUser.avatar || authUser?.photoUrl || getRandomAvatarUrl();

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto no-scrollbar bg-[#f2f2f7] dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 p-4 pt-[max(1rem,env(safe-area-inset-top))] space-y-4 pb-32 font-sans">
      <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white px-1">
        Menu & Settings
      </h1>

      {/* User profile card */}
      <div
        onClick={() => {
          if (!editingIdentity) onOpenProfile?.();
        }}
        className={`bg-white dark:bg-neutral-900 rounded-2xl p-3.5 border border-neutral-200/80 dark:border-neutral-800 shadow-2xs space-y-3 ${
          onOpenProfile && !editingIdentity ? 'cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition' : ''
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="relative shrink-0">
              <Avatar
                src={displayAvatar}
                name={displayProfileName}
                size="lg"
                isOnline={activeStatus}
              />
              {(onUpdatePersonalAvatar || onUpdatePersonalProfile) && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      personalAvatarInputRef.current?.click();
                    }}
                    className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#0084fe] text-white flex items-center justify-center border border-white dark:border-neutral-900 shadow-xs hover:scale-105 transition cursor-pointer"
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
                {formatAccountContact(authUser) || currentUser.handle}
              </p>
              {onOpenProfile && (
                <p className="text-[11px] font-semibold text-[#007aff] mt-0.5">
                  Tap to view profile, free credits & VIP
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
                    className="w-8 h-8 rounded-full bg-[#0084fe]/12 text-[#0084fe] flex items-center justify-center hover:bg-[#0084fe]/20 transition cursor-pointer"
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
                showToast("Messenger Profile QR Code ready to scan", "📱");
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
                    ? 'bg-white dark:bg-neutral-700 text-[#0084fe] shadow-2xs'
                    : 'text-neutral-500'
                }`}
              >
                Messenger Only
              </button>
              <button
                type="button"
                onClick={() => setProfileScope('all')}
                className={`px-2 py-0.5 rounded-md font-bold transition cursor-pointer ${
                  profileScope === 'all'
                    ? 'bg-white dark:bg-neutral-700 text-[#0084fe] shadow-2xs'
                    : 'text-neutral-500'
                }`}
              >
                All Apps
              </button>
            </div>
            {hasCustomAppProfile ? (
              <button
                type="button"
                onClick={() =>
                  onUpdatePersonalProfile({ appType: 'messenger', scope: 'app', resetToGlobal: true })
                }
                className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                Reset to Global
              </button>
            ) : (
              <span className="text-[10px] text-neutral-400">
                {profileScope === 'app' ? 'Customizes Messenger only' : 'Applies to all 8 apps'}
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
              className="flex-1 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold outline-none focus:border-[#0084fe]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-[#0084fe] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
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

      {/* Credits & Admin Controls */}
      {authUser && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden shadow-2xs">
          {onOpenProfile && (
            <div
              onClick={onOpenProfile}
              className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-[#0084fe] text-white flex items-center justify-center">
                  <UserIcon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-medium text-neutral-900 dark:text-white">
                    My App Profile & Free Credits
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {authUser.isPremium
                      ? authUser.isOnTrial ? 'Free Trial Active · Manage Subscription' : 'VIP Active · Edit profile & claim credits'
                      : 'Edit photo/name, claim daily coins & free trial'}
                  </div>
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
                  <div className="text-sm font-medium text-neutral-900 dark:text-white">
                    Chat Credits & Top Up
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {authUser.role === 'admin'
                      ? 'Unlimited Admin Balance'
                      : `${authUser.credits} credits available${authUser.isPremium ? ' · Premium' : ''}`}
                  </div>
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
                  <div className="text-sm font-bold text-[#007aff]">
                    Admin Control Center
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Pricing, deposit methods, premium free-chat & all user chats
                  </div>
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

      {/* Switch App Card */}
      {(onOpenAppSwitcher || onSwitchApp) && (
        <div
          onClick={() => (onOpenAppSwitcher ? onOpenAppSwitcher() : onSwitchApp?.('whatsapp'))}
          className="bg-gradient-to-r from-[#25d366]/15 via-emerald-500/10 to-teal-500/15 border border-[#25d366]/30 rounded-2xl p-3.5 flex items-center justify-between cursor-pointer hover:bg-[#25d366]/20 transition shadow-2xs"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#25d366] text-white flex items-center justify-center shadow-xs">
              <svg className="w-6 h-6 fill-white" viewBox="0 0 24 24">
                <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.529 1.764.78 2.791.78 3.181 0 5.767-2.586 5.768-5.766 0-3.18-2.586-5.766-5.768-5.766zm9.969 5.766c0 5.485-4.457 9.943-9.969 9.943-1.69 0-3.32-.43-4.78-1.229l-5.251 1.348 1.405-5.118c-.899-1.528-1.374-3.267-1.374-4.944 0-5.485 4.457-9.938 9.969-9.938s10 4.453 10 9.938z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-[#128c7e] dark:text-[#25d366]">
                  Switch Messaging App
                </span>
                <span className="text-[10px] bg-[#25d366] text-white px-1.5 py-0.2 rounded font-extrabold">
                  8 APPS
                </span>
              </div>
              <span className="text-[11px] text-neutral-600 dark:text-neutral-300">
                iPhone &amp; Android: Messenger, WhatsApp, Telegram, iMessage &amp; TikTok
              </span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#25d366]" />
        </div>
      )}

      {/* Install App to Home Screen */}
      <PWAInstallButton variant="card" />

      {/* Group: Preferences */}
      <div className="space-y-1">
        <span className="text-xs font-bold uppercase tracking-wider text-neutral-400 px-1">
          Preferences
        </span>

        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden shadow-2xs">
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
                  <div className="text-sm font-medium text-neutral-900 dark:text-white">
                    Auto Theme (Match Device)
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {themePreference === 'auto'
                      ? `Synced with device (${isDarkMode ? 'Dark' : 'Light'})`
                      : 'Manual theme override active'}
                  </div>
                </div>
              </div>
              <div
                className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
                  themePreference === 'auto' ? 'bg-[#0084fe] justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
              </div>
            </div>
          )}

          {/* Dark Mode */}
          <div
            onClick={onToggleDarkMode}
            className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-neutral-800 dark:bg-neutral-700 text-white flex items-center justify-center">
                {isDarkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </div>
              <div>
                <div className="text-sm font-medium text-neutral-900 dark:text-white">
                  Dark Mode
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {themePreference === 'auto' ? `Auto (${isDarkMode ? 'Dark' : 'Light'})` : isDarkMode ? 'On (Manual)' : 'Off (Manual)'}
                </div>
              </div>
            </div>
            <div
              className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
                isDarkMode ? 'bg-[#0084fe] justify-end' : 'bg-neutral-300 justify-start'
              }`}
            >
              <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
            </div>
          </div>

          {/* Active Status */}
          <div
            onClick={onToggleActiveStatus}
            className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#34c759] text-white flex items-center justify-center">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-medium text-neutral-900 dark:text-white">
                  Active Status
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {activeStatus ? 'Visible to friends' : 'Hidden'}
                </div>
              </div>
            </div>
            <div
              className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
                activeStatus ? 'bg-[#31a24c] justify-end' : 'bg-neutral-300 justify-start'
              }`}
            >
              <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
            </div>
          </div>

          {/* Audio Chimes */}
          <div
            onClick={onToggleSound}
            className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#ff2d55] text-white flex items-center justify-center">
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </div>
              <div>
                <div className="text-sm font-medium text-neutral-900 dark:text-white">
                  Chat & Call Sounds
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {soundEnabled ? 'Synthesizer enabled' : 'Muted'}
                </div>
              </div>
            </div>
            <div
              className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
                soundEnabled ? 'bg-[#0084fe] justify-end' : 'bg-neutral-300 justify-start'
              }`}
            >
              <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
            </div>
          </div>

          {/* Phone Screen Fit Toggle (Normal view without phone style frame) */}
          <div
            onClick={onTogglePhoneScreenFit}
            className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#34c759] text-white flex items-center justify-center">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-medium text-neutral-900 dark:text-white">
                  Phone Screen View
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {isPhoneScreenFit
                    ? 'Normal view (fits your phone, no phone frame)'
                    : 'Mockup frame (with phone bezel frame)'}
                </div>
              </div>
            </div>
            <div
              className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
                isPhoneScreenFit ? 'bg-[#34c759] justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
              }`}
            >
              <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
            </div>
          </div>

          {/* Navigation Buttons Toggle (Default OFF) */}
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
                    <div className="text-sm font-medium text-neutral-900 dark:text-white">
                      Navigation Buttons
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {showNavigationBar ? 'On (Back, Home & Switch Apps bar)' : 'Off (Default)'}
                    </div>
                  </div>
                </div>
                <div
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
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
                  isDarkMode={isDarkMode}
                  accentHex="#0084fe"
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
                  <div className="text-sm font-medium text-neutral-900 dark:text-white">
                    Auto-Generate Users &amp; Chats
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Instantly add random contacts &amp; conversations
                  </div>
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
                  <div className="text-sm font-medium text-neutral-900 dark:text-white">
                    Smart Conversation Creator
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Dedicated multi-day script &amp; auto photo replacement studio
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-neutral-400" />
            </div>
          )}

          {/* Device Mockup Toggle */}
          <div
            onClick={onToggleDesktopView}
            className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#5856d6] text-white flex items-center justify-center">
                {isDesktopView ? (
                  <Smartphone className="w-4 h-4" />
                ) : (
                  <Monitor className="w-4 h-4" />
                )}
              </div>
              <div>
                <div className="text-sm font-medium text-neutral-900 dark:text-white">
                  Display Mode
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {isDesktopView ? 'Switch to Phone Mockup' : 'Switch to 2-Column Desktop'}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-400" />
          </div>
        </div>
      </div>

      {/* Group: Security & Privacy */}
      <div className="space-y-1">
        <span className="text-xs font-bold uppercase tracking-wider text-neutral-400 px-1">
          Privacy & Security
        </span>
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden shadow-2xs">
          <div
            onClick={() => showToast("Privacy & Safety settings: End-to-end active", "🔒")}
            className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#007aff] text-white flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </div>
              <span className="text-sm font-medium text-neutral-900 dark:text-white">
                Privacy & Safety
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-400" />
          </div>

          <div
            onClick={() =>
              onOpenHelp ? onOpenHelp() : showToast("Messenger Help Center & FAQ: v18.4", "ℹ️")
            }
            className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#ff9500] text-white flex items-center justify-center">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-medium text-neutral-900 dark:text-white block">
                  Help &amp; Support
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
    </div>
  );
};
