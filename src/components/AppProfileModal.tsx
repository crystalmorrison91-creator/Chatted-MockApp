import React, { useState, useRef } from 'react';
import {
  AppProfileOverride,
  AppType,
  AuthUser,
  DepositRequest,
  PerAppProfilesMap,
  PlatformSettings
} from '../types';
import {
  X,
  User as UserIcon,
  Coins,
  Crown,
  Sparkles,
  Gift,
  LogOut,
  Shield,
  Camera,
  Check,
  Clock,
  ShoppingBag,
  Zap,
  Lock,
  Eye,
  EyeOff,
  RotateCcw,
  AlertTriangle,
  Calendar,
  Shuffle,
  Layers,
  BookmarkCheck,
  Download
} from 'lucide-react';
import { showToast } from '../utils/toast';
import { parseApiJson } from '../utils/api';
import { PWAInstallButton } from './PWAInstallButton';
import {
  ALL_APP_LABELS,
  compressImageFileToDataUrl,
  DEFAULT_PROFILE_NAME,
  getRandomAvatarUrl
} from '../utils/randomUsers';
import { formatAccountContact } from '../utils/savedAccounts';

interface AppProfileModalProps {
  authToken: string;
  user: AuthUser;
  settings: PlatformSettings;
  myDeposits: DepositRequest[];
  personalAppName?: string;
  onUpdatePersonalAppName?: (name: string) => void;
  perAppProfiles?: PerAppProfilesMap;
  onUpdatePerAppProfile?: (
    appType: AppType,
    patch: AppProfileOverride | null
  ) => Promise<void> | void;
  isSavedOnDevice?: boolean;
  onToggleSaveOnDevice?: () => void;
  onDownloadBackup?: () => void;
  autoCreateDivider?: boolean;
  onToggleAutoCreateDivider?: () => void;
  onClose: () => void;
  onUserUpdated: (user: AuthUser) => void;
  onAccountReset?: (user: AuthUser, myDeposits: DepositRequest[], mode: 'workspace' | 'full') => void;
  onOpenWallet: (mode?: 'credits' | 'vip') => void;
  onOpenAdmin?: () => void;
  onSignOut: () => void;
}

