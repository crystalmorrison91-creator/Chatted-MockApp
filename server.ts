import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
const geminiClient =
  geminiApiKey && geminiApiKey !== 'MY_GEMINI_API_KEY'
    ? new GoogleGenAI({
        apiKey: geminiApiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      })
    : null;

interface StoredAppProfileOverride {
  displayName?: string;
  photoUrl?: string;
  handle?: string;
}

interface StoredUser {
  uid: string;
  email: string;
  username?: string;
  authMethod?: 'email' | 'username' | 'google';
  displayName: string;
  photoUrl?: string;
  perAppProfiles?: Record<string, StoredAppProfileOverride>;
  passwordHash?: string;
  passwordSalt?: string;
  role: 'user' | 'admin';
  credits: number;
  paidCredits: number;
  freeCreditsBalance: number;
  isPremium: boolean;
  isOnTrial?: boolean;
  trialUsed?: boolean;
  subscriptionExpiresAt?: string | null;
  lastDailyClaimAt?: string | null;
  lastGiftNote?: string | null;
  isBlocked?: boolean;
  isDisabled?: boolean;
  planFeatures?: StoredSubscriptionFeatures;
  createdAt: string;
}

interface StoredCreditPackage {
  id: string;
  label: string;
  credits: number;
  priceUsd: number;
  includesPremium?: boolean;
  isActive: boolean;
  paymentLink?: string;
  features?: StoredSubscriptionFeatures;
}

interface StoredSubscriptionFeatures {
  freeChat: boolean;
  allMessagingApps: boolean;
  smartConversationCreator: boolean;
  aiChatHistory: boolean;
  bulkScreenshots: boolean;
  mediaAndMessageEditing: boolean;
  automatedReplies: boolean;
  groupDiscussions: boolean;
  voiceNotes: boolean;
  liveStreamHost: boolean;
  storiesAndTikTokProfile: boolean;
  customBranding: boolean;
  navAndPwaControls: boolean;
}

interface StoredSettings {
  creditChatEnabled: boolean;
  freeChatForPremium: boolean;
  creditsPerMessage: number;
  pricePerCreditUsd: number;
  subscriptionPriceUsd: number;
  subscriptionDurationDays: number;
  freeTrialEnabled: boolean;
  freeTrialDays: number;
  freeTrialCredits: number;
  dailyFreeCreditsEnabled: boolean;
  dailyFreeCreditsAmount: number;
  packages: StoredCreditPackage[];
  defaultAppName?: string;
  watermarkEnabled?: boolean;
  watermarkText?: string;
  watermarkScope?: 'both' | 'chat' | 'website';
  defaultLiveStreamVideoUrl?: string;
  subscriptionPaymentLink?: string;
  subscriptionFeatures?: StoredSubscriptionFeatures;
}

interface StoredDepositMethod {
  id: string;
  name: string;
  accountName: string;
  accountDetails: string;
  instructions: string;
  isActive: boolean;
  createdAt: string;
}

interface StoredDepositRequest {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  methodId: string;
  methodName: string;
  packageId?: string;
  paymentType?: 'coins' | 'subscription' | 'bundle';
  amountUsd: number;
  creditsRequested: number;
  includesPremium?: boolean;
  subscriptionDurationDays?: number;
  referenceNote: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

interface StoredChatMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
  timestamp: number;
  creditsUsed?: number;
}

interface StoredChatRecord {
  threadId: string;
  ownerUid: string;
  ownerEmail: string;
  ownerName: string;
  appType: 'messenger' | 'whatsapp' | 'telegram' | 'imessage' | 'tiktok' | 'whatsapp_android' | 'tiktok_android' | 'telegram_android';
  chatId: string;
  contactName: string;
  lastMessage: string;
  updatedAt: string;
  messages: StoredChatMessage[];
}

interface StoredUserWorkspace {
  conversations?: any[];
  whatsappChats?: any[];
  telegramChats?: any[];
  imessageChats?: any[];
  tiktokChats?: any[];
  tiktokProfile?: any;
  whatsappAndroidChats?: any[];
  whatsappAndroidStories?: any[];
  tiktokAndroidChats?: any[];
  tiktokAndroidProfile?: any;
  telegramAndroidChats?: any[];
  telegramAndroidStories?: any[];
  stories?: any[];
  whatsappStories?: any[];
  telegramStories?: any[];
  notifications?: any[];
  recommendedFriends?: any[];
  moreUsers?: any[];
  personalChatterAvatar?: string;
  personalChatterName?: string;
  personalAppName?: string;
  perAppProfiles?: Record<string, StoredAppProfileOverride>;
  autoCreateDivider?: boolean;
  whatsappAutoAbbreviateDivider?: boolean;
  activeState?: {
    currentApp?: 'messenger' | 'whatsapp' | 'telegram' | 'imessage' | 'tiktok' | 'whatsapp_android' | 'tiktok_android' | 'telegram_android';
    currentScreen?: 'inbox' | 'conversation';
    activeTab?: 'chats' | 'stories' | 'notifications' | 'menu';
    selectedChatId?: string;
    whatsappScreen?: 'chats' | 'conversation';
    selectedWhatsAppChatId?: string;
    telegramScreen?: 'chats' | 'conversation';
    selectedTelegramChatId?: string;
    imessageScreen?: 'chats' | 'conversation';
    selectedIMessageChatId?: string;
    tiktokScreen?: 'inbox' | 'conversation' | 'profile';
    selectedTikTokChatId?: string;
    whatsappAndroidScreen?: 'chats' | 'conversation';
    selectedWhatsAppAndroidChatId?: string;
    tiktokAndroidScreen?: 'inbox' | 'conversation' | 'profile';
    selectedTikTokAndroidChatId?: string;
    telegramAndroidScreen?: 'chats' | 'conversation';
    selectedTelegramAndroidChatId?: string;
  };
  updatedAt: string;
}

interface StoredLiveStreamComment {
  id: string;
  author: string;
  text: string;
  avatar?: string;
  isHost?: boolean;
  timestamp: number;
}

interface StoredLiveStream {
  inviteCode: string;
  hostUid: string;
  appType: 'messenger' | 'whatsapp' | 'telegram' | 'imessage' | 'tiktok' | 'whatsapp_android' | 'tiktok_android' | 'telegram_android';
  title: string;
  topic: string;
  hostName: string;
  hostAvatar?: string;
  videoUrl?: string;
  imageUrl?: string;
  mediaType?: 'camera' | 'video' | 'image';
  viewerCount: number;
  comments: StoredLiveStreamComment[];
  createdAt: string;
  updatedAt: string;
}

interface StoredSharedGroupMessage {
  id: string | number;
  senderUid?: string;
  sender: string;
  senderName?: string;
  senderAvatar?: string;
  text: string;
  time: string;
  timestamp: number;
  attachment?: { type: 'image' | 'audio'; url: string; name?: string; duration?: string };
  replyTo?: { id?: string | number; sender: string; text: string };
  dateDivider?: string;
}

interface StoredSharedGroup {
  inviteCode: string;
  appType: 'messenger' | 'whatsapp' | 'telegram' | 'imessage' | 'tiktok' | 'whatsapp_android' | 'tiktok_android' | 'telegram_android';
  name: string;
  topic: string;
  avatar?: string;
  hostUid: string;
  hostName: string;
  voiceNotesEnabled?: boolean;
  members: Array<{
    id: string;
    name: string;
    handle: string;
    avatar: string;
    isOnline?: boolean;
    lastSeen?: string;
  }>;
  participantUids: string[];
  messages: StoredSharedGroupMessage[];
  createdAt: string;
  updatedAt: string;
}

interface DatabaseStore {
  users: StoredUser[];
  sessions: Record<string, string>;
  rememberTokens?: Record<string, string>;
  settings: StoredSettings;
  depositMethods: StoredDepositMethod[];
  depositRequests: StoredDepositRequest[];
  chats: StoredChatRecord[];
  workspaces: Record<string, StoredUserWorkspace>;
  liveStreams?: Record<string, StoredLiveStream>;
  groups?: Record<string, StoredSharedGroup>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const BACKUP_STORE_PATH = path.join(DATA_DIR, 'store.backup.json');

const ALLOWED_APP_TYPES = new Set([
  'messenger',
  'whatsapp',
  'telegram',
  'imessage',
  'tiktok',
  'whatsapp_android',
  'tiktok_android',
  'telegram_android'
]);

function sanitizePerAppProfiles(
  raw: unknown
): Record<string, StoredAppProfileOverride> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, StoredAppProfileOverride> = {};
  for (const [appKey, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!ALLOWED_APP_TYPES.has(appKey) || !val || typeof val !== 'object') continue;
    const item = val as Record<string, unknown>;
    const next: StoredAppProfileOverride = {};
    if (typeof item.displayName === 'string' && item.displayName.trim()) {
      next.displayName = item.displayName.trim().slice(0, 80);
    }
    if (typeof item.photoUrl === 'string' && item.photoUrl.trim()) {
      next.photoUrl = item.photoUrl.trim().slice(0, 250000);
    }
    if (typeof item.handle === 'string' && item.handle.trim()) {
      next.handle = item.handle.trim().slice(0, 60);
    }
    if (next.displayName || next.photoUrl || next.handle) {
      result[appKey] = next;
    }
  }
  return result;
}

const ADMIN_EMAIL = 'warav91money@gmail.com';
const ADMIN_DEFAULT_SECRET = process.env.ADMIN_SEED_PASSWORD || ['Login', '@1$'].join('');

const SUBSCRIPTION_FEATURE_KEYS: Array<keyof StoredSubscriptionFeatures> = [
  'freeChat',
  'allMessagingApps',
  'smartConversationCreator',
  'aiChatHistory',
  'bulkScreenshots',
  'mediaAndMessageEditing',
  'automatedReplies',
  'groupDiscussions',
  'voiceNotes',
  'liveStreamHost',
  'storiesAndTikTokProfile',
  'customBranding',
  'navAndPwaControls'
];

const DEFAULT_SUBSCRIPTION_FEATURES: StoredSubscriptionFeatures = {
  freeChat: true,
  allMessagingApps: true,
  smartConversationCreator: true,
  aiChatHistory: true,
  bulkScreenshots: true,
  mediaAndMessageEditing: true,
  automatedReplies: true,
  groupDiscussions: true,
  voiceNotes: true,
  liveStreamHost: true,
  storiesAndTikTokProfile: true,
  customBranding: true,
  navAndPwaControls: true
};

const EMPTY_SUBSCRIPTION_FEATURES: StoredSubscriptionFeatures = {
  freeChat: false,
  allMessagingApps: false,
  smartConversationCreator: false,
  aiChatHistory: false,
  bulkScreenshots: false,
  mediaAndMessageEditing: false,
  automatedReplies: false,
  groupDiscussions: false,
  voiceNotes: false,
  liveStreamHost: false,
  storiesAndTikTokProfile: false,
  customBranding: false,
  navAndPwaControls: false
};

function sanitizeSubscriptionFeatures(
  raw: unknown,
  fallback: StoredSubscriptionFeatures = DEFAULT_SUBSCRIPTION_FEATURES
): StoredSubscriptionFeatures {
  const input = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const out: StoredSubscriptionFeatures = { ...fallback };
  for (const key of SUBSCRIPTION_FEATURE_KEYS) {
    if (typeof input[key] === 'boolean') {
      out[key] = input[key] as boolean;
    }
  }
  return out;
}

const DEFAULT_SETTINGS: StoredSettings = {
  creditChatEnabled: true,
  freeChatForPremium: true,
  creditsPerMessage: 1,
  pricePerCreditUsd: 0.1,
  subscriptionPriceUsd: 15,
  subscriptionDurationDays: 30,
  freeTrialEnabled: true,
  freeTrialDays: 3,
  freeTrialCredits: 10,
  dailyFreeCreditsEnabled: true,
  dailyFreeCreditsAmount: 8,
  defaultAppName: 'Social Messenger',
  watermarkEnabled: false,
  watermarkText: 'Preview Watermark',
  watermarkScope: 'both',
  defaultLiveStreamVideoUrl: '',
  subscriptionPaymentLink: '',
  subscriptionFeatures: { ...DEFAULT_SUBSCRIPTION_FEATURES },
  packages: [
    {
      id: 'pack-starter',
      label: 'Starter Pack (50 Credits)',
      credits: 50,
      priceUsd: 5,
      includesPremium: false,
      isActive: true,
      paymentLink: '',
      features: {
        freeChat: false,
        allMessagingApps: true,
        smartConversationCreator: true,
        aiChatHistory: true,
        bulkScreenshots: false,
        mediaAndMessageEditing: true,
        automatedReplies: true,
        groupDiscussions: true,
        voiceNotes: false,
        liveStreamHost: false,
        storiesAndTikTokProfile: true,
        customBranding: false,
        navAndPwaControls: true
      }
    },
    {
      id: 'pack-pro',
      label: 'Value Pack (150 Credits)',
      credits: 150,
      priceUsd: 12,
      includesPremium: false,
      isActive: true,
      paymentLink: '',
      features: {
        freeChat: false,
        allMessagingApps: true,
        smartConversationCreator: true,
        aiChatHistory: true,
        bulkScreenshots: true,
        mediaAndMessageEditing: true,
        automatedReplies: true,
        groupDiscussions: true,
        voiceNotes: true,
        liveStreamHost: true,
        storiesAndTikTokProfile: true,
        customBranding: true,
        navAndPwaControls: true
      }
    },
    {
      id: 'pack-premium',
      label: 'VIP Premium Pass + 300 Credits',
      credits: 300,
      priceUsd: 25,
      includesPremium: true,
      isActive: true,
      paymentLink: '',
      features: { ...DEFAULT_SUBSCRIPTION_FEATURES }
    }
  ]
};

function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const hashBuf = Buffer.from(hash, 'hex');
  if (derived.length !== hashBuf.length) return false;
  return crypto.timingSafeEqual(derived, hashBuf);
}

function normalizeUser(u: StoredUser): boolean {
  let mutated = false;
  if (typeof u.paidCredits !== 'number' || !Number.isFinite(u.paidCredits)) {
    u.paidCredits = Math.max(0, Math.round(Number(u.credits || 0)));
    mutated = true;
  } else {
    u.paidCredits = Math.max(0, Math.round(u.paidCredits));
  }

  if (typeof u.freeCreditsBalance !== 'number' || !Number.isFinite(u.freeCreditsBalance)) {
    u.freeCreditsBalance = 0;
    mutated = true;
  } else {
    u.freeCreditsBalance = Math.max(0, Math.round(u.freeCreditsBalance));
  }

  const total = u.paidCredits + u.freeCreditsBalance;
  if (u.credits !== total) {
    u.credits = total;
    mutated = true;
  }

  if (u.role !== 'admin' && u.isPremium && u.subscriptionExpiresAt) {
    const expMs = new Date(u.subscriptionExpiresAt).getTime();
    if (Number.isFinite(expMs) && Date.now() > expMs) {
      u.isPremium = false;
      u.isOnTrial = false;
      mutated = true;
    }
  }

  return mutated;
}

