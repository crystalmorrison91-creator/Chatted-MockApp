export type AutoReplyMode = 'argument' | 'cooperation' | 'friend';

export interface AutoReplyConfig {
  enabled: boolean;
  mode: AutoReplyMode;
  delayMs?: number;
  customReply?: string;
  tone?: 'mild' | 'assertive' | 'intense';
}

export type DeliveryStatus = 'sent' | 'delivered' | 'read';

export interface User {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  isOnline?: boolean;
  lastSeen?: string;
  isFacebookFriend?: boolean;
  mutualFriends?: number;
  bio?: string;
  location?: string;
  autoReply?: AutoReplyConfig;
}

export interface Attachment {
  type: 'image' | 'audio';
  url: string;
  name?: string;
  duration?: string;
}

export interface ReplyReference {
  id?: string | number;
  sender: string;
  text: string;
}

export interface Message {
  id: number | string;
  text: string;
  sender: 'me' | string;
  senderName?: string;
  senderAvatar?: string;
  time: string;
  timestamp?: number;
  reaction?: string;
  reactions?: { emoji: string; count: number; byMe?: boolean }[];
  attachment?: Attachment;
  replyTo?: ReplyReference;
  viewsCount?: number;
  isRead?: boolean;
  isEdited?: boolean;
  dateDivider?: string;
  status?: DeliveryStatus;
}

export interface Conversation {
  id: string;
  participant: User;
  isGroup?: boolean;
  isChannel?: boolean;
  channelDescription?: string;
  subscribersCount?: number;
  groupMembers?: User[];
  groupTopic?: string;
  voiceNotesEnabled?: boolean;
  groupActive?: boolean;
  title: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  unread?: boolean;
  showBadge?: boolean;
  messages: Message[];
  themeColor?: string;
  wallpaper?: string;
  defaultDeliveryStatus?: DeliveryStatus;
  autoCreateDivider?: boolean;
  groupInviteCode?: string;
  isPinned?: boolean;
  isSimulated?: boolean;
}

export interface Story {
  id: string;
  user: User;
  mediaUrl: string;
  caption?: string;
  timeAgo: string;
  isViewed?: boolean;
  viewsCount?: number;
  viewedByMe?: boolean;
  isMine?: boolean;
  createdAt?: number;
}

export interface NotificationItem {
  id: string;
  avatar: string;
  userName: string;
  actionText: string;
  time: string;
  read: boolean;
  type: 'reaction' | 'message' | 'friend' | 'story';
}

export type AppType =
  | 'messenger'
  | 'whatsapp'
  | 'telegram'
  | 'imessage'
  | 'tiktok'
  | 'whatsapp_android'
  | 'tiktok_android'
  | 'telegram_android';

export interface AppProfileOverride {
  displayName?: string;
  photoUrl?: string;
  handle?: string;
}

export type PerAppProfilesMap = Partial<Record<AppType, AppProfileOverride>>;

export interface SavedAccountEntry {
  uid: string;
  email: string;
  username?: string;
  authMethod?: 'email' | 'username' | 'google';
  displayName: string;
  photoUrl?: string;
  role: 'user' | 'admin';
  rememberToken?: string;
  savedAt: string;
}

export type NavButtonKey = 'recents' | 'home' | 'back';
export type NavButtonStyle = 'android' | 'iphone';

export interface IMessageMessage {
  id: string | number;
  text: string;
  sender: 'me' | 'other' | 'system';
  senderName?: string;
  senderAvatar?: string;
  time: string;
  status?: 'sent' | 'delivered' | 'read';
  isEdited?: boolean;
  attachment?: Attachment;
  replyTo?: ReplyReference;
  dateDivider?: string;
}

export interface IMessageChat {
  id: string;
  name: string;
  phoneOrHandle?: string;
  avatarUrl?: string;
  avatarBg?: string;
  isPinned?: boolean;
  isUnknownSender?: boolean;
  spamReported?: boolean;
  isGroup?: boolean;
  groupMembers?: User[];
  groupTopic?: string;
  voiceNotesEnabled?: boolean;
  groupActive?: boolean;
  defaultDeliveryStatus?: 'sent' | 'delivered' | 'read';
  lastMessage: string;
  date: string;
  unreadCount?: number;
  wallpaper?: string;
  autoReply?: AutoReplyConfig;
  autoCreateDivider?: boolean;
  groupInviteCode?: string;
  bio?: string;
  isSimulated?: boolean;
  messages: IMessageMessage[];
}

export interface TikTokMessage {
  id: string | number;
  text: string;
  sender: 'me' | 'other' | 'system';
  senderName?: string;
  senderAvatar?: string;
  time: string;
  status?: 'sent' | 'seen';
  isDeleted?: boolean;
  deletedBy?: 'me' | 'other';
  isViolationFlagged?: boolean;
  isBigEmoji?: boolean;
  isEdited?: boolean;
  attachment?: Attachment;
  replyTo?: ReplyReference;
  dateDivider?: string;
}