export const AppProfileModal: React.FC<AppProfileModalProps> = ({
  authToken,
  user,
  settings,
  myDeposits,
  personalAppName = '',
  onUpdatePersonalAppName,
  perAppProfiles = {},
  onUpdatePerAppProfile,
  isSavedOnDevice = true,
  onToggleSaveOnDevice,
  onDownloadBackup,
  autoCreateDivider = false,
  onToggleAutoCreateDivider,
  onClose,
  onUserUpdated,
  onAccountReset,
  onOpenWallet,
  onOpenAdmin,
  onSignOut
}) => {
  const [displayName, setDisplayName] = useState(
    user.displayName?.trim() || DEFAULT_PROFILE_NAME
  );
  const [photoUrl, setPhotoUrl] = useState(user.photoUrl || '');
  const [appNameDraft, setAppNameDraft] = useState(personalAppName || settings.defaultAppName || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [claimingDaily, setClaimingDaily] = useState(false);
  const [startingTrial, setStartingTrial] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Per-App Optional Profile State
  const [showPerAppSection, setShowPerAppSection] = useState(false);
  const [selectedAppType, setSelectedAppType] = useState<AppType>('whatsapp');
  const [appDraftName, setAppDraftName] = useState<string>(
    () => perAppProfiles?.whatsapp?.displayName || ''
  );
  const [appDraftPhoto, setAppDraftPhoto] = useState<string>(
    () => perAppProfiles?.whatsapp?.photoUrl || ''
  );
  const [savingPerApp, setSavingPerApp] = useState(false);
  const perAppFileRef = useRef<HTMLInputElement>(null);

  // Password update state
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Reset account state
  const [showResetSection, setShowResetSection] = useState(false);
  const [resetMode, setResetMode] = useState<'workspace' | 'full'>('workspace');
  const [confirmResetStep, setConfirmResetStep] = useState(false);
  const [resettingAccount, setResettingAccount] = useState(false);

  const freeBalance = user.freeCreditsBalance ?? 0;
  const paidBalance = user.paidCredits ?? Math.max(0, user.credits - freeBalance);
  const dailyAmount = Math.max(1, settings.dailyFreeCreditsAmount || 8);

  const lastClaimMs = user.lastDailyClaimAt ? new Date(user.lastDailyClaimAt).getTime() : 0;
  const cooldownMs = 24 * 60 * 60 * 1000;
  const nextClaimMs = lastClaimMs ? lastClaimMs + cooldownMs : 0;
  const inCooldown = Boolean(lastClaimMs && Date.now() < nextClaimMs);
  const cooldownHoursLeft = inCooldown ? Math.ceil((nextClaimMs - Date.now()) / 3600000) : 0;

  const canClaimDaily =
    user.role !== 'admin' &&
    settings.dailyFreeCreditsEnabled &&
    freeBalance === 0 &&
    !inCooldown;

  const expiryDate = user.subscriptionExpiresAt ? new Date(user.subscriptionExpiresAt) : null;
  const daysRemaining =
    expiryDate && expiryDate.getTime() > Date.now()
      ? Math.max(1, Math.ceil((expiryDate.getTime() - Date.now()) / 86400000))
      : 0;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 360, 0.85);
      setPhotoUrl(compressed);
      showToast('Personal profile photo ready! Tap Save Profile to apply.', '📸');
    } catch {
      showToast('Could not load selected image', '⚠️');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      showToast('Display name cannot be empty', '⚠️');
      return;
    }
    setSavingProfile(true);
    try {
      const resp = await fetch('/api/me', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          displayName: displayName.trim(),
          photoUrl: photoUrl.trim()
        })
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        showToast(data.message || data.error || 'Could not save profile', '⚠️');
        return;
      }
      if (data.user) onUserUpdated(data.user);
      const nextAppName =
        appNameDraft.trim() === (settings.defaultAppName || '').trim()
          ? ''
          : appNameDraft.trim();
      onUpdatePersonalAppName?.(nextAppName);
      showToast('App profile & display name updated!', '✅');
    } catch {
      showToast('Network error updating profile', '⚠️');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user.hasPassword !== false && !currentPassword) {
      showToast('Please enter your current password', '⚠️');
      return;
    }
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters', '⚠️');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match', '⚠️');
      return;
    }
    setUpdatingPassword(true);
    try {
      const resp = await fetch('/api/me/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          currentPassword,
          newPassword
        })
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        showToast(data.error || data.message || 'Unable to update password', '⚠️');
        return;
      }
      if (data.user) onUserUpdated(data.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordSection(false);
      showToast('Password updated successfully!', '🔐');
    } catch {
      showToast('Network error updating password', '⚠️');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleResetAccount = async () => {
    setResettingAccount(true);
    try {
      const resp = await fetch('/api/me/reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ mode: resetMode })
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        showToast(data.error || data.message || 'Unable to reset account', '⚠️');
        return;
      }
      if (data.user) {
        setDisplayName(data.user.displayName);
        setPhotoUrl(data.user.photoUrl || '');
        if (onAccountReset) {
          onAccountReset(data.user, data.myDeposits || [], resetMode);
        } else {
          onUserUpdated(data.user);
        }
      }
      setConfirmResetStep(false);
      setShowResetSection(false);
      showToast(
        resetMode === 'full'
          ? 'Account reset to fresh defaults!'
          : 'Chats & profile workspace reset!',
        '🔄'
      );
    } catch {
      showToast('Network error resetting account', '⚠️');
    } finally {
      setResettingAccount(false);
    }
  };

  const handleClaimDaily = async () => {
    setClaimingDaily(true);
    try {
      const resp = await fetch('/api/credits/claim-daily', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        showToast(data.message || data.error || 'Cannot claim free credits right now', '⚠️');
        return;
      }
      if (data.user) onUserUpdated(data.user);
      showToast(`Claimed +${data.granted} daily free credits!`, '🎁');
    } catch {
      showToast('Network error claiming daily credits', '⚠️');
    } finally {
      setClaimingDaily(false);
    }
  };

  const handleStartTrial = async () => {
    setStartingTrial(true);
    try {
      const resp = await fetch('/api/subscription/trial', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        showToast(data.message || data.error || 'Unable to activate free trial', '⚠️');
        return;
      }
      if (data.user) onUserUpdated(data.user);
      showToast(`Free Trial activated (${data.days} days VIP)!`, '👑');
    } catch {
      showToast('Network error activating trial', '⚠️');
    } finally {
      setStartingTrial(false);
    }
  };

  const pendingDepositsCount = myDeposits.filter((d) => d.status === 'pending').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs select-none">
      <div className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#007aff]/15 text-[#007aff] flex items-center justify-center">
              <UserIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-neutral-900 dark:text-white leading-tight">
                My App Profile & Wallet
              </h3>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {formatAccountContact(user)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 space-y-4 overflow-y-auto no-scrollbar">
          {/* Gift Alert Banner */}
          {user.lastGiftNote && (
            <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-500/15 to-emerald-500/15 border border-amber-400/40 flex items-center gap-2.5">
              <Gift className="w-5 h-5 text-amber-500 shrink-0" />
              <div className="text-xs font-semibold text-neutral-800 dark:text-neutral-100">
                {user.lastGiftNote}
              </div>
            </div>
          )}

          {/* Profile Identity Editor */}
          <form
            onSubmit={handleSaveProfile}
            className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 space-y-3"
          >
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <div className="w-14 h-14 rounded-full overflow-hidden bg-gradient-to-tr from-[#007aff] to-[#25d366] flex items-center justify-center text-white font-bold text-lg shadow-sm">
                  {photoUrl ? (
                    <img src={photoUrl} alt={displayName} className="w-full h-full object-cover" />
                  ) : (
                    <span>{(displayName || user.email || 'U').charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#007aff] text-white flex items-center justify-center shadow-md cursor-pointer"
                  title="Upload Photo"
                >
                  <Camera className="w-3 h-3" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={DEFAULT_PROFILE_NAME}
                  className="w-full px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-bold text-neutral-900 dark:text-white outline-none focus:border-[#007aff]"
                />
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-neutral-200 dark:bg-neutral-700 text-[10px] font-bold uppercase text-neutral-700 dark:text-neutral-200">
                    {user.role}
                  </span>
                  {user.isPremium && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-extrabold flex items-center gap-1">
                      <Crown className="w-3 h-3" />
                      <span>{user.isOnTrial ? 'FREE TRIAL' : 'VIP PREMIUM'}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
                Personal App Display Name
              </label>
              <input
                type="text"
                value={appNameDraft}
                onChange={(e) => setAppNameDraft(e.target.value)}
                placeholder={`Default: ${settings.defaultAppName || 'Social Messenger'}`}
                className="w-full px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold text-neutral-900 dark:text-white outline-none focus:border-[#007aff]"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={photoUrl.startsWith('data:') ? '' : photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="Paste avatar image URL (or use camera/random)..."
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const nextUrl = getRandomAvatarUrl(photoUrl ? [photoUrl] : []);
                  setPhotoUrl(nextUrl);
                  showToast('Random profile photo selected! Tap Save.', '🎲');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-neutral-200/80 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-100 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 hover:opacity-90"
                title="Pick a random profile image"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Random</span>
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-3 py-1.5 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{savingProfile ? 'Saving...' : 'Save'}</span>
              </button>
            </div>
          </form>

          {/* Optional Per-App Profile Picture & Name Customizer */}
          {onUpdatePerAppProfile && (
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/30 overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  const nextOpen = !showPerAppSection;
                  setShowPerAppSection(nextOpen);
                  if (nextOpen) {
                    const existing = perAppProfiles?.[selectedAppType];
                    setAppDraftName(existing?.displayName || '');
                    setAppDraftPhoto(existing?.photoUrl || '');
                  }
                }}
                className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-neutral-100/70 dark:hover:bg-neutral-800/60 transition cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                      <span>Optional Per-App Profile (Name &amp; Photo)</span>
                      {Object.keys(perAppProfiles || {}).length > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[10px] font-extrabold">
                          {Object.keys(perAppProfiles || {}).length} custom
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Your global profile applies to all apps unless overridden below
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-[#007aff]">
                  {showPerAppSection ? 'Hide' : 'Customize'}
                </span>
              </button>

              {showPerAppSection && (
                <div className="px-4 pb-4 pt-3 border-t border-neutral-200/70 dark:border-neutral-800 space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                      Select App
                    </label>
                    <select
                      value={selectedAppType}
                      onChange={(e) => {
                        const nextApp = e.target.value as AppType;
                        setSelectedAppType(nextApp);
                        const existing = perAppProfiles?.[nextApp];
                        setAppDraftName(existing?.displayName || '');
                        setAppDraftPhoto(existing?.photoUrl || '');
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold text-neutral-900 dark:text-white outline-none focus:border-[#007aff]"
                    >
                      {ALL_APP_LABELS.map((app) => {
                        const hasCustom = Boolean(
                          perAppProfiles?.[app.id]?.displayName || perAppProfiles?.[app.id]?.photoUrl
                        );
                        return (
                          <option key={app.id} value={app.id}>
                            {app.label} {hasCustom ? '★ (Custom)' : '(Global Default)'}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0">
                      <div className="w-12 h-12 rounded-full overflow-hidden bg-gradient-to-tr from-[#007aff] to-[#25d366] flex items-center justify-center text-white font-bold text-sm">
                        {appDraftPhoto || photoUrl ? (
                          <img
                            src={appDraftPhoto || photoUrl}
                            alt={appDraftName || displayName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{(appDraftName || displayName || 'U').charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => perAppFileRef.current?.click()}
                        className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#007aff] text-white flex items-center justify-center shadow cursor-pointer"
                        title="Upload app-specific photo"
                      >
                        <Camera className="w-2.5 h-2.5" />
                      </button>
                      <input
                        ref={perAppFileRef}
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const compressed = await compressImageFileToDataUrl(file, 360, 0.85);
                            setAppDraftPhoto(compressed);
                          } catch {
                            showToast('Could not read selected image', '⚠️');
                          }
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <input
                        type="text"
                        value={appDraftName}
                        onChange={(e) => setAppDraftName(e.target.value)}
                        placeholder={`Custom name (Default: ${displayName})`}
                        className="w-full px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold text-neutral-900 dark:text-white outline-none focus:border-[#007aff]"
                      />
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={appDraftPhoto.startsWith('data:') ? '' : appDraftPhoto}
                          onChange={(e) => setAppDraftPhoto(e.target.value)}
                          placeholder="Custom photo URL (optional)..."
                          className="flex-1 px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[11px] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const nextUrl = getRandomAvatarUrl(
                              [photoUrl, appDraftPhoto].filter(Boolean)
                            );
                            setAppDraftPhoto(nextUrl);
                          }}
                          className="px-2 py-1 rounded-lg bg-neutral-200/80 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-100 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                          title="Random photo for this app"
                        >
                          <Shuffle className="w-3 h-3" />
                          <span>Random</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={savingPerApp}
                      onClick={async () => {
                        const cleanName = appDraftName.trim();
                        const cleanPhoto = appDraftPhoto.trim();
                        if (!cleanName && !cleanPhoto) {
                          showToast('Enter a custom name or pick a photo, or reset to default.', 'ℹ️');
                          return;
                        }
                        setSavingPerApp(true);
                        try {
                          await onUpdatePerAppProfile(selectedAppType, {
                            ...(cleanName ? { displayName: cleanName } : {}),
                            ...(cleanPhoto ? { photoUrl: cleanPhoto } : {})
                          });
                        } finally {
                          setSavingPerApp(false);
                        }
                      }}
                      className="flex-1 py-2 rounded-xl bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{savingPerApp ? 'Saving...' : 'Save for This App'}</span>
                    </button>
                    {perAppProfiles?.[selectedAppType] && (
                      <button
                        type="button"
                        disabled={savingPerApp}
                        onClick={async () => {
                          setSavingPerApp(true);
                          try {
                            await onUpdatePerAppProfile(selectedAppType, null);
                            setAppDraftName('');
                            setAppDraftPhoto('');
                          } finally {
                            setSavingPerApp(false);
                          }
                        }}
                        className="px-3 py-2 rounded-xl bg-neutral-200 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-100 text-xs font-bold cursor-pointer"
                      >
                        Reset to Global Default
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Saved Account on Device & Backup */}
          {(onToggleSaveOnDevice || onDownloadBackup) && (
            <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/30 space-y-2.5">
              {onToggleSaveOnDevice && (
                <div
                  onClick={onToggleSaveOnDevice}
                  className="flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#007aff]/15 text-[#007aff] flex items-center justify-center shrink-0">
                      <BookmarkCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-neutral-900 dark:text-white">
                        Saved Account on This Device
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {isSavedOnDevice
                          ? 'Saved for 1-tap sign-in & never auto-deleted'
                          : 'Not remembered on this device (click to save)'}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-11 h-6 rounded-full p-0.5 transition flex items-center shrink-0 ${
                      isSavedOnDevice
                        ? 'bg-[#34c759] justify-end'
                        : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
                  </div>
                </div>
              )}
              {onDownloadBackup && (
                <button
                  type="button"
                  onClick={onDownloadBackup}
                  className="w-full py-2 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-bold text-neutral-800 dark:text-neutral-100 flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Download className="w-3.5 h-3.5 text-[#007aff]" />
                  <span>Download Account &amp; Chats Backup (.json)</span>
                </button>
              )}
            </div>
          )}

          {/* Auto-Create Chat/Date Divider Global Toggle */}
          {onToggleAutoCreateDivider && (
            <div
              onClick={onToggleAutoCreateDivider}
              className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/30 flex items-center justify-between gap-3 cursor-pointer hover:bg-neutral-100/70 dark:hover:bg-neutral-800/50 transition"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-neutral-900 dark:text-white">
                    Auto-Create Date Divider
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Automatically add a date divider when messaging in chats & groups
                  </div>
                </div>
              </div>
              <div
                className={`w-11 h-6 rounded-full p-0.5 transition flex items-center shrink-0 ${
                  autoCreateDivider ? 'bg-[#34c759] justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
              </div>
            </div>
          )}

          {/* Install App to Home Screen */}
          <PWAInstallButton variant="card" />

          {/* Credit Wallet Overview */}
          <div className="p-4 rounded-2xl bg-gradient-to-tr from-[#007aff] to-[#25d366] text-white shadow-md space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider font-bold text-white/80">
                  Total Chat Credits
                </span>
                <div className="text-3xl font-extrabold mt-0.5 flex items-baseline gap-1.5">
                  <span>{user.role === 'admin' ? 'Unlimited' : user.credits}</span>
                  {user.role !== 'admin' && <span className="text-xs font-semibold text-white/85">credits</span>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWallet('credits');
                }}
                className="px-3 py-1.5 rounded-xl bg-white text-[#007aff] text-xs font-extrabold flex items-center gap-1.5 shadow-sm hover:bg-neutral-100 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Buy Credits</span>
              </button>
            </div>

            {user.role !== 'admin' && (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/20 text-xs">
                <div className="bg-black/15 rounded-xl px-3 py-2">
                  <div className="text-[10px] uppercase text-white/75 font-bold">Paid / Gifted</div>
                  <div className="text-base font-extrabold">{paidBalance}</div>
                </div>
                <div className="bg-black/15 rounded-xl px-3 py-2">
                  <div className="text-[10px] uppercase text-white/75 font-bold">Free Daily</div>
                  <div className="text-base font-extrabold">{freeBalance}</div>
                </div>
              </div>
            )}

            <div className="text-[11px] text-white/90 flex items-center justify-between">
              <span>
                {user.role === 'admin' || !settings.creditChatEnabled
                  ? 'Free unlimited messaging active'
                  : settings.freeChatForPremium && user.isPremium
                    ? 'VIP free chatting unlocked'
                    : `${settings.creditsPerMessage} credit/msg (free daily credits used first)`}
              </span>
              {pendingDepositsCount > 0 && (
                <span className="px-2 py-0.5 rounded bg-white/20 font-bold text-[10px]">
                  {pendingDepositsCount} pending deposit
                </span>
              )}
            </div>
          </div>

          {/* Daily Free Credits Card */}
          {user.role !== 'admin' && settings.dailyFreeCreditsEnabled && (
            <div className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-emerald-50/60 dark:bg-emerald-950/20 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h4 className="text-sm font-bold text-neutral-900 dark:text-white">
                    Daily Free Credits (+{dailyAmount})
                  </h4>
                </div>
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  {freeBalance} left
                </span>
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Free daily credits do not accumulate. You must finish all current free credits ({freeBalance} remaining) before claiming your next {dailyAmount} daily credits.
              </p>
              <button
                type="button"
                disabled={!canClaimDaily || claimingDaily}
                onClick={handleClaimDaily}
                className="w-full py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                <Coins className="w-4 h-4" />
                <span>
                  {claimingDaily
                    ? 'Claiming...'
                    : freeBalance > 0
                      ? `Finish ${freeBalance} Free Credit${freeBalance === 1 ? '' : 's'} First`
                      : inCooldown
                        ? `Next Claim Available in ~${cooldownHoursLeft}h`
                        : `Claim +${dailyAmount} Daily Free Credits`}
                </span>
              </button>
            </div>
          )}

          {/* Subscription & Free Trial Card */}
          {user.role !== 'admin' && (
            <div className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-amber-50/50 dark:bg-amber-950/15 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-500" />
                  <h4 className="text-sm font-bold text-neutral-900 dark:text-white">
                    {user.isPremium
                      ? user.isOnTrial
                        ? 'VIP Free Trial Active'
                        : 'VIP Subscription Active'
                      : 'VIP Subscription'}
                  </h4>
                </div>
                {user.isPremium && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold">
                    {daysRemaining > 0 ? `${daysRemaining}d left` : 'Active'}
                  </span>
                )}
              </div>

              {user.isPremium ? (
                <div className="text-xs text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  <span>
                    {expiryDate
                      ? `Expires on ${expiryDate.toLocaleDateString()} (${expiryDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
                      : 'Active VIP Member'}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  {settings.freeChatForPremium
                    ? `Unlock unlimited free chatting for ${settings.subscriptionDurationDays || 30} days.`
                    : `Get priority VIP status for ${settings.subscriptionDurationDays || 30} days.`}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                {!user.isPremium && settings.freeTrialEnabled && !user.trialUsed && (
                  <button
                    type="button"
                    disabled={startingTrial}
                    onClick={handleStartTrial}
                    className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>
                      {startingTrial
                        ? 'Activating...'
                        : `Start ${settings.freeTrialDays}d Free Trial${
                            settings.freeTrialCredits > 0 ? ` (+${settings.freeTrialCredits} cr)` : ''
                          }`}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWallet('vip');
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90"
                >
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {user.isPremium
                      ? `Extend VIP ($${settings.subscriptionPriceUsd})`
                      : `Upgrade VIP ($${settings.subscriptionPriceUsd}/${settings.subscriptionDurationDays}d)`}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Update Password Section */}
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/30 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowPasswordSection(!showPasswordSection)}
              className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-neutral-100/70 dark:hover:bg-neutral-800/60 transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#007aff]/15 text-[#007aff] flex items-center justify-center">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-neutral-900 dark:text-white">
                    {user.hasPassword === false ? 'Set Account Password' : 'Update Password'}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {user.hasPassword === false
                      ? 'Add an email password for direct sign-in'
                      : 'Change your sign-in password securely'}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-bold text-[#007aff]">
                {showPasswordSection ? 'Hide' : 'Edit'}
              </span>
            </button>

            {showPasswordSection && (
              <form
                onSubmit={handleUpdatePassword}
                className="px-4 pb-4 pt-2 border-t border-neutral-200/70 dark:border-neutral-800 space-y-2.5"
              >
                {user.hasPassword !== false && (
                  <div className="relative">
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      required
                      className="w-full px-3 py-2 pr-9 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-neutral-900 dark:text-white outline-none focus:border-[#007aff]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords(!showPasswords)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 cursor-pointer"
                      title={showPasswords ? 'Hide passwords' : 'Show passwords'}
                    >
                      {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                )}

                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 6 characters)"
                  required
                  minLength={6}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-neutral-900 dark:text-white outline-none focus:border-[#007aff]"
                />

                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  required
                  minLength={6}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-neutral-900 dark:text-white outline-none focus:border-[#007aff]"
                />

                <div className="flex items-center justify-between pt-1 gap-2">
                  {user.hasPassword === false && (
                    <button
                      type="button"
                      onClick={() => setShowPasswords(!showPasswords)}
                      className="text-[11px] font-semibold text-neutral-500 hover:text-neutral-700 flex items-center gap-1 cursor-pointer"
                    >
                      {showPasswords ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      <span>{showPasswords ? 'Hide' : 'Show'}</span>
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={updatingPassword}
                    className="ml-auto px-4 py-2 rounded-xl bg-[#007aff] hover:bg-[#0066d6] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    {updatingPassword ? 'Updating...' : 'Save Password'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Reset Account Section */}
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/30 overflow-hidden">
            <button
              type="button"
              onClick={() => {
                setShowResetSection(!showResetSection);
                setConfirmResetStep(false);
              }}
              className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-neutral-100/70 dark:hover:bg-neutral-800/60 transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-neutral-900 dark:text-white">
                    Reset Account
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Clear chat threads, profile customizations, or start fresh
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                {showResetSection ? 'Hide' : 'Options'}
              </span>
            </button>

            {showResetSection && (
              <div className="px-4 pb-4 pt-2 border-t border-neutral-200/70 dark:border-neutral-800 space-y-2.5">
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode('workspace');
                      setConfirmResetStep(false);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      resetMode === 'workspace'
                        ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30'
                        : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900'
                    }`}
                  >
                    <div className="text-xs font-bold text-neutral-900 dark:text-white">
                      Reset Chats & Profile Workspace
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Clears all chats, wallpapers, avatars & theme preferences. Keeps your credits & VIP safe.
                    </div>
                  </button>

                  {user.role !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setResetMode('full');
                        setConfirmResetStep(false);
                      }}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        resetMode === 'full'
                          ? 'border-red-500 bg-red-50/70 dark:bg-red-950/30'
                          : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900'
                      }`}
                    >
                      <div className="text-xs font-bold text-red-600 dark:text-red-400">
                        Full Account Reset
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Resets chats, profile, VIP status & restores starter 10 credits.
                      </div>
                    </button>
                  )}
                </div>

                {!confirmResetStep ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetStep(true)}
                    className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold cursor-pointer transition"
                  >
                    Reset My Account
                  </button>
                ) : (
                  <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-red-700 dark:text-red-300">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        {resetMode === 'full'
                          ? 'Confirm full account reset? This cannot be undone.'
                          : 'Confirm clearing all chats and profile edits?'}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmResetStep(false)}
                        className="flex-1 py-1.5 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-200 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={resettingAccount}
                        onClick={handleResetAccount}
                        className="flex-1 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                      >
                        {resettingAccount ? 'Resetting...' : 'Confirm Reset'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Account Actions */}
          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
            {user.role === 'admin' && onOpenAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#007aff]/10 text-[#007aff] font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#007aff]/20 cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span>Admin Control Center</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="flex-1 py-2.5 px-3 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-red-500/20 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
