import React, { useEffect, useRef, useState } from 'react';
import { AuthUser, DepositMethod, PlatformSettings, SavedAccountEntry } from '../types';
import { readCloudUserProfileFromFirestore, signInWithGoogleFirebase } from '../firebase';
import {
  Lock,
  Mail,
  User as UserIcon,
  AtSign,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Camera,
  Shuffle,
  BookmarkCheck,
  X
} from 'lucide-react';
import { showToast } from '../utils/toast';
import { parseApiJson } from '../utils/api';
import {
  compressImageFileToDataUrl,
  getRandomAvatarUrl
} from '../utils/randomUsers';
import {
  formatAccountContact,
  isSyntheticUsernameEmail,
  readSavedAccounts,
  removeSavedAccount
} from '../utils/savedAccounts';

interface AuthGateModalProps {
  onAuthenticated: (payload: {
    token: string;
    rememberToken?: string;
    saveAccount?: boolean;
    user: AuthUser;
    settings: PlatformSettings;
    depositMethods: DepositMethod[];
  }) => void;
}

export const AuthGateModal: React.FC<AuthGateModalProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [signupMethod, setSignupMethod] = useState<'username' | 'email'>('username');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [starterAvatar, setStarterAvatar] = useState<string>(() => getRandomAvatarUrl());
  const [saveOnDevice, setSaveOnDevice] = useState(true);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccountEntry[]>(() =>
    readSavedAccounts()
  );
  const [resumingUid, setResumingUid] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [appName, setAppName] = useState('Social Messenger');
  const [siteWatermark, setSiteWatermark] = useState('');
  const registerAvatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/public-config')
      .then((r) =>
        parseApiJson<{
          defaultAppName?: string;
          watermarkEnabled?: boolean;
          watermarkText?: string;
          watermarkScope?: 'both' | 'chat' | 'website';
        }>(r)
      )
      .then((cfg) => {
        if (cfg?.defaultAppName) {
          setAppName(cfg.defaultAppName);
          document.title = cfg.defaultAppName;
        }
        if (
          cfg?.watermarkEnabled &&
          cfg.watermarkText &&
          (cfg.watermarkScope === 'both' || cfg.watermarkScope === 'website' || !cfg.watermarkScope)
        ) {
          setSiteWatermark(cfg.watermarkText);
        }
      })
      .catch(() => {});
  }, []);

  const handleRegisterAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 360, 0.85);
      setStarterAvatar(dataUrl);
      showToast('Starter profile photo selected!', '📸');
    } catch {
      showToast('Could not read selected image', '⚠️');
    }
    e.target.value = '';
  };

  const handleSavedQuickSignIn = async (entry: SavedAccountEntry) => {
    setErrorMsg('');
    const prefillId =
      entry.username && isSyntheticUsernameEmail(entry.email)
        ? entry.username
        : !isSyntheticUsernameEmail(entry.email)
          ? entry.email
          : entry.username || entry.email;
    if (!entry.rememberToken) {
      setMode('login');
      setIdentifier(prefillId);
      showToast(`Enter password for ${entry.displayName} to resume`, '🔐');
      return;
    }
    setResumingUid(entry.uid);
    try {
      const resp = await fetch('/api/auth/saved-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rememberToken: entry.rememberToken })
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        setIdentifier(prefillId);
        setErrorMsg(
          data.error || 'Saved quick sign-in expired. Enter your password to sign back in.'
        );
        return;
      }
      showToast(`Welcome back, ${data.user.displayName}!`, '✅');
      onAuthenticated({ ...data, saveAccount: true });
    } catch {
      setErrorMsg('Unable to reach server to resume saved account.');
    } finally {
      setResumingUid(null);
    }
  };

  const handleForgetSaved = async (entry: SavedAccountEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    const { remaining } = removeSavedAccount(entry.uid);
    setSavedAccounts(remaining);
    if (entry.rememberToken) {
      fetch('/api/auth/forget-saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rememberToken: entry.rememberToken })
      }).catch(() => {});
    }
    showToast(`Removed ${entry.displayName} from this device`, '🗑️');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const bodyPayload =
        mode === 'login'
          ? { identifier, password, saveAccount: saveOnDevice }
          : {
              authMethod: signupMethod,
              username: username.trim().replace(/^@+/, ''),
              email: email.trim(),
              password,
              displayName,
              photoUrl: starterAvatar,
              saveAccount: saveOnDevice
            };
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload)
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        setErrorMsg(data.message || data.error || 'Authentication failed.');
        return;
      }
      showToast(
        data.user.role === 'admin'
          ? 'Signed in as Admin Manager'
          : `Welcome, ${data.user.displayName}!`,
        '🔐'
      );
      onAuthenticated({ ...data, saveAccount: saveOnDevice });
    } catch {
      setErrorMsg('Unable to connect to authentication server.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      const fbUser = await signInWithGoogleFirebase();
      if (!fbUser || !fbUser.email) {
        setErrorMsg('Google sign-in did not return an email address.');
        return;
      }
      const cloudProfile = await readCloudUserProfileFromFirestore().catch(() => null);
      const resp = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: fbUser.uid,
          email: fbUser.email,
          displayName:
            cloudProfile?.displayName || fbUser.displayName || fbUser.email.split('@')[0],
          photoUrl: cloudProfile?.photoUrl || fbUser.photoURL || undefined,
          perAppProfiles: cloudProfile?.perAppProfiles,
          saveAccount: saveOnDevice
        })
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        setErrorMsg(data.message || data.error || 'Google sign-in failed.');
        return;
      }
      showToast(`Signed in as ${data.user.displayName}`, '✅');
      onAuthenticated({ ...data, saveAccount: saveOnDevice });
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') {
        setErrorMsg('Google sign-in popup was closed before completing.');
      } else {
        setErrorMsg(
          err?.message || 'Google sign-in failed. You can also sign in with email & password.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full flex items-center justify-center p-4 bg-gradient-to-br from-[#eef4fb] via-[#f7f9fc] to-[#e9f7ef] dark:from-neutral-950 dark:via-neutral-900 dark:to-neutral-950 select-none font-sans overflow-y-auto">
      {siteWatermark && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 flex flex-wrap items-center justify-center gap-16 opacity-[0.07] dark:opacity-[0.09] overflow-hidden select-none"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <span
              key={i}
              className="text-lg sm:text-xl font-black uppercase tracking-widest text-neutral-900 dark:text-white -rotate-24 whitespace-nowrap"
            >
              {siteWatermark}
            </span>
          ))}
        </div>
      )}
      <div className="relative z-10 w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200/80 dark:border-neutral-800 p-6 sm:p-8 space-y-4 my-auto max-h-[95dvh] overflow-y-auto no-scrollbar">
        {/* Brand mark */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#0084fe] via-[#25d366] to-[#229ed9] flex items-center justify-center shadow-lg text-white">
            <ShieldCheck className="w-8 h-8 stroke-[2.2]" />
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-[#0084fe]/10 text-[#0084fe] text-[11px] font-extrabold tracking-wide uppercase">
            {appName}
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
            {mode === 'login' ? 'Sign In to Continue' : 'Create Your Account'}
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-xs">
            Access Messenger, WhatsApp Business, Telegram, iMessage &amp; TikTok with your saved account.
          </p>
        </div>

        {/* Saved Accounts Quick Switcher (shown in Login mode) */}
        {mode === 'login' && savedAccounts.length > 0 && (
          <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200/80 dark:border-neutral-800 space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500 flex items-center gap-1">
                <BookmarkCheck className="w-3.5 h-3.5 text-[#007aff]" />
                <span>Saved Accounts on This Device</span>
              </span>
              <span className="text-[10px] font-semibold text-neutral-400">
                1-tap sign-in
              </span>
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto no-scrollbar">
              {savedAccounts.map((acc) => {
                const isResuming = resumingUid === acc.uid;
                return (
                  <div
                    key={acc.uid}
                    onClick={() => !loading && !resumingUid && handleSavedQuickSignIn(acc)}
                    className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-700/80 hover:border-[#007aff] transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-full overflow-hidden bg-gradient-to-tr from-[#007aff] to-[#25d366] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {acc.photoUrl ? (
                          <img
                            src={acc.photoUrl}
                            alt={acc.displayName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{(acc.displayName || acc.email || 'U').charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-neutral-900 dark:text-white truncate flex items-center gap-1">
                          <span className="truncate">{acc.displayName}</span>
                          {acc.role === 'admin' && (
                            <span className="px-1 py-0.2 rounded bg-[#007aff]/15 text-[#007aff] text-[9px] font-extrabold shrink-0">
                              ADMIN
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] text-neutral-500 truncate">
                          {formatAccountContact(acc)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="px-2 py-1 rounded-lg bg-[#007aff]/10 text-[#007aff] text-[10.5px] font-bold">
                        {isResuming ? 'Opening...' : acc.rememberToken ? 'Continue' : 'Fill'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleForgetSaved(acc, e)}
                        className="w-6 h-6 rounded-full text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center justify-center cursor-pointer"
                        title="Remove saved account from this device"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab Toggle */}
        <div className="grid grid-cols-2 gap-1.5 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              mode === 'login'
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              mode === 'register'
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-xs'
                : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            }`}
          >
            Create Account
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 dark:text-red-400">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <>
              {/* Starter Profile Picture Picker (auto-assigned across all 8 apps) */}
              <div className="p-3 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50/80 dark:bg-neutral-800/50 flex items-center gap-3">
                <div className="relative shrink-0">
                  <img
                    src={starterAvatar}
                    alt={displayName || 'Starter profile'}
                    className="w-14 h-14 rounded-full object-cover border-2 border-[#007aff]/30 shadow-xs"
                  />
                  <button
                    type="button"
                    onClick={() => registerAvatarInputRef.current?.click()}
                    className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#007aff] text-white flex items-center justify-center shadow cursor-pointer"
                    title="Upload your own profile photo"
                  >
                    <Camera className="w-3 h-3" />
                  </button>
                  <input
                    ref={registerAvatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleRegisterAvatarUpload}
                    className="hidden"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="text-xs font-bold text-neutral-900 dark:text-white">
                    Starter Profile Photo &amp; Name
                  </div>
                  <p className="text-[10.5px] text-neutral-500 dark:text-neutral-400 leading-snug">
                    Applies across all 8 apps right away. Customize any app anytime after sign-up.
                  </p>
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => registerAvatarInputRef.current?.click()}
                      className="px-2 py-1 rounded-lg bg-[#007aff]/12 text-[#007aff] text-[10.5px] font-bold cursor-pointer"
                    >
                      Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setStarterAvatar(getRandomAvatarUrl([starterAvatar]))}
                      className="px-2 py-1 rounded-lg bg-neutral-200/80 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Shuffle className="w-3 h-3" />
                      <span>Random</span>
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Full Name (Used Across All Apps)
                </label>
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 focus-within:border-[#0084fe]">
                  <UserIcon className="w-4 h-4 text-neutral-400 shrink-0" />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full bg-transparent text-sm text-neutral-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              {/* Sign-Up Method Switcher: Username vs Email */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                    Sign Up With
                  </span>
                  <div className="grid grid-cols-2 gap-1 bg-neutral-100 dark:bg-neutral-800 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setSignupMethod('username');
                        setErrorMsg('');
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                        signupMethod === 'username'
                          ? 'bg-white dark:bg-neutral-900 text-[#007aff] shadow-2xs'
                          : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                      }`}
                    >
                      Username
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSignupMethod('email');
                        setErrorMsg('');
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                        signupMethod === 'email'
                          ? 'bg-white dark:bg-neutral-900 text-[#007aff] shadow-2xs'
                          : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                      }`}
                    >
                      Email
                    </button>
                  </div>
                </div>

                {signupMethod === 'username' ? (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                        Username
                      </label>
                      <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 focus-within:border-[#0084fe]">
                        <AtSign className="w-4 h-4 text-neutral-400 shrink-0" />
                        <input
                          type="text"
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                          placeholder="e.g. alex_arrow"
                          minLength={3}
                          maxLength={32}
                          autoComplete="username"
                          className="w-full bg-transparent text-sm text-neutral-900 dark:text-white outline-none"
                        />
                      </div>
                      <p className="text-[10.5px] text-neutral-400 mt-1">
                        3–32 characters (letters, numbers, dots, underscores, or hyphens)
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                        Email Address <span className="text-neutral-400 font-normal">(Optional)</span>
                      </label>
                      <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 focus-within:border-[#0084fe]">
                        <Mail className="w-4 h-4 text-neutral-400 shrink-0" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com (optional)"
                          autoComplete="email"
                          className="w-full bg-transparent text-sm text-neutral-900 dark:text-white outline-none"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                        Email Address
                      </label>
                      <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 focus-within:border-[#0084fe]">
                        <Mail className="w-4 h-4 text-neutral-400 shrink-0" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          autoComplete="email"
                          className="w-full bg-transparent text-sm text-neutral-900 dark:text-white outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                        Username <span className="text-neutral-400 font-normal">(Optional)</span>
                      </label>
                      <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 focus-within:border-[#0084fe]">
                        <AtSign className="w-4 h-4 text-neutral-400 shrink-0" />
                        <input
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                          placeholder="e.g. alex_arrow (optional)"
                          maxLength={32}
                          autoComplete="username"
                          className="w-full bg-transparent text-sm text-neutral-900 dark:text-white outline-none"
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          {mode === 'login' && (
            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Username or Email Address
              </label>
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 focus-within:border-[#0084fe]">
                <UserIcon className="w-4 h-4 text-neutral-400 shrink-0" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="@username or you@example.com"
                  className="w-full bg-transparent text-sm text-neutral-900 dark:text-white outline-none"
                  autoComplete="username"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
              Password
            </label>
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 focus-within:border-[#0084fe]">
              <Lock className="w-4 h-4 text-neutral-400 shrink-0" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-transparent text-sm text-neutral-900 dark:text-white outline-none"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Save Account on This Device Toggle */}
          <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/70 dark:border-neutral-800 cursor-pointer">
            <div>
              <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 block">
                Save account on this device
              </span>
              <span className="text-[10.5px] text-neutral-500">
                Keep profile &amp; 1-tap sign-in saved even if you sign out
              </span>
            </div>
            <input
              type="checkbox"
              checked={saveOnDevice}
              onChange={(e) => setSaveOnDevice(e.target.checked)}
              className="w-4 h-4 accent-[#007aff] cursor-pointer"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#007aff] hover:bg-[#0066d6] disabled:opacity-60 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition shadow-md cursor-pointer"
          >
            <span>{loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-1 border-t border-neutral-200 dark:border-neutral-800" />
          <span className="px-3 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
            Or
          </span>
          <div className="flex-1 border-t border-neutral-200 dark:border-neutral-800" />
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleSignIn}
          className="w-full py-2.5 px-4 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700 border border-neutral-200 dark:border-neutral-700 rounded-xl text-sm font-semibold text-neutral-800 dark:text-white flex items-center justify-center gap-2.5 transition shadow-2xs cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>
      </div>
    </div>
  );
};