export interface TikTokChat {
  id: string;
  name: string;
  handle?: string;
  avatarUrl?: string;
  storyRing?: 'pink' | 'teal' | 'none';
  isPinned?: boolean;
  isFollowed?: boolean;
  followPromptDismissed?: boolean;
  isOnline?: boolean;
  isGroup?: boolean;
  groupMembers?: User[];
  groupTopic?: string;
  voiceNotesEnabled?: boolean;
  groupActive?: boolean;
  defaultDeliveryStatus?: 'sent' | 'seen';
  lastMessage: string;
  date: string;
  unreadCount?: number;
  wallpaper?: string;
  autoReply?: AutoReplyConfig;
  autoCreateDivider?: boolean;
  groupInviteCode?: string;
  bio?: string;
  isSimulated?: boolean;
  messages: TikTokMessage[];
}

export interface WhatsAppMessage {
  id: string | number;
  text: string;
  sender: 'me' | 'other' | 'system';
  senderName?: string;
  senderAvatar?: string;
  time: string;
  status?: DeliveryStatus; // single check (sent), double gray (delivered), double blue (read)
  isEdited?: boolean;
  isDeleted?: boolean;
  attachment?: Attachment;
  replyTo?: ReplyReference;
  viewsCount?: number;
  dateDivider?: string;
  noticeType?: 'timer' | 'encryption' | 'meta_business';
}

export interface TikTokProfilePost {
  id: string;
  mediaUrl: string;
  mediaType?: 'image' | 'video';
  isVideo?: boolean;
  caption?: string;
  views: string;
  pinned?: boolean;
  createdAt?: number;
}

export interface WhatsAppChat {
  id: string;
  name: string;
  avatarType: 'whatsapp' | 'facebook' | 'user' | 'instagram' | 'monogram' | 'community';
  avatarColor?: string;
  avatarUrl?: string;
  subtitle?: string;
  isOnline?: boolean;
  isPinned?: boolean;
  isFavorite?: boolean;
  hasDisappearingTimer?: boolean;
  isGroup?: boolean;
  isChannel?: boolean;
  channelDescription?: string;
  subscribersCount?: number;
  groupMembers?: User[];
  groupTopic?: string;
  voiceNotesEnabled?: boolean;
  groupActive?: boolean;
  defaultDeliveryStatus?: DeliveryStatus;
  lastMessage: string;
  lastMessagePrefix?: string;
  lastMessageStatus?: 'sent' | 'delivered' | 'read' | 'camera';
  date: string;
  unreadCount?: number;
  isArchived?: boolean;
  wallpaper?: string;
  autoReply?: AutoReplyConfig;
  autoCreateDivider?: boolean;
  groupInviteCode?: string;
  bio?: string;
  isSimulated?: boolean;
  messages: WhatsAppMessage[];
}

export interface TelegramMessage {
  id: string | number;
  text: string;
  sender: 'me' | 'other' | 'system';
  senderName?: string;
  senderAvatar?: string;
  time: string;
  status?: 'sent' | 'read';
  isEdited?: boolean;
  attachment?: Attachment;
  replyTo?: ReplyReference;
  viewsCount?: number;
  dateDivider?: string;
}

export interface TelegramChat {
  id: string;
  name: string;
  avatarType: 'telegram' | 'saved' | 'archive' | 'user';
  avatarUrl?: string;
  avatarBg?: string;
  avatarEmoji?: string;
  subtitle?: string;
  isOnline?: boolean;
  isPinned?: boolean;
  isGroup?: boolean;
  isChannel?: boolean;
  channelDescription?: string;
  subscribersCount?: number;
  groupMembers?: User[];
  groupTopic?: string;
  voiceNotesEnabled?: boolean;
  groupActive?: boolean;
  defaultDeliveryStatus?: 'sent' | 'read';
  lastMessage: string;
  date: string;
  unreadCount?: number;
  badgeStyle?: 'gray' | 'blue';
  isVerified?: boolean;
  isMuted?: boolean;
  wallpaper?: string;
  autoReply?: AutoReplyConfig;
  autoCreateDivider?: boolean;
  groupInviteCode?: string;
  bio?: string;
  isSimulated?: boolean;
  messages: TelegramMessage[];
}

export interface OlderMessageItem {
  id: string;
  chatId: string;
  contactName: string;
  avatar: string;
  preview: string;
  timeLabel: string;
  isGroup?: boolean;
}

export interface ActiveWorkspaceState {
  currentApp?: AppType;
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
}

