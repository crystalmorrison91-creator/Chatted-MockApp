import {
  AppType,
  AuthUser,
  PerAppProfilesMap,
  PlatformSettings,
  SubscriptionFeatureKey,
  SubscriptionFeaturesConfig,
  User
} from '../types';

const FIRST_NAMES = [
  'Kofi', 'Sienna', 'Mateo', 'Nadia', 'Darius', 'Hannah', 'Yusuf', 'Chloe',
  'Zane', 'Priya', 'Devon', 'Mina', 'Lucas', 'Tessa', 'Tariq', 'Amara',
  'Jaden', 'Freya', 'Rami', 'Camila', 'Liam', 'Zuri', 'Owen', 'Keiko',
  'Noah', 'Amina', 'Caleb', 'Sora', 'Malik', 'Elena', 'Rafael', 'Leila'
];

const LAST_NAMES = [
  'Mensah', 'Vance', 'Ortega', 'Petrova', 'Cole', 'Sterling', 'Alvarez', 'Park',
  'Benson', 'Kapoor', 'Brooks', 'Tanaka', 'Hayes', 'Morales', 'Farah', 'Okafor',
  'Mercer', 'Lindqvist', 'Nasser', 'Rojas', 'Bennett', 'Kenyatta', 'Grant', 'Sato',
  'Diaz', 'Bello', 'Foster', 'Kim', 'Griffin', 'Silva', 'Navarro', 'Khoury'
];

const LOCATIONS = [
  'London, UK', 'Toronto, Canada', 'Nairobi, Kenya', 'Austin, TX',
  'Berlin, Germany', 'Singapore', 'Dubai, UAE', 'Lagos, Nigeria',
  'Madrid, Spain', 'Seoul, South Korea', 'Accra, Ghana', 'Melbourne, Australia',
  'Chicago, IL', 'Amsterdam, NL', 'Cape Town, ZA', 'Tokyo, Japan'
];

export const RANDOM_AVATARS = [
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
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1521119989659-a83eee488004?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1595152772835-219674b2a8a6?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1546961329-78bef0414d7c?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1513956589380-bad6acb9b9d4?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=200&h=200&fit=crop'
];

export const ALL_SUBSCRIPTION_FEATURES: Array<{
  key: SubscriptionFeatureKey;
  label: string;
  description: string;
}> = [
  {
    key: 'freeChat',
    label: 'Unlimited Free Chatting',
    description: 'Send messages across chats without spending credits'
  },
  {
    key: 'allMessagingApps',
    label: 'All 8 iPhone & Android Apps',
    description: 'Switch across Messenger, WhatsApp iOS/Android, Telegram iOS/Android, iMessage & TikTok iOS/Android'
  },
  {
    key: 'smartConversationCreator',
    label: 'Smart Conversation Creator & 8 AI Prompts',
    description: 'Generate or append 2-month timelines inside new or existing chats with 8 copyable AI prompts'
  },
  {
    key: 'aiChatHistory',
    label: 'AI Chat History Generator',
    description: 'Create multi-turn backdated conversations from custom prompts'
  },
  {
    key: 'bulkScreenshots',
    label: 'Bulk Screenshot & Photo Replacer',
    description: 'Upload and replace multiple screenshots or images across chats'
  },
  {
    key: 'mediaAndMessageEditing',
    label: 'Dual-Side Messaging, Text ↔ Image & Dividers',
    description: 'Switch Me/Contact sender, convert text ↔ image, edit timestamps, reactions & auto date dividers'
  },
  {
    key: 'automatedReplies',
    label: 'Automated Contact Replies & Styles',
    description: 'Friend, Co-op, Argument, Casual, Romantic & Custom timed reply styles'
  },
  {
    key: 'groupDiscussions',
    label: 'Groups, Channels & Live Topic Discussions',
    description: 'Create multi-member group chats, channels, invite codes & active topic discussions'
  },
  {
    key: 'voiceNotes',
    label: 'Voice Notes & Narrated Audio',
    description: 'Record, send, and play realistic individual and group voice notes'
  },
  {
    key: 'liveStreamHost',
    label: 'Live Stream Hosting & Group Calls',
    description: 'Host live video streams, upload custom stream videos & run group calls'
  },
  {
    key: 'storiesAndTikTokProfile',
    label: 'Stories, Status Updates & TikTok Profile Grid',
    description: 'Create stories/status updates and customize TikTok profile videos, pinned posts & view counts'
  },
  {
    key: 'customBranding',
    label: 'Custom Profiles, Wallpapers & Watermarks',
    description: 'Customize global or per-app avatars, names, handles, wallpapers & app display name'
  },
  {
    key: 'navAndPwaControls',
    label: 'iPhone/Android Nav Bar, Screen Fit & Cloud Sync',
    description: 'Choose iPhone/Android nav buttons, Phone Screen Fit, Help Guide, PWA install & cross-device sync'
  }
];