function sanitizeUser(u: StoredUser) {
  normalizeUser(u);
  const inferredMethod: 'email' | 'username' | 'google' =
    u.authMethod ||
    (u.email.toLowerCase().endsWith('@username.local')
      ? 'username'
      : !(u.passwordHash && u.passwordSalt)
        ? 'google'
        : 'email');
  return {
    uid: u.uid,
    email: u.email,
    username: u.username || undefined,
    authMethod: inferredMethod,
    displayName: u.displayName,
    photoUrl: u.photoUrl,
    perAppProfiles: sanitizePerAppProfiles(u.perAppProfiles),
    hasPassword: Boolean(u.passwordHash && u.passwordSalt),
    role: u.role,
    credits: u.credits,
    paidCredits: u.paidCredits,
    freeCreditsBalance: u.freeCreditsBalance,
    isPremium: u.isPremium,
    isOnTrial: Boolean(u.isOnTrial),
    trialUsed: Boolean(u.trialUsed),
    subscriptionExpiresAt: u.subscriptionExpiresAt || null,
    lastDailyClaimAt: u.lastDailyClaimAt || null,
    lastGiftNote: u.lastGiftNote || null,
    isBlocked: Boolean(u.isBlocked),
    isDisabled: Boolean(u.isDisabled),
    planFeatures: u.planFeatures,
    createdAt: u.createdAt
  };
}

function createInitialStore(): DatabaseStore {
  const adminCreds = hashPassword(ADMIN_DEFAULT_SECRET);
  const demoUserCreds = hashPassword('DemoPass123!');
  const now = new Date().toISOString();

  return {
    users: [
      {
        uid: 'admin-warav91money',
        email: ADMIN_EMAIL,
        displayName: 'Admin Manager',
        role: 'admin',
        credits: 99999,
        paidCredits: 99999,
        freeCreditsBalance: 0,
        isPremium: true,
        passwordHash: adminCreds.hash,
        passwordSalt: adminCreds.salt,
        createdAt: now
      },
      {
        uid: 'user-crystal',
        email: 'crystalmorrison91@gmail.com',
        displayName: 'Alex Arrow',
        photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop',
        role: 'user',
        credits: 15,
        paidCredits: 15,
        freeCreditsBalance: 0,
        isPremium: false,
        passwordHash: demoUserCreds.hash,
        passwordSalt: demoUserCreds.salt,
        createdAt: now
      }
    ],
    sessions: {},
    rememberTokens: {},
    settings: { ...DEFAULT_SETTINGS, packages: DEFAULT_SETTINGS.packages.map((p) => ({ ...p })) },
    depositMethods: [
      {
        id: 'method-usdt',
        name: 'USDT (TRC20)',
        accountName: 'Messenger Credit Treasury',
        accountDetails: 'TY8x9kLmPqR3vZ2wN7bH4cJ6dF1eA9mK2p',
        instructions: 'Send exact USD amount via TRC20 network and paste transaction ID below.',
        isActive: true,
        createdAt: now
      },
      {
        id: 'method-bank',
        name: 'Bank Wire / Instant Transfer',
        accountName: 'Global Chat Services Ltd',
        accountDetails: 'Acct: 4820193847 · Routing: 021000021',
        instructions: 'Include your account email in payment reference and submit receipt code.',
        isActive: true,
        createdAt: now
      }
    ],
    depositRequests: [],
    chats: [],
    workspaces: {}
  };
}

function hydrateParsedStore(parsed: DatabaseStore): DatabaseStore {
  parsed.settings = {
    ...DEFAULT_SETTINGS,
    ...(parsed.settings || {}),
    subscriptionFeatures: sanitizeSubscriptionFeatures(
      parsed.settings?.subscriptionFeatures,
      DEFAULT_SUBSCRIPTION_FEATURES
    ),
    packages: Array.isArray(parsed.settings?.packages)
      ? parsed.settings.packages.map((p: any) => {
          const defaultPack = DEFAULT_SETTINGS.packages.find((dp) => dp.id === p.id);
          const fallbackPackFeatures = defaultPack?.features
            ? defaultPack.features
            : p.includesPremium
              ? { ...DEFAULT_SUBSCRIPTION_FEATURES }
              : { ...DEFAULT_SUBSCRIPTION_FEATURES, freeChat: false };
          return {
            ...p,
            features: p.features
              ? sanitizeSubscriptionFeatures(p.features, fallbackPackFeatures)
              : { ...fallbackPackFeatures }
          };
        })
      : DEFAULT_SETTINGS.packages
  };
  if (!Array.isArray(parsed.users)) parsed.users = [];
  if (!parsed.sessions || typeof parsed.sessions !== 'object') parsed.sessions = {};
  if (!parsed.rememberTokens || typeof parsed.rememberTokens !== 'object') parsed.rememberTokens = {};
  if (!Array.isArray(parsed.depositMethods)) parsed.depositMethods = [];
  if (!Array.isArray(parsed.depositRequests)) parsed.depositRequests = [];
  parsed.depositRequests = parsed.depositRequests.map((d) => ({
    ...d,
    paymentType:
      d.paymentType ||
      (d.includesPremium || d.packageId === 'vip-subscription'
        ? d.creditsRequested > 0
          ? 'bundle'
          : 'subscription'
        : 'coins')
  }));
  if (!Array.isArray(parsed.chats)) parsed.chats = [];
  if (!parsed.workspaces || typeof parsed.workspaces !== 'object') parsed.workspaces = {};
  if (!parsed.liveStreams || typeof parsed.liveStreams !== 'object') parsed.liveStreams = {};
  if (!parsed.groups || typeof parsed.groups !== 'object') parsed.groups = {};

  // Ensure seeded admin always exists
  const existingAdmin = parsed.users.find((u) => u.email.toLowerCase() === ADMIN_EMAIL);
  if (!existingAdmin) {
    const adminCreds = hashPassword(ADMIN_DEFAULT_SECRET);
    parsed.users.unshift({
      uid: 'admin-warav91money',
      email: ADMIN_EMAIL,
      displayName: 'Admin Manager',
      role: 'admin',
      credits: 99999,
      paidCredits: 99999,
      freeCreditsBalance: 0,
      isPremium: true,
      passwordHash: adminCreds.hash,
      passwordSalt: adminCreds.salt,
      createdAt: new Date().toISOString()
    });
  }

  for (const u of parsed.users) {
    normalizeUser(u);
  }
  return parsed;
}

function loadStore(): DatabaseStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      try {
        const raw = fs.readFileSync(STORE_PATH, 'utf8');
        const parsed = JSON.parse(raw) as DatabaseStore;
        return hydrateParsedStore(parsed);
      } catch (primaryErr) {
        console.error('Primary store read failed, trying backup:', primaryErr);
      }
    }
    if (fs.existsSync(BACKUP_STORE_PATH)) {
      try {
        const backupRaw = fs.readFileSync(BACKUP_STORE_PATH, 'utf8');
        const parsedBackup = JSON.parse(backupRaw) as DatabaseStore;
        const hydrated = hydrateParsedStore(parsedBackup);
        fs.writeFileSync(STORE_PATH, JSON.stringify(hydrated, null, 2), 'utf8');
        return hydrated;
      } catch (backupErr) {
        console.error('Backup store read failed:', backupErr);
      }
    }
    const initial = createInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    fs.writeFileSync(BACKUP_STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  } catch {
    return createInitialStore();
  }
}

let store: DatabaseStore = loadStore();

function saveStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const serialized = JSON.stringify(store, null, 2);
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, serialized, 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
    const tmpBackup = `${BACKUP_STORE_PATH}.tmp`;
    fs.writeFileSync(tmpBackup, serialized, 'utf8');
    fs.renameSync(tmpBackup, BACKUP_STORE_PATH);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

function issueRememberToken(uid: string): string {
  if (!store.rememberTokens) store.rememberTokens = {};
  const existingForUser = Object.entries(store.rememberTokens).filter(([, u]) => u === uid);
  if (existingForUser.length >= 6) {
    // Keep the most recent tokens without unlimited accumulation
    for (const [oldTok] of existingForUser.slice(0, existingForUser.length - 5)) {
      delete store.rememberTokens[oldTok];
    }
  }
  const tok = `rem_${crypto.randomBytes(24).toString('hex')}`;
  store.rememberTokens[tok] = uid;
  return tok;
}

function revokeUserRememberTokens(uid: string) {
  if (!store.rememberTokens) return;
  for (const [token, remUid] of Object.entries(store.rememberTokens)) {
    if (remUid === uid) {
      delete store.rememberTokens[token];
    }
  }
}

function getAuthenticatedUser(req: express.Request): StoredUser | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  const uid = store.sessions[token];
  if (!uid) return null;
  const user = store.users.find((u) => u.uid === uid) || null;
  if (user && normalizeUser(user)) {
    saveStore();
  }
  return user;
}

function checkUserStatus(user: StoredUser, res: express.Response): boolean {
  if (user.role === 'admin') return true;
  if (user.isDisabled) {
    res.status(403).json({
      error: 'ACCOUNT_DISABLED',
      message: 'Your account has been disabled by an administrator.'
    });
    return false;
  }
  if (user.isBlocked) {
    res.status(403).json({
      error: 'ACCOUNT_BLOCKED',
      message: 'Your account has been blocked by an administrator.'
    });
    return false;
  }
  return true;
}