export interface UserWorkspace {
  conversations?: Conversation[];
  whatsappChats?: WhatsAppChat[];
  telegramChats?: TelegramChat[];
  imessageChats?: IMessageChat[];
  tiktokChats?: TikTokChat[];
  tiktokProfile?: any;
  whatsappAndroidChats?: WhatsAppChat[];
  whatsappAndroidStories?: Story[];
  tiktokAndroidChats?: TikTokChat[];
  tiktokAndroidProfile?: any;
  telegramAndroidChats?: TelegramChat[];
  telegramAndroidStories?: Story[];
  stories?: Story[];
  whatsappStories?: Story[];
  telegramStories?: Story[];
  notifications?: NotificationItem[];
  recommendedFriends?: User[];
  moreUsers?: User[];
  personalChatterAvatar?: string;
  personalChatterName?: string;
  personalAppName?: string;
  perAppProfiles?: PerAppProfilesMap;
  autoCreateDivider?: boolean;
  whatsappAutoAbbreviateDivider?: boolean;
  activeState?: ActiveWorkspaceState;
  updatedAt?: string;
}

export type ThemePreference = 'auto' | 'light' | 'dark';

export interface AuthUser {
  uid: string;
  email: string;
  username?: string;
  authMethod?: 'email' | 'username' | 'google';
  displayName: string;
  photoUrl?: string;
  perAppProfiles?: PerAppProfilesMap;
  hasPassword?: boolean;
  role: 'user' | 'admin';
  credits: number;
  paidCredits?: number;
  freeCreditsBalance?: number;
  isPremium: boolean;
  isOnTrial?: boolean;
  trialUsed?: boolean;
  subscriptionExpiresAt?: string | null;
  lastDailyClaimAt?: string | null;
  lastGiftNote?: string | null;
  isBlocked?: boolean;
  isDisabled?: boolean;
  planFeatures?: SubscriptionFeaturesConfig;
  createdAt: string;
}

export interface CreditPackage {
  id: string;
  label: string;
  credits: number;
  priceUsd: number;
  includesPremium?: boolean;
  isActive: boolean;
  paymentLink?: string;
  features?: SubscriptionFeaturesConfig;
}

export type SubscriptionFeatureKey =
  | 'freeChat'
  | 'allMessagingApps'
  | 'smartConversationCreator'
  | 'aiChatHistory'
  | 'bulkScreenshots'
  | 'mediaAndMessageEditing'
  | 'automatedReplies'
  | 'groupDiscussions'
  | 'voiceNotes'
  | 'liveStreamHost'
  | 'storiesAndTikTokProfile'
  | 'customBranding'
  | 'navAndPwaControls';

export type SubscriptionFeaturesConfig = Record<SubscriptionFeatureKey, boolean>;

export interface PlatformSettings {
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
  packages: CreditPackage[];
  defaultAppName?: string;
  watermarkEnabled?: boolean;
  watermarkText?: string;
  watermarkScope?: 'both' | 'chat' | 'website';
  defaultLiveStreamVideoUrl?: string;
  subscriptionPaymentLink?: string;
  subscriptionFeatures?: SubscriptionFeaturesConfig;
}

export interface LiveStreamComment {
  id: string;
  author: string;
  text: string;
  avatar?: string;
  isHost?: boolean;
  timestamp: number;
}

export interface LiveStreamRoom {
  inviteCode: string;
  appType: AppType;
  title: string;
  topic: string;
  hostName: string;
  hostAvatar?: string;
  videoUrl?: string;
  imageUrl?: string;
  mediaType?: 'camera' | 'video' | 'image';
  viewerCount: number;
  comments: LiveStreamComment[];
  createdAt: string;
  updatedAt: string;
}

export interface SharedGroupMessage {
  id: string | number;
  senderUid?: string;
  sender: 'me' | 'other' | 'system' | string;
  senderName?: string;
  senderAvatar?: string;
  text: string;
  time: string;
  timestamp: number;
  attachment?: Attachment;
  replyTo?: ReplyReference;
  dateDivider?: string;
}

export interface SharedGroupRoom {
  inviteCode: string;
  appType: AppType;
  name: string;
  topic: string;
  avatar?: string;
  hostUid: string;
  hostName: string;
  voiceNotesEnabled?: boolean;
  members: User[];
  participantUids?: string[];
  messages: SharedGroupMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface DepositMethod {
  id: string;
  name: string;
  accountName: string;
  accountDetails: string;
  instructions: string;
  isActive: boolean;
  createdAt: string;
}

export interface DepositRequest {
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
  status: 'pending' | 'approved' | 'rejected' | 'declined';
  createdAt: string;
  updatedAt: string;
}

export interface AdminChatMessageEntry {
  id: string;
  sender: string;
  text: string;
  time: string;
  timestamp: number;
  creditsUsed?: number;
}

export interface AdminChatRecord {
  threadId: string;
  ownerUid: string;
  ownerEmail: string;
  ownerName: string;
  appType: AppType;
  chatId: string;
  contactName: string;
  lastMessage: string;
  updatedAt: string;
  messages: AdminChatMessageEntry[];
}
