import { AuthUser, SavedAccountEntry } from '../types';

const SAVED_ACCOUNTS_KEY = 'applet_saved_accounts';
const LAST_UID_KEY = 'applet_last_uid';

export function readSavedAccounts(): SavedAccountEntry[] {
  try {
    const raw = localStorage.getItem(SAVED_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is SavedAccountEntry =>
          Boolean(entry && typeof entry === 'object' && typeof entry.uid === 'string' && typeof entry.email === 'string')
      )
      .slice(0, 12);
  } catch {
    return [];
  }
}

export function writeSavedAccounts(list: SavedAccountEntry[]): void {
  try {
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(list.slice(0, 12)));
  } catch {
    // Retry stripping oversized inline photo data URLs if storage quota is tight
    try {
      const compact = list.slice(0, 12).map((item) => ({
        ...item,
        photoUrl:
          item.photoUrl && item.photoUrl.startsWith('data:image/') && item.photoUrl.length > 48000
            ? ''
            : item.photoUrl
      }));
      localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(compact));
    } catch {}
  }
}

export function isSyntheticUsernameEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase().endsWith('@username.local'));
}

export function formatAccountContact(account?: {
  email?: string | null;
  username?: string | null;
} | null): string {
  if (!account) return '';
  const uname = account.username?.trim();
  const email = account.email?.trim() || '';
  const hasRealEmail = Boolean(email && !isSyntheticUsernameEmail(email));
  if (uname && hasRealEmail) return `@${uname} · ${email}`;
  if (uname) return `@${uname}`;
  return email;
}

export function upsertSavedAccount(
  user: AuthUser,
  rememberToken?: string
): SavedAccountEntry[] {
  const existing = readSavedAccounts();
  const prevEntry = existing.find((a) => a.uid === user.uid || a.email.toLowerCase() === user.email.toLowerCase());
  const nextEntry: SavedAccountEntry = {
    uid: user.uid,
    email: user.email,
    username: user.username ?? prevEntry?.username,
    authMethod: user.authMethod ?? prevEntry?.authMethod,
    displayName: user.displayName,
    photoUrl: user.photoUrl ?? prevEntry?.photoUrl,
    role: user.role,
    rememberToken: rememberToken || prevEntry?.rememberToken,
    savedAt: new Date().toISOString()
  };
  const filtered = existing.filter(
    (a) => a.uid !== user.uid && a.email.toLowerCase() !== user.email.toLowerCase()
  );
  const next = [nextEntry, ...filtered].slice(0, 12);
  writeSavedAccounts(next);
  try {
    localStorage.setItem(LAST_UID_KEY, user.uid);
  } catch {}
  return next;
}

export function isAccountSavedOnDevice(uid?: string | null): boolean {
  if (!uid) return false;
  return readSavedAccounts().some((a) => a.uid === uid);
}

export function removeSavedAccount(uidOrEmail: string): {
  removed?: SavedAccountEntry;
  remaining: SavedAccountEntry[];
} {
  const existing = readSavedAccounts();
  const targetLower = uidOrEmail.toLowerCase();
  const removed = existing.find(
    (a) => a.uid === uidOrEmail || a.email.toLowerCase() === targetLower
  );
  const remaining = existing.filter(
    (a) => a.uid !== uidOrEmail && a.email.toLowerCase() !== targetLower
  );
  writeSavedAccounts(remaining);
  try {
    const lastUid = localStorage.getItem(LAST_UID_KEY);
    if (removed && lastUid === removed.uid) {
      localStorage.removeItem(LAST_UID_KEY);
    }
  } catch {}
  return { removed, remaining };
}

export function getLastUid(): string | null {
  try {
    return localStorage.getItem(LAST_UID_KEY);
  } catch {
    return null;
  }
}

export function findSavedAccountForSessionRecovery(preferredUid?: string | null): SavedAccountEntry | undefined {
  const accounts = readSavedAccounts();
  if (accounts.length === 0) return undefined;
  if (preferredUid) {
    const match = accounts.find((a) => a.uid === preferredUid && Boolean(a.rememberToken));
    if (match) return match;
  }
  return undefined;
}