function revokeUserSessions(uid: string) {
  for (const [token, sessionUid] of Object.entries(store.sessions)) {
    if (sessionUid === uid) {
      delete store.sessions[token];
    }
  }
  revokeUserRememberTokens(uid);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '30mb' }));

  const SERVER_BOOT_ID = Date.now().toString(36);
  const getAppBuildVersion = (): string => {
    try {
      const distIndex = path.resolve(process.cwd(), 'dist', 'index.html');
      if (process.env.NODE_ENV === 'production' && fs.existsSync(distIndex)) {
        const hash = crypto.createHash('sha256');
        hash.update(fs.readFileSync(distIndex));
        const distManifest = path.resolve(process.cwd(), 'dist', 'manifest.webmanifest');
        if (fs.existsSync(distManifest)) {
          hash.update(fs.readFileSync(distManifest));
        }
        return `prod-${hash.digest('hex').slice(0, 16)}`;
      }
    } catch {
      // fallback to boot id
    }
    return `dev-${SERVER_BOOT_ID}`;
  };
  const APP_BUILD_VERSION = getAppBuildVersion();

  // Never allow browsers or CDN proxies to stale-cache SW, manifest, entry HTML, or API responses
  app.use((req, res, next) => {
    const reqPath = req.path || '/';
    if (
      reqPath === '/' ||
      reqPath === '/index.html' ||
      reqPath === '/sw.js' ||
      reqPath === '/dev-sw.js' ||
      reqPath === '/registerSW.js' ||
      reqPath === '/manifest.webmanifest' ||
      /^\/workbox-.*\.js$/.test(reqPath) ||
      reqPath.startsWith('/api/')
    ) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  app.get('/api/app-version', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    return res.json({ version: APP_BUILD_VERSION });
  });

  app.get('/api/public-config', (_req, res) => {
    return res.json({
      defaultAppName: store.settings.defaultAppName || 'Social Messenger',
      watermarkEnabled: Boolean(store.settings.watermarkEnabled),
      watermarkText: store.settings.watermarkText || '',
      watermarkScope: store.settings.watermarkScope || 'both'
    });
  });

  const SERVER_RANDOM_AVATARS = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1552058544-f2b08422138a?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&h=200&fit=crop',
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&h=200&fit=crop'
  ];
  const pickRandomServerAvatar = () =>
    SERVER_RANDOM_AVATARS[Math.floor(Math.random() * SERVER_RANDOM_AVATARS.length)];

  // --- Auth Endpoints ---
  app.post('/api/auth/register', (req, res) => {
    const rawEmailInput = String(req.body?.email || '').trim().toLowerCase();
    const rawUsernameInput = String(req.body?.username || '').trim().replace(/^@+/, '');
    const normalizedUsername = rawUsernameInput.toLowerCase();
    const password = String(req.body?.password || '');
    const rawName = String(req.body?.displayName || '').trim();
    const requestedMethod = req.body?.authMethod === 'username' ? 'username' : 'email';

    if (!rawEmailInput && !normalizedUsername) {
      return res.status(400).json({ error: 'Please enter a username or a valid email address.' });
    }
    if (normalizedUsername && !/^[a-z0-9._-]{3,32}$/.test(normalizedUsername)) {
      return res.status(400).json({
        error: 'Username must be 3–32 characters using only letters, numbers, dots, underscores, or hyphens.'
      });
    }
    if (rawEmailInput && (!rawEmailInput.includes('@') || rawEmailInput.endsWith('@username.local'))) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    if (password.length > 128) {
      return res.status(400).json({ error: 'Password cannot exceed 128 characters.' });
    }

    if (
      normalizedUsername &&
      store.users.some((u) => (u.username || '').trim().toLowerCase() === normalizedUsername)
    ) {
      return res.status(409).json({ error: 'This username is already taken. Please choose another or sign in.' });
    }

    const email = rawEmailInput || `${normalizedUsername}@username.local`;
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      return res.status(409).json({
        error: rawEmailInput
          ? 'An account with this email already exists. Please sign in.'
          : 'This username is already registered. Please sign in.'
      });
    }

    const fallbackSource = rawUsernameInput || email.split('@')[0] || '';
    const fallbackName =
      fallbackSource
        .replace(/[._\-0-9]+/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ') || 'Alex Arrow';
    const displayName = (rawName || fallbackName).slice(0, 80);
    const requestedPhotoUrl =
      typeof req.body?.photoUrl === 'string' && req.body.photoUrl.trim()
        ? req.body.photoUrl.trim().slice(0, 250000)
        : pickRandomServerAvatar();
    const saveAccount = req.body?.saveAccount !== false;

    const { hash, salt } = hashPassword(password);
    const resolvedAuthMethod: 'email' | 'username' =
      !rawEmailInput || (normalizedUsername && requestedMethod === 'username') ? 'username' : 'email';

    const newUser: StoredUser = {
      uid: `usr_${crypto.randomBytes(8).toString('hex')}`,
      email,
      ...(normalizedUsername ? { username: normalizedUsername } : {}),
      authMethod: resolvedAuthMethod,
      displayName,
      photoUrl: requestedPhotoUrl,
      perAppProfiles: {},
      role: email === ADMIN_EMAIL ? 'admin' : 'user',
      credits: 10,
      paidCredits: 10,
      freeCreditsBalance: 0,
      isPremium: false,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: new Date().toISOString()
    };

    store.users.push(newUser);
    const token = crypto.randomBytes(24).toString('hex');
    store.sessions[token] = newUser.uid;
    const rememberToken = saveAccount ? issueRememberToken(newUser.uid) : undefined;
    saveStore();

    return res.json({
      token,
      rememberToken,
      user: sanitizeUser(newUser),
      settings: store.settings,
      depositMethods: store.depositMethods.filter((m) => m.isActive)
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const rawIdentifier = String(
      req.body?.identifier ?? req.body?.email ?? req.body?.username ?? ''
    )
      .trim()
      .toLowerCase();
    const normalizedHandle = rawIdentifier.replace(/^@+/, '');
    const password = String(req.body?.password || '');
    const saveAccount = req.body?.saveAccount !== false;

    if (!rawIdentifier || !password) {
      return res.status(400).json({ error: 'Email or username and password are required.' });
    }

    const user = store.users.find(
      (u) =>
        u.email.toLowerCase() === rawIdentifier ||
        (Boolean(u.username) && u.username!.toLowerCase() === normalizedHandle)
    );
    if (!user || !user.passwordHash || !user.passwordSalt) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    if (!verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    if (!checkUserStatus(user, res)) return;

    if (!user.photoUrl) {
      user.photoUrl = pickRandomServerAvatar();
    }

    const token = crypto.randomBytes(24).toString('hex');
    store.sessions[token] = user.uid;
    const rememberToken = saveAccount ? issueRememberToken(user.uid) : undefined;
    saveStore();

    return res.json({
      token,
      rememberToken,
      user: sanitizeUser(user),
      settings: store.settings,
      depositMethods:
        user.role === 'admin'
          ? store.depositMethods
          : store.depositMethods.filter((m) => m.isActive)
    });
  });

  app.post('/api/auth/google', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const uid = String(req.body?.uid || '').trim();
    const displayName = String(req.body?.displayName || '').trim() || 'Alex Arrow';
    const photoUrl = req.body?.photoUrl
      ? String(req.body.photoUrl).slice(0, 250000)
      : pickRandomServerAvatar();
    const cloudPerApp = sanitizePerAppProfiles(req.body?.perAppProfiles);
    const saveAccount = req.body?.saveAccount !== false;

    if (!email || !uid) {
      return res.status(400).json({ error: 'Missing verified Google profile fields.' });
    }

    let user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      const starter = email === ADMIN_EMAIL ? 99999 : 10;
      user = {
        uid,
        email,
        authMethod: 'google',
        displayName: displayName.slice(0, 80),
        photoUrl,
        perAppProfiles: cloudPerApp,
        role: email === ADMIN_EMAIL ? 'admin' : 'user',
        credits: starter,
        paidCredits: starter,
        freeCreditsBalance: 0,
        isPremium: email === ADMIN_EMAIL,
        createdAt: new Date().toISOString()
      };
      store.users.push(user);
    } else {
      if (!checkUserStatus(user, res)) return;
      if (!user.authMethod) {
        user.authMethod = 'google';
      }
      if (photoUrl && !user.photoUrl) {
        user.photoUrl = photoUrl;
      }
      if (Object.keys(cloudPerApp).length > 0 && (!user.perAppProfiles || Object.keys(user.perAppProfiles).length === 0)) {
        user.perAppProfiles = cloudPerApp;
      }
    }

    const token = crypto.randomBytes(24).toString('hex');
    store.sessions[token] = user.uid;
    const rememberToken = saveAccount ? issueRememberToken(user.uid) : undefined;
    saveStore();

    return res.json({
      token,
      rememberToken,
      user: sanitizeUser(user),
      settings: store.settings,
      depositMethods:
        user.role === 'admin'
          ? store.depositMethods
          : store.depositMethods.filter((m) => m.isActive)
    });
  });

  app.post('/api/auth/saved-resume', (req, res) => {
    const rememberToken = String(req.body?.rememberToken || '').trim();
    if (!rememberToken) {
      return res.status(401).json({ error: 'Missing saved account token.' });
    }
    const uid = store.rememberTokens?.[rememberToken];
    if (!uid) {
      return res.status(401).json({ error: 'Saved session expired. Please sign in again.' });
    }
    const user = store.users.find((u) => u.uid === uid);
    if (!user) {
      return res.status(401).json({ error: 'Account could not be located.' });
    }
    if (!checkUserStatus(user, res)) return;

    const token = crypto.randomBytes(24).toString('hex');
    store.sessions[token] = user.uid;
    saveStore();

    return res.json({
      token,
      rememberToken,
      user: sanitizeUser(user),
      settings: store.settings,
      depositMethods:
        user.role === 'admin'
          ? store.depositMethods
          : store.depositMethods.filter((m) => m.isActive),
      myDeposits: store.depositRequests.filter((d) => d.userId === user.uid)
    });
  });

  app.post('/api/auth/forget-saved', (req, res) => {
    const rememberToken = String(req.body?.rememberToken || '').trim();
    if (rememberToken && store.rememberTokens?.[rememberToken]) {
      delete store.rememberTokens[rememberToken];
      saveStore();
    }
    return res.json({ ok: true });
  });

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      delete store.sessions[token];
      if (req.body?.forgetRememberToken && typeof req.body.rememberToken === 'string') {
        delete store.rememberTokens?.[req.body.rememberToken];
      }
      saveStore();
    }
    return res.json({ ok: true });
  });

  // --- Authenticated User State ---
  app.get('/api/me', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!checkUserStatus(user, res)) return;

    return res.json({
      user: sanitizeUser(user),
      settings: store.settings,
      depositMethods:
        user.role === 'admin'
          ? store.depositMethods
          : store.depositMethods.filter((m) => m.isActive),
      myDeposits: store.depositRequests.filter((d) => d.userId === user.uid)
    });
  });

  app.patch('/api/me', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!checkUserStatus(user, res)) return;

    if (typeof req.body?.displayName === 'string') {
      const cleaned = req.body.displayName.trim();
      if (!cleaned) {
        return res.status(400).json({ error: 'Display name cannot be empty.' });
      }
      user.displayName = cleaned.slice(0, 80);
      if (store.workspaces?.[user.uid]) {
        store.workspaces[user.uid].personalChatterName = user.displayName;
      }
    }
    if (typeof req.body?.photoUrl === 'string') {
      user.photoUrl = req.body.photoUrl.trim().slice(0, 250000);
      if (store.workspaces?.[user.uid]) {
        store.workspaces[user.uid].personalChatterAvatar = user.photoUrl;
      }
    }
    if (req.body?.perAppProfiles && typeof req.body.perAppProfiles === 'object') {
      const cleanedMap = sanitizePerAppProfiles(req.body.perAppProfiles);
      user.perAppProfiles = cleanedMap;
      if (store.workspaces?.[user.uid]) {
        store.workspaces[user.uid].perAppProfiles = cleanedMap;
      }
    }

    saveStore();
    return res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/me/password', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!checkUserStatus(user, res)) return;

    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    if (newPassword.length > 128) {
      return res.status(400).json({ error: 'Password cannot exceed 128 characters.' });
    }

    if (user.passwordHash && user.passwordSalt) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Please enter your current password.' });
      }
      if (!verifyPassword(currentPassword, user.passwordHash, user.passwordSalt)) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
    }

    const { hash, salt } = hashPassword(newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    saveStore();

    return res.json({
      ok: true,
      user: sanitizeUser(user),
      message: 'Password updated successfully.'
    });
  });

  app.post('/api/me/reset', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!checkUserStatus(user, res)) return;

    const mode = req.body?.mode === 'full' ? 'full' : 'workspace';

    // Clear user's synced server chat threads & isolated workspace
    store.chats = store.chats.filter((c) => c.ownerUid !== user.uid);
    if (store.workspaces && store.workspaces[user.uid]) {
      delete store.workspaces[user.uid];
    }

    user.lastGiftNote = null;

    if (mode === 'full') {
      // Only reset identity & per-app profile overrides on an explicit full reset; workspace resets keep saved user name, photo & per-app profiles
      user.perAppProfiles = {};
      user.photoUrl = pickRandomServerAvatar();
      if (user.role !== 'admin') {
        user.displayName = 'Alex Arrow';
        user.freeCreditsBalance = 0;
        user.paidCredits = 10;
        user.credits = 10;
        user.lastDailyClaimAt = null;
        user.isPremium = false;
        user.isOnTrial = false;
        user.subscriptionExpiresAt = null;
        store.depositRequests = store.depositRequests.filter((d) => d.userId !== user.uid);
      }
    }

    normalizeUser(user);
    saveStore();

    return res.json({
      ok: true,
      mode,
      user: sanitizeUser(user),
      myDeposits: store.depositRequests.filter((d) => d.userId === user.uid)
    });
  });

  // --- Daily Free Credits (Strict Non-Accumulation Rule) ---
  app.post('/api/credits/claim-daily', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Please sign in first.' });
    }
    if (!checkUserStatus(user, res)) return;

    if (!store.settings.dailyFreeCreditsEnabled) {
      return res.status(400).json({
        error: 'DAILY_CREDITS_DISABLED',
        message: 'Daily free credit claiming is currently disabled by admin.'
      });
    }

    normalizeUser(user);
    const dailyAmount = Math.max(1, Math.round(store.settings.dailyFreeCreditsAmount || 8));

    if ((user.freeCreditsBalance || 0) > 0) {
      return res.status(400).json({
        error: 'FINISH_FREE_CREDITS_FIRST',
        message: `You still have ${user.freeCreditsBalance} free credit${user.freeCreditsBalance === 1 ? '' : 's'} left. Finish your current free credits before claiming your next ${dailyAmount} daily free credits.`,
        freeCreditsBalance: user.freeCreditsBalance
      });
    }

    if (user.lastDailyClaimAt) {
      const lastMs = new Date(user.lastDailyClaimAt).getTime();
      const cooldownMs = 24 * 60 * 60 * 1000;
      if (Number.isFinite(lastMs) && Date.now() - lastMs < cooldownMs) {
        const nextClaimAt = new Date(lastMs + cooldownMs).toISOString();
        const remainingHrs = Math.ceil((lastMs + cooldownMs - Date.now()) / 3600000);
        return res.status(429).json({
          error: 'DAILY_COOLDOWN',
          message: `You already claimed your daily free credits. Come back in ~${remainingHrs}h.`,
          nextClaimAt
        });
      }
    }

    user.freeCreditsBalance = dailyAmount;
    user.lastDailyClaimAt = new Date().toISOString();
    normalizeUser(user);
    saveStore();

    return res.json({
      ok: true,
      granted: dailyAmount,
      user: sanitizeUser(user)
    });
  });

  // --- Free Trial Activation ---
  app.post('/api/subscription/trial', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Please sign in first.' });
    }
    if (!checkUserStatus(user, res)) return;

    normalizeUser(user);

    if (!store.settings.freeTrialEnabled) {
      return res.status(400).json({
        error: 'TRIAL_DISABLED',
        message: 'Free trial is currently turned off by admin.'
      });
    }
    if (user.trialUsed) {
      return res.status(400).json({
        error: 'TRIAL_USED',
        message: 'You have already used your free trial.'
      });
    }
    if (user.isPremium) {
      return res.status(400).json({
        error: 'ALREADY_PREMIUM',
        message: 'You already have an active VIP subscription.'
      });
    }

    const days = Math.max(1, Math.round(store.settings.freeTrialDays || 3));
    const bonusCredits = Math.max(0, Math.round(store.settings.freeTrialCredits || 0));

    user.isPremium = true;
    user.isOnTrial = true;
    user.trialUsed = true;
    user.subscriptionExpiresAt = new Date(Date.now() + days * 86400000).toISOString();
    if (bonusCredits > 0) {
      user.paidCredits = (user.paidCredits || 0) + bonusCredits;
    }
    normalizeUser(user);
    saveStore();

    return res.json({
      ok: true,
      days,
      bonusCredits,
      user: sanitizeUser(user)
    });
  });

  // --- Send Message with Server-Side Credit Gate & Admin Audit Log ---
  app.post('/api/chats/send', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Please sign in to send messages.' });
    }
    if (!checkUserStatus(user, res)) return;

    normalizeUser(user);

    const appType = req.body?.appType as 'messenger' | 'whatsapp' | 'telegram' | 'imessage' | 'tiktok' | 'whatsapp_android' | 'tiktok_android' | 'telegram_android';
    const chatId = String(req.body?.chatId || '').trim();
    const contactName = String(req.body?.contactName || 'Contact').trim();
    const sender = String(req.body?.sender || 'me').trim();
    const text = String(req.body?.text || '').trim();
    const time = String(req.body?.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

    if (!appType || !chatId || !text) {
      return res.status(400).json({ error: 'Missing chat message payload.' });
    }

    let creditsDeducted = 0;
    const isExempt =
      user.role === 'admin' ||
      (store.settings.freeChatForPremium && user.isPremium);

    if (store.settings.creditChatEnabled && !isExempt) {
      const cost = Math.max(0, store.settings.creditsPerMessage);
      if (user.credits < cost) {
        return res.status(402).json({
          error: 'INSUFFICIENT_CREDITS',
          message: `You need ${cost} credit${cost === 1 ? '' : 's'} per message. Please buy credits or claim daily free credits.`,
          requiredCredits: cost,
          currentCredits: user.credits
        });
      }
      // Spend free daily credits FIRST, then paid credits
      const fromFree = Math.min(user.freeCreditsBalance || 0, cost);
      const fromPaid = cost - fromFree;
      user.freeCreditsBalance = Math.max(0, (user.freeCreditsBalance || 0) - fromFree);
      user.paidCredits = Math.max(0, (user.paidCredits || 0) - fromPaid);
      normalizeUser(user);
      creditsDeducted = cost;
    }

    const threadId = `${user.uid}_${appType}_${chatId}`;
    let record = store.chats.find((c) => c.threadId === threadId);
    const nowIso = new Date().toISOString();
    if (!record) {
      record = {
        threadId,
        ownerUid: user.uid,
        ownerEmail: user.email,
        ownerName: user.displayName,
        appType,
        chatId,
        contactName,
        lastMessage: text,
        updatedAt: nowIso,
        messages: []
      };
      store.chats.unshift(record);
    }

    record.ownerEmail = user.email;
    record.ownerName = user.displayName;
    record.contactName = contactName;
    record.lastMessage = text;
    record.updatedAt = nowIso;
    record.messages.push({
      id: `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      sender,
      text,
      time,
      timestamp: Date.now(),
      creditsUsed: creditsDeducted
    });

    saveStore();
    return res.json({
      allowed: true,
      creditsDeducted,
      creditsRemaining: user.credits,
      user: sanitizeUser(user)
    });
  });

  // --- Sync Full Thread Snapshot (so Admin can view existing & incoming messages too) ---
  app.post('/api/chats/sync', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!checkUserStatus(user, res)) return;

    const appType = req.body?.appType as 'messenger' | 'whatsapp' | 'telegram' | 'imessage' | 'tiktok' | 'whatsapp_android' | 'tiktok_android' | 'telegram_android';
    const chatId = String(req.body?.chatId || '').trim();
    const contactName = String(req.body?.contactName || 'Contact').trim();
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    if (!appType || !chatId) {
      return res.status(400).json({ error: 'Invalid sync payload' });
    }

    const threadId = `${user.uid}_${appType}_${chatId}`;
    let record = store.chats.find((c) => c.threadId === threadId);
    const mapped = messages
      .filter((m: any) => m && !m.dateDivider)
      .slice(-100)
      .map((m: any, idx: number) => ({
        id: String(m.id || `sync_${idx}`),
        sender: String(m.sender || 'other'),
        text: String(m.text || ''),
        time: String(m.time || ''),
        timestamp: Number(m.timestamp || Date.now())
      }));

    const lastText = mapped[mapped.length - 1]?.text || '';
    const nowIso = new Date().toISOString();

    if (!record) {
      record = {
        threadId,
        ownerUid: user.uid,
        ownerEmail: user.email,
        ownerName: user.displayName,
        appType,
        chatId,
        contactName,
        lastMessage: lastText,
        updatedAt: nowIso,
        messages: mapped
      };
      store.chats.push(record);
    } else {
      record.contactName = contactName;
      record.lastMessage = lastText;
      record.updatedAt = nowIso;
      record.messages = mapped;
    }

    saveStore();
    return res.json({ ok: true });
  });

  app.delete('/api/chats/:appType/:chatId', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!checkUserStatus(user, res)) return;

    const appType = String(req.params.appType || '').trim();
    const chatId = String(req.params.chatId || '').trim();
    if (!appType || !chatId) {
      return res.status(400).json({ error: 'Missing appType or chatId' });
    }

    const threadId = `${user.uid}_${appType}_${chatId}`;
    store.chats = store.chats.filter(
      (c) => c.threadId !== threadId && !(c.ownerUid === user.uid && c.appType === appType && c.chatId === chatId)
    );

    const ws = store.workspaces?.[user.uid];
    if (ws) {
      if (appType === 'messenger' && Array.isArray(ws.conversations)) {
        ws.conversations = ws.conversations.filter((c: any) => String(c?.id) !== chatId);
      } else if (appType === 'whatsapp' && Array.isArray(ws.whatsappChats)) {
        ws.whatsappChats = ws.whatsappChats.filter((c: any) => String(c?.id) !== chatId);
      } else if (appType === 'telegram' && Array.isArray(ws.telegramChats)) {
        ws.telegramChats = ws.telegramChats.filter((c: any) => String(c?.id) !== chatId);
      } else if (appType === 'imessage' && Array.isArray(ws.imessageChats)) {
        ws.imessageChats = ws.imessageChats.filter((c: any) => String(c?.id) !== chatId);
      } else if (appType === 'tiktok' && Array.isArray(ws.tiktokChats)) {
        ws.tiktokChats = ws.tiktokChats.filter((c: any) => String(c?.id) !== chatId);
      } else if (appType === 'whatsapp_android' && Array.isArray(ws.whatsappAndroidChats)) {
        ws.whatsappAndroidChats = ws.whatsappAndroidChats.filter((c: any) => String(c?.id) !== chatId);
      } else if (appType === 'tiktok_android' && Array.isArray(ws.tiktokAndroidChats)) {
        ws.tiktokAndroidChats = ws.tiktokAndroidChats.filter((c: any) => String(c?.id) !== chatId);
      } else if (appType === 'telegram_android' && Array.isArray(ws.telegramAndroidChats)) {
        ws.telegramAndroidChats = ws.telegramAndroidChats.filter((c: any) => String(c?.id) !== chatId);
      }
      ws.updatedAt = new Date().toISOString();
    }

    saveStore();
    return res.json({ ok: true });
  });

  // --- Direct Multi-Turn Automated Reply Endpoint (Server-Side Gemini API) ---
  app.post('/api/auto-reply', async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!checkUserStatus(user, res)) return;

    const customReply = String(req.body?.customReply || '').trim();
    if (customReply) {
      return res.json({ reply: customReply, source: 'custom' });
    }

    const message = String(req.body?.message || '').trim();
    const contactName = String(req.body?.contactName || 'Friend').trim().slice(0, 80);
    const appType = String(req.body?.appType || 'messenger').trim();
    const rawMode = String(req.body?.mode || 'friend');
    const mode =
      rawMode === 'argument' || rawMode === 'cooperation' || rawMode === 'friend'
        ? rawMode
        : 'friend';
    const recentMessages = Array.isArray(req.body?.recentMessages) ? req.body.recentMessages : [];

    if (!message) {
      return res.status(400).json({ error: 'Message text is required.' });
    }

    if (!geminiClient) {
      return res.json({ reply: null, fallback: true });
    }

    const appLabel =
      appType === 'whatsapp' || appType === 'whatsapp_android'
        ? 'WhatsApp'
        : appType === 'telegram' || appType === 'telegram_android'
          ? 'Telegram'
          : appType === 'imessage'
            ? 'iMessage'
            : appType === 'tiktok' || appType === 'tiktok_android'
              ? 'TikTok Direct Messages'
              : 'Messenger';

    const historyLines = recentMessages
      .slice(-14)
      .filter((m: any) => m && typeof m.text === 'string' && m.text.trim())
      .map((m: any) => {
        const speaker = m.sender === 'me' ? 'User' : contactName;
        return `${speaker}: ${String(m.text).trim().slice(0, 400)}`;
      });

    const modeDirective =
      mode === 'argument'
        ? `Your persona stance is ARGUMENT / SKEPTICAL. Directly challenge, question, or disagree with the specific point the user just made while staying realistic, sharp, and grounded in what they actually wrote.`
        : mode === 'cooperation'
          ? `Your persona stance is CO-OPERATION / HELPFUL. Be warm, agreeable, reassuring, and action-oriented. Directly answer the user's exact message and move things forward smoothly.`
          : `Your persona stance is FRIEND / NATURAL CHAT. Text exactly like a real, close friend having an engaging back-and-forth conversation. React genuinely, answer every question or thought directly, share casual opinions or light empathy, reference earlier details from the chat naturally, and keep the conversation flowing like a real friend (with an occasional natural follow-up question when it fits).`;

    function cleanHumanText(input: string): string {
      return input
        .replace(/([.!?])[ \t]*(?:---+|_{2,}|--|—|–)[ \t]*/g, '$1 ')
        .replace(/[ \t]*(?:---+|_{2,}|--|—|–)[ \t]*/g, ', ')
        .replace(/,[ \t]*,+/g, ',')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }

    const systemInstruction = [
      `You are roleplaying as "${contactName}" replying in a real ${appLabel} chat thread.`,
      modeDirective,
      `CRITICAL RULES:`,
      `1. Directly answer or respond to the exact words, questions, numbers, or topics in the user's latest message. Never dodge with generic filler.`,
      `2. Maintain natural multi-turn continuity across the conversation history.`,
      `3. Write like a real everyday person texting: casual, warm, concise (1-3 short sentences).`,
      `4. NEVER use triple hyphens (---), double hyphens (--), underscores (____), em-dashes, markdown bullet lists, headers, or robotic templates.`,
      `5. Output ONLY the reply text itself with no quotes around the message and no "${contactName}:" prefix.`
    ].join('\n');

    const transcriptBlock =
      historyLines.length > 0
        ? `Recent conversation:\n${historyLines.join('\n')}\n\nRespond directly as ${contactName} to the User's latest message above.`
        : `User: ${message}\n\nRespond directly as ${contactName}.`;

    try {
      const response = await geminiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: transcriptBlock,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
        }
      });

      let replyText = (response.text || '').trim();
      const prefixPattern = new RegExp(`^${contactName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:\\s*`, 'i');
      replyText = cleanHumanText(
        replyText.replace(prefixPattern, '').replace(/^["“]|["”]$/g, '')
      );

      if (!replyText) {
        return res.json({ reply: null, fallback: true });
      }
      return res.json({ reply: replyText, source: 'gemini' });
    } catch (err) {
      console.warn('Gemini /api/auto-reply fallback triggered:', err instanceof Error ? err.message : err);
      return res.json({ reply: null, fallback: true });
    }
  });

  // --- Per-User Isolated Workspace (Chats, Groups, Stories, Active Screen State & Profile) ---
  app.get('/api/workspace', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!checkUserStatus(user, res)) return;

    let workspace = store.workspaces?.[user.uid] || null;
    if (!workspace && store.workspaces) {
      const normalizedEmail = user.email.trim().toLowerCase();
      const matchingUsers = store.users.filter((u) => u.email.trim().toLowerCase() === normalizedEmail);
      for (const candidate of matchingUsers) {
        if (store.workspaces[candidate.uid]) {
          workspace = store.workspaces[candidate.uid];
          store.workspaces[user.uid] = workspace;
          saveStore();
          break;
        }
      }
    }
    return res.json({ workspace });
  });

  app.put('/api/workspace', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!checkUserStatus(user, res)) return;

    const rawBody = req.body || {};
    const body =
      rawBody.workspace && typeof rawBody.workspace === 'object' ? rawBody.workspace : rawBody;
    if (!store.workspaces) store.workspaces = {};

    const existing = store.workspaces[user.uid] || { updatedAt: new Date().toISOString() };
    const nextWorkspace: StoredUserWorkspace = {
      conversations: Array.isArray(body.conversations) ? body.conversations.slice(0, 60) : existing.conversations,
      whatsappChats: Array.isArray(body.whatsappChats) ? body.whatsappChats.slice(0, 60) : existing.whatsappChats,
      telegramChats: Array.isArray(body.telegramChats) ? body.telegramChats.slice(0, 60) : existing.telegramChats,
      imessageChats: Array.isArray(body.imessageChats) ? body.imessageChats.slice(0, 60) : existing.imessageChats,
      tiktokChats: Array.isArray(body.tiktokChats) ? body.tiktokChats.slice(0, 60) : existing.tiktokChats,
      tiktokProfile:
        body.tiktokProfile && typeof body.tiktokProfile === 'object'
          ? body.tiktokProfile
          : existing.tiktokProfile,
      whatsappAndroidChats: Array.isArray(body.whatsappAndroidChats)
        ? body.whatsappAndroidChats.slice(0, 60)
        : existing.whatsappAndroidChats,
      whatsappAndroidStories: Array.isArray(body.whatsappAndroidStories)
        ? body.whatsappAndroidStories.slice(0, 40)
        : existing.whatsappAndroidStories,
      tiktokAndroidChats: Array.isArray(body.tiktokAndroidChats)
        ? body.tiktokAndroidChats.slice(0, 60)
        : existing.tiktokAndroidChats,
      tiktokAndroidProfile:
        body.tiktokAndroidProfile && typeof body.tiktokAndroidProfile === 'object'
          ? body.tiktokAndroidProfile
          : existing.tiktokAndroidProfile,
      telegramAndroidChats: Array.isArray(body.telegramAndroidChats)
        ? body.telegramAndroidChats.slice(0, 60)
        : existing.telegramAndroidChats,
      telegramAndroidStories: Array.isArray(body.telegramAndroidStories)
        ? body.telegramAndroidStories.slice(0, 40)
        : existing.telegramAndroidStories,
      stories: Array.isArray(body.stories) ? body.stories.slice(0, 40) : existing.stories,
      whatsappStories: Array.isArray(body.whatsappStories)
        ? body.whatsappStories.slice(0, 40)
        : existing.whatsappStories,
      telegramStories: Array.isArray(body.telegramStories)
        ? body.telegramStories.slice(0, 40)
        : existing.telegramStories,
      notifications: Array.isArray(body.notifications) ? body.notifications.slice(0, 50) : existing.notifications,
      recommendedFriends: Array.isArray(body.recommendedFriends)
        ? body.recommendedFriends.slice(0, 20)
        : existing.recommendedFriends,
      moreUsers: Array.isArray(body.moreUsers) ? body.moreUsers.slice(0, 30) : existing.moreUsers,
      personalChatterAvatar:
        typeof body.personalChatterAvatar === 'string'
          ? body.personalChatterAvatar
          : existing.personalChatterAvatar,
      personalChatterName:
        typeof body.personalChatterName === 'string'
          ? body.personalChatterName.slice(0, 80)
          : existing.personalChatterName,
      personalAppName:
        typeof body.personalAppName === 'string'
          ? body.personalAppName.slice(0, 60)
          : existing.personalAppName,
      perAppProfiles:
        body.perAppProfiles && typeof body.perAppProfiles === 'object'
          ? sanitizePerAppProfiles(body.perAppProfiles)
          : existing.perAppProfiles,
      autoCreateDivider:
        typeof body.autoCreateDivider === 'boolean'
          ? body.autoCreateDivider
          : existing.autoCreateDivider,
      whatsappAutoAbbreviateDivider:
        typeof body.whatsappAutoAbbreviateDivider === 'boolean'
          ? body.whatsappAutoAbbreviateDivider
          : existing.whatsappAutoAbbreviateDivider,
      activeState:
        body.activeState && typeof body.activeState === 'object'
          ? {
              currentApp:
                body.activeState.currentApp === 'messenger' ||
                body.activeState.currentApp === 'whatsapp' ||
                body.activeState.currentApp === 'telegram' ||
                body.activeState.currentApp === 'imessage' ||
                body.activeState.currentApp === 'tiktok' ||
                body.activeState.currentApp === 'whatsapp_android' ||
                body.activeState.currentApp === 'tiktok_android' ||
                body.activeState.currentApp === 'telegram_android'
                  ? body.activeState.currentApp
                  : existing.activeState?.currentApp,
              currentScreen:
                body.activeState.currentScreen === 'inbox' ||
                body.activeState.currentScreen === 'conversation'
                  ? body.activeState.currentScreen
                  : existing.activeState?.currentScreen,
              activeTab:
                body.activeState.activeTab === 'chats' ||
                body.activeState.activeTab === 'stories' ||
                body.activeState.activeTab === 'notifications' ||
                body.activeState.activeTab === 'menu'
                  ? body.activeState.activeTab
                  : existing.activeState?.activeTab,
              selectedChatId:
                typeof body.activeState.selectedChatId === 'string'
                  ? body.activeState.selectedChatId.slice(0, 128)
                  : existing.activeState?.selectedChatId,
              whatsappScreen:
                body.activeState.whatsappScreen === 'chats' ||
                body.activeState.whatsappScreen === 'conversation'
                  ? body.activeState.whatsappScreen
                  : existing.activeState?.whatsappScreen,
              selectedWhatsAppChatId:
                typeof body.activeState.selectedWhatsAppChatId === 'string'
                  ? body.activeState.selectedWhatsAppChatId.slice(0, 128)
                  : existing.activeState?.selectedWhatsAppChatId,
              telegramScreen:
                body.activeState.telegramScreen === 'chats' ||
                body.activeState.telegramScreen === 'conversation'
                  ? body.activeState.telegramScreen
                  : existing.activeState?.telegramScreen,
              selectedTelegramChatId:
                typeof body.activeState.selectedTelegramChatId === 'string'
                  ? body.activeState.selectedTelegramChatId.slice(0, 128)
                  : existing.activeState?.selectedTelegramChatId,
              imessageScreen:
                body.activeState.imessageScreen === 'chats' ||
                body.activeState.imessageScreen === 'conversation'
                  ? body.activeState.imessageScreen
                  : existing.activeState?.imessageScreen,
              selectedIMessageChatId:
                typeof body.activeState.selectedIMessageChatId === 'string'
                  ? body.activeState.selectedIMessageChatId.slice(0, 128)
                  : existing.activeState?.selectedIMessageChatId,
              tiktokScreen:
                body.activeState.tiktokScreen === 'inbox' ||
                body.activeState.tiktokScreen === 'conversation' ||
                body.activeState.tiktokScreen === 'profile'
                  ? body.activeState.tiktokScreen
                  : existing.activeState?.tiktokScreen,
              selectedTikTokChatId:
                typeof body.activeState.selectedTikTokChatId === 'string'
                  ? body.activeState.selectedTikTokChatId.slice(0, 128)
                  : existing.activeState?.selectedTikTokChatId,
              whatsappAndroidScreen:
                body.activeState.whatsappAndroidScreen === 'chats' ||
                body.activeState.whatsappAndroidScreen === 'conversation'
                  ? body.activeState.whatsappAndroidScreen
                  : existing.activeState?.whatsappAndroidScreen,
              selectedWhatsAppAndroidChatId:
                typeof body.activeState.selectedWhatsAppAndroidChatId === 'string'
                  ? body.activeState.selectedWhatsAppAndroidChatId.slice(0, 128)
                  : existing.activeState?.selectedWhatsAppAndroidChatId,
              tiktokAndroidScreen:
                body.activeState.tiktokAndroidScreen === 'inbox' ||
                body.activeState.tiktokAndroidScreen === 'conversation' ||
                body.activeState.tiktokAndroidScreen === 'profile'
                  ? body.activeState.tiktokAndroidScreen
                  : existing.activeState?.tiktokAndroidScreen,
              selectedTikTokAndroidChatId:
                typeof body.activeState.selectedTikTokAndroidChatId === 'string'
                  ? body.activeState.selectedTikTokAndroidChatId.slice(0, 128)
                  : existing.activeState?.selectedTikTokAndroidChatId,
              telegramAndroidScreen:
                body.activeState.telegramAndroidScreen === 'chats' ||
                body.activeState.telegramAndroidScreen === 'conversation'
                  ? body.activeState.telegramAndroidScreen
                  : existing.activeState?.telegramAndroidScreen,
              selectedTelegramAndroidChatId:
                typeof body.activeState.selectedTelegramAndroidChatId === 'string'
                  ? body.activeState.selectedTelegramAndroidChatId.slice(0, 128)
                  : existing.activeState?.selectedTelegramAndroidChatId
            }
          : existing.activeState,
      updatedAt: new Date().toISOString()
    };

    store.workspaces[user.uid] = nextWorkspace;
    saveStore();
    return res.json({ ok: true, updatedAt: nextWorkspace.updatedAt });
  });

  // --- Multi-Member Realistic Group Reply Endpoint (Topic + Random Members + Random ReplyTo + Voice Notes) ---
  app.post('/api/group-reply', async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!checkUserStatus(user, res)) return;

    const groupName = String(req.body?.groupName || 'Group Chat').trim().slice(0, 80);
    const groupTopic = String(req.body?.groupTopic || 'general hangout and updates').trim().slice(0, 200);
    const message = String(req.body?.message || '').trim();
    const appType = String(req.body?.appType || 'messenger').trim();
    const voiceNotesEnabled = Boolean(req.body?.voiceNotesEnabled);
    const isBackground = Boolean(req.body?.isBackground);
    const rawMembers = Array.isArray(req.body?.members) ? req.body.members : [];
    const members = rawMembers
      .map((m: any) => String(m?.name || '').trim())
      .filter(Boolean)
      .sort(() => Math.random() - 0.5)
      .slice(0, 24);
    const recentMessages = Array.isArray(req.body?.recentMessages) ? req.body.recentMessages : [];

    if ((!message && !isBackground) || members.length === 0) {
      return res.json({ replies: null, fallback: true });
    }

    if (!geminiClient) {
      return res.json({ replies: null, fallback: true });
    }

    function cleanHumanGroupText(input: string): string {
      return input
        .replace(/([.!?])[ \t]*(?:---+|_{2,}|--|—|–)[ \t]*/g, '$1 ')
        .replace(/[ \t]*(?:---+|_{2,}|--|—|–)[ \t]*/g, ', ')
        .replace(/,[ \t]*,+/g, ',')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }

    const historyLines = recentMessages
      .slice(-14)
      .filter((m: any) => m && typeof m.text === 'string' && m.text.trim())
      .map((m: any, i: number) => {
        const speaker = m.sender === 'me' ? 'You' : String(m.senderName || m.sender || 'Member');
        return `[#${i}] ${speaker}: ${String(m.text).trim().slice(0, 260)}`;
      });

    const tradingGuidance = /\b(trad|forex|crypto|stock|chart|market|candle|pip|btc|eth|entry|option)\b/i.test(
      `${groupTopic} ${message}`
    )
      ? `Since the topic involves trading (${groupTopic}), have group members chat like real beginner and everyday retail traders sharing genuine practical thoughts (paper trading first, setting stop losses, avoiding FOMO, sizing positions small, reading 15m/1h support and resistance, patience on entries, controlling emotions).`
      : `Keep all discussion naturally centered around "${groupTopic}" like real friends and community members texting.`;

    const systemInstruction = [
      `You are simulating an active, realistic ${appType} group chat named "${groupName}".`,
      `The group's active discussion topic is: "${groupTopic}".`,
      tradingGuidance,
      `Group member names you MUST pick from (do NOT invent other names): ${members.join(', ')}.`,
      isBackground
        ? `Generate 1 natural follow-up message from a random member advancing the "${groupTopic}" conversation or casually replying to one of the recent [#i] messages.`
        : `Produce 1 or 2 natural, lively, authentic replies from DIFFERENT group members reacting to what the User just said while keeping the chat rooted in "${groupTopic}".`,
      `Around half the time when multiple messages exist, set "replyToIndex" to one of the [#i] message indices so it renders as a realistic quoted reply in the group chat (otherwise omit or set null).`,
      voiceNotesEnabled
        ? `Voice notes ARE enabled in this group: optionally mark 1 reply with "isVoiceNote": true and "durationSeconds": 4-12 with natural spoken-style wording.`
        : `Voice notes are disabled: set "isVoiceNote": false for every reply.`,
      `CRITICAL FORMATTING RULES: Text strictly like real people. NEVER include triple hyphens (---), underscores (____), double hyphens (--), em-dashes, markdown lists, or dividers.`,
      `Return ONLY a valid JSON array: [{"senderName":"<exact member name>","text":"<natural human message>","replyToIndex":null,"isVoiceNote":false,"durationSeconds":5}]`
    ].join('\n');

    const promptText =
      historyLines.length > 0
        ? `Recent group transcript:\n${historyLines.join('\n')}\n\n${
            isBackground
              ? `Generate 1 natural new message on "${groupTopic}".`
              : `Generate 1-2 group member replies right after the latest message.`
          }`
        : `User: ${message || groupTopic}\n\nGenerate 1-2 realistic group member messages on topic "${groupTopic}".`;

    try {
      const response = await geminiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptText,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
        }
      });

      const rawText = (response.text || '').trim();
      const jsonMatch = rawText.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        return res.json({ replies: null, fallback: true });
      }
      const parsed = JSON.parse(jsonMatch[0]);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return res.json({ replies: null, fallback: true });
      }
      const cleaned = parsed
        .slice(0, isBackground ? 1 : 2)
        .map((item: any) => ({
          senderName: String(item?.senderName || members[0]).trim(),
          text: cleanHumanGroupText(String(item?.text || '')),
          replyToIndex:
            typeof item?.replyToIndex === 'number' && Number.isInteger(item.replyToIndex)
              ? item.replyToIndex
              : null,
          isVoiceNote: Boolean(voiceNotesEnabled && item?.isVoiceNote),
          durationSeconds: Math.max(3, Math.min(20, Math.round(Number(item?.durationSeconds || 5))))
        }))
        .filter((item: any) => item.text.length > 0);

      if (cleaned.length === 0) {
        return res.json({ replies: null, fallback: true });
      }
      return res.json({ replies: cleaned, source: 'gemini' });
    } catch (err) {
      console.warn('Gemini /api/group-reply fallback triggered:', err instanceof Error ? err.message : err);
      return res.json({ replies: null, fallback: true });
    }
  });

  // --- User Submit Deposit Request ---
  app.post('/api/deposits', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Please sign in first.' });
    }
    if (!checkUserStatus(user, res)) return;

    const methodId = String(req.body?.methodId || '').trim();
    const amountUsd = Number(req.body?.amountUsd || 0);
    const creditsRequested = Number(req.body?.creditsRequested || 0);
    const includesPremium = Boolean(req.body?.includesPremium);
    const referenceNote = String(req.body?.referenceNote || '').trim();
    const packageId = req.body?.packageId ? String(req.body.packageId) : undefined;

    const matchedPackage = packageId
      ? store.settings.packages.find((p) => p.id === packageId)
      : undefined;
    const hasDirectPaymentLink = Boolean(
      methodId === 'direct-payment-link' &&
        ((packageId === 'vip-subscription' && store.settings.subscriptionPaymentLink) ||
          matchedPackage?.paymentLink)
    );

    const method = store.depositMethods.find((m) => m.id === methodId && m.isActive);
    if (!method && !hasDirectPaymentLink) {
      return res.status(400).json({ error: 'Please select an active deposit method.' });
    }
    if (
      !Number.isFinite(amountUsd) ||
      amountUsd <= 0 ||
      !Number.isFinite(creditsRequested) ||
      (!includesPremium && creditsRequested < 1)
    ) {
      return res.status(400).json({ error: 'Enter a valid deposit amount and credit quantity.' });
    }
    if (!referenceNote) {
      return res.status(400).json({ error: 'Please provide your payment reference or transaction ID.' });
    }

    const roundedCredits = Math.max(0, Math.round(creditsRequested));
    const isSubscriptionPurchase = Boolean(includesPremium || packageId === 'vip-subscription');
    const paymentType: 'coins' | 'subscription' | 'bundle' = isSubscriptionPurchase
      ? roundedCredits > 0
        ? 'bundle'
        : 'subscription'
      : 'coins';
    const now = new Date().toISOString();
    const requestItem: StoredDepositRequest = {
      id: `dep_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      userId: user.uid,
      userEmail: user.email,
      userName: user.displayName,
      methodId: method ? method.id : 'direct-payment-link',
      methodName: method ? method.name : 'Direct Plan Payment Link',
      packageId,
      paymentType,
      amountUsd,
      creditsRequested: roundedCredits,
      includesPremium: isSubscriptionPurchase,
      subscriptionDurationDays: isSubscriptionPurchase
        ? Math.max(1, store.settings.subscriptionDurationDays || 30)
        : undefined,
      referenceNote: referenceNote.slice(0, 300),
      status: 'pending',
      createdAt: now,
      updatedAt: now
    };

    store.depositRequests.unshift(requestItem);
    saveStore();
    return res.json({
      deposit: requestItem,
      myDeposits: store.depositRequests.filter((d) => d.userId === user.uid)
    });
  });

  // --- ADMIN ROUTES ---
  function requireAdmin(req: express.Request, res: express.Response): StoredUser | null {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return null;
    }
    if (user.role !== 'admin') {
      res.status(403).json({ error: 'Admin access required.' });
      return null;
    }
    return user;
  }

  app.get('/api/admin/overview', (req, res) => {
    if (!requireAdmin(req, res)) return;
    const sortedUsers = [...store.users]
      .sort((a, b) => (Date.parse(b.createdAt || '0') || 0) - (Date.parse(a.createdAt || '0') || 0))
      .map(sanitizeUser);
    return res.json({
      users: sortedUsers,
      settings: store.settings,
      depositMethods: store.depositMethods,
      depositRequests: store.depositRequests,
      chats: store.chats
    });
  });

  app.put('/api/admin/settings', (req, res) => {
    if (!requireAdmin(req, res)) return;
    const body = req.body || {};

    if (typeof body.creditChatEnabled === 'boolean') {
      store.settings.creditChatEnabled = body.creditChatEnabled;
    }
    if (typeof body.freeChatForPremium === 'boolean') {
      store.settings.freeChatForPremium = body.freeChatForPremium;
    }
    if (typeof body.creditsPerMessage === 'number' && body.creditsPerMessage >= 0) {
      store.settings.creditsPerMessage = Math.min(1000, body.creditsPerMessage);
    }
    if (typeof body.pricePerCreditUsd === 'number' && body.pricePerCreditUsd >= 0) {
      store.settings.pricePerCreditUsd = Math.min(1000, body.pricePerCreditUsd);
    }
    if (typeof body.subscriptionPriceUsd === 'number' && body.subscriptionPriceUsd >= 0) {
      store.settings.subscriptionPriceUsd = Math.min(10000, body.subscriptionPriceUsd);
    }
    if (typeof body.subscriptionDurationDays === 'number' && body.subscriptionDurationDays >= 1) {
      store.settings.subscriptionDurationDays = Math.min(3650, Math.round(body.subscriptionDurationDays));
    }
    if (typeof body.freeTrialEnabled === 'boolean') {
      store.settings.freeTrialEnabled = body.freeTrialEnabled;
    }
    if (typeof body.freeTrialDays === 'number' && body.freeTrialDays >= 1) {
      store.settings.freeTrialDays = Math.min(365, Math.round(body.freeTrialDays));
    }
    if (typeof body.freeTrialCredits === 'number' && body.freeTrialCredits >= 0) {
      store.settings.freeTrialCredits = Math.min(100000, Math.round(body.freeTrialCredits));
    }
    if (typeof body.dailyFreeCreditsEnabled === 'boolean') {
      store.settings.dailyFreeCreditsEnabled = body.dailyFreeCreditsEnabled;
    }
    if (typeof body.dailyFreeCreditsAmount === 'number' && body.dailyFreeCreditsAmount >= 1) {
      store.settings.dailyFreeCreditsAmount = Math.min(10000, Math.round(body.dailyFreeCreditsAmount));
    }
    if (typeof body.defaultAppName === 'string') {
      store.settings.defaultAppName = body.defaultAppName.trim().slice(0, 60) || 'Social Messenger';
    }
    if (typeof body.watermarkEnabled === 'boolean') {
      store.settings.watermarkEnabled = body.watermarkEnabled;
    }
    if (typeof body.watermarkText === 'string') {
      store.settings.watermarkText = body.watermarkText.trim().slice(0, 80);
    }
    if (body.watermarkScope === 'both' || body.watermarkScope === 'chat' || body.watermarkScope === 'website') {
      store.settings.watermarkScope = body.watermarkScope;
    }
    if (typeof body.defaultLiveStreamVideoUrl === 'string') {
      store.settings.defaultLiveStreamVideoUrl = body.defaultLiveStreamVideoUrl.slice(0, 18000000);
    }
    if (typeof body.subscriptionPaymentLink === 'string') {
      store.settings.subscriptionPaymentLink = body.subscriptionPaymentLink.trim().slice(0, 500);
    }
    if (body.subscriptionFeatures && typeof body.subscriptionFeatures === 'object') {
      const cur = store.settings.subscriptionFeatures || { ...DEFAULT_SUBSCRIPTION_FEATURES };
      store.settings.subscriptionFeatures = sanitizeSubscriptionFeatures(body.subscriptionFeatures, cur);
      store.settings.freeChatForPremium = store.settings.subscriptionFeatures.freeChat;
    }
    if (Array.isArray(body.packages)) {
      store.settings.packages = body.packages.map((p: any, idx: number) => {
        const pf = p?.features && typeof p.features === 'object' ? p.features : null;
        return {
          id: String(p.id || `pack_${Date.now()}_${idx}`),
          label: String(p.label || 'Credit Pack').slice(0, 60),
          credits: Math.max(1, Number(p.credits || 1)),
          priceUsd: Math.max(0, Number(p.priceUsd || 0)),
          includesPremium: Boolean(p.includesPremium),
          isActive: p.isActive !== false,
          paymentLink: typeof p.paymentLink === 'string' ? p.paymentLink.trim().slice(0, 500) : '',
          features: pf
            ? sanitizeSubscriptionFeatures(
                pf,
                p.includesPremium ? DEFAULT_SUBSCRIPTION_FEATURES : EMPTY_SUBSCRIPTION_FEATURES
              )
            : p.includesPremium
              ? { ...DEFAULT_SUBSCRIPTION_FEATURES }
              : undefined
        };
      });
    }

    saveStore();
    return res.json({ settings: store.settings });
  });

  app.post('/api/admin/deposit-methods', (req, res) => {
    if (!requireAdmin(req, res)) return;
    const name = String(req.body?.name || '').trim();
    const accountName = String(req.body?.accountName || '').trim();
    const accountDetails = String(req.body?.accountDetails || '').trim();
    const instructions = String(req.body?.instructions || '').trim();
    const isActive = req.body?.isActive !== false;

    if (!name || !accountName || !accountDetails) {
      return res.status(400).json({ error: 'Method name, account name, and account details are required.' });
    }

    const newMethod: StoredDepositMethod = {
      id: `method_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      name: name.slice(0, 80),
      accountName: accountName.slice(0, 120),
      accountDetails: accountDetails.slice(0, 240),
      instructions: instructions.slice(0, 500),
      isActive,
      createdAt: new Date().toISOString()
    };

    store.depositMethods.unshift(newMethod);
    saveStore();
    return res.json({ depositMethods: store.depositMethods });
  });

  app.put('/api/admin/deposit-methods/:id', (req, res) => {
    if (!requireAdmin(req, res)) return;
    const method = store.depositMethods.find((m) => m.id === req.params.id);
    if (!method) {
      return res.status(404).json({ error: 'Deposit method not found.' });
    }

    const nextName = typeof req.body?.name === 'string' ? req.body.name.trim() : method.name;
    const nextAcctName =
      typeof req.body?.accountName === 'string' ? req.body.accountName.trim() : method.accountName;
    const nextAcctDetails =
      typeof req.body?.accountDetails === 'string'
        ? req.body.accountDetails.trim()
        : method.accountDetails;

    if (!nextName || !nextAcctName || !nextAcctDetails) {
      return res.status(400).json({ error: 'Method name, account name, and account details cannot be blank.' });
    }

    method.name = nextName.slice(0, 80);
    method.accountName = nextAcctName.slice(0, 120);
    method.accountDetails = nextAcctDetails.slice(0, 240);
    if (typeof req.body?.instructions === 'string') {
      method.instructions = req.body.instructions.trim().slice(0, 500);
    }
    if (typeof req.body?.isActive === 'boolean') {
      method.isActive = req.body.isActive;
    }
    saveStore();
    return res.json({ depositMethods: store.depositMethods });
  });

  app.delete('/api/admin/deposit-methods/:id', (req, res) => {
    if (!requireAdmin(req, res)) return;
    store.depositMethods = store.depositMethods.filter((m) => m.id !== req.params.id);
    saveStore();
    return res.json({ depositMethods: store.depositMethods });
  });

  app.post('/api/admin/deposits/:id/decision', (req, res) => {
    if (!requireAdmin(req, res)) return;
    const rawDecision = String(req.body?.decision || '').toLowerCase();
    const decision: 'approved' | 'rejected' =
      rawDecision === 'approved' ? 'approved' : 'rejected';
    const dep = store.depositRequests.find((d) => d.id === req.params.id);
    if (!dep) {
      return res.status(404).json({ error: 'Deposit request not found.' });
    }
    if (dep.status !== 'pending') {
      return res.status(409).json({
        error: `This payment has already been ${dep.status === 'approved' ? 'approved' : 'declined'}.`
      });
    }

    if (decision === 'approved') {
      const targetUser = store.users.find((u) => u.uid === dep.userId);
      if (targetUser) {
        normalizeUser(targetUser);
        if (dep.creditsRequested > 0) {
          targetUser.paidCredits = (targetUser.paidCredits || 0) + Math.max(0, dep.creditsRequested);
        }
        const grantsSubscription = Boolean(
          dep.includesPremium ||
            dep.packageId === 'vip-subscription' ||
            dep.paymentType === 'subscription' ||
            dep.paymentType === 'bundle'
        );
        if (grantsSubscription) {
          const days = Math.max(
            1,
            dep.subscriptionDurationDays || store.settings.subscriptionDurationDays || 30
          );
          const currentExp = targetUser.subscriptionExpiresAt
            ? new Date(targetUser.subscriptionExpiresAt).getTime()
            : 0;
          const baseMs = Math.max(Date.now(), Number.isFinite(currentExp) ? currentExp : 0);
          targetUser.isPremium = true;
          targetUser.isOnTrial = false;
          targetUser.subscriptionExpiresAt = new Date(baseMs + days * 86400000).toISOString();
        }

        const matchedPack = dep.packageId
          ? store.settings.packages.find((p) => p.id === dep.packageId)
          : undefined;
        const grantedFeatureMap = matchedPack?.features
          ? sanitizeSubscriptionFeatures(matchedPack.features, EMPTY_SUBSCRIPTION_FEATURES)
          : grantsSubscription
            ? sanitizeSubscriptionFeatures(
                store.settings.subscriptionFeatures,
                DEFAULT_SUBSCRIPTION_FEATURES
              )
            : null;

        if (grantedFeatureMap) {
          const prev = sanitizeSubscriptionFeatures(
            targetUser.planFeatures,
            EMPTY_SUBSCRIPTION_FEATURES
          );
          const merged: StoredSubscriptionFeatures = { ...prev };
          for (const key of SUBSCRIPTION_FEATURE_KEYS) {
            merged[key] = Boolean(prev[key] || grantedFeatureMap[key]);
          }
          targetUser.planFeatures = merged;
        }
        normalizeUser(targetUser);
      }
    }

    dep.status = decision;
    dep.updatedAt = new Date().toISOString();
    saveStore();
    return res.json({
      depositRequests: store.depositRequests,
      users: store.users.map(sanitizeUser)
    });
  });

  app.post('/api/admin/users/:userId/gift', (req, res) => {
    if (!requireAdmin(req, res)) return;
    const targetUser = store.users.find((u) => u.uid === req.params.userId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const amount = Math.round(Number(req.body?.amount ?? req.body?.credits ?? 0));
    if (!Number.isFinite(amount) || amount < 1 || amount > 1000000) {
      return res.status(400).json({ error: 'Enter a gift credit amount between 1 and 1,000,000.' });
    }
    const note = String(req.body?.note || '').trim().slice(0, 200);
    normalizeUser(targetUser);
    targetUser.paidCredits = (targetUser.paidCredits || 0) + amount;
    targetUser.lastGiftNote = note || `Admin gifted you +${amount} credits!`;
    normalizeUser(targetUser);
    saveStore();
    return res.json({
      user: sanitizeUser(targetUser),
      users: store.users.map(sanitizeUser)
    });
  });

  app.patch('/api/admin/users/:userId', (req, res) => {
    if (!requireAdmin(req, res)) return;
    const targetUser = store.users.find((u) => u.uid === req.params.userId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found.' });
    }

    normalizeUser(targetUser);

    if (typeof req.body?.credits === 'number' && Number.isFinite(req.body.credits)) {
      const desiredTotal = Math.max(0, Math.round(req.body.credits));
      targetUser.freeCreditsBalance = Math.min(targetUser.freeCreditsBalance, desiredTotal);
      targetUser.paidCredits = Math.max(0, desiredTotal - targetUser.freeCreditsBalance);
    }
    if (typeof req.body?.addCredits === 'number' && Number.isFinite(req.body.addCredits)) {
      const delta = Math.round(req.body.addCredits);
      if (delta >= 0) {
        targetUser.paidCredits += delta;
      } else {
        let rem = Math.abs(delta);
        const takePaid = Math.min(targetUser.paidCredits, rem);
        targetUser.paidCredits -= takePaid;
        rem -= takePaid;
        if (rem > 0) {
          targetUser.freeCreditsBalance = Math.max(0, targetUser.freeCreditsBalance - rem);
        }
      }
    }
    if (typeof req.body?.isPremium === 'boolean') {
      targetUser.isPremium = req.body.isPremium;
      targetUser.isOnTrial = false;
      if (req.body.isPremium) {
        const days = Math.max(1, Number(req.body?.durationDays || store.settings.subscriptionDurationDays || 30));
        const currentExp = targetUser.subscriptionExpiresAt
          ? new Date(targetUser.subscriptionExpiresAt).getTime()
          : 0;
        const baseMs = Math.max(Date.now(), Number.isFinite(currentExp) ? currentExp : 0);
        targetUser.subscriptionExpiresAt = new Date(baseMs + days * 86400000).toISOString();
      } else {
        targetUser.subscriptionExpiresAt = null;
      }
    }
    if (typeof req.body?.isBlocked === 'boolean') {
      if (targetUser.role === 'admin' && req.body.isBlocked) {
        return res.status(400).json({ error: 'Cannot block admin account.' });
      }
      targetUser.isBlocked = req.body.isBlocked;
      if (targetUser.isBlocked) {
        revokeUserSessions(targetUser.uid);
      }
    }
    if (typeof req.body?.isDisabled === 'boolean') {
      if (targetUser.role === 'admin' && req.body.isDisabled) {
        return res.status(400).json({ error: 'Cannot disable admin account.' });
      }
      targetUser.isDisabled = req.body.isDisabled;
      if (targetUser.isDisabled) {
        revokeUserSessions(targetUser.uid);
      }
    }
    if (req.body?.planFeatures && typeof req.body.planFeatures === 'object') {
      targetUser.planFeatures = sanitizeSubscriptionFeatures(
        req.body.planFeatures,
        EMPTY_SUBSCRIPTION_FEATURES
      );
    }

    normalizeUser(targetUser);
    saveStore();
    return res.json({
      user: sanitizeUser(targetUser),
      users: store.users.map(sanitizeUser)
    });
  });

  app.delete('/api/admin/users/:userId', (req, res) => {
    if (!requireAdmin(req, res)) return;
    const targetUser = store.users.find((u) => u.uid === req.params.userId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found.' });
    }
    if (targetUser.role === 'admin') {
      return res.status(400).json({ error: 'Cannot delete the admin account.' });
    }

    revokeUserSessions(targetUser.uid);
    store.users = store.users.filter((u) => u.uid !== targetUser.uid);
    store.depositRequests = store.depositRequests.filter((d) => d.userId !== targetUser.uid);
    store.chats = store.chats.filter((c) => c.ownerUid !== targetUser.uid);
    if (store.workspaces && store.workspaces[targetUser.uid]) {
      delete store.workspaces[targetUser.uid];
    }
    saveStore();

    return res.json({
      ok: true,
      users: store.users.map(sanitizeUser),
      depositRequests: store.depositRequests,
      chats: store.chats
    });
  });

  // --- Live Stream Invite Code & Video Broadcast Routes ---
  function cleanStreamText(input: string): string {
    return input
      .replace(/([.!?])[ \t]*(?:---+|_{2,}|--|—|–)[ \t]*/g, '$1 ')
      .replace(/[ \t]*(?:---+|_{2,}|--|—|–)[ \t]*/g, ', ')
      .replace(/,[ \t]*,+/g, ',')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function generateInviteCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
      if (!store.liveStreams?.[code]) return code;
    }
    return `LV${Date.now().toString(36).toUpperCase().slice(-4)}`;
  }

  app.post('/api/livestreams', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!checkUserStatus(user, res)) return;

    if (!store.liveStreams) store.liveStreams = {};
    const inviteCode = generateInviteCode();
    const nowIso = new Date().toISOString();
    const appTypeRaw = String(req.body?.appType || 'whatsapp');
    const appType: 'messenger' | 'whatsapp' | 'telegram' | 'imessage' | 'tiktok' | 'whatsapp_android' | 'tiktok_android' | 'telegram_android' =
      appTypeRaw === 'messenger' ||
      appTypeRaw === 'telegram' ||
      appTypeRaw === 'imessage' ||
      appTypeRaw === 'tiktok' ||
      appTypeRaw === 'whatsapp_android' ||
      appTypeRaw === 'tiktok_android' ||
      appTypeRaw === 'telegram_android'
        ? appTypeRaw
        : 'whatsapp';
    const title = String(req.body?.title || 'Live Community Broadcast').trim().slice(0, 100);
    const topic = String(req.body?.topic || 'Live interactive chat').trim().slice(0, 180);
    const hostName = String(req.body?.hostName || user.displayName || 'Host').trim().slice(0, 80);
    const hostAvatar = typeof req.body?.hostAvatar === 'string' ? req.body.hostAvatar : user.photoUrl || '';
    const videoUrl =
      typeof req.body?.videoUrl === 'string' && req.body.videoUrl.trim()
        ? req.body.videoUrl.trim().slice(0, 18000000)
        : store.settings.defaultLiveStreamVideoUrl || '';
    const imageUrl =
      typeof req.body?.imageUrl === 'string' && req.body.imageUrl.trim()
        ? req.body.imageUrl.trim().slice(0, 12000000)
        : '';
    const mediaType: 'camera' | 'video' | 'image' =
      req.body?.mediaType === 'image' && imageUrl
        ? 'image'
        : req.body?.mediaType === 'video' || videoUrl
          ? 'video'
          : 'camera';

    const starterComments: StoredLiveStreamComment[] = Array.isArray(req.body?.comments)
      ? req.body.comments.slice(0, 12).map((c: any, idx: number) => ({
          id: String(c.id || `c_${Date.now()}_${idx}`),
          author: String(c.author || 'Viewer').slice(0, 60),
          text: cleanStreamText(String(c.text || '')).slice(0, 260),
          avatar: typeof c.avatar === 'string' ? c.avatar : undefined,
          isHost: Boolean(c.isHost),
          timestamp: Number(c.timestamp || Date.now())
        }))
      : [];

    const room: StoredLiveStream = {
      inviteCode,
      hostUid: user.uid,
      appType,
      title,
      topic,
      hostName,
      hostAvatar,
      videoUrl,
      imageUrl,
      mediaType,
      viewerCount: Math.max(1, Number(req.body?.viewerCount || 24)),
      comments: starterComments,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    // Keep last 40 active rooms
    const keys = Object.keys(store.liveStreams);
    if (keys.length >= 40) {
      keys
        .sort((a, b) =>
          (store.liveStreams![a].updatedAt || '').localeCompare(store.liveStreams![b].updatedAt || '')
        )
        .slice(0, keys.length - 39)
        .forEach((k) => {
          delete store.liveStreams![k];
        });
    }

    store.liveStreams[inviteCode] = room;
    saveStore();
    return res.json({ room });
  });

  app.get('/api/livestreams', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!checkUserStatus(user, res)) return;
    const rooms = Object.values(store.liveStreams || {})
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 12)
      .map((r) => ({
        inviteCode: r.inviteCode,
        title: r.title,
        topic: r.topic,
        hostName: r.hostName,
        appType: r.appType,
        viewerCount: r.viewerCount,
        hasVideo: Boolean(r.videoUrl)
      }));
    return res.json({ rooms });
  });

  app.get('/api/livestreams/:code', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!checkUserStatus(user, res)) return;

    const code = String(req.params.code || '').trim().toUpperCase();
    const room = store.liveStreams?.[code];
    if (!room) {
      return res.status(404).json({ error: 'Live stream invite code not found or has ended.' });
    }
    if (req.query.join === '1') {
      room.viewerCount = (room.viewerCount || 1) + 1;
      room.updatedAt = new Date().toISOString();
      saveStore();
    }
    return res.json({ room });
  });

  app.patch('/api/livestreams/:code', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!checkUserStatus(user, res)) return;

    const code = String(req.params.code || '').trim().toUpperCase();
    const room = store.liveStreams?.[code];
    if (!room) {
      return res.status(404).json({ error: 'Live stream not found.' });
    }
    if (typeof req.body?.videoUrl === 'string') {
      room.videoUrl = req.body.videoUrl.slice(0, 18000000);
    }
    if (typeof req.body?.imageUrl === 'string') {
      room.imageUrl = req.body.imageUrl.slice(0, 12000000);
    }
    if (req.body?.mediaType === 'camera' || req.body?.mediaType === 'video' || req.body?.mediaType === 'image') {
      room.mediaType = req.body.mediaType;
    }
    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      room.title = req.body.title.trim().slice(0, 100);
    }
    if (typeof req.body?.topic === 'string' && req.body.topic.trim()) {
      room.topic = req.body.topic.trim().slice(0, 180);
    }
    room.updatedAt = new Date().toISOString();
    saveStore();
    return res.json({ room });
  });

  app.post('/api/livestreams/:code/comments', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!checkUserStatus(user, res)) return;

    const code = String(req.params.code || '').trim().toUpperCase();
    const room = store.liveStreams?.[code];
    if (!room) {
      return res.status(404).json({ error: 'Live stream not found.' });
    }
    const text = cleanStreamText(String(req.body?.text || '')).slice(0, 260);
    if (!text) {
      return res.status(400).json({ error: 'Comment text cannot be empty.' });
    }
    const comment: StoredLiveStreamComment = {
      id: `lvc_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      author: String(req.body?.author || user.displayName || 'Viewer').trim().slice(0, 60),
      text,
      avatar: typeof req.body?.avatar === 'string' ? req.body.avatar : '',
      isHost: Boolean(req.body?.isHost),
      timestamp: Date.now()
    };
    room.comments = [...room.comments, comment].slice(-80);
    room.updatedAt = new Date().toISOString();
    saveStore();
    return res.json({ comment, room });
  });

  app.post('/api/livestreams/:code/random-comment', async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!checkUserStatus(user, res)) return;

    const code = String(req.params.code || '').trim().toUpperCase();
    const room = store.liveStreams?.[code];
    const topic = String(req.body?.topic || room?.topic || 'Live community session').trim();
    const viewerName = String(req.body?.viewerName || 'Viewer').trim().slice(0, 60);
    const recentComments = Array.isArray(req.body?.recentComments)
      ? req.body.recentComments.slice(-6)
      : (room?.comments || []).slice(-6);

    let generated = '';
    if (geminiClient) {
      try {
        const recentContext = recentComments
          .map((c: any) => `${c.author}: ${c.text}`)
          .join('\n');
        const response = await geminiClient.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [
            `Live stream topic: "${topic}"`,
            recentContext ? `Recent live chat:\n${recentContext}` : '',
            `Write ONE short natural live stream viewer comment from "${viewerName}" directly reacting to "${topic}" or the recent chat. Keep it casual (5 to 18 words), sound like a real viewer, and never use hyphens/dashes like --- or ____.`
          ]
            .filter(Boolean)
            .join('\n\n'),
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
          }
        });
        generated = cleanStreamText(response.text || '');
      } catch {
        generated = '';
      }
    }

    if (!generated) {
      const isTrading = /\b(trad|forex|crypto|stock|chart|market|candle)\b/i.test(topic);
      const pool = isTrading
        ? [
            `Watching that key level closely right now, really helpful breakdown!`,
            `Do you wait for the 15m candle close before entering on that zone?`,
            `Risk management reminder hit right on time today 🙌`,
            `${viewerName.split(' ')[0]} tuning in live, loving the clean chart markup!`
          ]
        : [
            `Just hopped on! What we covering on ${topic} next?`,
            `Super clear stream right now, loving the vibe 🙌`,
            `${viewerName.split(' ')[0]} checking in, that last point was spot on!`,
            `Video looks crisp and the discussion is genuinely helpful 🔥`
          ];
      generated = pool[Math.floor(Math.random() * pool.length)];
    }

    if (room) {
      const comment: StoredLiveStreamComment = {
        id: `lvc_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        author: viewerName,
        text: generated,
        avatar: typeof req.body?.avatar === 'string' ? req.body.avatar : '',
        isHost: false,
        timestamp: Date.now()
      };
      room.comments = [...room.comments, comment].slice(-80);
      room.updatedAt = new Date().toISOString();
      saveStore();
      return res.json({ comment, room });
    }
    return res.json({ text: generated });
  });

  // --- Shared Joinable Group Chat Routes ---
  function generateGroupInviteCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 25; attempt++) {
      let code = 'G';
      for (let i = 0; i < 5; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
      if (!store.groups?.[code]) return code;
    }
    return `G${Date.now().toString(36).toUpperCase().slice(-5)}`;
  }

  app.post('/api/groups', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!checkUserStatus(user, res)) return;

    if (!store.groups) store.groups = {};
    const requestedCode = String(req.body?.inviteCode || '').trim().toUpperCase();
    const existing = requestedCode ? store.groups[requestedCode] : undefined;
    const inviteCode = existing ? existing.inviteCode : requestedCode || generateGroupInviteCode();
    const nowIso = new Date().toISOString();
    const appTypeRaw = String(req.body?.appType || 'messenger');
    const appType: 'messenger' | 'whatsapp' | 'telegram' | 'imessage' | 'tiktok' | 'whatsapp_android' | 'tiktok_android' | 'telegram_android' =
      appTypeRaw === 'whatsapp' ||
      appTypeRaw === 'telegram' ||
      appTypeRaw === 'imessage' ||
      appTypeRaw === 'tiktok' ||
      appTypeRaw === 'whatsapp_android' ||
      appTypeRaw === 'tiktok_android' ||
      appTypeRaw === 'telegram_android'
        ? appTypeRaw
        : 'messenger';
    const name = String(req.body?.name || existing?.name || 'Community Group').trim().slice(0, 80);
    const topic = String(req.body?.topic || existing?.topic || 'Open conversation').trim().slice(0, 180);
    const avatar =
      typeof req.body?.avatar === 'string' && req.body.avatar.trim()
        ? req.body.avatar.trim().slice(0, 1000000)
        : existing?.avatar || '';
    const voiceNotesEnabled =
      typeof req.body?.voiceNotesEnabled === 'boolean'
        ? req.body.voiceNotesEnabled
        : existing?.voiceNotesEnabled ?? true;

    const incomingMembers = Array.isArray(req.body?.members)
      ? req.body.members.map((m: any, idx: number) => ({
          id: String(m?.id || `gm_${idx}`),
          name: String(m?.name || 'Member').slice(0, 60),
          handle: String(m?.handle || `@member${idx}`).slice(0, 60),
          avatar: String(m?.avatar || ''),
          isOnline: Boolean(m?.isOnline ?? true),
          lastSeen: m?.lastSeen ? String(m.lastSeen).slice(0, 40) : 'Active now'
        }))
      : existing?.members || [];

    const incomingMessages: StoredSharedGroupMessage[] = Array.isArray(req.body?.messages)
      ? req.body.messages.slice(-100).map((msg: any, idx: number) => ({
          id: msg?.id ?? `gm_${Date.now()}_${idx}`,
          senderUid: msg?.senderUid ? String(msg.senderUid) : undefined,
          sender: String(msg?.sender || 'other'),
          senderName: msg?.senderName ? String(msg.senderName).slice(0, 60) : undefined,
          senderAvatar: typeof msg?.senderAvatar === 'string' ? msg.senderAvatar : undefined,
          text: String(msg?.text || '').slice(0, 4000),
          time: String(msg?.time || 'Now').slice(0, 25),
          timestamp: Number(msg?.timestamp || Date.now()),
          attachment: msg?.attachment,
          replyTo: msg?.replyTo,
          dateDivider: msg?.dateDivider ? String(msg.dateDivider).slice(0, 40) : undefined
        }))
      : existing?.messages || [];

    const participantUids = Array.from(new Set([...(existing?.participantUids || []), user.uid]));

    const group: StoredSharedGroup = {
      inviteCode,
      appType,
      name,
      topic,
      avatar,
      hostUid: existing?.hostUid || user.uid,
      hostName: existing?.hostName || user.displayName || 'Host',
      voiceNotesEnabled,
      members: incomingMembers,
      participantUids,
      messages: incomingMessages,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso
    };

    const keys = Object.keys(store.groups);
    if (keys.length >= 60 && !existing) {
      keys
        .sort((a, b) => (store.groups![a].updatedAt || '').localeCompare(store.groups![b].updatedAt || ''))
        .slice(0, keys.length - 59)
        .forEach((k) => {
          delete store.groups![k];
        });
    }

    store.groups[inviteCode] = group;
    saveStore();
    return res.json({ group });
  });

  app.get('/api/groups', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!checkUserStatus(user, res)) return;

    const groups = Object.values(store.groups || {})
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 20)
      .map((g) => ({
        inviteCode: g.inviteCode,
        appType: g.appType,
        name: g.name,
        topic: g.topic,
        avatar: g.avatar,
        hostName: g.hostName,
        memberCount: Math.max(g.members.length, g.participantUids.length),
        updatedAt: g.updatedAt
      }));
    return res.json({ groups });
  });

  app.post('/api/groups/join', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!checkUserStatus(user, res)) return;

    const code = String(req.body?.inviteCode || '').trim().toUpperCase();
    const group = store.groups?.[code];
    if (!group) {
      return res.status(404).json({ error: 'Group invite code not found.' });
    }

    if (!group.participantUids.includes(user.uid)) {
      group.participantUids.push(user.uid);
    }
    const memberId = `user-${user.uid}`;
    if (!group.members.some((m) => m.id === memberId)) {
      group.members.push({
        id: memberId,
        name: user.displayName || user.email.split('@')[0],
        handle: `@${(user.displayName || 'member').toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
        avatar: user.photoUrl || '',
        isOnline: true,
        lastSeen: 'Active now'
      });
      group.messages = [
        ...group.messages,
        {
          id: `sys_join_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
          senderUid: user.uid,
          sender: 'system',
          senderName: user.displayName,
          text: `${user.displayName || 'A member'} joined the group`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          timestamp: Date.now()
        }
      ].slice(-120);
    }
    group.updatedAt = new Date().toISOString();
    saveStore();
    return res.json({ group });
  });

  app.get('/api/groups/:code', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!checkUserStatus(user, res)) return;

    const code = String(req.params.code || '').trim().toUpperCase();
    const group = store.groups?.[code];
    if (!group) {
      return res.status(404).json({ error: 'Group invite code not found.' });
    }
    return res.json({ group });
  });

  app.post('/api/groups/:code/messages', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!checkUserStatus(user, res)) return;

    const code = String(req.params.code || '').trim().toUpperCase();
    const group = store.groups?.[code];
    if (!group) {
      return res.status(404).json({ error: 'Group invite code not found.' });
    }
    if (!group.participantUids.includes(user.uid)) {
      group.participantUids.push(user.uid);
    }

    const msgId = req.body?.id ?? `gm_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
    const alreadyExists = group.messages.some((m) => String(m.id) === String(msgId));
    if (!alreadyExists) {
      const entry: StoredSharedGroupMessage = {
        id: msgId,
        senderUid: req.body?.senderUid || (req.body?.sender === 'me' ? user.uid : undefined),
        sender: req.body?.sender === 'system' ? 'system' : 'other',
        senderName: String(req.body?.senderName || user.displayName || 'Member').slice(0, 60),
        senderAvatar:
          typeof req.body?.senderAvatar === 'string' ? req.body.senderAvatar : user.photoUrl || '',
        text: String(req.body?.text || '').slice(0, 4000),
        time: String(req.body?.time || 'Now').slice(0, 25),
        timestamp: Number(req.body?.timestamp || Date.now()),
        attachment: req.body?.attachment,
        replyTo: req.body?.replyTo,
        dateDivider: req.body?.dateDivider ? String(req.body.dateDivider).slice(0, 40) : undefined
      };
      group.messages = [...group.messages, entry].slice(-120);
      group.updatedAt = new Date().toISOString();
      saveStore();
    }
    return res.json({ group });
  });

  // --- Internet Image Search Route (using Google Search Grounding + URL Validation) ---
  async function verifyImageUrl(url: string): Promise<boolean> {
    if (!/^https:\/\/[^\s"'<>]+$/i.test(url)) return false;
    try {
      const resp = await fetch(url, {
        method: 'HEAD',
        redirect: 'follow',
        signal: AbortSignal.timeout(2600),
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      if (resp.ok) {
        const ctype = (resp.headers.get('content-type') || '').toLowerCase();
        if (ctype.startsWith('image/')) return true;
      }
      // Some CDNs block HEAD; try lightweight Range GET
      const getResp = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(2600),
        headers: { Range: 'bytes=0-1024', 'User-Agent': 'Mozilla/5.0' }
      });
      if (getResp.ok) {
        const ctype = (getResp.headers.get('content-type') || '').toLowerCase();
        return ctype.startsWith('image/');
      }
    } catch {
      return false;
    }
    return false;
  }

  async function searchWebImages(
    query: string,
    limit = 6
  ): Promise<Array<{ url: string; title: string; source: string }>> {
    const cleanQuery = query.trim().slice(0, 160);
    if (!cleanQuery) return [];
    const results: Array<{ url: string; title: string; source: string }> = [];
    const seen = new Set<string>();

    const tryPush = (rawUrl: string, title: string, source: string) => {
      const u = rawUrl.trim().replace(/[),.;]+$/, '');
      if (!u.startsWith('https://') || seen.has(u)) return;
      seen.add(u);
      results.push({ url: u, title: title || cleanQuery, source: source || 'Web' });
    };

    if (geminiClient) {
      try {
        const resp = await geminiClient.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [
            `Search the web for direct public image URLs (https:// ending in .jpg, .jpeg, .png, .webp or direct Wikimedia Commons / Unsplash / Pexels image URLs) matching: "${cleanQuery}".`,
            `Return ONLY a JSON array of up to 8 objects like [{"url":"https://...","title":"...","source":"..."}]. Only include direct image asset URLs that load an image file directly (never HTML web pages).`
          ].join('\n'),
          config: {
            tools: [{ googleSearch: {} }],
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
          }
        });

        const text = (resp.text || '').trim();
        const arrMatch = text.match(/\[[\s\S]*\]/);
        if (arrMatch) {
          try {
            const parsed = JSON.parse(arrMatch[0]);
            if (Array.isArray(parsed)) {
              for (const item of parsed) {
                if (typeof item?.url === 'string') {
                  tryPush(item.url, String(item.title || cleanQuery), String(item.source || 'Web'));
                }
              }
            }
          } catch {
            // fallback regex below
          }
        }
        const urlRegex = /https:\/\/[^\s"'<>]+?\.(?:jpe?g|png|webp)(?:\?[^\s"'<>]*)?/gi;
        const matches = text.match(urlRegex) || [];
        for (const m of matches) {
          tryPush(m, cleanQuery, 'Web Search');
        }
      } catch (err) {
        console.warn('Gemini web image search error:', err instanceof Error ? err.message : err);
      }
    }

    // Also query Wikimedia Commons API cleanly as a reliable public image search backup
    if (results.length < limit) {
      try {
        const wikiResp = await fetch(
          `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(cleanQuery)}&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|mime&iiurlwidth=800&format=json`,
          { signal: AbortSignal.timeout(3000) }
        );
        if (wikiResp.ok) {
          const wikiData: any = await wikiResp.json();
          const pages = wikiData?.query?.pages ? Object.values(wikiData.query.pages) : [];
          for (const page of pages as any[]) {
            const info = page?.imageinfo?.[0];
            const url = info?.thumburl || info?.url;
            const mime = String(info?.mime || '');
            if (typeof url === 'string' && mime.startsWith('image/')) {
              tryPush(url, String(page?.title || cleanQuery).replace(/^File:/, ''), 'Wikimedia Commons');
            }
          }
        }
      } catch {
        // ignore network backup timeout
      }
    }

    // Verify candidates actually serve image content so broken URLs aren't shown
    const verified: Array<{ url: string; title: string; source: string }> = [];
    const checks = await Promise.all(
      results.slice(0, 12).map(async (item) => ({
        item,
        ok: item.source === 'Wikimedia Commons' ? true : await verifyImageUrl(item.url)
      }))
    );
    for (const c of checks) {
      if (c.ok) verified.push(c.item);
      if (verified.length >= limit) break;
    }
    return verified;
  }

  app.post('/api/search-images', async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!checkUserStatus(user, res)) return;

    const query = String(req.body?.query || '').trim();
    if (!query) {
      return res.status(400).json({ error: 'Enter a search query for images.' });
    }
    const images = await searchWebImages(query, 6);
    return res.json({ images });
  });

  // --- Prompt + Image Reference + Reference Message Multimodal Chat History Generator ---
  app.post('/api/generate-chat-history', async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!checkUserStatus(user, res)) return;

    const prompt = String(req.body?.prompt || '').trim().slice(0, 1800);
    const referenceMessage = String(req.body?.referenceMessage || '').trim().slice(0, 2500);
    const images = Array.isArray(req.body?.images) ? req.body.images.slice(0, 6) : [];
    const includeReferenceImages = Boolean(req.body?.includeReferenceImages);
    const searchImages = Boolean(req.body?.searchImages);
    const appType = String(req.body?.appType || 'whatsapp');
    const rawContactName = String(req.body?.contactName || '').trim().slice(0, 60);
    const isGroup = Boolean(req.body?.isGroup);
    const members = Array.isArray(req.body?.members)
      ? req.body.members.map((m: any) => String(m || '').trim()).filter(Boolean).slice(0, 30)
      : [];
    const existingMessages = Array.isArray(req.body?.existingMessages)
      ? req.body.existingMessages
          .slice(-10)
          .map((m: any) => ({
            sender: String(m?.sender || 'other'),
            senderName: m?.senderName ? String(m.senderName).trim() : '',
            text: String(m?.text || '').trim().slice(0, 300)
          }))
          .filter((m: any) => m.text.length > 0)
      : [];
    const existingContactNames = Array.isArray(req.body?.existingContactNames)
      ? req.body.existingContactNames.map((n: any) => String(n || '').trim()).filter(Boolean).slice(0, 20)
      : [];
    const clientTimeMinutes = Number.isFinite(Number(req.body?.clientTimeMinutes))
      ? Number(req.body.clientTimeMinutes)
      : new Date().getHours() * 60 + new Date().getMinutes();
    const requestNonce = String(req.body?.requestNonce || `${Date.now()}`).slice(0, 32);
    const count = Math.max(4, Math.min(18, Number(req.body?.count || 8)));

    const formatTimeMinutes = (mins: number): string => {
      const norm = ((Math.round(mins) % 1440) + 1440) % 1440;
      const h24 = Math.floor(norm / 60);
      const m = norm % 60;
      const ampm = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 || 12;
      return `${h12}:${m < 10 ? `0${m}` : m} ${ampm}`;
    };

    const startTimeLabel = formatTimeMinutes(clientTimeMinutes - count * 4 - Math.floor(Math.random() * 45));
    const endTimeLabel = formatTimeMinutes(clientTimeMinutes);

    if (!prompt && !referenceMessage && images.length === 0) {
      return res.status(400).json({ error: 'Provide a prompt, reference message, or reference image.' });
    }

    if (geminiClient) {
      try {
        const parts: any[] = [];
        images.forEach((dataUrl: unknown) => {
          if (typeof dataUrl !== 'string') return;
          const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
          if (match) {
            parts.push({
              inlineData: {
                mimeType: match[1],
                data: match[2]
              }
            });
          }
        });

        const existingTranscript =
          existingMessages.length > 0
            ? existingMessages
                .map(
                  (m: any) =>
                    `${m.sender === 'me' ? 'Me' : m.senderName || rawContactName || 'Contact'}: ${m.text}`
                )
                .join('\n')
            : '';

        parts.push({
          text: [
            `Generate a natural, realistic ${appType} ${isGroup ? 'group' : '1-on-1'} chat conversation of EXACTLY ${count} distinct, non-repeating messages (generation id: ${requestNonce}).`,
            rawContactName
              ? `Chat / participant name: "${rawContactName}".`
              : `No name was specified by the user — invent a fresh, realistic ${isGroup ? 'group name' : 'person or verified business/brand name'} as "suggestedName" matching the reference image, reference message, or prompt.${existingContactNames.length > 0 ? ` Avoid reusing these existing chat names: ${existingContactNames.join(', ')}.` : ''}`,
            isGroup && members.length > 0 ? `Group members: ${members.join(', ')}.` : '',
            existingTranscript
              ? `EXISTING CHAT MESSAGES (you are continuing this conversation):\n${existingTranscript}\nCRITICAL: Continue naturally from the last message above. Do NOT restart the conversation, do NOT say hello again, and do NOT repeat any existing messages.`
              : '',
            prompt ? `User scenario prompt: "${prompt}"` : '',
            referenceMessage
              ? `REFERENCE MESSAGE / CONVERSATION TO MATCH CLOSELY:\n"""\n${referenceMessage}\n"""\nStudy this reference message carefully: mirror its exact voice, tone, structure (including multi-paragraph formatting, greeting style, "• " bullet points, call-to-action phrasing, and realistic message length) so the generated chat feels genuinely similar to it without duplicating turns verbatim.`
              : '',
            images.length > 0
              ? `REFERENCE IMAGE(S) ATTACHED (${images.length}): Examine every detail in the attached image(s) closely (brand/contact style, tone, paragraph/bullet layout, wording, visual context). Replicate a closely matching, realistic ${appType} conversation inspired by what you see.`
              : '',
            includeReferenceImages && images.length > 0
              ? `The user wants the uploaded reference image(s)/screenshot(s) attached inside the chat itself where appropriate. Set "useAttachedImageIndex" (0 to ${images.length - 1}) on 1 or 2 appropriate turns where sharing that exact image/screenshot makes sense.`
              : '',
            searchImages
              ? `When a message naturally shares a photo/image from the internet (matching the prompt or visual topic), set "imageSearchQuery" to a crisp 2-5 word web image search query on 1 to 2 turns.`
              : '',
            `Rules:`,
            `- Sound 100% like real people or authentic brand/service notifications texting naturally (zero robotic AI filler).`,
            `- EVERY single message in the ${count} turns MUST advance the conversation with completely fresh wording — NEVER repeat the same line, greeting, or idea twice.`,
            `- Advance timestamps realistically from around "${startTimeLabel}" up to "${endTimeLabel}" (increasing by 1 to 6 minutes across messages — NEVER put the same timestamp on all messages).`,
            `- Use "\\n\\n" between paragraphs or "• " bullets inside longer informative messages when matching long/structured references.`,
            `- NEVER use triple hyphens (---), double hyphens (--), underscores (____), or em-dashes.`,
            `- Set "sender" to either "me" or "other". For groups when sender is "other", set "senderName".`,
            `- Only set "dateDivider" (e.g. "Today" or "Yesterday") when a date divider naturally fits${existingTranscript ? ' (omit dateDivider since continuing an existing chat)' : ''}.`
          ]
            .filter(Boolean)
            .join('\n')
        });

        const response = await geminiClient.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            seed: Math.floor(Math.random() * 2147483647),
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                suggestedName: {
                  type: Type.STRING,
                  description: 'Natural contact or group name if user left name blank'
                },
                suggestedTopic: {
                  type: Type.STRING,
                  description: 'Short natural topic summary for this chat'
                },
                turns: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      sender: { type: Type.STRING, description: '"me" or "other"' },
                      senderName: { type: Type.STRING, description: 'Optional group member name' },
                      text: { type: Type.STRING, description: 'Human-sounding message text (supports \\n\\n paragraphs)' },
                      time: { type: Type.STRING, description: 'Advancing display timestamp like 2:14 PM' },
                      dateDivider: { type: Type.STRING, description: 'Optional date label like Today' },
                      useAttachedImageIndex: {
                        type: Type.INTEGER,
                        description: 'Optional 0-based index of uploaded image to attach directly'
                      },
                      imageSearchQuery: {
                        type: Type.STRING,
                        description: 'Optional 2-5 word internet image search query for this message'
                      }
                    }
                  }
                }
              }
            }
          }
        });

        const parsed = JSON.parse((response.text || '{}').trim());
        const rawTurns = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.turns) ? parsed.turns : [];
        if (rawTurns.length > 0) {
          const validDataUrls = images.filter((u: unknown): u is string => typeof u === 'string' && u.length > 0);
          let attachedAnyRef = false;
          const seenTurnTexts = new Set<string>(
            existingMessages.map((m: any) => cleanStreamText(m.text).toLowerCase()).filter((t: string) => t.length > 6)
          );

          const cleanedTurns: any[] = [];
          let cursorMins = clientTimeMinutes - rawTurns.length * 4;
          let lastRawTime = '';

          for (let idx = 0; idx < rawTurns.length; idx++) {
            const t = rawTurns[idx];
            const cleanText = cleanStreamText(String(t?.text || ''));
            const normKey = cleanText.toLowerCase();
            if (normKey && seenTurnTexts.has(normKey) && !t?.dateDivider) {
              continue;
            }
            if (normKey) seenTurnTexts.add(normKey);

            let timeVal = String(t?.time || '').trim().slice(0, 20);
            if (!timeVal || timeVal === lastRawTime) {
              cursorMins += idx === 0 ? 0 : 2 + (idx % 4);
              timeVal = formatTimeMinutes(cursorMins);
            } else {
              lastRawTime = timeVal;
              cursorMins += 2;
            }

            const turn: any = {
              sender: t?.sender === 'me' ? 'me' : 'other',
              senderName: t?.senderName ? String(t.senderName).slice(0, 60) : undefined,
              text: cleanText,
              time: timeVal,
              dateDivider: t?.dateDivider ? String(t.dateDivider).slice(0, 40) : undefined
            };
            if (
              includeReferenceImages &&
              typeof t?.useAttachedImageIndex === 'number' &&
              validDataUrls[t.useAttachedImageIndex]
            ) {
              turn.attachmentUrl = validDataUrls[t.useAttachedImageIndex];
              attachedAnyRef = true;
            }
            if (!turn.attachmentUrl && searchImages && typeof t?.imageSearchQuery === 'string' && t.imageSearchQuery.trim()) {
              const found = await searchWebImages(t.imageSearchQuery.trim(), 2);
              if (found[0]?.url) {
                turn.attachmentUrl = found[0].url;
              }
            }
            if (turn.text.length > 0 || turn.attachmentUrl) {
              cleanedTurns.push(turn);
            }
          }

          if (includeReferenceImages && validDataUrls.length > 0 && !attachedAnyRef && cleanedTurns.length > 0) {
            cleanedTurns[0].attachmentUrl = validDataUrls[0];
          }

          if (cleanedTurns.length > 0) {
            return res.json({
              turns: cleanedTurns,
              suggestedName:
                rawContactName ||
                (typeof parsed?.suggestedName === 'string'
                  ? cleanStreamText(parsed.suggestedName).slice(0, 60)
                  : undefined),
              suggestedTopic:
                typeof parsed?.suggestedTopic === 'string'
                  ? cleanStreamText(parsed.suggestedTopic).slice(0, 120)
                  : undefined
            });
          }
        }
      } catch (err) {
        console.error('generate-chat-history error:', err);
      }
    }

    return res.json({ turns: null, fallback: true });
  });

  // --- Mount Vite or Static Production Build ---
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (
            base === 'index.html' ||
            base === 'sw.js' ||
            base === 'registerSW.js' ||
            base === 'manifest.webmanifest' ||
            base.startsWith('workbox-')
          ) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          }
        }
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
