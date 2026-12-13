import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  setDoc,
  serverTimestamp
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { AuthUser, PerAppProfilesMap } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
} as const;

export type OperationTypeValue = (typeof OperationType)[keyof typeof OperationType];

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationTypeValue;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationTypeValue,
  path: string | null
) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export async function signInWithGoogleFirebase() {
  const result = await signInWithPopup(auth, googleProvider);
  const fbUser = result.user;
  if (fbUser && fbUser.emailVerified) {
    try {
      const userRef = doc(db, 'users', fbUser.uid);
      const existingSnap = await getDocFromServer(userRef);
      if (!existingSnap.exists()) {
        await setDoc(userRef, {
          uid: fbUser.uid,
          displayName: (fbUser.displayName || fbUser.email?.split('@')[0] || 'User').slice(0, 80),
          photoUrl: (fbUser.photoURL || '').slice(0, 250000),
          credits: 0,
          isPremium: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        await setDoc(doc(db, 'users', fbUser.uid, 'private', 'info'), {
          uid: fbUser.uid,
          email: (fbUser.email || '').slice(0, 160),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } else {
        await setDoc(
          doc(db, 'users', fbUser.uid, 'private', 'info'),
          {
            uid: fbUser.uid,
            email: (fbUser.email || '').slice(0, 160),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          },
          { merge: true }
        ).catch(() => {});
      }
    } catch (err) {
      // Surface cleanly if permissions/offline
      try {
        handleFirestoreError(err, OperationType.WRITE, `users/${fbUser.uid}`);
      } catch {
        // Non-blocking fallback so backend session still completes smoothly
      }
    }
  }
  return fbUser;
}

export async function readCloudUserProfileFromFirestore(): Promise<{
  displayName?: string;
  photoUrl?: string;
  perAppProfiles?: PerAppProfilesMap;
  credits?: number;
  isPremium?: boolean;
  isOnTrial?: boolean;
  subscriptionExpiresAt?: string | null;
} | null> {
  const fbUser = auth.currentUser;
  if (!fbUser) return null;
  try {
    const snap = await getDocFromServer(doc(db, 'users', fbUser.uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
      photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : undefined,
      perAppProfiles:
        data.perAppProfiles && typeof data.perAppProfiles === 'object'
          ? (data.perAppProfiles as PerAppProfilesMap)
          : undefined,
      credits: typeof data.credits === 'number' ? data.credits : undefined,
      isPremium: typeof data.isPremium === 'boolean' ? data.isPremium : undefined,
      isOnTrial: typeof data.isOnTrial === 'boolean' ? data.isOnTrial : undefined,
      subscriptionExpiresAt:
        typeof data.subscriptionExpiresAt === 'string' ? data.subscriptionExpiresAt : null
    };
  } catch {
    return null;
  }
}

export async function syncUserProfileToFirestore(updates: {
  displayName?: string;
  photoUrl?: string;
  perAppProfiles?: PerAppProfilesMap;
}): Promise<boolean> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return false;
  const path = `users/${fbUser.uid}`;
  try {
    const userRef = doc(db, 'users', fbUser.uid);
    const snap = await getDocFromServer(userRef);
    const safePerApp =
      updates.perAppProfiles && typeof updates.perAppProfiles === 'object'
        ? (stripUndefinedForFirestore(updates.perAppProfiles) as PerAppProfilesMap)
        : undefined;
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: fbUser.uid,
        displayName: (updates.displayName || fbUser.displayName || 'User').slice(0, 80),
        photoUrl: String(updates.photoUrl || fbUser.photoURL || '').slice(0, 250000),
        ...(safePerApp ? { perAppProfiles: safePerApp } : {}),
        credits: 0,
        isPremium: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      const patch: Record<string, unknown> = {
        updatedAt: serverTimestamp()
      };
      if (typeof updates.displayName === 'string' && updates.displayName.trim()) {
        patch.displayName = updates.displayName.trim().slice(0, 80);
      }
      if (typeof updates.photoUrl === 'string') {
        patch.photoUrl = updates.photoUrl.trim().slice(0, 250000);
      }
      if (safePerApp !== undefined) {
        patch.perAppProfiles = safePerApp;
      }
      await setDoc(userRef, patch, { merge: true });
    }
    return true;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, path);
    } catch {
      // ignore offline or rule mismatch gracefully
    }
    return false;
  }
}

export async function fetchFirestoreUsersForAdmin(): Promise<AuthUser[]> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return [];
  try {
    const snap = await getDocsFromServer(collection(db, 'users'));
    const list = await Promise.all(
      snap.docs.map(async (d) => {
        const data = d.data();
        let email = '';
        try {
          const privSnap = await getDocFromServer(doc(db, 'users', d.id, 'private', 'info'));
          if (privSnap.exists()) {
            const pdata = privSnap.data();
            if (typeof pdata.email === 'string') email = pdata.email;
          }
        } catch {
          // ignore if private info absent
        }
        const toIso = (v: unknown) =>
          v && typeof (v as { toDate?: () => Date }).toDate === 'function'
            ? (v as { toDate: () => Date }).toDate().toISOString()
            : typeof v === 'string'
              ? v
              : new Date().toISOString();
        return {
          uid: String(data.uid || d.id),
          email: email || `${d.id}@cloud.user`,
          displayName: String(data.displayName || 'Cloud User'),
          photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : undefined,
          perAppProfiles:
            data.perAppProfiles && typeof data.perAppProfiles === 'object'
              ? (data.perAppProfiles as PerAppProfilesMap)
              : undefined,
          role: email.toLowerCase() === 'warav91money@gmail.com' ? 'admin' : 'user',
          credits: Number(data.credits || 0),
          paidCredits:
            typeof data.paidCredits === 'number' ? data.paidCredits : Number(data.credits || 0),
          freeCreditsBalance:
            typeof data.freeCreditsBalance === 'number' ? data.freeCreditsBalance : 0,
          isPremium: Boolean(data.isPremium),
          isOnTrial: Boolean(data.isOnTrial),
          trialUsed: Boolean(data.trialUsed),
          subscriptionExpiresAt:
            typeof data.subscriptionExpiresAt === 'string' ? data.subscriptionExpiresAt : null,
          lastDailyClaimAt:
            typeof data.lastDailyClaimAt === 'string' ? data.lastDailyClaimAt : null,
          isBlocked: Boolean(data.isBlocked),
          isDisabled: Boolean(data.isDisabled),
          createdAt: toIso(data.createdAt)
        } satisfies AuthUser;
      })
    );
    return list;
  } catch {
    return [];
  }
}