export const DEFAULT_SUBSCRIPTION_FEATURES: SubscriptionFeaturesConfig = {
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

export function hasFeatureAccess(
  user: AuthUser | null,
  settings: PlatformSettings | undefined,
  feature: SubscriptionFeatureKey
): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.planFeatures?.[feature] === true) {
    return true;
  }
  if (!user.isPremium) return false;
  if (user.subscriptionExpiresAt) {
    const expMs = new Date(user.subscriptionExpiresAt).getTime();
    if (Number.isFinite(expMs) && expMs <= Date.now()) {
      return false;
    }
  }
  const map = settings?.subscriptionFeatures || DEFAULT_SUBSCRIPTION_FEATURES;
  if (feature === 'freeChat') {
    return Boolean(settings?.freeChatForPremium ?? true) && Boolean(map.freeChat ?? true);
  }
  return Boolean(map[feature] ?? true);
}

export const SAMPLE_GROUP_TOPICS = [
  'Beginners trading & market basics',
  'Weekend travel plans & local food spots',
  'Crypto, trading & chart setups',
  'Movie night & music recommendations',
  'Side hustle ideas & remote work',
  'Fitness goals & daily routines'
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateUniqueSvgAvatar(seedLabel?: string): string {
  const hue1 = Math.floor(Math.random() * 360);
  const hue2 = (hue1 + 48 + Math.floor(Math.random() * 60)) % 360;
  const initials = (seedLabel || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')
    .replace(/[^A-Z0-9]/g, '') || 'U';
  const uid = Math.random().toString(36).slice(2, 6);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><defs><linearGradient id="g${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="hsl(${hue1},72%,52%)"/><stop offset="100%" stop-color="hsl(${hue2},74%,40%)"/></linearGradient></defs><rect width="200" height="200" rx="100" fill="url(#g${uid})"/><text x="100" y="116" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="72" font-weight="700" fill="#ffffff">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_PROFILE_NAME = 'Alex Arrow';
export const DEFAULT_PROFILE_HANDLE = '@alex.arrow';

export const ALL_APP_LABELS: Array<{ id: AppType; label: string; shortLabel: string; badge: string }> = [
  { id: 'messenger', label: 'Messenger', shortLabel: 'Messenger', badge: 'bg-[#0084fe]/15 text-[#0084fe]' },
  { id: 'whatsapp', label: 'WhatsApp Business (iPhone)', shortLabel: 'WhatsApp iOS', badge: 'bg-[#25d366]/15 text-[#128c7e]' },
  { id: 'telegram', label: 'Telegram (iPhone)', shortLabel: 'Telegram iOS', badge: 'bg-[#229ed9]/15 text-[#229ed9]' },
  { id: 'imessage', label: 'iMessage (iPhone)', shortLabel: 'iMessage', badge: 'bg-[#34c759]/15 text-[#1d9f3e]' },
  { id: 'tiktok', label: 'TikTok (iPhone)', shortLabel: 'TikTok iOS', badge: 'bg-[#fe2c55]/15 text-[#fe2c55]' },
  { id: 'whatsapp_android', label: 'WhatsApp (Android)', shortLabel: 'WhatsApp Android', badge: 'bg-[#00a884]/15 text-[#00a884]' },
  { id: 'tiktok_android', label: 'TikTok (Android)', shortLabel: 'TikTok Android', badge: 'bg-[#fe2c55]/15 text-[#fe2c55]' },
  { id: 'telegram_android', label: 'Telegram (Android)', shortLabel: 'Telegram Android', badge: 'bg-[#2aabee]/15 text-[#2481cc]' }
];

export function getAppDisplayLabel(appType: AppType): string {
  return ALL_APP_LABELS.find((a) => a.id === appType)?.label || appType;
}

export function getAppDisplayProfile(
  appType: AppType,
  baseUser: User,
  perAppProfiles?: PerAppProfilesMap
): User {
  const override = perAppProfiles?.[appType];
  if (!override) return baseUser;
  const name = override.displayName?.trim() || baseUser.name;
  const avatar = override.photoUrl?.trim() || baseUser.avatar;
  const handle =
    override.handle?.trim() ||
    (override.displayName?.trim()
      ? `@${override.displayName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '') || 'user'}`
      : baseUser.handle);
  return {
    ...baseUser,
    name,
    avatar,
    handle
  };
}

export function generateDefaultStarterName(email?: string): string {
  const rawPrefix = (email || '').split('@')[0]?.replace(/[._\-0-9]+/g, ' ').trim();
  if (rawPrefix && rawPrefix.length >= 2) {
    return rawPrefix
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ')
      .slice(0, 80);
  }
  return `${pickRandom(FIRST_NAMES)} ${pickRandom(LAST_NAMES)}`;
}

export function getRandomAvatarUrl(excludeAvatars: string[] = []): string {
  const normalizedUsed = new Set(
    excludeAvatars
      .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      .map((u) => u.trim())
  );
  const available = RANDOM_AVATARS.filter((url) => !normalizedUsed.has(url));
  const pool = available.length > 0 ? available : RANDOM_AVATARS;
  return pickRandom(pool);
}

export function createDefaultUserProfile(excludeAvatars: string[] = []) {
  return {
    name: DEFAULT_PROFILE_NAME,
    handle: DEFAULT_PROFILE_HANDLE,
    avatar: getRandomAvatarUrl(excludeAvatars)
  };
}

export function pickUniqueAvatar(usedAvatars: string[] = [], seedLabel?: string): string {
  const normalizedUsed = new Set(
    usedAvatars
      .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      .map((u) => u.trim())
  );
  const available = RANDOM_AVATARS.filter((url) => !normalizedUsed.has(url));
  if (available.length > 0) {
    return pickRandom(available);
  }
  return generateUniqueSvgAvatar(seedLabel);
}

export function generateRandomViewerName(excludeNames: string[] = []): string {
  const seen = new Set(excludeNames.map((n) => n.toLowerCase().trim()));
  for (let i = 0; i < 30; i++) {
    const candidate = `${pickRandom(FIRST_NAMES)} ${pickRandom(LAST_NAMES)}`;
    if (!seen.has(candidate.toLowerCase())) return candidate;
  }
  return `${pickRandom(FIRST_NAMES)} ${pickRandom(LAST_NAMES)} ${Math.floor(10 + Math.random() * 89)}`;
}

let _randUserSeq = 0;

export function createRandomUser(
  excludeNames: Set<string> = new Set(),
  prefix = 'rand',
  usedAvatars?: Set<string>
): User {
  _randUserSeq += 1;
  let fullName = '';
  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = `${pickRandom(FIRST_NAMES)} ${pickRandom(LAST_NAMES)}`;
    if (!excludeNames.has(candidate.toLowerCase())) {
      fullName = candidate;
      break;
    }
  }
  if (!fullName) {
    fullName = `${pickRandom(FIRST_NAMES)} ${pickRandom(LAST_NAMES)} #${_randUserSeq}`;
  }
  excludeNames.add(fullName.toLowerCase());

  const handle = `@${fullName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}`;
  const isOnline = Math.random() > 0.32;
  const uid = `${prefix}-${Date.now()}-${_randUserSeq}-${Math.random().toString(36).slice(2, 6)}`;
  const avatar = pickUniqueAvatar(usedAvatars ? Array.from(usedAvatars) : [], fullName);
  usedAvatars?.add(avatar);

  return {
    id: uid,
    name: fullName,
    handle,
    avatar,
    isOnline,
    lastSeen: isOnline ? 'Active now' : `Active ${Math.floor(5 + Math.random() * 50)}m ago`,
    isFacebookFriend: false,
    mutualFriends: Math.floor(2 + Math.random() * 34),
    location: pickRandom(LOCATIONS),
    autoReply: {
      enabled: true,
      mode: 'friend',
      delayMs: 1400
    }
  };
}

export function generateRandomUsers(
  count: number,
  excludeNames: string[] = [],
  prefix = 'disc',
  excludeAvatars: string[] = []
): User[] {
  const safeCount = Math.max(0, Math.floor(count));
  const seen = new Set(excludeNames.map((n) => n.toLowerCase()));
  const usedAvatars = new Set(excludeAvatars.filter(Boolean));
  const list: User[] = [];
  for (let i = 0; i < safeCount; i++) {
    list.push(createRandomUser(seen, `${prefix}-${i}`, usedAvatars));
  }
  return list;
}

export function generateRandomGroupMembers(
  count = 4,
  excludeNames: string[] = [],
  excludeAvatars: string[] = []
): User[] {
  return generateRandomUsers(count, excludeNames, 'member', excludeAvatars);
}

export async function compressImageFileToDataUrl(
  file: File,
  maxDimension = 480,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty image data'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
          const width = Math.max(1, Math.round((img.width || maxDimension) * scale));
          const height = Math.max(1, Math.round((img.height || maxDimension) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const out = canvas.toDataURL('image/jpeg', quality);
          resolve(out.length < result.length ? out : result);
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

const STORY_MEDIA_SCENES = [
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=900&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=900&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=900&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=900&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=900&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=900&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=900&auto=format&fit=crop'
];

const STORY_CAPTIONS = [
  'Morning coffee and fresh vibes ☕✨',
  'Sunset view hit different today 🌅',
  'Quick studio session with the crew 🎧',
  'Locked in on the charts this morning 📈',
  'Weekend brunch spot was a 10/10 😋',
  'City lights after work 🌃',
  'Post workout reset 💪',
  'New week, new goals let us go 🚀'
];

const STORY_TIMES = ['4m ago', '18m ago', '42m ago', '1h ago', '3h ago', '5h ago'];

export function generateFriendStoriesBatch(
  friendsPool: User[],
  count = 4,
  excludeNames: string[] = [],
  excludeAvatars: string[] = []
) {
  const seenNames = new Set(excludeNames.map((n) => n.toLowerCase().trim()));
  const usedAvatars = new Set(excludeAvatars.filter(Boolean));
  const candidates: User[] = [];

  for (const friend of friendsPool) {
    if (!friend?.name || seenNames.has(friend.name.toLowerCase().trim())) continue;
    seenNames.add(friend.name.toLowerCase().trim());
    if (friend.avatar) usedAvatars.add(friend.avatar);
    candidates.push(friend);
    if (candidates.length >= count) break;
  }

  while (candidates.length < count) {
    const generated = createRandomUser(seenNames, 'storyfriend', usedAvatars);
    candidates.push(generated);
  }

  const shuffledMedia = [...STORY_MEDIA_SCENES].sort(() => Math.random() - 0.5);
  const shuffledCaptions = [...STORY_CAPTIONS].sort(() => Math.random() - 0.5);

  return candidates.map((user, idx) => ({
    id: `story-auto-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    user,
    mediaUrl: shuffledMedia[idx % shuffledMedia.length],
    caption: shuffledCaptions[idx % shuffledCaptions.length],
    timeAgo: STORY_TIMES[idx % STORY_TIMES.length],
    isViewed: false,
    viewedByMe: false,
    viewsCount: Math.floor(14 + Math.random() * 68),
    isMine: false,
    createdAt: Date.now() - idx * 600000
  }));
}