export async function signOutFirebase() {
  try {
    await firebaseSignOut(auth);
  } catch {
    // ignore
  }
}

function stripUndefinedForFirestore(value: unknown, depth = 0): unknown {
  if (depth > 8 || value === undefined || typeof value === 'function' || typeof value === 'symbol') {
    return null;
  }
  if (value === null || typeof value === 'boolean' || typeof value === 'number') {
    return typeof value === 'number' && !Number.isFinite(value) ? 0 : value;
  }
  if (typeof value === 'string') {
    // Keep individual inline data images bounded so a single Firestore doc stays safely below 1MB
    if (value.startsWith('data:image/') && value.length > 140000) {
      return '';
    }
    return value.length > 140000 ? value.slice(0, 140000) : value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 80).map((item) => stripUndefinedForFirestore(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = stripUndefinedForFirestore(v, depth + 1);
    }
    return out;
  }
  return null;
}

export async function saveWorkspaceToFirestore(workspace: Record<string, unknown>): Promise<boolean> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return false;
  const path = `users/${fbUser.uid}/workspaces/main`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: fbUser.uid,
      conversations: stripUndefinedForFirestore(
        Array.isArray(workspace.conversations) ? workspace.conversations.slice(0, 45) : []
      ),
      whatsappChats: stripUndefinedForFirestore(
        Array.isArray(workspace.whatsappChats) ? workspace.whatsappChats.slice(0, 45) : []
      ),
      telegramChats: stripUndefinedForFirestore(
        Array.isArray(workspace.telegramChats) ? workspace.telegramChats.slice(0, 45) : []
      ),
      imessageChats: stripUndefinedForFirestore(
        Array.isArray(workspace.imessageChats) ? workspace.imessageChats.slice(0, 45) : []
      ),
      tiktokChats: stripUndefinedForFirestore(
        Array.isArray(workspace.tiktokChats) ? workspace.tiktokChats.slice(0, 45) : []
      ),
      whatsappAndroidChats: stripUndefinedForFirestore(
        Array.isArray(workspace.whatsappAndroidChats) ? workspace.whatsappAndroidChats.slice(0, 45) : []
      ),
      tiktokAndroidChats: stripUndefinedForFirestore(
        Array.isArray(workspace.tiktokAndroidChats) ? workspace.tiktokAndroidChats.slice(0, 45) : []
      ),
      telegramAndroidChats: stripUndefinedForFirestore(
        Array.isArray(workspace.telegramAndroidChats) ? workspace.telegramAndroidChats.slice(0, 45) : []
      ),
      stories: stripUndefinedForFirestore(
        Array.isArray(workspace.stories) ? workspace.stories.slice(0, 30) : []
      ),
      whatsappStories: stripUndefinedForFirestore(
        Array.isArray(workspace.whatsappStories) ? workspace.whatsappStories.slice(0, 30) : []
      ),
      telegramStories: stripUndefinedForFirestore(
        Array.isArray(workspace.telegramStories) ? workspace.telegramStories.slice(0, 30) : []
      ),
      whatsappAndroidStories: stripUndefinedForFirestore(
        Array.isArray(workspace.whatsappAndroidStories) ? workspace.whatsappAndroidStories.slice(0, 30) : []
      ),
      telegramAndroidStories: stripUndefinedForFirestore(
        Array.isArray(workspace.telegramAndroidStories) ? workspace.telegramAndroidStories.slice(0, 30) : []
      ),
      tiktokProfile: stripUndefinedForFirestore(
        workspace.tiktokProfile && typeof workspace.tiktokProfile === 'object' ? workspace.tiktokProfile : {}
      ),
      tiktokAndroidProfile: stripUndefinedForFirestore(
        workspace.tiktokAndroidProfile && typeof workspace.tiktokAndroidProfile === 'object'
          ? workspace.tiktokAndroidProfile
          : {}
      ),
      notifications: stripUndefinedForFirestore(
        Array.isArray(workspace.notifications) ? workspace.notifications.slice(0, 40) : []
      ),
      recommendedFriends: stripUndefinedForFirestore(
        Array.isArray(workspace.recommendedFriends) ? workspace.recommendedFriends.slice(0, 20) : []
      ),
      moreUsers: stripUndefinedForFirestore(
        Array.isArray(workspace.moreUsers) ? workspace.moreUsers.slice(0, 30) : []
      ),
      personalChatterAvatar: String(workspace.personalChatterAvatar || '').slice(0, 250000),
      personalChatterName: String(workspace.personalChatterName || '').slice(0, 80),
      personalAppName: String(workspace.personalAppName || '').slice(0, 60),
      perAppProfiles: stripUndefinedForFirestore(
        workspace.perAppProfiles && typeof workspace.perAppProfiles === 'object'
          ? workspace.perAppProfiles
          : {}
      ),
      autoCreateDivider: Boolean(workspace.autoCreateDivider),
      whatsappAutoAbbreviateDivider:
        workspace.whatsappAutoAbbreviateDivider !== undefined
          ? Boolean(workspace.whatsappAutoAbbreviateDivider)
          : true,
      activeState: stripUndefinedForFirestore(
        workspace.activeState && typeof workspace.activeState === 'object' ? workspace.activeState : {}
      ),
      updatedAt: serverTimestamp()
    };
    await setDoc(doc(db, 'users', fbUser.uid, 'workspaces', 'main'), payload);
    return true;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, path);
    } catch {
      // Fall back gracefully when offline or rules/quota disallow
    }
    return false;
  }
}

export async function loadWorkspaceFromFirestore(): Promise<Record<string, unknown> | null> {
  const fbUser = auth.currentUser;
  if (!fbUser) return null;
  const path = `users/${fbUser.uid}/workspaces/main`;
  try {
    const snap = await getDocFromServer(doc(db, 'users', fbUser.uid, 'workspaces', 'main'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      ...data,
      updatedAt:
        data?.updatedAt && typeof data.updatedAt.toDate === 'function'
          ? data.updatedAt.toDate().toISOString()
          : typeof data?.updatedAt === 'string'
            ? data.updatedAt
            : new Date().toISOString()
    };
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.GET, path);
    } catch {
      return null;
    }
    return null;
  }
}

