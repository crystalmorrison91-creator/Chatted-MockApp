import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Conversation,
  Message,
  Story,
  User,
  NotificationItem,
  AppType,
  WhatsAppChat,
  WhatsAppMessage,
  TelegramChat,
  TelegramMessage,
  IMessageChat,
  IMessageMessage,
  TikTokChat,
  TikTokMessage,
  AuthUser,
  PlatformSettings,
  DepositMethod,
  DepositRequest,
  DeliveryStatus,
  ThemePreference,
  ReplyReference,
  LiveStreamRoom,
  SharedGroupRoom,
  ActiveWorkspaceState,
  NavButtonKey,
  NavButtonStyle,
  AppProfileOverride,
  PerAppProfilesMap
} from './types';
import {
  AVATARS,
  CURRENT_USER,
  INITIAL_CONVERSATIONS,
  STORIES_DATA,
  RECOMMENDED_FRIENDS,
  MORE_PEOPLE_USERS,
  INITIAL_NOTIFICATIONS
} from './data/initialData';
import { INITIAL_WHATSAPP_CHATS } from './data/whatsappData';
import { INITIAL_TELEGRAM_CHATS } from './data/telegramData';
import { INITIAL_IMESSAGE_CHATS } from './data/imessageData';
import {
  INITIAL_TIKTOK_CHATS,
  INITIAL_TIKTOK_PROFILE,
  TikTokProfileState
} from './data/tiktokData';
import {
  INITIAL_ANDROID_WHATSAPP_CHATS,
  INITIAL_ANDROID_TIKTOK_CHATS,
  INITIAL_ANDROID_TIKTOK_PROFILE,
  INITIAL_ANDROID_TELEGRAM_CHATS
} from './data/androidData';
import { InboxView } from './components/InboxView';
import { ConversationView } from './components/ConversationView';
import { StoriesTab } from './components/StoriesTab';
import { NotificationsTab } from './components/NotificationsTab';
import { MenuTab } from './components/MenuTab';
import { CallModal } from './components/CallModal';
import { StoryViewer } from './components/StoryViewer';
import { CreateStoryModal } from './components/CreateStoryModal';
import { ProfileModal } from './components/ProfileModal';
import { MetaAIModal } from './components/MetaAIModal';
import { ComposeModal } from './components/ComposeModal';
import { AppSwitcherModal } from './components/AppSwitcherModal';
import { WhatsAppChatsView } from './components/WhatsAppChatsView';
import { WhatsAppConversationView } from './components/WhatsAppConversationView';
import { TelegramChatsView } from './components/TelegramChatsView';
import { TelegramConversationView } from './components/TelegramConversationView';
import { IMessageInboxView } from './components/IMessageInboxView';
import { IMessageConversationView } from './components/IMessageConversationView';
import { TikTokInboxView } from './components/TikTokInboxView';
import { TikTokConversationView } from './components/TikTokConversationView';
import { AndroidWhatsAppChatsView } from './components/AndroidWhatsAppChatsView';
import { AndroidTikTokInboxView } from './components/AndroidTikTokInboxView';
import { AuthGateModal } from './components/AuthGateModal';
import { WalletModal } from './components/WalletModal';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { AppProfileModal } from './components/AppProfileModal';
import { LiveStreamGroupCallModal } from './components/LiveStreamGroupCallModal';
import { ChatHistoryGeneratorModal, CreateGeneratedChatPayload } from './components/ChatHistoryGeneratorModal';
import {
  SmartConversationCreatorPage,
  SmartCreatorFinalPayload,
  ExistingChatOption
} from './components/SmartConversationCreatorPage';
import {
  abbreviateDateDividerText,
  getStarterDateDivider
} from './utils/smartConversationParser';
import { JoinLiveModal } from './components/JoinLiveModal';
import { JoinGroupModal } from './components/JoinGroupModal';
import { ConfirmModal } from './components/ConfirmModal';
import { HelpCenterModal } from './components/HelpCenterModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import {
  signOutFirebase,
  saveWorkspaceToFirestore,
  loadWorkspaceFromFirestore,
  syncUserProfileToFirestore
} from './firebase';
import { playSentSound, playReceiveSound, playPopSound } from './utils/audio';
import { showToast, ToastContainer } from './utils/toast';
import {
  fetchContextualAutoReply,
  fetchGroupReplies,
  cleanHumanChatText,
  GeneratedHistoryTurn
} from './utils/autoReply';
import {
  SAMPLE_GROUP_TOPICS,
  generateRandomUsers,
  generateRandomGroupMembers,
  generateFriendStoriesBatch,
  pickUniqueAvatar,
  hasFeatureAccess,
  DEFAULT_SUBSCRIPTION_FEATURES,
  DEFAULT_PROFILE_NAME,
  getRandomAvatarUrl,
  getAppDisplayLabel,
  getAppDisplayProfile,
  generateDefaultStarterName
} from './utils/randomUsers';
import {
  upsertSavedAccount,
  isAccountSavedOnDevice,
  removeSavedAccount,
  getLastUid,
  findSavedAccountForSessionRecovery
} from './utils/savedAccounts';
import { generateAutoChatsForApp } from './utils/autoGenerators';
import { AndroidNavBar } from './components/AndroidChrome';
import { parseApiJson } from './utils/api';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import {
  BACK_PRIORITY,
  runTopDeviceBackHandler,
  useDeviceBackHandler
} from './utils/deviceBack';
import { Smartphone, Monitor, Layers, Maximize2, Minimize2, Coins, Shield, User as UserIcon, FileText } from 'lucide-react';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center p-6 bg-[#f7f7f7] text-neutral-900 text-center font-sans">
          <div className="max-w-sm w-full bg-white rounded-2xl shadow-lg border border-neutral-200 p-6 space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-red-50 text-red-500 flex items-center justify-center text-2xl">
              ⚠️
            </div>
            <h2 className="text-lg font-bold">Something went wrong</h2>
            <p className="text-xs text-neutral-500 break-words">
              {this.state.errorMessage}
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, errorMessage: '' });
                }}
                className="flex-1 py-2.5 bg-[#007aff] hover:bg-[#0066d6] text-white text-sm font-semibold rounded-xl transition cursor-pointer"
              >
                Recover App
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <MainApp />
    </AppErrorBoundary>
  );
}

function MainApp() {
  // Auth, Credits & Admin state
  const [authToken, setAuthToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('applet_auth_token');
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>({
    creditChatEnabled: true,
    freeChatForPremium: true,
    creditsPerMessage: 1,
    pricePerCreditUsd: 0.1,
    subscriptionPriceUsd: 15,
    subscriptionDurationDays: 30,
    freeTrialEnabled: true,
    freeTrialDays: 3,
    freeTrialCredits: 5,
    dailyFreeCreditsEnabled: true,
    dailyFreeCreditsAmount: 8,
    packages: [],
    defaultAppName: 'Social Messenger',
    watermarkEnabled: false,
    watermarkText: '',
    watermarkScope: 'both',
    defaultLiveStreamVideoUrl: '',
    subscriptionFeatures: DEFAULT_SUBSCRIPTION_FEATURES
  });
  const [depositMethods, setDepositMethods] = useState<DepositMethod[]>([]);
  const [myDeposits, setMyDeposits] = useState<DepositRequest[]>([]);
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [walletInitialMode, setWalletInitialMode] = useState<'credits' | 'vip'>('credits');
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showAppProfileModal, setShowAppProfileModal] = useState(false);
  const [showHistoryGeneratorModal, setShowHistoryGeneratorModal] = useState(false);
  const [historyGeneratorDefaultNew, setHistoryGeneratorDefaultNew] = useState(false);
  const [showJoinLiveModal, setShowJoinLiveModal] = useState(false);
  const [joinedLiveRoom, setJoinedLiveRoom] = useState<LiveStreamRoom | null>(null);
  const [showJoinGroupModal, setShowJoinGroupModal] = useState(false);

  const openWalletWithMode = (mode: 'credits' | 'vip' = 'credits') => {
    setWalletInitialMode(mode);
    setShowWalletModal(true);
  };

  const readLocalActiveState = (): Partial<ActiveWorkspaceState> => {
    try {
      const raw = localStorage.getItem('applet_active_state');
      if (raw) return JSON.parse(raw) as Partial<ActiveWorkspaceState>;
    } catch {}
    return {};
  };

  const initialNavState = readLocalActiveState();

  // App switcher state: 'messenger' | 'whatsapp' | 'telegram' | 'imessage' | 'tiktok' | 'whatsapp_android' | 'tiktok_android' | 'telegram_android'
  const isValidAppType = (val: unknown): val is AppType =>
    val === 'messenger' ||
    val === 'whatsapp' ||
    val === 'telegram' ||
    val === 'imessage' ||
    val === 'tiktok' ||
    val === 'whatsapp_android' ||
    val === 'tiktok_android' ||
    val === 'telegram_android';

  const [currentApp, setCurrentApp] = useState<AppType>(() => {
    try {
      const urlApp = new URLSearchParams(window.location.search).get('app');
      if (isValidAppType(urlApp)) {
        return urlApp;
      }
    } catch {}
    if (isValidAppType(initialNavState.currentApp)) {
      return initialNavState.currentApp;
    }
    try {
      const saved = localStorage.getItem('applet_current_app');
      if (isValidAppType(saved)) {
        return saved;
      }
    } catch {}
    return 'telegram';
  });

  const handleSwitchApp = (app?: AppType) => {
    let nextApp: AppType;
    if (app) {
      nextApp = app;
    } else {
      if (currentApp === 'messenger') nextApp = 'whatsapp';
      else if (currentApp === 'whatsapp') nextApp = 'telegram';
      else if (currentApp === 'telegram') nextApp = 'imessage';
      else if (currentApp === 'imessage') nextApp = 'tiktok';
      else if (currentApp === 'tiktok') nextApp = 'whatsapp_android';
      else if (currentApp === 'whatsapp_android') nextApp = 'tiktok_android';
      else if (currentApp === 'tiktok_android') nextApp = 'telegram_android';
      else nextApp = 'messenger';
    }
    setCurrentApp(nextApp);
    try {
      localStorage.setItem('applet_current_app', nextApp);
    } catch {}
  };

  // Messenger screens: 'inbox' | 'conversation'
  const [currentScreen, setCurrentScreen] = useState<'inbox' | 'conversation'>(
    initialNavState.currentScreen === 'conversation' ? 'conversation' : 'inbox'
  );
  const [activeTab, setActiveTab] = useState<'chats' | 'stories' | 'notifications' | 'menu'>(
    initialNavState.activeTab === 'stories' ||
      initialNavState.activeTab === 'notifications' ||
      initialNavState.activeTab === 'menu'
      ? initialNavState.activeTab
      : 'chats'
  );
  const [selectedChatId, setSelectedChatId] = useState<string>(
    initialNavState.selectedChatId || 'paska'
  );
  const [conversations, setConversations] = useState<Conversation[]>(INITIAL_CONVERSATIONS);
  const [stories, setStories] = useState<Story[]>(STORIES_DATA);
  const [whatsappStories, setWhatsappStories] = useState<Story[]>(() => STORIES_DATA.slice(0, 3));
  const [telegramStories, setTelegramStories] = useState<Story[]>(() => STORIES_DATA.slice(0, 3));
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [recommendedFriends, setRecommendedFriends] = useState<User[]>(RECOMMENDED_FRIENDS);
  const [moreUsers, setMoreUsers] = useState<User[]>(MORE_PEOPLE_USERS);
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread' | 'groups' | 'channels'>('all');

  // WhatsApp screens: 'chats' | 'conversation'
  const [whatsappScreen, setWhatsappScreen] = useState<'chats' | 'conversation'>(
    initialNavState.whatsappScreen === 'conversation' ? 'conversation' : 'chats'
  );
  const [selectedWhatsAppChatId, setSelectedWhatsAppChatId] = useState<string>(
    initialNavState.selectedWhatsAppChatId || 'alvin'
  );
  const [whatsappChats, setWhatsappChats] = useState<WhatsAppChat[]>(INITIAL_WHATSAPP_CHATS);

  // Telegram screens: 'chats' | 'conversation'
  const [telegramScreen, setTelegramScreen] = useState<'chats' | 'conversation'>(
    initialNavState.telegramScreen === 'conversation' ? 'conversation' : 'chats'
  );
  const [selectedTelegramChatId, setSelectedTelegramChatId] = useState<string>(
    initialNavState.selectedTelegramChatId || 'zara'
  );
  const [telegramChats, setTelegramChats] = useState<TelegramChat[]>(INITIAL_TELEGRAM_CHATS);

  // iMessage screens: 'chats' | 'conversation'
  const [imessageScreen, setImessageScreen] = useState<'chats' | 'conversation'>(
    initialNavState.imessageScreen === 'conversation' ? 'conversation' : 'chats'
  );
  const [selectedIMessageChatId, setSelectedIMessageChatId] = useState<string>(
    initialNavState.selectedIMessageChatId || 'usa-512'
  );
  const [imessageChats, setImessageChats] = useState<IMessageChat[]>(INITIAL_IMESSAGE_CHATS);

  // TikTok screens: 'inbox' | 'conversation' | 'profile'
  const [tiktokScreen, setTiktokScreen] = useState<'inbox' | 'conversation' | 'profile'>(
    initialNavState.tiktokScreen === 'conversation'
      ? 'conversation'
      : initialNavState.tiktokScreen === 'profile'
        ? 'profile'
        : 'inbox'
  );
  const [selectedTikTokChatId, setSelectedTikTokChatId] = useState<string>(
    initialNavState.selectedTikTokChatId || 'dollar-wane'
  );
  const [tiktokChats, setTiktokChats] = useState<TikTokChat[]>(INITIAL_TIKTOK_CHATS);
  const [tiktokProfile, setTiktokProfile] = useState<TikTokProfileState>(INITIAL_TIKTOK_PROFILE);

  // Android WhatsApp screens: 'chats' | 'conversation'
  const [whatsappAndroidStories, setWhatsappAndroidStories] = useState<Story[]>(() =>
    STORIES_DATA.slice(0, 3)
  );
  const [whatsappAndroidScreen, setWhatsappAndroidScreen] = useState<'chats' | 'conversation'>(
    initialNavState.whatsappAndroidScreen === 'conversation' ? 'conversation' : 'chats'
  );
  const [selectedWhatsAppAndroidChatId, setSelectedWhatsAppAndroidChatId] = useState<string>(
    initialNavState.selectedWhatsAppAndroidChatId || 'wa-and-606'
  );
  const [whatsappAndroidChats, setWhatsappAndroidChats] = useState<WhatsAppChat[]>(
    INITIAL_ANDROID_WHATSAPP_CHATS
  );

  // Android TikTok screens: 'inbox' | 'conversation' | 'profile'
  const [tiktokAndroidScreen, setTiktokAndroidScreen] = useState<'inbox' | 'conversation' | 'profile'>(
    initialNavState.tiktokAndroidScreen === 'conversation'
      ? 'conversation'
      : initialNavState.tiktokAndroidScreen === 'profile'
        ? 'profile'
        : 'inbox'
  );
  const [selectedTikTokAndroidChatId, setSelectedTikTokAndroidChatId] = useState<string>(
    initialNavState.selectedTikTokAndroidChatId || 'tt-and-misslyn'
  );
  const [tiktokAndroidChats, setTiktokAndroidChats] = useState<TikTokChat[]>(
    INITIAL_ANDROID_TIKTOK_CHATS
  );
  const [tiktokAndroidProfile, setTiktokAndroidProfile] = useState<TikTokProfileState>(
    INITIAL_ANDROID_TIKTOK_PROFILE
  );

  // Android Telegram screens: 'chats' | 'conversation'
  const [telegramAndroidStories, setTelegramAndroidStories] = useState<Story[]>(() =>
    STORIES_DATA.slice(0, 3)
  );
  const [telegramAndroidScreen, setTelegramAndroidScreen] = useState<'chats' | 'conversation'>(
    initialNavState.telegramAndroidScreen === 'conversation' ? 'conversation' : 'chats'
  );
  const [selectedTelegramAndroidChatId, setSelectedTelegramAndroidChatId] = useState<string>(
    initialNavState.selectedTelegramAndroidChatId || 'tg-and-elena'
  );
  const [telegramAndroidChats, setTelegramAndroidChats] = useState<TelegramChat[]>(
    INITIAL_ANDROID_TELEGRAM_CHATS
  );

  // Personal chatter profile & per-user isolation state
  const [defaultRandomAvatar] = useState<string>(() => getRandomAvatarUrl());
  const [personalChatterAvatar, setPersonalChatterAvatar] = useState<string>('');
  const [personalChatterName, setPersonalChatterName] = useState<string>('');
  const [personalAppName, setPersonalAppName] = useState<string>('');
  const [perAppProfiles, setPerAppProfiles] = useState<PerAppProfilesMap>({});
  const [savedAccountsVersion, setSavedAccountsVersion] = useState<number>(0);
  const [autoCreateDivider, setAutoCreateDivider] = useState<boolean>(false);
  const workspaceLoadedUidRef = useRef<string | null>(null);
  const savedResumeAttemptedRef = useRef<boolean>(false);
  const [createStoryTarget, setCreateStoryTarget] = useState<
    'messenger' | 'whatsapp' | 'telegram' | 'whatsapp_android' | 'telegram_android' | null
  >(null);

  // Modals state
  const [showMetaAi, setShowMetaAi] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [activeStoryView, setActiveStoryView] = useState<{
    app: 'messenger' | 'whatsapp' | 'telegram' | 'whatsapp_android' | 'telegram_android';
    index: number;
  } | null>(null);
  const [pendingDeleteConfirm, setPendingDeleteConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => void;
  } | null>(null);
  const requestDeleteConfirm = useCallback(
    (title: string, message: string, onConfirm: () => void, confirmLabel = 'Delete') => {
      setPendingDeleteConfirm({ title, message, confirmLabel, onConfirm });
    },
    []
  );
  const [callModal, setCallModal] = useState<{ isVideo: boolean; user: User } | null>(null);
  const [liveCallModal, setLiveCallModal] = useState<{
    mode: 'group-call' | 'live-stream';
    appType: AppType;
    title: string;
    topic?: string;
    avatar?: string;
    members?: User[];
  } | null>(null);
  const [profileModalUser, setProfileModalUser] = useState<User | null>(null);
  const [showComposeModal, setShowComposeModal] = useState(false);
  const [showAppSwitcherModal, setShowAppSwitcherModal] = useState(false);
  const [showSmartCreatorPage, setShowSmartCreatorPage] = useState(false);
  const [smartCreatorTargetChat, setSmartCreatorTargetChat] = useState<{
    appType: AppType;
    chatId: string;
  } | null>(null);

  const openSmartCreator = useCallback(
    (target?: { appType: AppType; chatId: string }) => {
      setSmartCreatorTargetChat(target || null);
      setShowSmartCreatorPage(true);
    },
    []
  );

  // Settings & Preferences (Auto-switches with device Dark/Light mode by default)
  const getSystemPrefersDark = () =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  const [themePreference, setThemePreference] = useState<ThemePreference>(() => {
    try {
      const saved = localStorage.getItem('applet_theme_preference');
      if (saved === 'auto' || saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return 'auto';
  });

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (themePreference === 'dark') return true;
    if (themePreference === 'light') return false;
    return getSystemPrefersDark();
  });
  const [isDesktopView, setIsDesktopView] = useState(false);
  const [telegramLiteMode, setTelegramLiteMode] = useState<boolean>(() => {
    if (themePreference === 'dark') return false;
    if (themePreference === 'light') return true;
    return !getSystemPrefersDark();
  });

  // Live listener for device Dark/Light mode changes when themePreference === 'auto'
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyDeviceTheme = (matchesDark: boolean) => {
      if (themePreference === 'auto') {
        setIsDarkMode(matchesDark);
        setTelegramLiteMode(!matchesDark);
      }
    };

    applyDeviceTheme(mediaQuery.matches);
    const onMediaChange = (e: MediaQueryListEvent) => {
      applyDeviceTheme(e.matches);
    };
    mediaQuery.addEventListener('change', onMediaChange);
    return () => mediaQuery.removeEventListener('change', onMediaChange);
  }, [themePreference]);

  const handleSetThemePreference = (pref: ThemePreference) => {
    setThemePreference(pref);
    try {
      localStorage.setItem('applet_theme_preference', pref);
    } catch {}

    const targetDark = pref === 'auto' ? getSystemPrefersDark() : pref === 'dark';
    setIsDarkMode(targetDark);
    setTelegramLiteMode(!targetDark);
    try {
      localStorage.setItem('applet_telegram_lite_mode', String(!targetDark));
    } catch {}

    if (pref === 'auto') {
      showToast(`Auto Theme: Synced with device (${targetDark ? 'Dark' : 'Light'})`, '🌓');
    } else {
      showToast(targetDark ? 'Dark Mode Enabled' : 'Light Mode Enabled', targetDark ? '🌙' : '☀️');
    }
  };

  const handleToggleGlobalDarkMode = () => {
    const nextDark = !isDarkMode;
    handleSetThemePreference(nextDark ? 'dark' : 'light');
  };

  const toggleTelegramLiteMode = () => {
    const nextLite = !telegramLiteMode;
    setTelegramLiteMode(nextLite);
    setThemePreference(nextLite ? 'light' : 'dark');
    setIsDarkMode(!nextLite);
    try {
      localStorage.setItem('applet_telegram_lite_mode', String(nextLite));
      localStorage.setItem('applet_theme_preference', nextLite ? 'light' : 'dark');
    } catch {}
    showToast(
      nextLite ? 'Telegram Light Mode Enabled' : 'Telegram Dark Mode Enabled',
      nextLite ? '☀️' : '🌙'
    );
  };
  // Phone screen fit mode: true = normal edge-to-edge native screen view (fits phone, no outer phone frame style); false = phone device frame mockup
  const [isPhoneScreenFit, setIsPhoneScreenFit] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('applet_phone_screen_fit');
      if (saved !== null) return saved === 'true';
    } catch {}
    return true;
  });

  const togglePhoneScreenFit = () => {
    setIsPhoneScreenFit((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('applet_phone_screen_fit', String(next));
      } catch {}
      showToast(
        next
          ? "Phone Screen View Enabled (Fits screen, no frame style)"
          : "Phone Frame Mockup Enabled",
        next ? "📱" : "🖼️"
      );
      return next;
    });
  };

  // Global Navigation Buttons bar (default OFF across all 7 apps)
  const [showNavigationBar, setShowNavigationBar] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('applet_show_navigation_bar');
      if (saved !== null) return saved === 'true';
    } catch {}
    return false;
  });

  const toggleNavigationBar = useCallback(() => {
    setShowNavigationBar((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('applet_show_navigation_bar', String(next));
      } catch {}
      showToast(
        next
          ? 'Navigation Buttons Enabled across all apps'
          : 'Navigation Buttons Disabled (Default Off)',
        next ? '🧭' : '🚫'
      );
      return next;
    });
  }, []);

  // Selectable individual Navigation Buttons when bar is enabled
  const [selectedNavButtons, setSelectedNavButtons] = useState<NavButtonKey[]>(() => {
    try {
      const raw = localStorage.getItem('applet_nav_buttons');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter(
            (b): b is NavButtonKey => b === 'recents' || b === 'home' || b === 'back'
          );
        }
      }
    } catch {}
    return ['recents', 'home', 'back'];
  });

  const handleToggleNavButton = useCallback((btn: NavButtonKey) => {
    setSelectedNavButtons((prev) => {
      const exists = prev.includes(btn);
      const next = exists ? prev.filter((b) => b !== btn) : [...prev, btn];
      if (next.length === 0) {
        showToast('At least one navigation button must stay selected', '🧭');
        return prev;
      }
      try {
        localStorage.setItem('applet_nav_buttons', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  // Selectable Navigation Button Style: 'android' (triangle/circle/square) or 'iphone' (home bar/pill)
  const [navButtonStyle, setNavButtonStyle] = useState<NavButtonStyle>(() => {
    try {
      const saved = localStorage.getItem('applet_nav_button_style');
      if (saved === 'iphone' || saved === 'android') return saved;
    } catch {}
    return 'android';
  });

  const handleSelectNavButtonStyle = useCallback((style: NavButtonStyle) => {
    setNavButtonStyle(style);
    try {
      localStorage.setItem('applet_nav_button_style', style);
    } catch {}
    showToast(
      style === 'iphone'
        ? 'Navigation buttons switched to iPhone style'
        : 'Navigation buttons switched to Android style',
      '🧭'
    );
  }, []);

  const getOpenAppNavTheme = useCallback(
    (
      app: AppType,
      dark: boolean,
      tgLite: boolean
    ): { bgHex: string; borderHex: string; textHex: string } => {
      if (app === 'telegram') {
        return tgLite
          ? { bgHex: '#f6f6f6', borderHex: 'rgba(0,0,0,0.08)', textHex: '#1f2937' }
          : { bgHex: '#000000', borderHex: 'rgba(255,255,255,0.1)', textHex: '#e5e7eb' };
      }
      if (app === 'telegram_android') {
        return tgLite
          ? { bgHex: '#ffffff', borderHex: 'rgba(0,0,0,0.08)', textHex: '#1e293b' }
          : { bgHex: '#17212b', borderHex: 'rgba(255,255,255,0.09)', textHex: '#e2e8f0' };
      }
      if (app === 'whatsapp' || app === 'whatsapp_android') {
        return dark
          ? { bgHex: '#0b141a', borderHex: 'rgba(255,255,255,0.09)', textHex: '#d1d7db' }
          : { bgHex: '#ffffff', borderHex: 'rgba(0,0,0,0.08)', textHex: '#111b21' };
      }
      if (app === 'imessage') {
        return dark
          ? { bgHex: '#000000', borderHex: 'rgba(255,255,255,0.1)', textHex: '#e5e7eb' }
          : { bgHex: '#f6f6f6', borderHex: 'rgba(0,0,0,0.08)', textHex: '#171717' };
      }
      if (app === 'tiktok' || app === 'tiktok_android') {
        return dark
          ? { bgHex: '#000000', borderHex: 'rgba(255,255,255,0.1)', textHex: '#f5f5f5' }
          : { bgHex: '#ffffff', borderHex: 'rgba(0,0,0,0.08)', textHex: '#161823' };
      }
      // messenger
      return dark
        ? { bgHex: '#0a0a0a', borderHex: 'rgba(255,255,255,0.09)', textHex: '#e5e7eb' }
        : { bgHex: '#ffffff', borderHex: 'rgba(0,0,0,0.08)', textHex: '#1c1e21' };
    },
    []
  );

  const navIsDark =
    currentApp === 'telegram' || currentApp === 'telegram_android' ? !telegramLiteMode : isDarkMode;
  const navTheme = getOpenAppNavTheme(currentApp, isDarkMode, telegramLiteMode);

  // Auto-abbreviate iPhone WhatsApp date dividers (e.g. Mar 10, 2026)
  const [whatsappAutoAbbreviateDivider, setWhatsappAutoAbbreviateDivider] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('applet_wa_abbreviate_divider');
      if (saved !== null) return saved === 'true';
    } catch {}
    return true;
  });

  const toggleWhatsappAutoAbbreviateDivider = useCallback(() => {
    setWhatsappAutoAbbreviateDivider((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('applet_wa_abbreviate_divider', String(next));
      } catch {}
      showToast(
        next
          ? 'iPhone WhatsApp Auto-Abbreviate Dividers ON (e.g. Mar 10, 2026)'
          : 'iPhone WhatsApp Auto-Abbreviate Dividers OFF',
        '📅'
      );
      return next;
    });
  }, []);

  // Optional background Live Auto-Generate Users & Chats toggle (with cooldown lock to prevent duplicates)
  const [autoGenerateChatsEnabled, setAutoGenerateChatsEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('applet_auto_gen_chats');
      if (saved !== null) return saved === 'true';
    } catch {}
    return false;
  });
  const lastAutoChatGenAtRef = useRef<number>(0);

  const toggleAutoGenerateChats = useCallback(() => {
    setAutoGenerateChatsEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('applet_auto_gen_chats', String(next));
      } catch {}
      showToast(
        next
          ? 'Live Auto-Generate Users & Chats ON across apps'
          : 'Live Auto-Generate Chats paused',
        next ? '✨' : '⏸️'
      );
      return next;
    });
  }, []);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeStatus, setActiveStatus] = useState(true);
  const [isTyping, setIsTyping] = useState(false);

  // Dark mode + dynamic PWA theme-color effect synchronized with open app color mode
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', navTheme.bgHex);
    }
  }, [isDarkMode, navTheme.bgHex]);

  const effectiveAppName =
    personalAppName.trim() || platformSettings.defaultAppName?.trim() || 'Social Messenger';

  useEffect(() => {
    document.title = effectiveAppName;
  }, [effectiveAppName]);

  const activeWatermarkText =
    platformSettings.watermarkEnabled && platformSettings.watermarkText
      ? platformSettings.watermarkText.trim()
      : '';
  const watermarkScope = platformSettings.watermarkScope || 'both';
  const chatWatermarkText =
    activeWatermarkText && (watermarkScope === 'both' || watermarkScope === 'chat')
      ? activeWatermarkText
      : '';
  const websiteWatermarkText =
    activeWatermarkText && (watermarkScope === 'both' || watermarkScope === 'website')
      ? activeWatermarkText
      : '';

  const refreshMe = useCallback(async (tokenToUse?: string | null) => {
    const t = tokenToUse ?? authToken;
    if (!t) {
      if (!savedResumeAttemptedRef.current) {
        const saved = findSavedAccountForSessionRecovery(getLastUid());
        if (saved?.rememberToken) {
          savedResumeAttemptedRef.current = true;
          try {
            const resumeResp = await fetch('/api/auth/saved-resume', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ uid: saved.uid, rememberToken: saved.rememberToken })
            });
            const resumed = await parseApiJson<{
              token?: string;
              rememberToken?: string;
              user?: AuthUser;
              settings?: PlatformSettings;
              depositMethods?: DepositMethod[];
            }>(resumeResp);
            if (resumeResp.ok && resumed?.token && resumed?.user) {
              setAuthToken(resumed.token);
              setAuthUser(resumed.user);
              if (resumed.settings) setPlatformSettings(resumed.settings);
              if (resumed.depositMethods) setDepositMethods(resumed.depositMethods);
              if (resumed.user.perAppProfiles) setPerAppProfiles(resumed.user.perAppProfiles);
              upsertSavedAccount(resumed.user, resumed.rememberToken || saved.rememberToken);
              try {
                localStorage.setItem('applet_auth_token', resumed.token);
              } catch {}
              setAuthLoading(false);
              return;
            }
          } catch {}
        }
      }
      setAuthLoading(false);
      return;
    }
    try {
      const resp = await fetch('/api/me', {
        headers: { Authorization: `Bearer ${t}` }
      });
      const data = await parseApiJson(resp);
      if (!resp.ok) {
        if (resp.status >= 500) {
          return;
        }
        if (resp.status === 403 && (data.error === 'ACCOUNT_BLOCKED' || data.error === 'ACCOUNT_DISABLED')) {
          showToast(data.message || data.error, '🚫');
          setAuthToken(null);
          setAuthUser(null);
          try {
            localStorage.removeItem('applet_auth_token');
          } catch {}
          return;
        }
        if (resp.status === 401) {
          if (!savedResumeAttemptedRef.current) {
            const saved = findSavedAccountForSessionRecovery(getLastUid());
            if (saved?.rememberToken) {
              savedResumeAttemptedRef.current = true;
              try {
                const resumeResp = await fetch('/api/auth/saved-resume', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ uid: saved.uid, rememberToken: saved.rememberToken })
                });
                const resumed = await parseApiJson<{
                  token?: string;
                  rememberToken?: string;
                  user?: AuthUser;
                  settings?: PlatformSettings;
                  depositMethods?: DepositMethod[];
                }>(resumeResp);
                if (resumeResp.ok && resumed?.token && resumed?.user) {
                  setAuthToken(resumed.token);
                  setAuthUser(resumed.user);
                  if (resumed.settings) setPlatformSettings(resumed.settings);
                  if (resumed.depositMethods) setDepositMethods(resumed.depositMethods);
                  if (resumed.user.perAppProfiles) setPerAppProfiles(resumed.user.perAppProfiles);
                  upsertSavedAccount(resumed.user, resumed.rememberToken || saved.rememberToken);
                  try {
                    localStorage.setItem('applet_auth_token', resumed.token);
                  } catch {}
                  return;
                }
              } catch {}
            }
          }
          setAuthToken(null);
          setAuthUser(null);
          try {
            localStorage.removeItem('applet_auth_token');
          } catch {}
          return;
        }
        return;
      }
      savedResumeAttemptedRef.current = false;
      setAuthUser(data.user);
      if (data.settings) setPlatformSettings(data.settings);
      if (data.depositMethods) setDepositMethods(data.depositMethods);
      if (data.myDeposits) setMyDeposits(data.myDeposits);
      if (data.user && isAccountSavedOnDevice(data.user.uid)) {
        upsertSavedAccount(data.user);
      }
    } catch {
      // ignore transient network errors without deleting auth token or saved accounts
    } finally {
      setAuthLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    refreshMe(authToken);
  }, [authToken, refreshMe]);

  const LEGACY_STATIC_AVATAR =
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80';
  const effectiveAccountName =
    authUser?.displayName?.trim() || generateDefaultStarterName(authUser?.email) || DEFAULT_PROFILE_NAME;
  const effectiveAccountAvatar =
    authUser?.photoUrl && authUser.photoUrl !== LEGACY_STATIC_AVATAR
      ? authUser.photoUrl
      : defaultRandomAvatar;

  const personalUser: User = {
    ...CURRENT_USER,
    name: personalChatterName || effectiveAccountName,
    avatar: personalChatterAvatar || effectiveAccountAvatar
  };

  const getPersonalUserForApp = useCallback(
    (appType: AppType): User => getAppDisplayProfile(appType, personalUser, perAppProfiles),
    [personalUser, perAppProfiles]
  );

  const collectUsedAvatars = useCallback((): string[] => {
    return [
      ...conversations.map((c) => c.participant.avatar),
      ...whatsappChats.map((c) => c.avatarUrl || ''),
      ...telegramChats.map((c) => c.avatarUrl || ''),
      ...imessageChats.map((c) => c.avatarUrl || ''),
      ...tiktokChats.map((c) => c.avatarUrl || ''),
      ...whatsappAndroidChats.map((c) => c.avatarUrl || ''),
      ...tiktokAndroidChats.map((c) => c.avatarUrl || ''),
      ...telegramAndroidChats.map((c) => c.avatarUrl || ''),
      ...recommendedFriends.map((u) => u.avatar),
      ...moreUsers.map((u) => u.avatar)
    ].filter(Boolean);
  }, [
    conversations,
    whatsappChats,
    telegramChats,
    imessageChats,
    tiktokChats,
    whatsappAndroidChats,
    tiktokAndroidChats,
    telegramAndroidChats,
    recommendedFriends,
    moreUsers
  ]);

  const buildFreshUserStarterWorkspace = (user: AuthUser) => {
    const starterProfileName =
      user.displayName?.trim() || generateDefaultStarterName(user.email) || DEFAULT_PROFILE_NAME;
    const starterProfileAvatar =
      user.photoUrl && user.photoUrl !== LEGACY_STATIC_AVATAR
        ? user.photoUrl
        : getRandomAvatarUrl();

    const starterHandle = `@${starterProfileName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}`;

    const starterTikTokProfile: TikTokProfileState = {
      ...INITIAL_TIKTOK_PROFILE,
      displayName: starterProfileName,
      handle: starterHandle,
      avatarUrl: starterProfileAvatar,
      followingCount: '0',
      followersCount: '0',
      likesCount: '0',
      bioLines: ['New profile — create a chat to start messaging'],
      posts: []
    };

    const starterTikTokAndroidProfile: TikTokProfileState = {
      ...INITIAL_ANDROID_TIKTOK_PROFILE,
      displayName: starterProfileName,
      handle: starterHandle,
      avatarUrl: starterProfileAvatar,
      followingCount: '0',
      followersCount: '0',
      likesCount: '0',
      bioLines: ['New profile — create a chat to start messaging'],
      posts: []
    };

    return {
      conversations: [] as Conversation[],
      whatsappChats: [] as WhatsAppChat[],
      telegramChats: [] as TelegramChat[],
      imessageChats: [] as IMessageChat[],
      tiktokChats: [] as TikTokChat[],
      tiktokProfile: starterTikTokProfile,
      whatsappAndroidChats: [] as WhatsAppChat[],
      tiktokAndroidChats: [] as TikTokChat[],
      tiktokAndroidProfile: starterTikTokAndroidProfile,
      telegramAndroidChats: [] as TelegramChat[],
      stories: [] as Story[],
      whatsappStories: [] as Story[],
      telegramStories: [] as Story[],
      whatsappAndroidStories: [] as Story[],
      telegramAndroidStories: [] as Story[],
      notifications: [] as NotificationItem[],
      recommendedFriends: [] as User[],
      moreUsers: [] as User[]
    };
  };

  // Persist Stay-In-Chat navigation locally immediately
  useEffect(() => {
    const navState: ActiveWorkspaceState = {
      currentApp,
      currentScreen,
      activeTab,
      selectedChatId,
      whatsappScreen,
      selectedWhatsAppChatId,
      telegramScreen,
      selectedTelegramChatId,
      imessageScreen,
      selectedIMessageChatId,
      tiktokScreen,
      selectedTikTokChatId,
      whatsappAndroidScreen,
      selectedWhatsAppAndroidChatId,
      tiktokAndroidScreen,
      selectedTikTokAndroidChatId,
      telegramAndroidScreen,
      selectedTelegramAndroidChatId
    };
    try {
      localStorage.setItem('applet_active_state', JSON.stringify(navState));
      localStorage.setItem('applet_current_app', currentApp);
    } catch {}
  }, [
    currentApp,
    currentScreen,
    activeTab,
    selectedChatId,
    whatsappScreen,
    selectedWhatsAppChatId,
    telegramScreen,
    selectedTelegramChatId,
    imessageScreen,
    selectedIMessageChatId,
    tiktokScreen,
    selectedTikTokChatId,
    whatsappAndroidScreen,
    selectedWhatsAppAndroidChatId,
    tiktokAndroidScreen,
    selectedTikTokAndroidChatId,
    telegramAndroidScreen,
    selectedTelegramAndroidChatId
  ]);

  const flushWorkspaceSave = useCallback(
    async (
      overridePatch?: {
        conversations?: Conversation[];
        whatsappChats?: WhatsAppChat[];
        telegramChats?: TelegramChat[];
        imessageChats?: IMessageChat[];
        tiktokChats?: TikTokChat[];
        tiktokProfile?: TikTokProfileState;
        whatsappAndroidChats?: WhatsAppChat[];
        tiktokAndroidChats?: TikTokChat[];
        tiktokAndroidProfile?: TikTokProfileState;
        telegramAndroidChats?: TelegramChat[];
        stories?: Story[];
        whatsappStories?: Story[];
        telegramStories?: Story[];
        whatsappAndroidStories?: Story[];
        telegramAndroidStories?: Story[];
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
      },
      showSavedToast = false
    ) => {
      if (!authToken || !authUser?.uid) return;
      if (workspaceLoadedUidRef.current !== authUser.uid) return;

      const payload = {
        conversations: overridePatch?.conversations ?? conversations,
        whatsappChats: overridePatch?.whatsappChats ?? whatsappChats,
        telegramChats: overridePatch?.telegramChats ?? telegramChats,
        imessageChats: overridePatch?.imessageChats ?? imessageChats,
        tiktokChats: overridePatch?.tiktokChats ?? tiktokChats,
        tiktokProfile: overridePatch?.tiktokProfile ?? tiktokProfile,
        whatsappAndroidChats: overridePatch?.whatsappAndroidChats ?? whatsappAndroidChats,
        tiktokAndroidChats: overridePatch?.tiktokAndroidChats ?? tiktokAndroidChats,
        tiktokAndroidProfile: overridePatch?.tiktokAndroidProfile ?? tiktokAndroidProfile,
        telegramAndroidChats: overridePatch?.telegramAndroidChats ?? telegramAndroidChats,
        stories: overridePatch?.stories ?? stories,
        whatsappStories: overridePatch?.whatsappStories ?? whatsappStories,
        telegramStories: overridePatch?.telegramStories ?? telegramStories,
        whatsappAndroidStories: overridePatch?.whatsappAndroidStories ?? whatsappAndroidStories,
        telegramAndroidStories: overridePatch?.telegramAndroidStories ?? telegramAndroidStories,
        notifications: overridePatch?.notifications ?? notifications,
        recommendedFriends: overridePatch?.recommendedFriends ?? recommendedFriends,
        moreUsers: overridePatch?.moreUsers ?? moreUsers,
        personalChatterAvatar: overridePatch?.personalChatterAvatar ?? personalChatterAvatar,
        personalChatterName: overridePatch?.personalChatterName ?? personalChatterName,
        personalAppName: overridePatch?.personalAppName ?? personalAppName,
        perAppProfiles: overridePatch?.perAppProfiles ?? perAppProfiles,
        autoCreateDivider: overridePatch?.autoCreateDivider ?? autoCreateDivider,
        whatsappAutoAbbreviateDivider:
          overridePatch?.whatsappAutoAbbreviateDivider ?? whatsappAutoAbbreviateDivider,
        activeState: {
          currentApp,
          currentScreen,
          activeTab,
          selectedChatId,
          whatsappScreen,
          selectedWhatsAppChatId,
          telegramScreen,
          selectedTelegramChatId,
          imessageScreen,
          selectedIMessageChatId,
          tiktokScreen,
          selectedTikTokChatId,
          whatsappAndroidScreen,
          selectedWhatsAppAndroidChatId,
          tiktokAndroidScreen,
          selectedTikTokAndroidChatId,
          telegramAndroidScreen,
          selectedTelegramAndroidChatId,
          ...(overridePatch?.activeState || {})
        },
        updatedAt: Date.now()
      };

      // Always keep a device-local workspace snapshot (including all created & joined group chats)
      const deviceKey = `applet_device_workspace_${authUser.uid}`;
      try {
        localStorage.setItem(deviceKey, JSON.stringify(payload));
      } catch {
        // Quota-safe retry trimming only oversized inline data:image/* strings > 64KB
        try {
          const trimHeavyInline = (obj: unknown): unknown =>
            JSON.parse(
              JSON.stringify(obj, (_k, v) =>
                typeof v === 'string' && v.startsWith('data:image/') && v.length > 65536 ? '' : v
              )
            );
          localStorage.setItem(deviceKey, JSON.stringify(trimHeavyInline(payload)));
        } catch {}
      }

      const serverReq = fetch('/api/workspace', {
        method: 'PUT',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ workspace: payload })
      }).catch(() => {});

      const firestoreReq = saveWorkspaceToFirestore(payload).catch(() => {});
      await Promise.all([serverReq, firestoreReq]);

      if (showSavedToast) {
        showToast('Chat saved & synced across all your devices!', '💾');
      }
    },
    [
      authToken,
      authUser?.uid,
      conversations,
      whatsappChats,
      telegramChats,
      imessageChats,
      tiktokChats,
      tiktokProfile,
      whatsappAndroidChats,
      tiktokAndroidChats,
      tiktokAndroidProfile,
      telegramAndroidChats,
      stories,
      whatsappStories,
      telegramStories,
      whatsappAndroidStories,
      telegramAndroidStories,
      notifications,
      recommendedFriends,
      moreUsers,
      personalChatterAvatar,
      personalChatterName,
      personalAppName,
      perAppProfiles,
      autoCreateDivider,
      whatsappAutoAbbreviateDivider,
      currentApp,
      currentScreen,
      activeTab,
      selectedChatId,
      whatsappScreen,
      selectedWhatsAppChatId,
      telegramScreen,
      selectedTelegramChatId,
      imessageScreen,
      selectedIMessageChatId,
      tiktokScreen,
      selectedTikTokChatId,
      whatsappAndroidScreen,
      selectedWhatsAppAndroidChatId,
      tiktokAndroidScreen,
      selectedTikTokAndroidChatId,
      telegramAndroidScreen,
      selectedTelegramAndroidChatId
    ]
  );

  // Strict per-user workspace isolation + cross-device sync (Server API + Firestore)
  useEffect(() => {
    if (!authToken || !authUser?.uid) {
      workspaceLoadedUidRef.current = null;
      return;
    }

    let cancelled = false;
    const targetUid = authUser.uid;
    workspaceLoadedUidRef.current = null;

    (async () => {
      try {
        const [serverResp, cloudWs] = await Promise.all([
          fetch('/api/workspace', {
            headers: { Authorization: `Bearer ${authToken}` }
          }).catch(() => null),
          loadWorkspaceFromFirestore().catch(() => null)
        ]);
        const data = serverResp ? await parseApiJson<{ workspace?: any }>(serverResp) : {};
        if (cancelled) return;

        const parseTimestampMs = (rawTs: unknown): number => {
          if (typeof rawTs === 'number' && Number.isFinite(rawTs)) return rawTs;
          if (typeof rawTs === 'string' && rawTs.trim()) {
            const num = Number(rawTs);
            if (Number.isFinite(num)) return num;
            const parsedMs = Date.parse(rawTs);
            return Number.isFinite(parsedMs) ? parsedMs : 0;
          }
          if (rawTs && typeof rawTs === 'object') {
            const anyTs = rawTs as { toMillis?: () => number; seconds?: number };
            if (typeof anyTs.toMillis === 'function') return anyTs.toMillis();
            if (typeof anyTs.seconds === 'number') return anyTs.seconds * 1000;
          }
          return 0;
        };

        const serverWs = serverResp && serverResp.ok && data?.workspace ? data.workspace : null;
        let deviceWs: any = null;
        try {
          const rawDevice = localStorage.getItem(`applet_device_workspace_${targetUid}`);
          if (rawDevice) {
            deviceWs = JSON.parse(rawDevice);
          }
        } catch {}
        const candidatesWs = [serverWs, cloudWs, deviceWs].filter(
          (candidate) => candidate && Array.isArray(candidate.conversations)
        );
        let ws: any = null;
        if (candidatesWs.length > 0) {
          ws = candidatesWs.reduce((latest, curr) =>
            parseTimestampMs(curr.updatedAt) > parseTimestampMs(latest.updatedAt) ? curr : latest
          );
        }

        const isCrystalDemo = authUser.email.toLowerCase() === 'crystalmorrison91@gmail.com';
        if (ws && Array.isArray(ws.conversations)) {
          const nextConvs: Conversation[] = ws.conversations;
          const nextWa: WhatsAppChat[] = Array.isArray(ws.whatsappChats)
            ? ws.whatsappChats
            : isCrystalDemo
              ? INITIAL_WHATSAPP_CHATS
              : [];
          const nextTg: TelegramChat[] = Array.isArray(ws.telegramChats)
            ? ws.telegramChats
            : isCrystalDemo
              ? INITIAL_TELEGRAM_CHATS
              : [];
          const nextIm: IMessageChat[] = Array.isArray(ws.imessageChats)
            ? ws.imessageChats
            : isCrystalDemo
              ? INITIAL_IMESSAGE_CHATS
              : [];
          const nextTt: TikTokChat[] = Array.isArray(ws.tiktokChats)
            ? ws.tiktokChats
            : isCrystalDemo
              ? INITIAL_TIKTOK_CHATS
              : [];
          const nextWaAndroid: WhatsAppChat[] = Array.isArray(ws.whatsappAndroidChats)
            ? ws.whatsappAndroidChats
            : isCrystalDemo
              ? INITIAL_ANDROID_WHATSAPP_CHATS
              : [];
          const nextTtAndroid: TikTokChat[] = Array.isArray(ws.tiktokAndroidChats)
            ? ws.tiktokAndroidChats
            : isCrystalDemo
              ? INITIAL_ANDROID_TIKTOK_CHATS
              : [];
          const nextTgAndroid: TelegramChat[] = Array.isArray(ws.telegramAndroidChats)
            ? ws.telegramAndroidChats
            : isCrystalDemo
              ? INITIAL_ANDROID_TELEGRAM_CHATS
              : [];

          const loadedRawName =
            typeof ws.personalChatterName === 'string' ? ws.personalChatterName : '';
          const loadedRawAvatar =
            typeof ws.personalChatterAvatar === 'string' ? ws.personalChatterAvatar : '';
          const mergedPerApp: PerAppProfilesMap = {
            ...(authUser?.perAppProfiles || {}),
            ...((ws.perAppProfiles as PerAppProfilesMap) || {})
          };
          const resolvedFallbackName =
            loadedRawName ||
            authUser?.displayName?.trim() ||
            generateDefaultStarterName(authUser?.email) ||
            DEFAULT_PROFILE_NAME;
          const resolvedFallbackAvatar =
            loadedRawAvatar ||
            (authUser?.photoUrl && authUser.photoUrl !== LEGACY_STATIC_AVATAR
              ? authUser.photoUrl
              : defaultRandomAvatar);
          const ttCustom = mergedPerApp.tiktok;
          const ttAndCustom = mergedPerApp.tiktok_android;
          const normalizedTikTokProfile: TikTokProfileState = ws.tiktokProfile
            ? {
                ...INITIAL_TIKTOK_PROFILE,
                ...ws.tiktokProfile,
                displayName:
                  ttCustom?.displayName?.trim() ||
                  (!ws.tiktokProfile.displayName || ws.tiktokProfile.displayName === 'Taneisha Lindsey'
                    ? resolvedFallbackName
                    : ws.tiktokProfile.displayName),
                handle:
                  ttCustom?.handle?.trim() ||
                  (!ws.tiktokProfile.handle || ws.tiktokProfile.handle === '@taneyy.lind'
                    ? `@${resolvedFallbackName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}`
                    : ws.tiktokProfile.handle),
                avatarUrl:
                  ttCustom?.photoUrl?.trim() ||
                  (ws.tiktokProfile.avatarUrl && ws.tiktokProfile.avatarUrl !== AVATARS.rec1
                    ? ws.tiktokProfile.avatarUrl
                    : resolvedFallbackAvatar)
              }
            : {
                ...INITIAL_TIKTOK_PROFILE,
                displayName: ttCustom?.displayName?.trim() || resolvedFallbackName,
                handle:
                  ttCustom?.handle?.trim() ||
                  `@${resolvedFallbackName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}`,
                avatarUrl: ttCustom?.photoUrl?.trim() || resolvedFallbackAvatar
              };

          const normalizedTikTokAndroidProfile: TikTokProfileState = ws.tiktokAndroidProfile
            ? {
                ...INITIAL_ANDROID_TIKTOK_PROFILE,
                ...ws.tiktokAndroidProfile,
                displayName:
                  ttAndCustom?.displayName?.trim() ||
                  ws.tiktokAndroidProfile.displayName ||
                  resolvedFallbackName,
                handle:
                  ttAndCustom?.handle?.trim() ||
                  ws.tiktokAndroidProfile.handle ||
                  `@${resolvedFallbackName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}`,
                avatarUrl:
                  ttAndCustom?.photoUrl?.trim() ||
                  ws.tiktokAndroidProfile.avatarUrl ||
                  resolvedFallbackAvatar
              }
            : {
                ...INITIAL_ANDROID_TIKTOK_PROFILE,
                displayName: ttAndCustom?.displayName?.trim() || resolvedFallbackName,
                handle:
                  ttAndCustom?.handle?.trim() ||
                  `@${resolvedFallbackName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}`,
                avatarUrl: ttAndCustom?.photoUrl?.trim() || resolvedFallbackAvatar
              };

          setConversations(nextConvs);
          setWhatsappChats(nextWa);
          setTelegramChats(nextTg);
          setImessageChats(nextIm);
          setTiktokChats(nextTt);
          setTiktokProfile(normalizedTikTokProfile);
          setWhatsappAndroidChats(nextWaAndroid);
          setTiktokAndroidChats(nextTtAndroid);
          setTiktokAndroidProfile(normalizedTikTokAndroidProfile);
          setTelegramAndroidChats(nextTgAndroid);
          setStories(Array.isArray(ws.stories) ? ws.stories : []);
          setWhatsappStories(Array.isArray(ws.whatsappStories) ? ws.whatsappStories : []);
          setTelegramStories(Array.isArray(ws.telegramStories) ? ws.telegramStories : []);
          setWhatsappAndroidStories(
            Array.isArray(ws.whatsappAndroidStories) ? ws.whatsappAndroidStories : []
          );
          setTelegramAndroidStories(
            Array.isArray(ws.telegramAndroidStories) ? ws.telegramAndroidStories : []
          );
          setNotifications(Array.isArray(ws.notifications) ? ws.notifications : []);
          setRecommendedFriends(
            Array.isArray(ws.recommendedFriends)
              ? ws.recommendedFriends
              : isCrystalDemo
                ? generateRandomUsers(4, [resolvedFallbackName], 'rec')
                : []
          );
          setMoreUsers(
            Array.isArray(ws.moreUsers)
              ? ws.moreUsers
              : isCrystalDemo
                ? generateRandomUsers(6, [resolvedFallbackName], 'more')
                : []
          );
          setPersonalChatterAvatar(loadedRawAvatar);
          setPersonalChatterName(loadedRawName);
          setPersonalAppName(typeof ws.personalAppName === 'string' ? ws.personalAppName : '');
          setPerAppProfiles(mergedPerApp);
          setAutoCreateDivider(Boolean(ws.autoCreateDivider));
          if (typeof ws.whatsappAutoAbbreviateDivider === 'boolean') {
            setWhatsappAutoAbbreviateDivider(ws.whatsappAutoAbbreviateDivider);
          }

          const savedActive: Partial<ActiveWorkspaceState> = {
            ...readLocalActiveState(),
            ...(ws.activeState || {})
          };

          if (isValidAppType(savedActive.currentApp)) {
            setCurrentApp(savedActive.currentApp);
          }

          const targetMsgId =
            savedActive.selectedChatId && nextConvs.some((c) => c.id === savedActive.selectedChatId)
              ? savedActive.selectedChatId
              : nextConvs[0]?.id || '';
          setSelectedChatId(targetMsgId);
          setCurrentScreen(
            savedActive.currentScreen === 'conversation' && Boolean(targetMsgId)
              ? 'conversation'
              : 'inbox'
          );
          if (
            savedActive.activeTab === 'chats' ||
            savedActive.activeTab === 'stories' ||
            savedActive.activeTab === 'notifications' ||
            savedActive.activeTab === 'menu'
          ) {
            setActiveTab(savedActive.activeTab);
          }

          const targetWaId =
            savedActive.selectedWhatsAppChatId && nextWa.some((c) => c.id === savedActive.selectedWhatsAppChatId)
              ? savedActive.selectedWhatsAppChatId
              : nextWa[0]?.id || '';
          setSelectedWhatsAppChatId(targetWaId);
          setWhatsappScreen(
            savedActive.whatsappScreen === 'conversation' && Boolean(targetWaId)
              ? 'conversation'
              : 'chats'
          );

          const targetTgId =
            savedActive.selectedTelegramChatId && nextTg.some((c) => c.id === savedActive.selectedTelegramChatId)
              ? savedActive.selectedTelegramChatId
              : nextTg[0]?.id || '';
          setSelectedTelegramChatId(targetTgId);
          setTelegramScreen(
            savedActive.telegramScreen === 'conversation' && Boolean(targetTgId)
              ? 'conversation'
              : 'chats'
          );

          const targetImId =
            savedActive.selectedIMessageChatId && nextIm.some((c) => c.id === savedActive.selectedIMessageChatId)
              ? savedActive.selectedIMessageChatId
              : nextIm[0]?.id || '';
          setSelectedIMessageChatId(targetImId);
          setImessageScreen(
            savedActive.imessageScreen === 'conversation' && Boolean(targetImId)
              ? 'conversation'
              : 'chats'
          );

          const targetTtId =
            savedActive.selectedTikTokChatId && nextTt.some((c) => c.id === savedActive.selectedTikTokChatId)
              ? savedActive.selectedTikTokChatId
              : nextTt[0]?.id || '';
          setSelectedTikTokChatId(targetTtId);
          setTiktokScreen(
            savedActive.tiktokScreen === 'conversation' && Boolean(targetTtId)
              ? 'conversation'
              : savedActive.tiktokScreen === 'profile'
                ? 'profile'
                : 'inbox'
          );

          const targetWaAndId =
            savedActive.selectedWhatsAppAndroidChatId &&
            nextWaAndroid.some((c) => c.id === savedActive.selectedWhatsAppAndroidChatId)
              ? savedActive.selectedWhatsAppAndroidChatId
              : nextWaAndroid[0]?.id || '';
          setSelectedWhatsAppAndroidChatId(targetWaAndId);
          setWhatsappAndroidScreen(
            savedActive.whatsappAndroidScreen === 'conversation' && Boolean(targetWaAndId)
              ? 'conversation'
              : 'chats'
          );

          const targetTtAndId =
            savedActive.selectedTikTokAndroidChatId &&
            nextTtAndroid.some((c) => c.id === savedActive.selectedTikTokAndroidChatId)
              ? savedActive.selectedTikTokAndroidChatId
              : nextTtAndroid[0]?.id || '';
          setSelectedTikTokAndroidChatId(targetTtAndId);
          setTiktokAndroidScreen(
            savedActive.tiktokAndroidScreen === 'conversation' && Boolean(targetTtAndId)
              ? 'conversation'
              : savedActive.tiktokAndroidScreen === 'profile'
                ? 'profile'
                : 'inbox'
          );

          const targetTgAndId =
            savedActive.selectedTelegramAndroidChatId &&
            nextTgAndroid.some((c) => c.id === savedActive.selectedTelegramAndroidChatId)
              ? savedActive.selectedTelegramAndroidChatId
              : nextTgAndroid[0]?.id || '';
          setSelectedTelegramAndroidChatId(targetTgAndId);
          setTelegramAndroidScreen(
            savedActive.telegramAndroidScreen === 'conversation' && Boolean(targetTgAndId)
              ? 'conversation'
              : 'chats'
          );
        } else if (authUser.email.toLowerCase() === 'crystalmorrison91@gmail.com') {
          setConversations(INITIAL_CONVERSATIONS);
          setWhatsappChats(INITIAL_WHATSAPP_CHATS);
          setTelegramChats(INITIAL_TELEGRAM_CHATS);
          setImessageChats(INITIAL_IMESSAGE_CHATS);
          setTiktokChats(INITIAL_TIKTOK_CHATS);
          setTiktokProfile(INITIAL_TIKTOK_PROFILE);
          setWhatsappAndroidChats(INITIAL_ANDROID_WHATSAPP_CHATS);
          setTiktokAndroidChats(INITIAL_ANDROID_TIKTOK_CHATS);
          setTiktokAndroidProfile(INITIAL_ANDROID_TIKTOK_PROFILE);
          setTelegramAndroidChats(INITIAL_ANDROID_TELEGRAM_CHATS);
          setStories(STORIES_DATA);
          setWhatsappStories(STORIES_DATA.slice(0, 3));
          setTelegramStories(STORIES_DATA.slice(0, 3));
          setWhatsappAndroidStories(STORIES_DATA.slice(0, 3));
          setTelegramAndroidStories(STORIES_DATA.slice(0, 3));
          setNotifications(INITIAL_NOTIFICATIONS);
          setRecommendedFriends(RECOMMENDED_FRIENDS);
          setMoreUsers(MORE_PEOPLE_USERS);
          setPersonalChatterAvatar('');
          setPersonalChatterName('');
          setPersonalAppName('');
          setAutoCreateDivider(false);
          setSelectedChatId('paska');
          setSelectedWhatsAppChatId('alvin');
          setSelectedTelegramChatId('zara');
          setSelectedIMessageChatId('usa-512');
          setSelectedTikTokChatId('dollar-wane');
          setSelectedWhatsAppAndroidChatId('wa-and-606');
          setSelectedTikTokAndroidChatId('tt-and-misslyn');
          setSelectedTelegramAndroidChatId('tg-and-elena');
        } else {
          const starter = buildFreshUserStarterWorkspace(authUser);
          setConversations(starter.conversations);
          setWhatsappChats(starter.whatsappChats);
          setTelegramChats(starter.telegramChats);
          setImessageChats(starter.imessageChats);
          setTiktokChats(starter.tiktokChats);
          setTiktokProfile(starter.tiktokProfile);
          setWhatsappAndroidChats(starter.whatsappAndroidChats);
          setTiktokAndroidChats(starter.tiktokAndroidChats);
          setTiktokAndroidProfile(starter.tiktokAndroidProfile);
          setTelegramAndroidChats(starter.telegramAndroidChats);
          setStories(starter.stories);
          setWhatsappStories(starter.whatsappStories);
          setTelegramStories(starter.telegramStories);
          setWhatsappAndroidStories(starter.whatsappAndroidStories);
          setTelegramAndroidStories(starter.telegramAndroidStories);
          setNotifications(starter.notifications);
          setRecommendedFriends(starter.recommendedFriends);
          setMoreUsers(starter.moreUsers);
          setPersonalChatterAvatar('');
          setPersonalChatterName('');
          setPersonalAppName('');
          setPerAppProfiles(authUser.perAppProfiles || {});
          setAutoCreateDivider(false);
          setSelectedChatId(starter.conversations[0]?.id || '');
          setSelectedWhatsAppChatId(starter.whatsappChats[0]?.id || '');
          setSelectedTelegramChatId(starter.telegramChats[0]?.id || '');
          setSelectedIMessageChatId(starter.imessageChats[0]?.id || '');
          setSelectedTikTokChatId(starter.tiktokChats[0]?.id || '');
          setSelectedWhatsAppAndroidChatId(starter.whatsappAndroidChats[0]?.id || '');
          setSelectedTikTokAndroidChatId(starter.tiktokAndroidChats[0]?.id || '');
          setSelectedTelegramAndroidChatId(starter.telegramAndroidChats[0]?.id || '');
          setCurrentScreen('inbox');
          setWhatsappScreen('chats');
          setTelegramScreen('chats');
          setImessageScreen('chats');
          setTiktokScreen('inbox');
          setWhatsappAndroidScreen('chats');
          setTiktokAndroidScreen('inbox');
          setTelegramAndroidScreen('chats');
        }
      } catch {
        // Keep current memory state cleanly if offline
      } finally {
        if (!cancelled) {
          workspaceLoadedUidRef.current = targetUid;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken, authUser?.uid]);

  // Debounced per-user workspace persistence (guarded by loaded UID ref so accounts never bleed)
  useEffect(() => {
    if (!authToken || !authUser?.uid) return;
    if (workspaceLoadedUidRef.current !== authUser.uid) return;

    const timer = setTimeout(() => {
      void flushWorkspaceSave();
    }, 550);

    return () => clearTimeout(timer);
  }, [
    authToken,
    authUser?.uid,
    conversations,
    whatsappChats,
    telegramChats,
    imessageChats,
    tiktokChats,
    tiktokProfile,
    whatsappAndroidChats,
    tiktokAndroidChats,
    tiktokAndroidProfile,
    telegramAndroidChats,
    stories,
    whatsappStories,
    telegramStories,
    whatsappAndroidStories,
    telegramAndroidStories,
    notifications,
    recommendedFriends,
    moreUsers,
    personalChatterAvatar,
    personalChatterName,
    personalAppName,
    perAppProfiles,
    autoCreateDivider,
    whatsappAutoAbbreviateDivider,
    currentApp,
    currentScreen,
    activeTab,
    selectedChatId,
    whatsappScreen,
    selectedWhatsAppChatId,
    telegramScreen,
    selectedTelegramChatId,
    imessageScreen,
    selectedIMessageChatId,
    tiktokScreen,
    selectedTikTokChatId,
    whatsappAndroidScreen,
    selectedWhatsAppAndroidChatId,
    tiktokAndroidScreen,
    selectedTikTokAndroidChatId,
    telegramAndroidScreen,
    selectedTelegramAndroidChatId,
    flushWorkspaceSave
  ]);

  // Flush unsaved chat state on pagehide / beforeunload / visibility hidden
  useEffect(() => {
    const onPageHideOrHide = (ev: Event) => {
      if (document.visibilityState === 'hidden' || ev.type === 'pagehide' || ev.type === 'beforeunload') {
        void flushWorkspaceSave();
      }
    };
    window.addEventListener('pagehide', onPageHideOrHide);
    window.addEventListener('beforeunload', onPageHideOrHide);
    document.addEventListener('visibilitychange', onPageHideOrHide);
    return () => {
      window.removeEventListener('pagehide', onPageHideOrHide);
      window.removeEventListener('beforeunload', onPageHideOrHide);
      document.removeEventListener('visibilitychange', onPageHideOrHide);
    };
  }, [flushWorkspaceSave]);

  // Auto-update "People you may know" & "More users to chat with" periodically and when low
  const handleRefreshDiscovery = useCallback(() => {
    const exclude = [
      ...conversations.map((c) => c.participant.name),
      ...recommendedFriends.map((u) => u.name),
      ...moreUsers.map((u) => u.name)
    ];
    const used = collectUsedAvatars();
    const nextRecs = generateRandomUsers(4, exclude, 'rec', used);
    const nextMore = generateRandomUsers(
      6,
      [...exclude, ...nextRecs.map((u) => u.name)],
      'more',
      [...used, ...nextRecs.map((u) => u.avatar)]
    );
    setRecommendedFriends(nextRecs);
    setMoreUsers(nextMore);
  }, [conversations, recommendedFriends, moreUsers, collectUsedAvatars]);

  useEffect(() => {
    if (!authUser?.uid || workspaceLoadedUidRef.current !== authUser.uid) return;
    const used = collectUsedAvatars();
    if (recommendedFriends.length < 3) {
      const exclude = conversations.map((c) => c.participant.name);
      setRecommendedFriends((prev) => [
        ...prev,
        ...generateRandomUsers(4 - prev.length, exclude, 'rec', used)
      ]);
    }
    if (moreUsers.length < 4) {
      const exclude = conversations.map((c) => c.participant.name);
      setMoreUsers((prev) => [
        ...prev,
        ...generateRandomUsers(6 - prev.length, exclude, 'more', used)
      ]);
    }
  }, [authUser?.uid, recommendedFriends.length, moreUsers.length, conversations, collectUsedAvatars]);

  useEffect(() => {
    if (!authToken || !authUser?.uid) return;
    const timer = setInterval(() => {
      setRecommendedFriends((prev) => {
        const refreshed = generateRandomUsers(1, prev.map((u) => u.name), 'rec')[0];
        return [refreshed, ...prev.slice(0, 3)];
      });
      setMoreUsers((prev) => {
        const refreshed = generateRandomUsers(1, prev.map((u) => u.name), 'more')[0];
        return [refreshed, ...prev.slice(0, 5)];
      });
      // Organic view count tick on user's own active stories
      setStories((prev) =>
        prev.map((s) =>
          s.isMine && Math.random() > 0.35
            ? { ...s, viewsCount: (s.viewsCount ?? 1) + 1 }
            : s
        )
      );
      setWhatsappStories((prev) =>
        prev.map((s) =>
          s.isMine && Math.random() > 0.35
            ? { ...s, viewsCount: (s.viewsCount ?? 1) + 1 }
            : s
        )
      );
      setTelegramStories((prev) =>
        prev.map((s) =>
          s.isMine && Math.random() > 0.35
            ? { ...s, viewsCount: (s.viewsCount ?? 1) + 1 }
            : s
        )
      );
      setWhatsappAndroidStories((prev) =>
        prev.map((s) =>
          s.isMine && Math.random() > 0.35
            ? { ...s, viewsCount: (s.viewsCount ?? 1) + 1 }
            : s
        )
      );
      setTelegramAndroidStories((prev) =>
        prev.map((s) =>
          s.isMine && Math.random() > 0.35
            ? { ...s, viewsCount: (s.viewsCount ?? 1) + 1 }
            : s
        )
      );
    }, 35000);
    return () => clearInterval(timer);
  }, [authToken, authUser?.uid]);

  const handleUpdatePersonalProfile = async (updates: {
    name?: string;
    avatar?: string;
    handle?: string;
    scope?: 'app' | 'all';
    appType?: AppType;
    resetToGlobal?: boolean;
  }) => {
    // 1. Optional per-app reset to global default
    if (updates.resetToGlobal && updates.appType) {
      const targetApp = updates.appType;
      const nextMap: PerAppProfilesMap = { ...perAppProfiles };
      delete nextMap[targetApp];
      setPerAppProfiles(nextMap);

      if (targetApp === 'tiktok') {
        setTiktokProfile((prev) => ({
          ...prev,
          displayName: personalUser.name,
          avatarUrl: personalUser.avatar,
          handle: `@${personalUser.name.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}`
        }));
      } else if (targetApp === 'tiktok_android') {
        setTiktokAndroidProfile((prev) => ({
          ...prev,
          displayName: personalUser.name,
          avatarUrl: personalUser.avatar,
          handle: `@${personalUser.name.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}`
        }));
      }

      showToast(`${getAppDisplayLabel(targetApp)} reset to global profile`, '🔄');
      void flushWorkspaceSave({ perAppProfiles: nextMap });

      if (authToken && authUser) {
        try {
          const resp = await fetch('/api/me', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`
            },
            body: JSON.stringify({ perAppProfiles: nextMap })
          });
          const data = await parseApiJson<{ user?: AuthUser }>(resp);
          if (resp.ok && data?.user) {
            setAuthUser(data.user);
            if (isAccountSavedOnDevice(data.user.uid)) {
              upsertSavedAccount(data.user);
            }
          }
          await syncUserProfileToFirestore({ perAppProfiles: nextMap });
        } catch {}
      }
      return;
    }

    // 2. Optional single-app profile override
    if (updates.scope === 'app' && updates.appType) {
      const targetApp = updates.appType;
      const prevEntry = perAppProfiles[targetApp] || {};
      const nextEntry: AppProfileOverride = {
        ...prevEntry,
        ...(updates.name !== undefined ? { displayName: updates.name.trim() || DEFAULT_PROFILE_NAME } : {}),
        ...(updates.avatar !== undefined ? { photoUrl: updates.avatar.trim() || defaultRandomAvatar } : {}),
        ...(updates.handle !== undefined ? { handle: updates.handle.trim() } : {})
      };
      const nextMap: PerAppProfilesMap = {
        ...perAppProfiles,
        [targetApp]: nextEntry
      };
      setPerAppProfiles(nextMap);

      if (targetApp === 'tiktok') {
        setTiktokProfile((prev) => ({
          ...prev,
          ...(nextEntry.displayName ? { displayName: nextEntry.displayName } : {}),
          ...(nextEntry.photoUrl ? { avatarUrl: nextEntry.photoUrl } : {}),
          ...(nextEntry.handle
            ? { handle: nextEntry.handle }
            : nextEntry.displayName
              ? { handle: `@${nextEntry.displayName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}` }
              : {})
        }));
      } else if (targetApp === 'tiktok_android') {
        setTiktokAndroidProfile((prev) => ({
          ...prev,
          ...(nextEntry.displayName ? { displayName: nextEntry.displayName } : {}),
          ...(nextEntry.photoUrl ? { avatarUrl: nextEntry.photoUrl } : {}),
          ...(nextEntry.handle
            ? { handle: nextEntry.handle }
            : nextEntry.displayName
              ? { handle: `@${nextEntry.displayName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}` }
              : {})
        }));
      }

      showToast(`Updated ${getAppDisplayLabel(targetApp)} profile!`, '✅');
      void flushWorkspaceSave({ perAppProfiles: nextMap });

      if (authToken && authUser) {
        try {
          const resp = await fetch('/api/me', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`
            },
            body: JSON.stringify({ perAppProfiles: nextMap })
          });
          const data = await parseApiJson<{ user?: AuthUser }>(resp);
          if (resp.ok && data?.user) {
            setAuthUser(data.user);
            if (isAccountSavedOnDevice(data.user.uid)) {
              upsertSavedAccount(data.user);
            }
          }
          await syncUserProfileToFirestore({ perAppProfiles: nextMap });
        } catch {}
      }
      return;
    }

    // 3. Global update across all apps
    const nextName =
      updates.name !== undefined
        ? updates.name.trim() || DEFAULT_PROFILE_NAME
        : personalUser.name;
    const nextAvatar =
      updates.avatar !== undefined
        ? updates.avatar.trim() || defaultRandomAvatar
        : personalUser.avatar;

    if (updates.name !== undefined) {
      setPersonalChatterName(nextName);
    }
    if (updates.avatar !== undefined) {
      setPersonalChatterAvatar(nextAvatar);
    }

    if (!perAppProfiles.tiktok) {
      setTiktokProfile((prev) => ({
        ...prev,
        ...(updates.name !== undefined ? { displayName: nextName } : {}),
        ...(updates.avatar !== undefined ? { avatarUrl: nextAvatar } : {}),
        ...(updates.handle !== undefined
          ? { handle: updates.handle }
          : updates.name !== undefined
            ? {
                handle: `@${nextName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}`
              }
            : {})
      }));
    }

    if (!perAppProfiles.tiktok_android) {
      setTiktokAndroidProfile((prev) => ({
        ...prev,
        ...(updates.name !== undefined ? { displayName: nextName } : {}),
        ...(updates.avatar !== undefined ? { avatarUrl: nextAvatar } : {}),
        ...(updates.handle !== undefined
          ? { handle: updates.handle }
          : updates.name !== undefined
            ? {
                handle: `@${nextName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}`
              }
            : {})
      }));
    }

    const syncStoryList = (prev: Story[]) =>
      prev.map((s) =>
        s.isMine
          ? {
              ...s,
              user: {
                ...s.user,
                ...(updates.name !== undefined ? { name: nextName } : {}),
                ...(updates.avatar !== undefined ? { avatar: nextAvatar } : {})
              }
            }
          : s
      );

    setStories(syncStoryList);
    setWhatsappStories(syncStoryList);
    setTelegramStories(syncStoryList);
    setWhatsappAndroidStories(syncStoryList);
    setTelegramAndroidStories(syncStoryList);

    showToast(
      updates.name !== undefined && updates.avatar !== undefined
        ? 'Profile name & photo updated across all apps!'
        : updates.name !== undefined
          ? `Profile name set to "${nextName}" across all apps`
          : 'Profile photo updated across all apps!',
      '✅'
    );

    if (authToken && authUser) {
      try {
        const resp = await fetch('/api/me', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify({
            displayName: nextName,
            photoUrl: nextAvatar
          })
        });
        const data = await parseApiJson<{ user?: AuthUser }>(resp);
        if (resp.ok && data?.user) {
          setAuthUser(data.user);
          if (isAccountSavedOnDevice(data.user.uid)) {
            upsertSavedAccount(data.user);
          }
        }
        await syncUserProfileToFirestore({
          displayName: nextName,
          photoUrl: nextAvatar
        });
      } catch {}
    }
  };

  const handleUpdatePerAppProfile = async (
    appType: AppType,
    patch: AppProfileOverride | null
  ) => {
    if (!patch) {
      await handleUpdatePersonalProfile({
        appType,
        scope: 'app',
        resetToGlobal: true
      });
      return;
    }
    await handleUpdatePersonalProfile({
      name: patch.displayName,
      avatar: patch.photoUrl,
      handle: patch.handle,
      scope: 'app',
      appType
    });
  };

  const handleDownloadAccountBackup = () => {
    if (!authUser) return;
    const backupObj = {
      exportedAt: new Date().toISOString(),
      account: {
        uid: authUser.uid,
        email: authUser.email,
        displayName: personalUser.name,
        photoUrl: personalUser.avatar,
        perAppProfiles
      },
      workspace: {
        conversations,
        whatsappChats,
        telegramChats,
        imessageChats,
        tiktokChats,
        tiktokProfile,
        whatsappAndroidChats,
        tiktokAndroidChats,
        tiktokAndroidProfile,
        telegramAndroidChats,
        stories,
        whatsappStories,
        telegramStories,
        whatsappAndroidStories,
        telegramAndroidStories
      }
    };
    const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chat-studio-backup-${authUser.uid.slice(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Account & chats backup downloaded!', '📦');
  };

  const handleUpdatePersonalAvatar = async (url: string) => {
    await handleUpdatePersonalProfile({ avatar: url });
  };

  const handleLogout = async () => {
    await flushWorkspaceSave().catch(() => {});
    if (authToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` }
        });
      } catch {}
    }
    await signOutFirebase();
    workspaceLoadedUidRef.current = null;
    savedResumeAttemptedRef.current = true;
    setAuthToken(null);
    setAuthUser(null);
    setConversations([]);
    setWhatsappChats([]);
    setTelegramChats([]);
    setImessageChats([]);
    setTiktokChats([]);
    setTiktokProfile(INITIAL_TIKTOK_PROFILE);
    setWhatsappAndroidChats([]);
    setTiktokAndroidChats([]);
    setTiktokAndroidProfile(INITIAL_ANDROID_TIKTOK_PROFILE);
    setTelegramAndroidChats([]);
    setStories([]);
    setWhatsappStories([]);
    setTelegramStories([]);
    setWhatsappAndroidStories([]);
    setTelegramAndroidStories([]);
    setNotifications([]);
    setRecommendedFriends([]);
    setMoreUsers([]);
    setPersonalChatterAvatar('');
    setPersonalChatterName('');
    setPersonalAppName('');
    setPerAppProfiles({});
    setAutoCreateDivider(false);
    setShowWalletModal(false);
    setShowAdminModal(false);
    setShowAppProfileModal(false);
    setSelectedChatId('');
    setSelectedWhatsAppChatId('');
    setSelectedTelegramChatId('');
    setSelectedIMessageChatId('');
    setSelectedTikTokChatId('');
    setSelectedWhatsAppAndroidChatId('');
    setSelectedTikTokAndroidChatId('');
    setSelectedTelegramAndroidChatId('');
    setCurrentScreen('inbox');
    setWhatsappScreen('chats');
    setTelegramScreen('chats');
    setImessageScreen('chats');
    setTiktokScreen('inbox');
    setWhatsappAndroidScreen('chats');
    setTiktokAndroidScreen('inbox');
    setTelegramAndroidScreen('chats');
    try {
      localStorage.removeItem('applet_auth_token');
      localStorage.removeItem('applet_active_state');
    } catch {}
    showToast('Signed out · Saved account kept on device', '👋');
  };

  const handleAccountReset = (
    updatedUser: AuthUser,
    updatedDeposits: DepositRequest[],
    mode: 'workspace' | 'full' = 'workspace'
  ) => {
    setAuthUser(updatedUser);
    setMyDeposits(updatedDeposits);
    if (mode === 'full') {
      setPersonalChatterAvatar('');
      setPersonalChatterName('');
      setPersonalAppName('');
      setPerAppProfiles(updatedUser.perAppProfiles || {});
    } else {
      setPerAppProfiles(updatedUser.perAppProfiles || perAppProfiles);
    }
    setAutoCreateDivider(false);
    if (updatedUser.email.toLowerCase() === 'crystalmorrison91@gmail.com') {
      setConversations(INITIAL_CONVERSATIONS);
      setStories(STORIES_DATA);
      setWhatsappStories(STORIES_DATA.slice(0, 3));
      setTelegramStories(STORIES_DATA.slice(0, 3));
      setWhatsappAndroidStories(STORIES_DATA.slice(0, 3));
      setTelegramAndroidStories(STORIES_DATA.slice(0, 3));
      setNotifications(INITIAL_NOTIFICATIONS);
      setRecommendedFriends(RECOMMENDED_FRIENDS);
      setMoreUsers(MORE_PEOPLE_USERS);
      setWhatsappChats(INITIAL_WHATSAPP_CHATS);
      setTelegramChats(INITIAL_TELEGRAM_CHATS);
      setImessageChats(INITIAL_IMESSAGE_CHATS);
      setTiktokChats(INITIAL_TIKTOK_CHATS);
      setTiktokProfile(INITIAL_TIKTOK_PROFILE);
      setWhatsappAndroidChats(INITIAL_ANDROID_WHATSAPP_CHATS);
      setTiktokAndroidChats(INITIAL_ANDROID_TIKTOK_CHATS);
      setTiktokAndroidProfile(INITIAL_ANDROID_TIKTOK_PROFILE);
      setTelegramAndroidChats(INITIAL_ANDROID_TELEGRAM_CHATS);
      setSelectedChatId('paska');
      setSelectedWhatsAppChatId('alvin');
      setSelectedTelegramChatId('zara');
      setSelectedIMessageChatId('usa-512');
      setSelectedTikTokChatId('dollar-wane');
      setSelectedWhatsAppAndroidChatId('wa-and-606');
      setSelectedTikTokAndroidChatId('tt-and-misslyn');
      setSelectedTelegramAndroidChatId('tg-and-elena');
    } else {
      const starter = buildFreshUserStarterWorkspace(updatedUser);
      setConversations(starter.conversations);
      setStories(starter.stories);
      setWhatsappStories(starter.whatsappStories);
      setTelegramStories(starter.telegramStories);
      setWhatsappAndroidStories(starter.whatsappAndroidStories);
      setTelegramAndroidStories(starter.telegramAndroidStories);
      setNotifications(starter.notifications);
      setRecommendedFriends(starter.recommendedFriends);
      setMoreUsers(starter.moreUsers);
      setWhatsappChats(starter.whatsappChats);
      setTelegramChats(starter.telegramChats);
      setImessageChats(starter.imessageChats);
      setTiktokChats(starter.tiktokChats);
      setTiktokProfile(starter.tiktokProfile);
      setWhatsappAndroidChats(starter.whatsappAndroidChats);
      setTiktokAndroidChats(starter.tiktokAndroidChats);
      setTiktokAndroidProfile(starter.tiktokAndroidProfile);
      setTelegramAndroidChats(starter.telegramAndroidChats);
      setSelectedChatId(starter.conversations[0]?.id || '');
      setSelectedWhatsAppChatId(starter.whatsappChats[0]?.id || '');
      setSelectedTelegramChatId(starter.telegramChats[0]?.id || '');
      setSelectedIMessageChatId(starter.imessageChats[0]?.id || '');
      setSelectedTikTokChatId(starter.tiktokChats[0]?.id || '');
      setSelectedWhatsAppAndroidChatId(starter.whatsappAndroidChats[0]?.id || '');
      setSelectedTikTokAndroidChatId(starter.tiktokAndroidChats[0]?.id || '');
      setSelectedTelegramAndroidChatId(starter.telegramAndroidChats[0]?.id || '');
    }
    setCurrentScreen('inbox');
    setWhatsappScreen('chats');
    setTelegramScreen('chats');
    setImessageScreen('chats');
    setTiktokScreen('inbox');
    setWhatsappAndroidScreen('chats');
    setTiktokAndroidScreen('inbox');
    setTelegramAndroidScreen('chats');
    setActiveTab('chats');
    try {
      localStorage.removeItem('applet_theme_preference');
      localStorage.removeItem('applet_telegram_lite_mode');
    } catch {}
    handleSetThemePreference('auto');
  };

  // Sync threads to backend so Admin sees all chats across all 8 apps
  const syncThreadSnapshot = useCallback(
    async (
      appType: AppType,
      chatId: string,
      contactName: string,
      messages: Array<{ id: string | number; sender: string; text: string; time: string; timestamp?: number }>
    ) => {
      if (!authToken) return;
      try {
        await fetch('/api/chats/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify({ appType, chatId, contactName, messages })
        });
      } catch {}
    },
    [authToken]
  );

  // Sync initial threads once workspace is loaded for authenticated user
  useEffect(() => {
    if (!authToken || !authUser || workspaceLoadedUidRef.current !== authUser.uid) return;
    conversations.slice(0, 6).forEach((c) => {
      syncThreadSnapshot('messenger', c.id, c.title, c.messages);
    });
    whatsappChats.slice(0, 6).forEach((c) => {
      syncThreadSnapshot('whatsapp', c.id, c.name, c.messages);
    });
    telegramChats.slice(0, 6).forEach((c) => {
      syncThreadSnapshot('telegram', c.id, c.name, c.messages);
    });
    imessageChats.slice(0, 6).forEach((c) => {
      syncThreadSnapshot('imessage', c.id, c.name, c.messages);
    });
    tiktokChats.slice(0, 6).forEach((c) => {
      syncThreadSnapshot('tiktok', c.id, c.name, c.messages);
    });
    whatsappAndroidChats.slice(0, 6).forEach((c) => {
      syncThreadSnapshot('whatsapp_android', c.id, c.name, c.messages);
    });
    tiktokAndroidChats.slice(0, 6).forEach((c) => {
      syncThreadSnapshot('tiktok_android', c.id, c.name, c.messages);
    });
    telegramAndroidChats.slice(0, 6).forEach((c) => {
      syncThreadSnapshot('telegram_android', c.id, c.name, c.messages);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken, authUser?.uid]);

  // Helper: check & charge credits via backend /api/chats/send
  const authorizeAndLogChatMessage = async (
    appType: AppType,
    chatId: string,
    contactName: string,
    sender: string,
    text: string,
    time: string
  ): Promise<boolean> => {
    if (!authToken) {
      showToast('Please sign in to chat.', '🔐');
      return false;
    }
    try {
      const resp = await fetch('/api/chats/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ appType, chatId, contactName, sender, text, time })
      });
      const data = await parseApiJson(resp);
      if (resp.status === 403 || data.error === 'ACCOUNT_BLOCKED' || data.error === 'ACCOUNT_DISABLED') {
        showToast(data.message || data.error || 'Your account has been restricted.', '🚫');
        setAuthToken(null);
        setAuthUser(null);
        try {
          localStorage.removeItem('applet_auth_token');
        } catch {}
        return false;
      }
      if (resp.status === 402 || data.error === 'INSUFFICIENT_CREDITS') {
        showToast(data.message || 'Insufficient credits. Top up or claim daily free credits.', '💳');
        openWalletWithMode('credits');
        return false;
      }
      if (!resp.ok) {
        showToast(data.message || data.error || 'Unable to send message.', '⚠️');
        return false;
      }
      if (data.user) {
        setAuthUser(data.user);
      }
      return true;
    } catch {
      showToast('Connection error verifying chat credits.', '⚠️');
      return false;
    }
  };

  // Current active Messenger conversation
  const activeConversation = conversations.find((c) => c.id === selectedChatId) || conversations[0];

  // Current active WhatsApp conversation
  const activeWhatsAppChat =
    whatsappChats.find((c) => c.id === selectedWhatsAppChatId) || whatsappChats[2] || whatsappChats[0];

  // Current active Telegram conversation
  const activeTelegramChat =
    telegramChats.find((c) => c.id === selectedTelegramChatId) || telegramChats[3] || telegramChats[0];

  // Current active iMessage conversation
  const activeIMessageChat =
    imessageChats.find((c) => c.id === selectedIMessageChatId) || imessageChats[2] || imessageChats[0];

  // Current active TikTok conversation
  const activeTikTokChat =
    tiktokChats.find((c) => c.id === selectedTikTokChatId) || tiktokChats[2] || tiktokChats[0];

  // Current active Android WhatsApp conversation
  const activeWhatsAppAndroidChat =
    whatsappAndroidChats.find((c) => c.id === selectedWhatsAppAndroidChatId) ||
    whatsappAndroidChats[0];

  // Current active Android TikTok conversation
  const activeTikTokAndroidChat =
    tiktokAndroidChats.find((c) => c.id === selectedTikTokAndroidChatId) ||
    tiktokAndroidChats[0];

  // Current active Android Telegram conversation
  const activeTelegramAndroidChat =
    telegramAndroidChats.find((c) => c.id === selectedTelegramAndroidChatId) ||
    telegramAndroidChats[0];

  // Refs for background Active Group Discussions tick (unread counters + organic messages)
  const bgStateRef = useRef({
    currentApp,
    isDesktopView,
    currentScreen,
    selectedChatId,
    whatsappScreen,
    selectedWhatsAppChatId,
    telegramScreen,
    selectedTelegramChatId,
    imessageScreen,
    selectedIMessageChatId,
    tiktokScreen,
    selectedTikTokChatId,
    whatsappAndroidScreen,
    selectedWhatsAppAndroidChatId,
    tiktokAndroidScreen,
    selectedTikTokAndroidChatId,
    telegramAndroidScreen,
    selectedTelegramAndroidChatId,
    conversations,
    whatsappChats,
    telegramChats,
    imessageChats,
    tiktokChats,
    whatsappAndroidChats,
    tiktokAndroidChats,
    telegramAndroidChats,
    soundEnabled,
    authToken
  });
  bgStateRef.current = {
    currentApp,
    isDesktopView,
    currentScreen,
    selectedChatId,
    whatsappScreen,
    selectedWhatsAppChatId,
    telegramScreen,
    selectedTelegramChatId,
    imessageScreen,
    selectedIMessageChatId,
    tiktokScreen,
    selectedTikTokChatId,
    whatsappAndroidScreen,
    selectedWhatsAppAndroidChatId,
    tiktokAndroidScreen,
    selectedTikTokAndroidChatId,
    telegramAndroidScreen,
    selectedTelegramAndroidChatId,
    conversations,
    whatsappChats,
    telegramChats,
    imessageChats,
    tiktokChats,
    whatsappAndroidChats,
    tiktokAndroidChats,
    telegramAndroidChats,
    soundEnabled,
    authToken
  };

  useEffect(() => {
    if (!authToken || !authUser?.uid) return;
    const interval = setInterval(() => {
      if (workspaceLoadedUidRef.current !== authUser.uid) return;
      const st = bgStateRef.current;

      const candidates: Array<{
        app: AppType;
        id: string;
        name: string;
        topic: string;
        members: User[];
        voiceNotesEnabled: boolean;
        recentMessages: Array<{ id?: string | number; sender: string; senderName?: string; text: string }>;
        isCurrentlyOpen: boolean;
      }> = [];

      st.conversations.forEach((c) => {
        if (c.isGroup && c.groupActive === true) {
          const isCurrentlyOpen =
            st.currentApp === 'messenger' &&
            (st.isDesktopView || st.currentScreen === 'conversation') &&
            st.selectedChatId === c.id;
          candidates.push({
            app: 'messenger',
            id: c.id,
            name: c.title,
            topic: c.groupTopic || SAMPLE_GROUP_TOPICS[0],
            members: c.groupMembers && c.groupMembers.length > 0 ? c.groupMembers : generateRandomGroupMembers(4),
            voiceNotesEnabled: c.voiceNotesEnabled !== false,
            recentMessages: c.messages.map((m) => ({
              id: m.id,
              sender: m.sender,
              senderName: m.senderName,
              text: m.text
            })),
            isCurrentlyOpen
          });
        }
      });

      st.whatsappChats.forEach((c) => {
        if (c.isGroup && c.groupActive === true) {
          const isCurrentlyOpen =
            st.currentApp === 'whatsapp' &&
            (st.isDesktopView || st.whatsappScreen === 'conversation') &&
            st.selectedWhatsAppChatId === c.id;
          candidates.push({
            app: 'whatsapp',
            id: c.id,
            name: c.name,
            topic: c.groupTopic || SAMPLE_GROUP_TOPICS[0],
            members: c.groupMembers && c.groupMembers.length > 0 ? c.groupMembers : generateRandomGroupMembers(4),
            voiceNotesEnabled: c.voiceNotesEnabled !== false,
            recentMessages: c.messages.map((m) => ({
              id: m.id,
              sender: m.sender,
              senderName: m.senderName,
              text: m.text
            })),
            isCurrentlyOpen
          });
        }
      });

      st.telegramChats.forEach((c) => {
        if (c.isGroup && c.groupActive === true) {
          const isCurrentlyOpen =
            st.currentApp === 'telegram' &&
            (st.isDesktopView || st.telegramScreen === 'conversation') &&
            st.selectedTelegramChatId === c.id;
          candidates.push({
            app: 'telegram',
            id: c.id,
            name: c.name,
            topic: c.groupTopic || SAMPLE_GROUP_TOPICS[0],
            members: c.groupMembers && c.groupMembers.length > 0 ? c.groupMembers : generateRandomGroupMembers(4),
            voiceNotesEnabled: c.voiceNotesEnabled !== false,
            recentMessages: c.messages.map((m) => ({
              id: m.id,
              sender: m.sender,
              senderName: m.senderName,
              text: m.text
            })),
            isCurrentlyOpen
          });
        }
      });

      st.imessageChats.forEach((c) => {
        if (c.isGroup && c.groupActive === true) {
          const isCurrentlyOpen =
            st.currentApp === 'imessage' &&
            (st.isDesktopView || st.imessageScreen === 'conversation') &&
            st.selectedIMessageChatId === c.id;
          candidates.push({
            app: 'imessage',
            id: c.id,
            name: c.name,
            topic: c.groupTopic || SAMPLE_GROUP_TOPICS[0],
            members: c.groupMembers && c.groupMembers.length > 0 ? c.groupMembers : generateRandomGroupMembers(4),
            voiceNotesEnabled: c.voiceNotesEnabled !== false,
            recentMessages: c.messages.map((m) => ({
              id: m.id,
              sender: m.sender,
              senderName: m.senderName,
              text: m.text
            })),
            isCurrentlyOpen
          });
        }
      });

      st.tiktokChats.forEach((c) => {
        if (c.isGroup && c.groupActive === true) {
          const isCurrentlyOpen =
            st.currentApp === 'tiktok' &&
            (st.isDesktopView || st.tiktokScreen === 'conversation') &&
            st.selectedTikTokChatId === c.id;
          candidates.push({
            app: 'tiktok',
            id: c.id,
            name: c.name,
            topic: c.groupTopic || SAMPLE_GROUP_TOPICS[0],
            members: c.groupMembers && c.groupMembers.length > 0 ? c.groupMembers : generateRandomGroupMembers(4),
            voiceNotesEnabled: c.voiceNotesEnabled !== false,
            recentMessages: c.messages.map((m) => ({
              id: m.id,
              sender: m.sender,
              senderName: m.senderName,
              text: m.text
            })),
            isCurrentlyOpen
          });
        }
      });

      st.whatsappAndroidChats.forEach((c) => {
        if (c.isGroup && c.groupActive === true) {
          const isCurrentlyOpen =
            st.currentApp === 'whatsapp_android' &&
            (st.isDesktopView || st.whatsappAndroidScreen === 'conversation') &&
            st.selectedWhatsAppAndroidChatId === c.id;
          candidates.push({
            app: 'whatsapp_android',
            id: c.id,
            name: c.name,
            topic: c.groupTopic || SAMPLE_GROUP_TOPICS[0],
            members: c.groupMembers && c.groupMembers.length > 0 ? c.groupMembers : generateRandomGroupMembers(4),
            voiceNotesEnabled: c.voiceNotesEnabled !== false,
            recentMessages: c.messages.map((m) => ({
              id: m.id,
              sender: m.sender,
              senderName: m.senderName,
              text: m.text
            })),
            isCurrentlyOpen
          });
        }
      });

      st.tiktokAndroidChats.forEach((c) => {
        if (c.isGroup && c.groupActive === true) {
          const isCurrentlyOpen =
            st.currentApp === 'tiktok_android' &&
            (st.isDesktopView || st.tiktokAndroidScreen === 'conversation') &&
            st.selectedTikTokAndroidChatId === c.id;
          candidates.push({
            app: 'tiktok_android',
            id: c.id,
            name: c.name,
            topic: c.groupTopic || SAMPLE_GROUP_TOPICS[0],
            members: c.groupMembers && c.groupMembers.length > 0 ? c.groupMembers : generateRandomGroupMembers(4),
            voiceNotesEnabled: c.voiceNotesEnabled !== false,
            recentMessages: c.messages.map((m) => ({
              id: m.id,
              sender: m.sender,
              senderName: m.senderName,
              text: m.text
            })),
            isCurrentlyOpen
          });
        }
      });

      st.telegramAndroidChats.forEach((c) => {
        if (c.isGroup && c.groupActive === true) {
          const isCurrentlyOpen =
            st.currentApp === 'telegram_android' &&
            (st.isDesktopView || st.telegramAndroidScreen === 'conversation') &&
            st.selectedTelegramAndroidChatId === c.id;
          candidates.push({
            app: 'telegram_android',
            id: c.id,
            name: c.name,
            topic: c.groupTopic || SAMPLE_GROUP_TOPICS[0],
            members: c.groupMembers && c.groupMembers.length > 0 ? c.groupMembers : generateRandomGroupMembers(4),
            voiceNotesEnabled: c.voiceNotesEnabled !== false,
            recentMessages: c.messages.map((m) => ({
              id: m.id,
              sender: m.sender,
              senderName: m.senderName,
              text: m.text
            })),
            isCurrentlyOpen
          });
        }
      });

      if (candidates.length === 0) return;
      const target = candidates[Math.floor(Math.random() * candidates.length)];
      const lastText =
        [...target.recentMessages].reverse().find((m) => m.text)?.text || target.topic;

      void fetchGroupReplies({
        authToken: st.authToken,
        appType: target.app,
        groupName: target.name,
        groupTopic: target.topic,
        members: target.members,
        userMessage: lastText,
        voiceNotesEnabled: target.voiceNotesEnabled,
        recentMessages: target.recentMessages,
        isBackground: true
      }).then((replies) => {
        if (!replies || replies.length === 0) return;
        const reply = replies[0];
        const cleanText = cleanHumanChatText(reply.text);
        if (!cleanText) return;

        const latest = bgStateRef.current;
        const stillOpen =
          latest.currentApp === target.app &&
          (latest.isDesktopView ||
            (target.app === 'messenger' && latest.currentScreen === 'conversation') ||
            (target.app === 'whatsapp' && latest.whatsappScreen === 'conversation') ||
            (target.app === 'telegram' && latest.telegramScreen === 'conversation') ||
            (target.app === 'imessage' && latest.imessageScreen === 'conversation') ||
            (target.app === 'tiktok' && latest.tiktokScreen === 'conversation') ||
            (target.app === 'whatsapp_android' && latest.whatsappAndroidScreen === 'conversation') ||
            (target.app === 'tiktok_android' && latest.tiktokAndroidScreen === 'conversation') ||
            (target.app === 'telegram_android' && latest.telegramAndroidScreen === 'conversation')) &&
          ((target.app === 'messenger' && latest.selectedChatId === target.id) ||
            (target.app === 'whatsapp' && latest.selectedWhatsAppChatId === target.id) ||
            (target.app === 'telegram' && latest.selectedTelegramChatId === target.id) ||
            (target.app === 'imessage' && latest.selectedIMessageChatId === target.id) ||
            (target.app === 'tiktok' && latest.selectedTikTokChatId === target.id) ||
            (target.app === 'whatsapp_android' && latest.selectedWhatsAppAndroidChatId === target.id) ||
            (target.app === 'tiktok_android' && latest.selectedTikTokAndroidChatId === target.id) ||
            (target.app === 'telegram_android' && latest.selectedTelegramAndroidChatId === target.id));

        const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const voiceAttach =
          reply.isVoiceNote && target.voiceNotesEnabled
            ? {
                type: 'audio' as const,
                url: 'voice-note',
                duration: reply.duration || '0:06'
              }
            : undefined;

        if (latest.soundEnabled && stillOpen) {
          playReceiveSound();
        }

        if (target.app === 'messenger') {
          const msg: Message = {
            id: `grp-bg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            text: cleanText,
            sender: `member-bg-${reply.senderName.toLowerCase().replace(/\s+/g, '-')}`,
            senderName: reply.senderName,
            senderAvatar: reply.senderAvatar,
            time: nowTime,
            timestamp: Date.now(),
            attachment: voiceAttach,
            replyTo: reply.replyTo
          };
          setConversations((prev) =>
            prev.map((conv) => {
              if (conv.id !== target.id) return conv;
              return {
                ...conv,
                lastMessage: voiceAttach
                  ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                  : `${reply.senderName.split(' ')[0]}: ${cleanText}`,
                lastMessageTime: 'Just now',
                unread: stillOpen ? conv.unread : true,
                unreadCount: stillOpen ? conv.unreadCount || 0 : (conv.unreadCount || 0) + 1,
                messages: [...conv.messages, msg]
              };
            })
          );
        } else if (target.app === 'whatsapp') {
          const msg: WhatsAppMessage = {
            id: `wa-bg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            sender: 'other',
            senderName: reply.senderName,
            senderAvatar: reply.senderAvatar,
            text: cleanText,
            attachment: voiceAttach,
            replyTo: reply.replyTo,
            time: nowTime,
            status: 'read'
          };
          setWhatsappChats((prev) =>
            prev.map((c) => {
              if (c.id !== target.id) return c;
              return {
                ...c,
                lastMessage: voiceAttach
                  ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                  : `${reply.senderName.split(' ')[0]}: ${cleanText}`,
                date: 'Just now',
                unreadCount: stillOpen ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                messages: [...c.messages, msg]
              };
            })
          );
        } else if (target.app === 'telegram') {
          const msg: TelegramMessage = {
            id: `tg-bg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            sender: 'other',
            senderName: reply.senderName,
            senderAvatar: reply.senderAvatar,
            text: cleanText,
            attachment: voiceAttach,
            replyTo: reply.replyTo,
            time: nowTime
          };
          setTelegramChats((prev) =>
            prev.map((c) => {
              if (c.id !== target.id) return c;
              return {
                ...c,
                lastMessage: voiceAttach
                  ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                  : `${reply.senderName.split(' ')[0]}: ${cleanText}`,
                date: 'Just now',
                unreadCount: stillOpen ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                messages: [...c.messages, msg]
              };
            })
          );
        } else if (target.app === 'imessage') {
          const msg: IMessageMessage = {
            id: `im-bg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            sender: 'other',
            senderName: reply.senderName,
            senderAvatar: reply.senderAvatar,
            text: cleanText,
            attachment: voiceAttach,
            replyTo: reply.replyTo,
            time: nowTime
          };
          setImessageChats((prev) =>
            prev.map((c) => {
              if (c.id !== target.id) return c;
              return {
                ...c,
                lastMessage: voiceAttach
                  ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                  : `${reply.senderName.split(' ')[0]}: ${cleanText}`,
                date: 'Just now',
                unreadCount: stillOpen ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                messages: [...c.messages, msg]
              };
            })
          );
        } else if (target.app === 'tiktok') {
          const msg: TikTokMessage = {
            id: `tt-bg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            sender: 'other',
            senderName: reply.senderName,
            senderAvatar: reply.senderAvatar,
            text: cleanText,
            attachment: voiceAttach,
            replyTo: reply.replyTo,
            time: nowTime
          };
          setTiktokChats((prev) =>
            prev.map((c) => {
              if (c.id !== target.id) return c;
              return {
                ...c,
                lastMessage: voiceAttach
                  ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                  : `${reply.senderName.split(' ')[0]}: ${cleanText}`,
                date: 'Just now',
                unreadCount: stillOpen ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                messages: [...c.messages, msg]
              };
            })
          );
        } else if (target.app === 'whatsapp_android') {
          const msg: WhatsAppMessage = {
            id: `waa-bg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            sender: 'other',
            senderName: reply.senderName,
            senderAvatar: reply.senderAvatar,
            text: cleanText,
            attachment: voiceAttach,
            replyTo: reply.replyTo,
            time: nowTime,
            status: 'read'
          };
          setWhatsappAndroidChats((prev) =>
            prev.map((c) => {
              if (c.id !== target.id) return c;
              return {
                ...c,
                lastMessage: voiceAttach
                  ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                  : `${reply.senderName.split(' ')[0]}: ${cleanText}`,
                date: 'Just now',
                unreadCount: stillOpen ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                messages: [...c.messages, msg]
              };
            })
          );
        } else if (target.app === 'tiktok_android') {
          const msg: TikTokMessage = {
            id: `tta-bg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            sender: 'other',
            senderName: reply.senderName,
            senderAvatar: reply.senderAvatar,
            text: cleanText,
            attachment: voiceAttach,
            replyTo: reply.replyTo,
            time: nowTime
          };
          setTiktokAndroidChats((prev) =>
            prev.map((c) => {
              if (c.id !== target.id) return c;
              return {
                ...c,
                lastMessage: voiceAttach
                  ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                  : `${reply.senderName.split(' ')[0]}: ${cleanText}`,
                date: 'Just now',
                unreadCount: stillOpen ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                messages: [...c.messages, msg]
              };
            })
          );
        } else {
          const msg: TelegramMessage = {
            id: `tga-bg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            sender: 'other',
            senderName: reply.senderName,
            senderAvatar: reply.senderAvatar,
            text: cleanText,
            attachment: voiceAttach,
            replyTo: reply.replyTo,
            time: nowTime
          };
          setTelegramAndroidChats((prev) =>
            prev.map((c) => {
              if (c.id !== target.id) return c;
              return {
                ...c,
                lastMessage: voiceAttach
                  ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                  : `${reply.senderName.split(' ')[0]}: ${cleanText}`,
                date: 'Just now',
                unreadCount: stillOpen ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                messages: [...c.messages, msg]
              };
            })
          );
        }
      });
    }, 18000);

    return () => clearInterval(interval);
  }, [authToken, authUser?.uid]);

  // Shared Joinable Group Helpers & Real-Time Polling
  const publishGroupRoom = useCallback(
    async (options: {
      inviteCode?: string;
      appType: AppType;
      chatId?: string;
      name: string;
      topic?: string;
      avatar?: string;
      voiceNotesEnabled?: boolean;
      members?: User[];
      messages?: any[];
    }): Promise<SharedGroupRoom | null> => {
      if (!authToken) return null;
      try {
        const resp = await fetch('/api/groups', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify({
            inviteCode: options.inviteCode,
            appType: options.appType,
            name: options.name,
            topic: options.topic || SAMPLE_GROUP_TOPICS[0],
            avatar: options.avatar || '',
            voiceNotesEnabled: options.voiceNotesEnabled ?? true,
            members: options.members || [],
            messages: options.messages || []
          })
        });
        const data = await parseApiJson<{ group?: SharedGroupRoom }>(resp);
        if (resp.ok && data?.group?.inviteCode) {
          const code = data.group.inviteCode;
          if (options.chatId) {
            if (options.appType === 'messenger') {
              setConversations((prev) =>
                prev.map((c) => (c.id === options.chatId ? { ...c, groupInviteCode: code } : c))
              );
            } else if (options.appType === 'whatsapp') {
              setWhatsappChats((prev) =>
                prev.map((c) => (c.id === options.chatId ? { ...c, groupInviteCode: code } : c))
              );
            } else if (options.appType === 'telegram') {
              setTelegramChats((prev) =>
                prev.map((c) => (c.id === options.chatId ? { ...c, groupInviteCode: code } : c))
              );
            } else if (options.appType === 'imessage') {
              setImessageChats((prev) =>
                prev.map((c) => (c.id === options.chatId ? { ...c, groupInviteCode: code } : c))
              );
            } else if (options.appType === 'tiktok') {
              setTiktokChats((prev) =>
                prev.map((c) => (c.id === options.chatId ? { ...c, groupInviteCode: code } : c))
              );
            } else if (options.appType === 'whatsapp_android') {
              setWhatsappAndroidChats((prev) =>
                prev.map((c) => (c.id === options.chatId ? { ...c, groupInviteCode: code } : c))
              );
            } else if (options.appType === 'tiktok_android') {
              setTiktokAndroidChats((prev) =>
                prev.map((c) => (c.id === options.chatId ? { ...c, groupInviteCode: code } : c))
              );
            } else {
              setTelegramAndroidChats((prev) =>
                prev.map((c) => (c.id === options.chatId ? { ...c, groupInviteCode: code } : c))
              );
            }
          }
          return data.group;
        }
      } catch {}
      return null;
    },
    [authToken]
  );

  const syncSharedGroupMessage = useCallback(
    (
      inviteCode: string | undefined,
      msg: {
        id: string | number;
        sender: string;
        senderName?: string;
        senderAvatar?: string;
        text: string;
        time: string;
        timestamp?: number;
        attachment?: any;
        replyTo?: ReplyReference;
      }
    ) => {
      if (!authToken || !inviteCode) return;
      fetch(`/api/groups/${encodeURIComponent(inviteCode)}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          id: msg.id,
          senderUid: authUser?.uid,
          sender: msg.sender,
          senderName: msg.senderName || personalUser.name,
          senderAvatar: msg.senderAvatar || personalUser.avatar,
          text: msg.text,
          time: msg.time,
          timestamp: msg.timestamp || Date.now(),
          attachment: msg.attachment,
          replyTo: msg.replyTo
        })
      }).catch(() => {});
    },
    [authToken, authUser?.uid, personalUser.name, personalUser.avatar]
  );

  const handleEnsureGroupInvite = useCallback(
    async (appType: AppType, chatId: string): Promise<string | null> => {
      if (!authToken) {
        showToast('Sign in to share group invite codes.', '🔐');
        return null;
      }
      const target =
        appType === 'messenger'
          ? conversations.find((c) => c.id === chatId)
          : appType === 'whatsapp'
            ? whatsappChats.find((c) => c.id === chatId)
            : appType === 'telegram'
              ? telegramChats.find((c) => c.id === chatId)
              : appType === 'imessage'
                ? imessageChats.find((c) => c.id === chatId)
                : appType === 'tiktok'
                  ? tiktokChats.find((c) => c.id === chatId)
                  : appType === 'whatsapp_android'
                    ? whatsappAndroidChats.find((c) => c.id === chatId)
                    : appType === 'tiktok_android'
                      ? tiktokAndroidChats.find((c) => c.id === chatId)
                      : telegramAndroidChats.find((c) => c.id === chatId);
      if (!target) return null;
      const group = await publishGroupRoom({
        inviteCode: target.groupInviteCode,
        appType,
        chatId,
        name: 'title' in target ? target.title : target.name,
        topic: target.groupTopic,
        avatar: 'participant' in target ? target.participant.avatar : target.avatarUrl,
        voiceNotesEnabled: target.voiceNotesEnabled,
        members: target.groupMembers,
        messages: target.messages
      });
      if (group?.inviteCode) {
        try {
          await navigator.clipboard?.writeText(group.inviteCode);
          showToast(`Group code ${group.inviteCode} ready & copied!`, '👥');
        } catch {
          showToast(`Group invite code: ${group.inviteCode}`, '👥');
        }
        return group.inviteCode;
      } else {
        showToast('Could not generate group invite code.', '⚠️');
        return null;
      }
    },
    [
      authToken,
      conversations,
      whatsappChats,
      telegramChats,
      imessageChats,
      tiktokChats,
      whatsappAndroidChats,
      tiktokAndroidChats,
      telegramAndroidChats,
      publishGroupRoom
    ]
  );

  const handleJoinedGroup = useCallback(
    (group: SharedGroupRoom) => {
      setShowJoinGroupModal(false);
      if (soundEnabled) playPopSound();
      const myUid = authUser?.uid;
      const safeAvatar = group.avatar || pickUniqueAvatar(collectUsedAvatars(), group.name);
      const safeMembers =
        group.members && group.members.length > 0 ? group.members : generateRandomGroupMembers(3);

      if (group.appType === 'messenger') {
        const existing = conversations.find((c) => c.groupInviteCode === group.inviteCode);
        const mappedMsgs: Message[] = (group.messages || []).map((m, idx) => ({
          id: m.id ?? `jm-${idx}-${Date.now()}`,
          text: m.text || '',
          dateDivider: m.dateDivider,
          sender:
            m.sender === 'system'
              ? 'system'
              : m.senderUid && myUid && m.senderUid === myUid
                ? 'me'
                : `shared-${m.senderUid || idx}`,
          senderName: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderName,
          senderAvatar: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderAvatar,
          time: m.time || 'Now',
          timestamp: m.timestamp || Date.now(),
          attachment: m.attachment,
          replyTo: m.replyTo
        }));
        const lastMsg = [...mappedMsgs].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
        const chatId = existing?.id || `shared-msg-${group.inviteCode.toLowerCase()}`;
        const joinedConv: Conversation = existing
          ? {
              ...existing,
              title: group.name,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              groupInviteCode: group.inviteCode,
              messages: mappedMsgs.length > 0 ? mappedMsgs : existing.messages,
              lastMessage: lastMsg?.text || existing.lastMessage
            }
          : {
              id: chatId,
              participant: {
                id: chatId,
                name: group.name,
                handle: `@${group.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}`,
                avatar: safeAvatar,
                isOnline: true,
                lastSeen: `${safeMembers.length} members · paused`
              },
              isGroup: true,
              groupActive: false,
              groupInviteCode: group.inviteCode,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              voiceNotesEnabled: group.voiceNotesEnabled,
              title: group.name,
              lastMessage: lastMsg?.text || `Joined ${group.name}`,
              lastMessageTime: lastMsg?.time || 'Just now',
              unreadCount: 0,
              messages: mappedMsgs
            };
        const nextConvs = existing
          ? conversations.map((c) => (c.id === chatId ? joinedConv : c))
          : [joinedConv, ...conversations];
        setConversations(nextConvs);
        setCurrentApp('messenger');
        setSelectedChatId(chatId);
        setCurrentScreen('conversation');
        void flushWorkspaceSave({ conversations: nextConvs });
      } else if (group.appType === 'whatsapp') {
        const existing = whatsappChats.find((c) => c.groupInviteCode === group.inviteCode);
        const mappedMsgs: WhatsAppMessage[] = (group.messages || []).map((m, idx) => ({
          id: m.id ?? `jwa-${idx}-${Date.now()}`,
          text: m.text || '',
          dateDivider: m.dateDivider,
          sender:
            m.sender === 'system'
              ? 'system'
              : m.senderUid && myUid && m.senderUid === myUid
                ? 'me'
                : 'other',
          senderName: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderName,
          senderAvatar: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderAvatar,
          time: m.time || 'Now',
          attachment: m.attachment,
          replyTo: m.replyTo
        }));
        const lastMsg = [...mappedMsgs].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
        const chatId = existing?.id || `shared-wa-${group.inviteCode.toLowerCase()}`;
        const joinedWa: WhatsAppChat = existing
          ? {
              ...existing,
              name: group.name,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              groupInviteCode: group.inviteCode,
              messages: mappedMsgs.length > 0 ? mappedMsgs : existing.messages,
              lastMessage: lastMsg?.text || existing.lastMessage
            }
          : {
              id: chatId,
              name: group.name,
              avatarType: 'user',
              avatarUrl: safeAvatar,
              avatarColor: '#d1f4cc',
              isGroup: true,
              groupActive: false,
              groupInviteCode: group.inviteCode,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              voiceNotesEnabled: group.voiceNotesEnabled,
              isOnline: true,
              subtitle: `${safeMembers.length} members · paused`,
              lastMessage: lastMsg?.text || `Joined ${group.name}`,
              date: lastMsg?.time || 'Just now',
              unreadCount: 0,
              messages: mappedMsgs
            };
        const nextWa = existing
          ? whatsappChats.map((c) => (c.id === chatId ? joinedWa : c))
          : [joinedWa, ...whatsappChats];
        setWhatsappChats(nextWa);
        setCurrentApp('whatsapp');
        setSelectedWhatsAppChatId(chatId);
        setWhatsappScreen('conversation');
        void flushWorkspaceSave({ whatsappChats: nextWa });
      } else if (group.appType === 'telegram') {
        const existing = telegramChats.find((c) => c.groupInviteCode === group.inviteCode);
        const mappedMsgs: TelegramMessage[] = (group.messages || []).map((m, idx) => ({
          id: m.id ?? `jtg-${idx}-${Date.now()}`,
          text: m.text || '',
          dateDivider: m.dateDivider,
          sender:
            m.sender === 'system'
              ? 'system'
              : m.senderUid && myUid && m.senderUid === myUid
                ? 'me'
                : 'other',
          senderName: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderName,
          senderAvatar: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderAvatar,
          time: m.time || 'Now',
          attachment: m.attachment,
          replyTo: m.replyTo
        }));
        const lastMsg = [...mappedMsgs].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
        const chatId = existing?.id || `shared-tg-${group.inviteCode.toLowerCase()}`;
        const joinedTg: TelegramChat = existing
          ? {
              ...existing,
              name: group.name,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              groupInviteCode: group.inviteCode,
              messages: mappedMsgs.length > 0 ? mappedMsgs : existing.messages,
              lastMessage: lastMsg?.text || existing.lastMessage
            }
          : {
              id: chatId,
              name: group.name,
              avatarType: 'user',
              avatarUrl: safeAvatar,
              isGroup: true,
              groupActive: false,
              groupInviteCode: group.inviteCode,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              voiceNotesEnabled: group.voiceNotesEnabled,
              isOnline: true,
              subtitle: `${safeMembers.length} members · paused`,
              lastMessage: lastMsg?.text || `Joined ${group.name}`,
              date: lastMsg?.time || 'Just now',
              unreadCount: 0,
              messages: mappedMsgs
            };
        const nextTg = existing
          ? telegramChats.map((c) => (c.id === chatId ? joinedTg : c))
          : [joinedTg, ...telegramChats];
        setTelegramChats(nextTg);
        setCurrentApp('telegram');
        setSelectedTelegramChatId(chatId);
        setTelegramScreen('conversation');
        void flushWorkspaceSave({ telegramChats: nextTg });
      } else if (group.appType === 'imessage') {
        const existing = imessageChats.find((c) => c.groupInviteCode === group.inviteCode);
        const mappedMsgs: IMessageMessage[] = (group.messages || []).map((m, idx) => ({
          id: m.id ?? `jim-${idx}-${Date.now()}`,
          text: m.text || '',
          dateDivider: m.dateDivider,
          sender:
            m.sender === 'system'
              ? 'system'
              : m.senderUid && myUid && m.senderUid === myUid
                ? 'me'
                : 'other',
          senderName: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderName,
          senderAvatar: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderAvatar,
          time: m.time || 'Now',
          attachment: m.attachment,
          replyTo: m.replyTo
        }));
        const lastMsg = [...mappedMsgs].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
        const chatId = existing?.id || `shared-im-${group.inviteCode.toLowerCase()}`;
        const joinedIm: IMessageChat = existing
          ? {
              ...existing,
              name: group.name,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              groupInviteCode: group.inviteCode,
              messages: mappedMsgs.length > 0 ? mappedMsgs : existing.messages,
              lastMessage: lastMsg?.text || existing.lastMessage
            }
          : {
              id: chatId,
              name: group.name,
              avatarUrl: safeAvatar,
              isGroup: true,
              groupActive: false,
              groupInviteCode: group.inviteCode,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              voiceNotesEnabled: group.voiceNotesEnabled,
              defaultDeliveryStatus: 'delivered',
              lastMessage: lastMsg?.text || `Joined ${group.name}`,
              date: lastMsg?.time || 'Just now',
              unreadCount: 0,
              messages: mappedMsgs
            };
        const nextIm = existing
          ? imessageChats.map((c) => (c.id === chatId ? joinedIm : c))
          : [joinedIm, ...imessageChats];
        setImessageChats(nextIm);
        setCurrentApp('imessage');
        setSelectedIMessageChatId(chatId);
        setImessageScreen('conversation');
        void flushWorkspaceSave({ imessageChats: nextIm });
      } else if (group.appType === 'tiktok') {
        const existing = tiktokChats.find((c) => c.groupInviteCode === group.inviteCode);
        const mappedMsgs: TikTokMessage[] = (group.messages || []).map((m, idx) => ({
          id: m.id ?? `jtt-${idx}-${Date.now()}`,
          text: m.text || '',
          dateDivider: m.dateDivider,
          sender:
            m.sender === 'system'
              ? 'system'
              : m.senderUid && myUid && m.senderUid === myUid
                ? 'me'
                : 'other',
          senderName: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderName,
          senderAvatar: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderAvatar,
          time: m.time || 'Now',
          attachment: m.attachment,
          replyTo: m.replyTo
        }));
        const lastMsg = [...mappedMsgs].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
        const chatId = existing?.id || `shared-tt-${group.inviteCode.toLowerCase()}`;
        const joinedTt: TikTokChat = existing
          ? {
              ...existing,
              name: group.name,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              groupInviteCode: group.inviteCode,
              messages: mappedMsgs.length > 0 ? mappedMsgs : existing.messages,
              lastMessage: lastMsg?.text || existing.lastMessage
            }
          : {
              id: chatId,
              name: group.name,
              avatarUrl: safeAvatar,
              isGroup: true,
              isFollowed: true,
              groupActive: false,
              groupInviteCode: group.inviteCode,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              voiceNotesEnabled: group.voiceNotesEnabled,
              defaultDeliveryStatus: 'seen',
              lastMessage: lastMsg?.text || `Joined ${group.name}`,
              date: lastMsg?.time || 'Just now',
              unreadCount: 0,
              messages: mappedMsgs
            };
        const nextTt = existing
          ? tiktokChats.map((c) => (c.id === chatId ? joinedTt : c))
          : [joinedTt, ...tiktokChats];
        setTiktokChats(nextTt);
        setCurrentApp('tiktok');
        setSelectedTikTokChatId(chatId);
        setTiktokScreen('conversation');
        void flushWorkspaceSave({ tiktokChats: nextTt });
      } else if (group.appType === 'whatsapp_android') {
        const existing = whatsappAndroidChats.find((c) => c.groupInviteCode === group.inviteCode);
        const mappedMsgs: WhatsAppMessage[] = (group.messages || []).map((m, idx) => ({
          id: m.id ?? `jwaa-${idx}-${Date.now()}`,
          text: m.text || '',
          dateDivider: m.dateDivider,
          sender:
            m.sender === 'system'
              ? 'system'
              : m.senderUid && myUid && m.senderUid === myUid
                ? 'me'
                : 'other',
          senderName: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderName,
          senderAvatar: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderAvatar,
          time: m.time || 'Now',
          attachment: m.attachment,
          replyTo: m.replyTo
        }));
        const lastMsg = [...mappedMsgs].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
        const chatId = existing?.id || `shared-waa-${group.inviteCode.toLowerCase()}`;
        const joinedWa: WhatsAppChat = existing
          ? {
              ...existing,
              name: group.name,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              groupInviteCode: group.inviteCode,
              messages: mappedMsgs.length > 0 ? mappedMsgs : existing.messages,
              lastMessage: lastMsg?.text || existing.lastMessage
            }
          : {
              id: chatId,
              name: group.name,
              avatarType: 'user',
              avatarUrl: safeAvatar,
              avatarColor: '#d1f4cc',
              isGroup: true,
              groupActive: false,
              groupInviteCode: group.inviteCode,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              voiceNotesEnabled: group.voiceNotesEnabled,
              isOnline: true,
              subtitle: `${safeMembers.length} members · paused`,
              lastMessage: lastMsg?.text || `Joined ${group.name}`,
              date: lastMsg?.time || 'Just now',
              unreadCount: 0,
              messages: mappedMsgs
            };
        const nextWa = existing
          ? whatsappAndroidChats.map((c) => (c.id === chatId ? joinedWa : c))
          : [joinedWa, ...whatsappAndroidChats];
        setWhatsappAndroidChats(nextWa);
        setCurrentApp('whatsapp_android');
        setSelectedWhatsAppAndroidChatId(chatId);
        setWhatsappAndroidScreen('conversation');
        void flushWorkspaceSave({ whatsappAndroidChats: nextWa });
      } else if (group.appType === 'tiktok_android') {
        const existing = tiktokAndroidChats.find((c) => c.groupInviteCode === group.inviteCode);
        const mappedMsgs: TikTokMessage[] = (group.messages || []).map((m, idx) => ({
          id: m.id ?? `jtta-${idx}-${Date.now()}`,
          text: m.text || '',
          dateDivider: m.dateDivider,
          sender:
            m.sender === 'system'
              ? 'system'
              : m.senderUid && myUid && m.senderUid === myUid
                ? 'me'
                : 'other',
          senderName: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderName,
          senderAvatar: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderAvatar,
          time: m.time || 'Now',
          attachment: m.attachment,
          replyTo: m.replyTo
        }));
        const lastMsg = [...mappedMsgs].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
        const chatId = existing?.id || `shared-tta-${group.inviteCode.toLowerCase()}`;
        const joinedTt: TikTokChat = existing
          ? {
              ...existing,
              name: group.name,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              groupInviteCode: group.inviteCode,
              messages: mappedMsgs.length > 0 ? mappedMsgs : existing.messages,
              lastMessage: lastMsg?.text || existing.lastMessage
            }
          : {
              id: chatId,
              name: group.name,
              avatarUrl: safeAvatar,
              isGroup: true,
              isFollowed: true,
              groupActive: false,
              groupInviteCode: group.inviteCode,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              voiceNotesEnabled: group.voiceNotesEnabled,
              defaultDeliveryStatus: 'seen',
              lastMessage: lastMsg?.text || `Joined ${group.name}`,
              date: lastMsg?.time || 'Just now',
              unreadCount: 0,
              messages: mappedMsgs
            };
        const nextTt = existing
          ? tiktokAndroidChats.map((c) => (c.id === chatId ? joinedTt : c))
          : [joinedTt, ...tiktokAndroidChats];
        setTiktokAndroidChats(nextTt);
        setCurrentApp('tiktok_android');
        setSelectedTikTokAndroidChatId(chatId);
        setTiktokAndroidScreen('conversation');
        void flushWorkspaceSave({ tiktokAndroidChats: nextTt });
      } else {
        const existing = telegramAndroidChats.find((c) => c.groupInviteCode === group.inviteCode);
        const mappedMsgs: TelegramMessage[] = (group.messages || []).map((m, idx) => ({
          id: m.id ?? `jtga-${idx}-${Date.now()}`,
          text: m.text || '',
          dateDivider: m.dateDivider,
          sender:
            m.sender === 'system'
              ? 'system'
              : m.senderUid && myUid && m.senderUid === myUid
                ? 'me'
                : 'other',
          senderName: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderName,
          senderAvatar: m.senderUid && myUid && m.senderUid === myUid ? undefined : m.senderAvatar,
          time: m.time || 'Now',
          attachment: m.attachment,
          replyTo: m.replyTo
        }));
        const lastMsg = [...mappedMsgs].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
        const chatId = existing?.id || `shared-tga-${group.inviteCode.toLowerCase()}`;
        const joinedTg: TelegramChat = existing
          ? {
              ...existing,
              name: group.name,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              groupInviteCode: group.inviteCode,
              messages: mappedMsgs.length > 0 ? mappedMsgs : existing.messages,
              lastMessage: lastMsg?.text || existing.lastMessage
            }
          : {
              id: chatId,
              name: group.name,
              avatarType: 'user',
              avatarUrl: safeAvatar,
              isGroup: true,
              groupActive: false,
              groupInviteCode: group.inviteCode,
              groupTopic: group.topic,
              groupMembers: safeMembers,
              voiceNotesEnabled: group.voiceNotesEnabled,
              isOnline: true,
              subtitle: `${safeMembers.length} members · paused`,
              lastMessage: lastMsg?.text || `Joined ${group.name}`,
              date: lastMsg?.time || 'Just now',
              unreadCount: 0,
              messages: mappedMsgs
            };
        const nextTg = existing
          ? telegramAndroidChats.map((c) => (c.id === chatId ? joinedTg : c))
          : [joinedTg, ...telegramAndroidChats];
        setTelegramAndroidChats(nextTg);
        setCurrentApp('telegram_android');
        setSelectedTelegramAndroidChatId(chatId);
        setTelegramAndroidScreen('conversation');
        void flushWorkspaceSave({ telegramAndroidChats: nextTg });
      }
      showToast(`Joined "${group.name}"!`, '👥');
    },
    [
      soundEnabled,
      authUser?.uid,
      collectUsedAvatars,
      conversations,
      whatsappChats,
      telegramChats,
      imessageChats,
      tiktokChats,
      whatsappAndroidChats,
      tiktokAndroidChats,
      telegramAndroidChats,
      flushWorkspaceSave
    ]
  );

  // Poll active shared group room every 3.5s so joined users see live messages across devices
  useEffect(() => {
    if (!authToken || !authUser?.uid) return;
    const poller = setInterval(async () => {
      const st = bgStateRef.current;
      let targetApp: AppType | null = null;
      let targetId = '';
      let inviteCode: string | undefined;

      if (st.currentApp === 'messenger') {
        const conv = st.conversations.find((c) => c.id === st.selectedChatId);
        if (conv?.isGroup && conv.groupInviteCode) {
          targetApp = 'messenger';
          targetId = conv.id;
          inviteCode = conv.groupInviteCode;
        }
      } else if (st.currentApp === 'whatsapp') {
        const chat = st.whatsappChats.find((c) => c.id === st.selectedWhatsAppChatId);
        if (chat?.isGroup && chat.groupInviteCode) {
          targetApp = 'whatsapp';
          targetId = chat.id;
          inviteCode = chat.groupInviteCode;
        }
      } else if (st.currentApp === 'telegram') {
        const chat = st.telegramChats.find((c) => c.id === st.selectedTelegramChatId);
        if (chat?.isGroup && chat.groupInviteCode) {
          targetApp = 'telegram';
          targetId = chat.id;
          inviteCode = chat.groupInviteCode;
        }
      } else if (st.currentApp === 'imessage') {
        const chat = st.imessageChats.find((c) => c.id === st.selectedIMessageChatId);
        if (chat?.isGroup && chat.groupInviteCode) {
          targetApp = 'imessage';
          targetId = chat.id;
          inviteCode = chat.groupInviteCode;
        }
      } else if (st.currentApp === 'tiktok') {
        const chat = st.tiktokChats.find((c) => c.id === st.selectedTikTokChatId);
        if (chat?.isGroup && chat.groupInviteCode) {
          targetApp = 'tiktok';
          targetId = chat.id;
          inviteCode = chat.groupInviteCode;
        }
      } else if (st.currentApp === 'whatsapp_android') {
        const chat = st.whatsappAndroidChats.find((c) => c.id === st.selectedWhatsAppAndroidChatId);
        if (chat?.isGroup && chat.groupInviteCode) {
          targetApp = 'whatsapp_android';
          targetId = chat.id;
          inviteCode = chat.groupInviteCode;
        }
      } else if (st.currentApp === 'tiktok_android') {
        const chat = st.tiktokAndroidChats.find((c) => c.id === st.selectedTikTokAndroidChatId);
        if (chat?.isGroup && chat.groupInviteCode) {
          targetApp = 'tiktok_android';
          targetId = chat.id;
          inviteCode = chat.groupInviteCode;
        }
      } else {
        const chat = st.telegramAndroidChats.find((c) => c.id === st.selectedTelegramAndroidChatId);
        if (chat?.isGroup && chat.groupInviteCode) {
          targetApp = 'telegram_android';
          targetId = chat.id;
          inviteCode = chat.groupInviteCode;
        }
      }

      if (!targetApp || !inviteCode) return;
      try {
        const resp = await fetch(`/api/groups/${encodeURIComponent(inviteCode)}`, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
        if (!resp.ok) return;
        const data = await parseApiJson<{ group?: SharedGroupRoom }>(resp);
        const remote = data?.group;
        if (!remote || !Array.isArray(remote.messages)) return;
        const myUid = authUser.uid;

        if (targetApp === 'messenger') {
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== targetId) return c;
              const existingIds = new Set(c.messages.map((m) => String(m.id)));
              const additions: Message[] = remote.messages
                .filter((m) => !existingIds.has(String(m.id)))
                .map((m, idx) => ({
                  id: m.id ?? `rgm-${Date.now()}-${idx}`,
                  text: m.text || '',
                  dateDivider: m.dateDivider,
                  sender:
                    m.sender === 'system'
                      ? 'system'
                      : m.senderUid === myUid
                        ? 'me'
                        : `shared-${m.senderUid || idx}`,
                  senderName: m.senderUid === myUid ? undefined : m.senderName,
                  senderAvatar: m.senderUid === myUid ? undefined : m.senderAvatar,
                  time: m.time || 'Now',
                  timestamp: m.timestamp || Date.now(),
                  attachment: m.attachment,
                  replyTo: m.replyTo
                }));
              if (additions.length === 0) return c;
              const lastNew = [...additions].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
              return {
                ...c,
                groupMembers: remote.members?.length ? remote.members : c.groupMembers,
                lastMessage: lastNew?.text || c.lastMessage,
                lastMessageTime: lastNew?.time || c.lastMessageTime,
                messages: [...c.messages, ...additions]
              };
            })
          );
        } else if (targetApp === 'whatsapp') {
          setWhatsappChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetId) return c;
              const existingIds = new Set(c.messages.map((m) => String(m.id)));
              const additions: WhatsAppMessage[] = remote.messages
                .filter((m) => !existingIds.has(String(m.id)))
                .map((m, idx) => ({
                  id: m.id ?? `rgw-${Date.now()}-${idx}`,
                  text: m.text || '',
                  dateDivider: m.dateDivider,
                  sender:
                    m.sender === 'system' ? 'system' : m.senderUid === myUid ? 'me' : 'other',
                  senderName: m.senderUid === myUid ? undefined : m.senderName,
                  senderAvatar: m.senderUid === myUid ? undefined : m.senderAvatar,
                  time: m.time || 'Now',
                  attachment: m.attachment,
                  replyTo: m.replyTo
                }));
              if (additions.length === 0) return c;
              const lastNew = [...additions].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
              return {
                ...c,
                groupMembers: remote.members?.length ? remote.members : c.groupMembers,
                lastMessage: lastNew?.text || c.lastMessage,
                date: lastNew?.time || c.date,
                messages: [...c.messages, ...additions]
              };
            })
          );
        } else if (targetApp === 'telegram') {
          setTelegramChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetId) return c;
              const existingIds = new Set(c.messages.map((m) => String(m.id)));
              const additions: TelegramMessage[] = remote.messages
                .filter((m) => !existingIds.has(String(m.id)))
                .map((m, idx) => ({
                  id: m.id ?? `rgt-${Date.now()}-${idx}`,
                  text: m.text || '',
                  dateDivider: m.dateDivider,
                  sender:
                    m.sender === 'system' ? 'system' : m.senderUid === myUid ? 'me' : 'other',
                  senderName: m.senderUid === myUid ? undefined : m.senderName,
                  senderAvatar: m.senderUid === myUid ? undefined : m.senderAvatar,
                  time: m.time || 'Now',
                  attachment: m.attachment,
                  replyTo: m.replyTo
                }));
              if (additions.length === 0) return c;
              const lastNew = [...additions].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
              return {
                ...c,
                groupMembers: remote.members?.length ? remote.members : c.groupMembers,
                lastMessage: lastNew?.text || c.lastMessage,
                date: lastNew?.time || c.date,
                messages: [...c.messages, ...additions]
              };
            })
          );
        } else if (targetApp === 'imessage') {
          setImessageChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetId) return c;
              const existingIds = new Set(c.messages.map((m) => String(m.id)));
              const additions: IMessageMessage[] = remote.messages
                .filter((m) => !existingIds.has(String(m.id)))
                .map((m, idx) => ({
                  id: m.id ?? `rgim-${Date.now()}-${idx}`,
                  text: m.text || '',
                  dateDivider: m.dateDivider,
                  sender:
                    m.sender === 'system' ? 'system' : m.senderUid === myUid ? 'me' : 'other',
                  senderName: m.senderUid === myUid ? undefined : m.senderName,
                  senderAvatar: m.senderUid === myUid ? undefined : m.senderAvatar,
                  time: m.time || 'Now',
                  attachment: m.attachment,
                  replyTo: m.replyTo
                }));
              if (additions.length === 0) return c;
              const lastNew = [...additions].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
              return {
                ...c,
                groupMembers: remote.members?.length ? remote.members : c.groupMembers,
                lastMessage: lastNew?.text || c.lastMessage,
                date: lastNew?.time || c.date,
                messages: [...c.messages, ...additions]
              };
            })
          );
        } else if (targetApp === 'tiktok') {
          setTiktokChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetId) return c;
              const existingIds = new Set(c.messages.map((m) => String(m.id)));
              const additions: TikTokMessage[] = remote.messages
                .filter((m) => !existingIds.has(String(m.id)))
                .map((m, idx) => ({
                  id: m.id ?? `rgtt-${Date.now()}-${idx}`,
                  text: m.text || '',
                  dateDivider: m.dateDivider,
                  sender:
                    m.sender === 'system' ? 'system' : m.senderUid === myUid ? 'me' : 'other',
                  senderName: m.senderUid === myUid ? undefined : m.senderName,
                  senderAvatar: m.senderUid === myUid ? undefined : m.senderAvatar,
                  time: m.time || 'Now',
                  attachment: m.attachment,
                  replyTo: m.replyTo
                }));
              if (additions.length === 0) return c;
              const lastNew = [...additions].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
              return {
                ...c,
                groupMembers: remote.members?.length ? remote.members : c.groupMembers,
                lastMessage: lastNew?.text || c.lastMessage,
                date: lastNew?.time || c.date,
                messages: [...c.messages, ...additions]
              };
            })
          );
        } else if (targetApp === 'whatsapp_android') {
          setWhatsappAndroidChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetId) return c;
              const existingIds = new Set(c.messages.map((m) => String(m.id)));
              const additions: WhatsAppMessage[] = remote.messages
                .filter((m) => !existingIds.has(String(m.id)))
                .map((m, idx) => ({
                  id: m.id ?? `rgwaa-${Date.now()}-${idx}`,
                  text: m.text || '',
                  dateDivider: m.dateDivider,
                  sender:
                    m.sender === 'system' ? 'system' : m.senderUid === myUid ? 'me' : 'other',
                  senderName: m.senderUid === myUid ? undefined : m.senderName,
                  senderAvatar: m.senderUid === myUid ? undefined : m.senderAvatar,
                  time: m.time || 'Now',
                  attachment: m.attachment,
                  replyTo: m.replyTo
                }));
              if (additions.length === 0) return c;
              const lastNew = [...additions].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
              return {
                ...c,
                groupMembers: remote.members?.length ? remote.members : c.groupMembers,
                lastMessage: lastNew?.text || c.lastMessage,
                date: lastNew?.time || c.date,
                messages: [...c.messages, ...additions]
              };
            })
          );
        } else if (targetApp === 'tiktok_android') {
          setTiktokAndroidChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetId) return c;
              const existingIds = new Set(c.messages.map((m) => String(m.id)));
              const additions: TikTokMessage[] = remote.messages
                .filter((m) => !existingIds.has(String(m.id)))
                .map((m, idx) => ({
                  id: m.id ?? `rgtta-${Date.now()}-${idx}`,
                  text: m.text || '',
                  dateDivider: m.dateDivider,
                  sender:
                    m.sender === 'system' ? 'system' : m.senderUid === myUid ? 'me' : 'other',
                  senderName: m.senderUid === myUid ? undefined : m.senderName,
                  senderAvatar: m.senderUid === myUid ? undefined : m.senderAvatar,
                  time: m.time || 'Now',
                  attachment: m.attachment,
                  replyTo: m.replyTo
                }));
              if (additions.length === 0) return c;
              const lastNew = [...additions].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
              return {
                ...c,
                groupMembers: remote.members?.length ? remote.members : c.groupMembers,
                lastMessage: lastNew?.text || c.lastMessage,
                date: lastNew?.time || c.date,
                messages: [...c.messages, ...additions]
              };
            })
          );
        } else {
          setTelegramAndroidChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetId) return c;
              const existingIds = new Set(c.messages.map((m) => String(m.id)));
              const additions: TelegramMessage[] = remote.messages
                .filter((m) => !existingIds.has(String(m.id)))
                .map((m, idx) => ({
                  id: m.id ?? `rgtga-${Date.now()}-${idx}`,
                  text: m.text || '',
                  dateDivider: m.dateDivider,
                  sender:
                    m.sender === 'system' ? 'system' : m.senderUid === myUid ? 'me' : 'other',
                  senderName: m.senderUid === myUid ? undefined : m.senderName,
                  senderAvatar: m.senderUid === myUid ? undefined : m.senderAvatar,
                  time: m.time || 'Now',
                  attachment: m.attachment,
                  replyTo: m.replyTo
                }));
              if (additions.length === 0) return c;
              const lastNew = [...additions].reverse().find((m) => !m.dateDivider && m.sender !== 'system');
              return {
                ...c,
                groupMembers: remote.members?.length ? remote.members : c.groupMembers,
                lastMessage: lastNew?.text || c.lastMessage,
                date: lastNew?.time || c.date,
                messages: [...c.messages, ...additions]
              };
            })
          );
        }
      } catch {}
    }, 3500);
    return () => clearInterval(poller);
  }, [authToken, authUser?.uid]);

  // Helper to launch Group Call or Live Stream across Messenger, WhatsApp & Telegram
  const handleLaunchLiveOrGroupCall = (
    mode: 'group-call' | 'live-stream',
    appType: AppType,
    target?: { title: string; topic?: string; avatar?: string; members?: User[] }
  ) => {
    if (
      mode === 'live-stream' &&
      !hasFeatureAccess(authUser, platformSettings, 'liveStreamHost')
    ) {
      showToast('Live Stream hosting requires a VIP plan with Live Stream access.', '🔒');
      openWalletWithMode('vip');
      return;
    }
    if (soundEnabled) playPopSound();
    setJoinedLiveRoom(null);
    setLiveCallModal({
      mode,
      appType,
      title: target?.title || (mode === 'live-stream' ? 'Live Community Broadcast' : 'Group Video Call'),
      topic: target?.topic || SAMPLE_GROUP_TOPICS[0],
      avatar: target?.avatar,
      members: target?.members && target.members.length > 0 ? target.members : generateRandomGroupMembers(4)
    });
  };

  const handleOpenHistoryGenerator = (createNew = false) => {
    if (!hasFeatureAccess(authUser, platformSettings, 'aiChatHistory')) {
      showToast('VIP subscription with Prompt Chat History unlocked required.', '🔒');
      openWalletWithMode('vip');
      return;
    }
    setHistoryGeneratorDefaultNew(createNew);
    setShowHistoryGeneratorModal(true);
  };

  const shouldInsertTodayDivider = (
    existingMessages: Array<{ dateDivider?: string }>,
    chatAutoDivider?: boolean
  ): boolean => {
    const hasAnyDivider = existingMessages.some(
      (m) => typeof m.dateDivider === 'string' && m.dateDivider.trim().length > 0
    );
    if (!hasAnyDivider) return true;
    if (!autoCreateDivider && !chatAutoDivider) return false;
    const latestDivider = [...existingMessages]
      .reverse()
      .find((m) => typeof m.dateDivider === 'string' && m.dateDivider.trim().length > 0);
    return !latestDivider || latestDivider.dateDivider?.trim().toLowerCase() !== 'today';
  };

  const formatAdvancingTurnTime = (index: number, total: number): string => {
    const d = new Date(Date.now() - Math.max(0, total - 1 - index) * 3 * 60_000);
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  const handleInsertGeneratedHistory = (turns: GeneratedHistoryTurn[], targetAppOverride?: AppType) => {
    if (!turns || turns.length === 0) return;
    if (soundEnabled) playPopSound();

    const targetApp = targetAppOverride || currentApp;
    const targetMessengerConv = targetApp === 'messenger' ? (activeConversation || conversations[0]) : null;
    const targetWhatsAppChat = targetApp === 'whatsapp' ? (activeWhatsAppChat || whatsappChats[0]) : null;
    const targetTelegramChat = targetApp === 'telegram' ? (activeTelegramChat || telegramChats[0]) : null;
    const targetIMessageChat = targetApp === 'imessage' ? (activeIMessageChat || imessageChats[0]) : null;
    const targetTikTokChat = targetApp === 'tiktok' ? (activeTikTokChat || tiktokChats[0]) : null;
    const targetWhatsAppAndroidChat =
      targetApp === 'whatsapp_android'
        ? activeWhatsAppAndroidChat || whatsappAndroidChats[0]
        : null;
    const targetTikTokAndroidChat =
      targetApp === 'tiktok_android'
        ? activeTikTokAndroidChat || tiktokAndroidChats[0]
        : null;
    const targetTelegramAndroidChat =
      targetApp === 'telegram_android'
        ? activeTelegramAndroidChat || telegramAndroidChats[0]
        : null;
    const batchNonce = Math.random().toString(36).slice(2, 6);

    if (targetApp === 'messenger' && targetMessengerConv) {
      const targetId = targetMessengerConv.id;
      const defaultStatus: DeliveryStatus = targetMessengerConv.defaultDeliveryStatus || 'read';
      const created: Message[] = [];
      const existingTexts = new Set(
        targetMessengerConv.messages.slice(-15).map((m) => cleanHumanChatText(m.text || '').toLowerCase()).filter(Boolean)
      );
      const lastDiv = [...targetMessengerConv.messages]
        .reverse()
        .find((m) => Boolean(m.dateDivider))?.dateDivider?.trim().toLowerCase();
      const needAutoDiv = shouldInsertTodayDivider(
        targetMessengerConv.messages,
        targetMessengerConv.autoCreateDivider
      );
      if (needAutoDiv && !turns.some((t) => Boolean(t.dateDivider))) {
        created.push({
          id: `div-auto-${Date.now()}-${batchNonce}`,
          text: '',
          dateDivider: 'TODAY',
          sender: 'system',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          if (turn.dateDivider.trim().toLowerCase() === lastDiv && created.length === 0) return;
          created.push({
            id: `gen-div-${Date.now()}-${batchNonce}-${idx}`,
            text: '',
            dateDivider: turn.dateDivider,
            sender: 'system',
            time: ''
          });
          return;
        }
        const cleaned = cleanHumanChatText(turn.text);
        if (cleaned && existingTexts.has(cleaned.toLowerCase()) && !turn.attachmentUrl) return;
        if (cleaned) existingTexts.add(cleaned.toLowerCase());
        const matchedMember = targetMessengerConv.groupMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const isMe = turn.sender === 'me';
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        created.push({
          id: `gen-msg-${Date.now()}-${batchNonce}-${idx}`,
          text: cleaned,
          sender: isMe
            ? 'me'
            : targetMessengerConv.isGroup
              ? matchedMember?.id || `member-gen-${idx}`
              : targetMessengerConv.participant.id,
          senderName: !isMe && targetMessengerConv.isGroup ? turn.senderName || matchedMember?.name : undefined,
          senderAvatar:
            !isMe && targetMessengerConv.isGroup
              ? matchedMember?.avatar || pickUniqueAvatar(collectUsedAvatars(), turn.senderName)
              : undefined,
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          timestamp: Date.now() - Math.max(0, turns.length - 1 - idx) * 60_000,
          status: isMe ? defaultStatus : undefined
        });
      });
      const lastNonDiv = [...created].reverse().find((m) => !m.dateDivider);
      const nextConvs = conversations.map((c) => {
        if (c.id !== targetId) return c;
        const updated = [...c.messages, ...created];
        syncThreadSnapshot('messenger', targetId, c.title, updated);
        return {
          ...c,
          lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : c.lastMessage),
          lastMessageTime: lastNonDiv?.time || 'Just now',
          messages: updated
        };
      });
      setConversations(nextConvs);
      setCurrentApp('messenger');
      setSelectedChatId(targetId);
      setCurrentScreen('conversation');
      void flushWorkspaceSave({
        conversations: nextConvs,
        activeState: {
          currentApp: 'messenger',
          currentScreen: 'conversation',
          selectedChatId: targetId
        }
      });
    } else if (targetApp === 'whatsapp' && targetWhatsAppChat) {
      const targetId = targetWhatsAppChat.id;
      const defaultStatus: DeliveryStatus = targetWhatsAppChat.defaultDeliveryStatus || 'read';
      const created: WhatsAppMessage[] = [];
      const existingTexts = new Set(
        targetWhatsAppChat.messages.slice(-15).map((m) => cleanHumanChatText(m.text || '').toLowerCase()).filter(Boolean)
      );
      const lastDiv = [...targetWhatsAppChat.messages]
        .reverse()
        .find((m) => Boolean(m.dateDivider))?.dateDivider?.trim().toLowerCase();
      const needAutoDiv = shouldInsertTodayDivider(
        targetWhatsAppChat.messages,
        targetWhatsAppChat.autoCreateDivider
      );
      if (needAutoDiv && !turns.some((t) => Boolean(t.dateDivider))) {
        created.push({
          id: `wa-div-auto-${Date.now()}-${batchNonce}`,
          text: '',
          dateDivider: 'TODAY',
          sender: 'system',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          if (turn.dateDivider.trim().toLowerCase() === lastDiv && created.length === 0) return;
          created.push({
            id: `wa-gen-div-${Date.now()}-${batchNonce}-${idx}`,
            text: '',
            dateDivider: turn.dateDivider,
            sender: 'system',
            time: ''
          });
          return;
        }
        const cleaned = cleanHumanChatText(turn.text);
        if (cleaned && existingTexts.has(cleaned.toLowerCase()) && !turn.attachmentUrl) return;
        if (cleaned) existingTexts.add(cleaned.toLowerCase());
        const matchedMember = targetWhatsAppChat.groupMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const isMe = turn.sender === 'me';
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        created.push({
          id: `wa-gen-${Date.now()}-${batchNonce}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName: !isMe && targetWhatsAppChat.isGroup ? turn.senderName || matchedMember?.name : undefined,
          senderAvatar:
            !isMe && targetWhatsAppChat.isGroup
              ? matchedMember?.avatar || pickUniqueAvatar(collectUsedAvatars(), turn.senderName)
              : undefined,
          text: cleaned,
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? defaultStatus : undefined
        });
      });
      const lastNonDiv = [...created].reverse().find((m) => !m.dateDivider);
      const nextWa = whatsappChats.map((c) => {
        if (c.id !== targetId) return c;
        const updated = [...c.messages, ...created];
        syncThreadSnapshot('whatsapp', targetId, c.name, updated);
        return {
          ...c,
          lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : c.lastMessage),
          lastMessageStatus: lastNonDiv?.sender === 'me' ? defaultStatus : undefined,
          date: 'Just now',
          messages: updated
        };
      });
      setWhatsappChats(nextWa);
      setCurrentApp('whatsapp');
      setSelectedWhatsAppChatId(targetId);
      setWhatsappScreen('conversation');
      void flushWorkspaceSave({
        whatsappChats: nextWa,
        activeState: {
          currentApp: 'whatsapp',
          whatsappScreen: 'conversation',
          selectedWhatsAppChatId: targetId
        }
      });
    } else if (targetApp === 'telegram' && targetTelegramChat) {
      const targetId = targetTelegramChat.id;
      const defaultStatus: 'sent' | 'read' =
        targetTelegramChat.defaultDeliveryStatus === 'sent' ? 'sent' : 'read';
      const created: TelegramMessage[] = [];
      const existingTexts = new Set(
        targetTelegramChat.messages.slice(-15).map((m) => cleanHumanChatText(m.text || '').toLowerCase()).filter(Boolean)
      );
      const lastDiv = [...targetTelegramChat.messages]
        .reverse()
        .find((m) => Boolean(m.dateDivider))?.dateDivider?.trim().toLowerCase();
      const needAutoDiv = shouldInsertTodayDivider(
        targetTelegramChat.messages,
        targetTelegramChat.autoCreateDivider
      );
      if (needAutoDiv && !turns.some((t) => Boolean(t.dateDivider))) {
        created.push({
          id: `tg-div-auto-${Date.now()}-${batchNonce}`,
          text: '',
          dateDivider: 'Today',
          sender: 'system',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          if (turn.dateDivider.trim().toLowerCase() === lastDiv && created.length === 0) return;
          created.push({
            id: `tg-gen-div-${Date.now()}-${batchNonce}-${idx}`,
            text: '',
            dateDivider: turn.dateDivider,
            sender: 'system',
            time: ''
          });
          return;
        }
        const cleaned = cleanHumanChatText(turn.text);
        if (cleaned && existingTexts.has(cleaned.toLowerCase()) && !turn.attachmentUrl) return;
        if (cleaned) existingTexts.add(cleaned.toLowerCase());
        const matchedMember = targetTelegramChat.groupMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const isMe = turn.sender === 'me';
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        created.push({
          id: `tg-gen-${Date.now()}-${batchNonce}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName: !isMe && targetTelegramChat.isGroup ? turn.senderName || matchedMember?.name : undefined,
          senderAvatar:
            !isMe && targetTelegramChat.isGroup
              ? matchedMember?.avatar || pickUniqueAvatar(collectUsedAvatars(), turn.senderName)
              : undefined,
          text: cleaned,
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? defaultStatus : undefined
        });
      });
      const lastNonDiv = [...created].reverse().find((m) => !m.dateDivider);
      const nextTg = telegramChats.map((c) => {
        if (c.id !== targetId) return c;
        const updated = [...c.messages, ...created];
        syncThreadSnapshot('telegram', targetId, c.name, updated);
        return {
          ...c,
          lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : c.lastMessage),
          date: 'Just now',
          messages: updated
        };
      });
      setTelegramChats(nextTg);
      setCurrentApp('telegram');
      setSelectedTelegramChatId(targetId);
      setTelegramScreen('conversation');
      void flushWorkspaceSave({
        telegramChats: nextTg,
        activeState: {
          currentApp: 'telegram',
          telegramScreen: 'conversation',
          selectedTelegramChatId: targetId
        }
      });
    } else if (targetApp === 'imessage' && targetIMessageChat) {
      const targetId = targetIMessageChat.id;
      const defaultStatus = targetIMessageChat.defaultDeliveryStatus || 'delivered';
      const created: IMessageMessage[] = [];
      const existingTexts = new Set(
        targetIMessageChat.messages.slice(-15).map((m) => cleanHumanChatText(m.text || '').toLowerCase()).filter(Boolean)
      );
      const lastDiv = [...targetIMessageChat.messages]
        .reverse()
        .find((m) => Boolean(m.dateDivider))?.dateDivider?.trim().toLowerCase();
      const needAutoDiv = shouldInsertTodayDivider(
        targetIMessageChat.messages,
        targetIMessageChat.autoCreateDivider
      );
      if (needAutoDiv && !turns.some((t) => Boolean(t.dateDivider))) {
        created.push({
          id: `im-div-auto-${Date.now()}-${batchNonce}`,
          text: '',
          dateDivider: 'Today',
          sender: 'system',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          if (turn.dateDivider.trim().toLowerCase() === lastDiv && created.length === 0) return;
          created.push({
            id: `im-gen-div-${Date.now()}-${batchNonce}-${idx}`,
            text: '',
            dateDivider: turn.dateDivider,
            sender: 'system',
            time: ''
          });
          return;
        }
        const cleaned = cleanHumanChatText(turn.text);
        if (cleaned && existingTexts.has(cleaned.toLowerCase()) && !turn.attachmentUrl) return;
        if (cleaned) existingTexts.add(cleaned.toLowerCase());
        const matchedMember = targetIMessageChat.groupMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const isMe = turn.sender === 'me';
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        created.push({
          id: `im-gen-${Date.now()}-${batchNonce}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName: !isMe && targetIMessageChat.isGroup ? turn.senderName || matchedMember?.name : undefined,
          senderAvatar:
            !isMe && targetIMessageChat.isGroup
              ? matchedMember?.avatar || pickUniqueAvatar(collectUsedAvatars(), turn.senderName)
              : undefined,
          text: cleaned,
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? defaultStatus : undefined
        });
      });
      const lastNonDiv = [...created].reverse().find((m) => !m.dateDivider);
      const nextIm = imessageChats.map((c) => {
        if (c.id !== targetId) return c;
        const updated = [...c.messages, ...created];
        syncThreadSnapshot('imessage', targetId, c.name, updated);
        return {
          ...c,
          lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : c.lastMessage),
          date: 'Just now',
          messages: updated
        };
      });
      setImessageChats(nextIm);
      setCurrentApp('imessage');
      setSelectedIMessageChatId(targetId);
      setImessageScreen('conversation');
      void flushWorkspaceSave({
        imessageChats: nextIm,
        activeState: {
          currentApp: 'imessage',
          imessageScreen: 'conversation',
          selectedIMessageChatId: targetId
        }
      });
    } else if (targetApp === 'tiktok' && targetTikTokChat) {
      const targetId = targetTikTokChat.id;
      const defaultStatus = targetTikTokChat.defaultDeliveryStatus || 'seen';
      const created: TikTokMessage[] = [];
      const existingTexts = new Set(
        targetTikTokChat.messages.slice(-15).map((m) => cleanHumanChatText(m.text || '').toLowerCase()).filter(Boolean)
      );
      const lastDiv = [...targetTikTokChat.messages]
        .reverse()
        .find((m) => Boolean(m.dateDivider))?.dateDivider?.trim().toLowerCase();
      const needAutoDiv = shouldInsertTodayDivider(
        targetTikTokChat.messages,
        targetTikTokChat.autoCreateDivider
      );
      if (needAutoDiv && !turns.some((t) => Boolean(t.dateDivider))) {
        created.push({
          id: `tt-div-auto-${Date.now()}-${batchNonce}`,
          text: '',
          dateDivider: 'Today',
          sender: 'system',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          if (turn.dateDivider.trim().toLowerCase() === lastDiv && created.length === 0) return;
          created.push({
            id: `tt-gen-div-${Date.now()}-${batchNonce}-${idx}`,
            text: '',
            dateDivider: turn.dateDivider,
            sender: 'system',
            time: ''
          });
          return;
        }
        const cleaned = cleanHumanChatText(turn.text);
        if (cleaned && existingTexts.has(cleaned.toLowerCase()) && !turn.attachmentUrl) return;
        if (cleaned) existingTexts.add(cleaned.toLowerCase());
        const matchedMember = targetTikTokChat.groupMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const isMe = turn.sender === 'me';
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        created.push({
          id: `tt-gen-${Date.now()}-${batchNonce}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName: !isMe && targetTikTokChat.isGroup ? turn.senderName || matchedMember?.name : undefined,
          senderAvatar:
            !isMe && targetTikTokChat.isGroup
              ? matchedMember?.avatar || pickUniqueAvatar(collectUsedAvatars(), turn.senderName)
              : undefined,
          text: cleaned,
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? defaultStatus : undefined
        });
      });
      const lastNonDiv = [...created].reverse().find((m) => !m.dateDivider);
      const nextTt = tiktokChats.map((c) => {
        if (c.id !== targetId) return c;
        const updated = [...c.messages, ...created];
        syncThreadSnapshot('tiktok', targetId, c.name, updated);
        return {
          ...c,
          lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : c.lastMessage),
          date: 'Just now',
          messages: updated
        };
      });
      setTiktokChats(nextTt);
      setCurrentApp('tiktok');
      setSelectedTikTokChatId(targetId);
      setTiktokScreen('conversation');
      void flushWorkspaceSave({
        tiktokChats: nextTt,
        activeState: {
          currentApp: 'tiktok',
          tiktokScreen: 'conversation',
          selectedTikTokChatId: targetId
        }
      });
    } else if (targetApp === 'whatsapp_android' && targetWhatsAppAndroidChat) {
      const targetId = targetWhatsAppAndroidChat.id;
      const defaultStatus: DeliveryStatus =
        targetWhatsAppAndroidChat.defaultDeliveryStatus || 'read';
      const created: WhatsAppMessage[] = [];
      const existingTexts = new Set(
        targetWhatsAppAndroidChat.messages
          .slice(-15)
          .map((m) => cleanHumanChatText(m.text || '').toLowerCase())
          .filter(Boolean)
      );
      const lastDiv = [...targetWhatsAppAndroidChat.messages]
        .reverse()
        .find((m) => Boolean(m.dateDivider))?.dateDivider?.trim().toLowerCase();
      const needAutoDiv = shouldInsertTodayDivider(
        targetWhatsAppAndroidChat.messages,
        targetWhatsAppAndroidChat.autoCreateDivider
      );
      if (needAutoDiv && !turns.some((t) => Boolean(t.dateDivider))) {
        created.push({
          id: `waa-div-auto-${Date.now()}-${batchNonce}`,
          text: '',
          dateDivider: 'TODAY',
          sender: 'system',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          if (turn.dateDivider.trim().toLowerCase() === lastDiv && created.length === 0) return;
          created.push({
            id: `waa-gen-div-${Date.now()}-${batchNonce}-${idx}`,
            text: '',
            dateDivider: turn.dateDivider,
            sender: 'system',
            time: ''
          });
          return;
        }
        const cleaned = cleanHumanChatText(turn.text);
        if (cleaned && existingTexts.has(cleaned.toLowerCase()) && !turn.attachmentUrl) return;
        if (cleaned) existingTexts.add(cleaned.toLowerCase());
        const matchedMember = targetWhatsAppAndroidChat.groupMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const isMe = turn.sender === 'me';
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        created.push({
          id: `waa-gen-${Date.now()}-${batchNonce}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName:
            !isMe && targetWhatsAppAndroidChat.isGroup
              ? turn.senderName || matchedMember?.name
              : undefined,
          senderAvatar:
            !isMe && targetWhatsAppAndroidChat.isGroup
              ? matchedMember?.avatar || pickUniqueAvatar(collectUsedAvatars(), turn.senderName)
              : undefined,
          text: cleaned,
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? defaultStatus : undefined
        });
      });
      const lastNonDiv = [...created].reverse().find((m) => !m.dateDivider);
      const nextWaAndroid = whatsappAndroidChats.map((c) => {
        if (c.id !== targetId) return c;
        const updated = [...c.messages, ...created];
        syncThreadSnapshot('whatsapp_android', targetId, c.name, updated);
        return {
          ...c,
          lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : c.lastMessage),
          lastMessageStatus: lastNonDiv?.sender === 'me' ? defaultStatus : undefined,
          date: 'Just now',
          messages: updated
        };
      });
      setWhatsappAndroidChats(nextWaAndroid);
      setCurrentApp('whatsapp_android');
      setSelectedWhatsAppAndroidChatId(targetId);
      setWhatsappAndroidScreen('conversation');
      void flushWorkspaceSave({
        whatsappAndroidChats: nextWaAndroid,
        activeState: {
          currentApp: 'whatsapp_android',
          whatsappAndroidScreen: 'conversation',
          selectedWhatsAppAndroidChatId: targetId
        }
      });
    } else if (targetApp === 'tiktok_android' && targetTikTokAndroidChat) {
      const targetId = targetTikTokAndroidChat.id;
      const defaultStatus = targetTikTokAndroidChat.defaultDeliveryStatus || 'seen';
      const created: TikTokMessage[] = [];
      const existingTexts = new Set(
        targetTikTokAndroidChat.messages
          .slice(-15)
          .map((m) => cleanHumanChatText(m.text || '').toLowerCase())
          .filter(Boolean)
      );
      const lastDiv = [...targetTikTokAndroidChat.messages]
        .reverse()
        .find((m) => Boolean(m.dateDivider))?.dateDivider?.trim().toLowerCase();
      const needAutoDiv = shouldInsertTodayDivider(
        targetTikTokAndroidChat.messages,
        targetTikTokAndroidChat.autoCreateDivider
      );
      if (needAutoDiv && !turns.some((t) => Boolean(t.dateDivider))) {
        created.push({
          id: `tta-div-auto-${Date.now()}-${batchNonce}`,
          text: '',
          dateDivider: 'Today',
          sender: 'system',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          if (turn.dateDivider.trim().toLowerCase() === lastDiv && created.length === 0) return;
          created.push({
            id: `tta-gen-div-${Date.now()}-${batchNonce}-${idx}`,
            text: '',
            dateDivider: turn.dateDivider,
            sender: 'system',
            time: ''
          });
          return;
        }
        const cleaned = cleanHumanChatText(turn.text);
        if (cleaned && existingTexts.has(cleaned.toLowerCase()) && !turn.attachmentUrl) return;
        if (cleaned) existingTexts.add(cleaned.toLowerCase());
        const matchedMember = targetTikTokAndroidChat.groupMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const isMe = turn.sender === 'me';
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        created.push({
          id: `tta-gen-${Date.now()}-${batchNonce}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName:
            !isMe && targetTikTokAndroidChat.isGroup
              ? turn.senderName || matchedMember?.name
              : undefined,
          senderAvatar:
            !isMe && targetTikTokAndroidChat.isGroup
              ? matchedMember?.avatar || pickUniqueAvatar(collectUsedAvatars(), turn.senderName)
              : undefined,
          text: cleaned,
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? defaultStatus : undefined
        });
      });
      const lastNonDiv = [...created].reverse().find((m) => !m.dateDivider);
      const nextTtAndroid = tiktokAndroidChats.map((c) => {
        if (c.id !== targetId) return c;
        const updated = [...c.messages, ...created];
        syncThreadSnapshot('tiktok_android', targetId, c.name, updated);
        return {
          ...c,
          lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : c.lastMessage),
          date: 'Just now',
          messages: updated
        };
      });
      setTiktokAndroidChats(nextTtAndroid);
      setCurrentApp('tiktok_android');
      setSelectedTikTokAndroidChatId(targetId);
      setTiktokAndroidScreen('conversation');
      void flushWorkspaceSave({
        tiktokAndroidChats: nextTtAndroid,
        activeState: {
          currentApp: 'tiktok_android',
          tiktokAndroidScreen: 'conversation',
          selectedTikTokAndroidChatId: targetId
        }
      });
    } else if (targetApp === 'telegram_android' && targetTelegramAndroidChat) {
      const targetId = targetTelegramAndroidChat.id;
      const defaultStatus: 'sent' | 'read' =
        targetTelegramAndroidChat.defaultDeliveryStatus === 'sent' ? 'sent' : 'read';
      const created: TelegramMessage[] = [];
      const existingTexts = new Set(
        targetTelegramAndroidChat.messages
          .slice(-15)
          .map((m) => cleanHumanChatText(m.text || '').toLowerCase())
          .filter(Boolean)
      );
      const lastDiv = [...targetTelegramAndroidChat.messages]
        .reverse()
        .find((m) => Boolean(m.dateDivider))?.dateDivider?.trim().toLowerCase();
      const needAutoDiv = shouldInsertTodayDivider(
        targetTelegramAndroidChat.messages,
        targetTelegramAndroidChat.autoCreateDivider
      );
      if (needAutoDiv && !turns.some((t) => Boolean(t.dateDivider))) {
        created.push({
          id: `tga-div-auto-${Date.now()}-${batchNonce}`,
          text: '',
          dateDivider: 'Today',
          sender: 'system',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          if (turn.dateDivider.trim().toLowerCase() === lastDiv && created.length === 0) return;
          created.push({
            id: `tga-gen-div-${Date.now()}-${batchNonce}-${idx}`,
            text: '',
            dateDivider: turn.dateDivider,
            sender: 'system',
            time: ''
          });
          return;
        }
        const cleaned = cleanHumanChatText(turn.text);
        if (cleaned && existingTexts.has(cleaned.toLowerCase()) && !turn.attachmentUrl) return;
        if (cleaned) existingTexts.add(cleaned.toLowerCase());
        const matchedMember = targetTelegramAndroidChat.groupMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const isMe = turn.sender === 'me';
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        created.push({
          id: `tga-gen-${Date.now()}-${batchNonce}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName:
            !isMe && targetTelegramAndroidChat.isGroup
              ? turn.senderName || matchedMember?.name
              : undefined,
          senderAvatar:
            !isMe && targetTelegramAndroidChat.isGroup
              ? matchedMember?.avatar || pickUniqueAvatar(collectUsedAvatars(), turn.senderName)
              : undefined,
          text: cleaned,
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? defaultStatus : undefined
        });
      });
      const lastNonDiv = [...created].reverse().find((m) => !m.dateDivider);
      const nextTgAndroid = telegramAndroidChats.map((c) => {
        if (c.id !== targetId) return c;
        const updated = [...c.messages, ...created];
        syncThreadSnapshot('telegram_android', targetId, c.name, updated);
        return {
          ...c,
          lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : c.lastMessage),
          date: 'Just now',
          messages: updated
        };
      });
      setTelegramAndroidChats(nextTgAndroid);
      setCurrentApp('telegram_android');
      setSelectedTelegramAndroidChatId(targetId);
      setTelegramAndroidScreen('conversation');
      void flushWorkspaceSave({
        telegramAndroidChats: nextTgAndroid,
        activeState: {
          currentApp: 'telegram_android',
          telegramAndroidScreen: 'conversation',
          selectedTelegramAndroidChatId: targetId
        }
      });
    } else {
      handleCreateGeneratedChat({
        appType: targetApp,
        contactName: '',
        isGroup: false,
        turns
      });
      return;
    }
    showToast(`Added ${turns.length} generated messages & saved!`, '✨');
  };

  const handleCreateGeneratedChat = (payload: CreateGeneratedChatPayload) => {
    const { appType, isGroup, turns, suggestedTopic, members: memberNames } = payload;
    if (!turns || turns.length === 0) return;
    if (soundEnabled) playPopSound();

    const usedAvatars = collectUsedAvatars();
    const randomStarter = generateRandomUsers(
      1,
      [personalUser.name],
      `gen-${Date.now()}`,
      usedAvatars
    )[0];
    const resolvedName =
      (payload.contactName || '').trim() ||
      (isGroup ? suggestedTopic || 'Community Lounge Group' : randomStarter.name);
    const resolvedAvatar = pickUniqueAvatar(usedAvatars, resolvedName);
    const resolvedTopic = isGroup ? suggestedTopic || SAMPLE_GROUP_TOPICS[0] : undefined;
    const generatedMembers: User[] | undefined = isGroup
      ? memberNames && memberNames.length > 0
        ? memberNames.map((n, idx) => ({
            id: `gen-m-${Date.now()}-${idx}`,
            name: n,
            handle: `@${n.toLowerCase().replace(/[^a-z0-9]+/g, '.')}`,
            avatar: pickUniqueAvatar([...usedAvatars, resolvedAvatar], n),
            isOnline: true
          }))
        : generateRandomGroupMembers(4, [personalUser.name], [...usedAvatars, resolvedAvatar])
      : undefined;

    if (appType === 'messenger') {
      const chatId = `gen-msg-chat-${Date.now()}`;
      const participant: User = {
        id: chatId,
        name: resolvedName,
        handle: `@${resolvedName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}`,
        avatar: resolvedAvatar,
        isOnline: true,
        lastSeen: isGroup ? `${generatedMembers?.length || 4} members` : 'Active now'
      };
      const msgs: Message[] = [];
      if (!turns.some((t) => Boolean(t.dateDivider))) {
        msgs.push({
          id: `div-${Date.now()}`,
          text: '',
          dateDivider: 'TODAY',
          sender: 'system',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          msgs.push({
            id: `gen-div-${Date.now()}-${idx}`,
            text: '',
            dateDivider: turn.dateDivider,
            sender: 'system',
            time: ''
          });
          return;
        }
        const isMe = turn.sender === 'me';
        const matched = generatedMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        msgs.push({
          id: `gen-m-${Date.now()}-${idx}`,
          text: cleanHumanChatText(turn.text),
          sender: isMe ? 'me' : isGroup ? matched?.id || `gm-${idx}` : participant.id,
          senderName: !isMe && isGroup ? turn.senderName || matched?.name : undefined,
          senderAvatar: !isMe && isGroup ? matched?.avatar || resolvedAvatar : undefined,
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          timestamp: Date.now() - Math.max(0, turns.length - 1 - idx) * 60_000,
          status: isMe ? 'read' : undefined
        });
      });
      const lastNonDiv = [...msgs].reverse().find((m) => !m.dateDivider);
      const newConv: Conversation = {
        id: chatId,
        participant,
        isGroup,
        groupActive: isGroup ? false : undefined,
        groupTopic: resolvedTopic,
        groupMembers: generatedMembers,
        voiceNotesEnabled: isGroup ? true : undefined,
        title: resolvedName,
        lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : 'Tap to chat'),
        lastMessageTime: lastNonDiv?.time || 'Just now',
        unreadCount: 0,
        messages: msgs
      };
      const nextConvs = [newConv, ...conversations];
      setConversations(nextConvs);
      setCurrentApp('messenger');
      setSelectedChatId(chatId);
      setCurrentScreen('conversation');
      syncThreadSnapshot('messenger', chatId, resolvedName, msgs);
      if (isGroup) {
        void publishGroupRoom({
          appType: 'messenger',
          chatId,
          name: resolvedName,
          topic: resolvedTopic,
          avatar: resolvedAvatar,
          voiceNotesEnabled: true,
          members: generatedMembers,
          messages: msgs
        });
      }
      void flushWorkspaceSave({
        conversations: nextConvs,
        activeState: {
          currentApp: 'messenger',
          currentScreen: 'conversation',
          activeTab,
          selectedChatId: chatId,
          whatsappScreen,
          selectedWhatsAppChatId,
          telegramScreen,
          selectedTelegramChatId
        }
      });
    } else if (appType === 'whatsapp') {
      const chatId = `gen-wa-chat-${Date.now()}`;
      const msgs: WhatsAppMessage[] = [];
      if (!turns.some((t) => Boolean(t.dateDivider))) {
        msgs.push({
          id: `wa-div-${Date.now()}`,
          dateDivider: getStarterDateDivider('whatsapp', whatsappAutoAbbreviateDivider),
          sender: 'system',
          text: '',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          msgs.push({
            id: `wa-gen-div-${Date.now()}-${idx}`,
            dateDivider: turn.dateDivider,
            sender: 'system',
            text: '',
            time: ''
          });
          return;
        }
        const isMe = turn.sender === 'me';
        const matched = generatedMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        msgs.push({
          id: `wa-gen-${Date.now()}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName: !isMe && isGroup ? turn.senderName || matched?.name : undefined,
          senderAvatar: !isMe && isGroup ? matched?.avatar || resolvedAvatar : undefined,
          text: cleanHumanChatText(turn.text),
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? 'read' : undefined
        });
      });
      const lastNonDiv = [...msgs].reverse().find((m) => !m.dateDivider);
      const newChat: WhatsAppChat = {
        id: chatId,
        name: resolvedName,
        avatarType: 'user',
        avatarUrl: resolvedAvatar,
        avatarColor: '#d1f4cc',
        isGroup,
        groupActive: isGroup ? false : undefined,
        groupTopic: resolvedTopic,
        groupMembers: generatedMembers,
        voiceNotesEnabled: isGroup ? true : undefined,
        isOnline: true,
        subtitle: isGroup ? `${generatedMembers?.length || 4} members · paused` : 'online',
        lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : 'Tap to chat'),
        lastMessageStatus: lastNonDiv?.sender === 'me' ? 'read' : undefined,
        date: lastNonDiv?.time || 'Just now',
        unreadCount: 0,
        messages: msgs
      };
      const nextWa = [newChat, ...whatsappChats];
      setWhatsappChats(nextWa);
      setCurrentApp('whatsapp');
      setSelectedWhatsAppChatId(chatId);
      setWhatsappScreen('conversation');
      syncThreadSnapshot('whatsapp', chatId, resolvedName, msgs);
      if (isGroup) {
        void publishGroupRoom({
          appType: 'whatsapp',
          chatId,
          name: resolvedName,
          topic: resolvedTopic,
          avatar: resolvedAvatar,
          voiceNotesEnabled: true,
          members: generatedMembers,
          messages: msgs
        });
      }
      void flushWorkspaceSave({
        whatsappChats: nextWa,
        activeState: {
          currentApp: 'whatsapp',
          currentScreen,
          activeTab,
          selectedChatId,
          whatsappScreen: 'conversation',
          selectedWhatsAppChatId: chatId,
          telegramScreen,
          selectedTelegramChatId
        }
      });
    } else if (appType === 'telegram') {
      const chatId = `gen-tg-chat-${Date.now()}`;
      const msgs: TelegramMessage[] = [];
      if (!turns.some((t) => Boolean(t.dateDivider))) {
        msgs.push({
          id: `tg-div-${Date.now()}`,
          dateDivider: 'Today',
          sender: 'system',
          text: '',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          msgs.push({
            id: `tg-gen-div-${Date.now()}-${idx}`,
            dateDivider: turn.dateDivider,
            sender: 'system',
            text: '',
            time: ''
          });
          return;
        }
        const isMe = turn.sender === 'me';
        const matched = generatedMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        msgs.push({
          id: `tg-gen-${Date.now()}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName: !isMe && isGroup ? turn.senderName || matched?.name : undefined,
          senderAvatar: !isMe && isGroup ? matched?.avatar || resolvedAvatar : undefined,
          text: cleanHumanChatText(turn.text),
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? 'read' : undefined
        });
      });
      const lastNonDiv = [...msgs].reverse().find((m) => !m.dateDivider);
      const newChat: TelegramChat = {
        id: chatId,
        name: resolvedName,
        avatarType: 'user',
        avatarUrl: resolvedAvatar,
        isGroup,
        groupActive: isGroup ? false : undefined,
        groupTopic: resolvedTopic,
        groupMembers: generatedMembers,
        voiceNotesEnabled: isGroup ? true : undefined,
        isOnline: true,
        subtitle: isGroup ? `${generatedMembers?.length || 4} members · paused` : 'online',
        lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : 'Tap to chat'),
        date: lastNonDiv?.time || 'Just now',
        unreadCount: 0,
        messages: msgs
      };
      const nextTg = [newChat, ...telegramChats];
      setTelegramChats(nextTg);
      setCurrentApp('telegram');
      setSelectedTelegramChatId(chatId);
      setTelegramScreen('conversation');
      syncThreadSnapshot('telegram', chatId, resolvedName, msgs);
      if (isGroup) {
        void publishGroupRoom({
          appType: 'telegram',
          chatId,
          name: resolvedName,
          topic: resolvedTopic,
          avatar: resolvedAvatar,
          voiceNotesEnabled: true,
          members: generatedMembers,
          messages: msgs
        });
      }
      void flushWorkspaceSave({
        telegramChats: nextTg,
        activeState: {
          currentApp: 'telegram',
          telegramScreen: 'conversation',
          selectedTelegramChatId: chatId
        }
      });
    } else if (appType === 'imessage') {
      const chatId = `gen-im-chat-${Date.now()}`;
      const msgs: IMessageMessage[] = [];
      if (!turns.some((t) => Boolean(t.dateDivider))) {
        msgs.push({
          id: `im-div-${Date.now()}`,
          dateDivider: 'Today',
          sender: 'system',
          text: '',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          msgs.push({
            id: `im-gen-div-${Date.now()}-${idx}`,
            dateDivider: turn.dateDivider,
            sender: 'system',
            text: '',
            time: ''
          });
          return;
        }
        const isMe = turn.sender === 'me';
        const matched = generatedMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        msgs.push({
          id: `im-gen-${Date.now()}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName: !isMe && isGroup ? turn.senderName || matched?.name : undefined,
          senderAvatar: !isMe && isGroup ? matched?.avatar || resolvedAvatar : undefined,
          text: cleanHumanChatText(turn.text),
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? 'delivered' : undefined
        });
      });
      const lastNonDiv = [...msgs].reverse().find((m) => !m.dateDivider);
      const newChat: IMessageChat = {
        id: chatId,
        name: resolvedName,
        phoneOrHandle: resolvedName,
        avatarUrl: resolvedAvatar,
        isGroup,
        groupActive: isGroup ? false : undefined,
        groupTopic: resolvedTopic,
        groupMembers: generatedMembers,
        voiceNotesEnabled: isGroup ? true : undefined,
        defaultDeliveryStatus: 'delivered',
        lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : 'Tap to chat'),
        date: lastNonDiv?.time || 'Just now',
        unreadCount: 0,
        messages: msgs
      };
      const nextIm = [newChat, ...imessageChats];
      setImessageChats(nextIm);
      setCurrentApp('imessage');
      setSelectedIMessageChatId(chatId);
      setImessageScreen('conversation');
      syncThreadSnapshot('imessage', chatId, resolvedName, msgs);
      if (isGroup) {
        void publishGroupRoom({
          appType: 'imessage',
          chatId,
          name: resolvedName,
          topic: resolvedTopic,
          avatar: resolvedAvatar,
          voiceNotesEnabled: true,
          members: generatedMembers,
          messages: msgs
        });
      }
      void flushWorkspaceSave({
        imessageChats: nextIm,
        activeState: {
          currentApp: 'imessage',
          imessageScreen: 'conversation',
          selectedIMessageChatId: chatId
        }
      });
    } else if (appType === 'tiktok') {
      const chatId = `gen-tt-chat-${Date.now()}`;
      const msgs: TikTokMessage[] = [];
      if (!turns.some((t) => Boolean(t.dateDivider))) {
        msgs.push({
          id: `tt-div-${Date.now()}`,
          dateDivider: 'Today',
          sender: 'system',
          text: '',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          msgs.push({
            id: `tt-gen-div-${Date.now()}-${idx}`,
            dateDivider: turn.dateDivider,
            sender: 'system',
            text: '',
            time: ''
          });
          return;
        }
        const isMe = turn.sender === 'me';
        const matched = generatedMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        msgs.push({
          id: `tt-gen-${Date.now()}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName: !isMe && isGroup ? turn.senderName || matched?.name : undefined,
          senderAvatar: !isMe && isGroup ? matched?.avatar || resolvedAvatar : undefined,
          text: cleanHumanChatText(turn.text),
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? 'seen' : undefined
        });
      });
      const lastNonDiv = [...msgs].reverse().find((m) => !m.dateDivider);
      const newChat: TikTokChat = {
        id: chatId,
        name: resolvedName,
        handle: `@${resolvedName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
        avatarUrl: resolvedAvatar,
        storyRing: 'teal',
        isFollowed: true,
        isGroup,
        groupActive: isGroup ? false : undefined,
        groupTopic: resolvedTopic,
        groupMembers: generatedMembers,
        voiceNotesEnabled: isGroup ? true : undefined,
        defaultDeliveryStatus: 'seen',
        lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : 'Tap to chat'),
        date: lastNonDiv?.time || 'Just now',
        unreadCount: 0,
        messages: msgs
      };
      const nextTt = [newChat, ...tiktokChats];
      setTiktokChats(nextTt);
      setCurrentApp('tiktok');
      setSelectedTikTokChatId(chatId);
      setTiktokScreen('conversation');
      syncThreadSnapshot('tiktok', chatId, resolvedName, msgs);
      if (isGroup) {
        void publishGroupRoom({
          appType: 'tiktok',
          chatId,
          name: resolvedName,
          topic: resolvedTopic,
          avatar: resolvedAvatar,
          voiceNotesEnabled: true,
          members: generatedMembers,
          messages: msgs
        });
      }
      void flushWorkspaceSave({
        tiktokChats: nextTt,
        activeState: {
          currentApp: 'tiktok',
          tiktokScreen: 'conversation',
          selectedTikTokChatId: chatId
        }
      });
    } else if (appType === 'whatsapp_android') {
      const chatId = `gen-waa-chat-${Date.now()}`;
      const msgs: WhatsAppMessage[] = [];
      if (!turns.some((t) => Boolean(t.dateDivider))) {
        msgs.push({
          id: `waa-div-${Date.now()}`,
          dateDivider: 'TODAY',
          sender: 'system',
          text: '',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          msgs.push({
            id: `waa-gen-div-${Date.now()}-${idx}`,
            dateDivider: turn.dateDivider,
            sender: 'system',
            text: '',
            time: ''
          });
          return;
        }
        const isMe = turn.sender === 'me';
        const matched = generatedMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        msgs.push({
          id: `waa-gen-${Date.now()}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName: !isMe && isGroup ? turn.senderName || matched?.name : undefined,
          senderAvatar: !isMe && isGroup ? matched?.avatar || resolvedAvatar : undefined,
          text: cleanHumanChatText(turn.text),
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? 'read' : undefined
        });
      });
      const lastNonDiv = [...msgs].reverse().find((m) => !m.dateDivider);
      const newChat: WhatsAppChat = {
        id: chatId,
        name: resolvedName,
        avatarType: 'user',
        avatarUrl: resolvedAvatar,
        avatarColor: '#d1f4cc',
        isGroup,
        groupActive: isGroup ? false : undefined,
        groupTopic: resolvedTopic,
        groupMembers: generatedMembers,
        voiceNotesEnabled: isGroup ? true : undefined,
        isOnline: true,
        subtitle: isGroup ? `${generatedMembers?.length || 4} members · paused` : 'online',
        lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : 'Tap to chat'),
        lastMessageStatus: lastNonDiv?.sender === 'me' ? 'read' : undefined,
        date: lastNonDiv?.time || 'Just now',
        unreadCount: 0,
        messages: msgs
      };
      const nextWaAndroid = [newChat, ...whatsappAndroidChats];
      setWhatsappAndroidChats(nextWaAndroid);
      setCurrentApp('whatsapp_android');
      setSelectedWhatsAppAndroidChatId(chatId);
      setWhatsappAndroidScreen('conversation');
      syncThreadSnapshot('whatsapp_android', chatId, resolvedName, msgs);
      if (isGroup) {
        void publishGroupRoom({
          appType: 'whatsapp_android',
          chatId,
          name: resolvedName,
          topic: resolvedTopic,
          avatar: resolvedAvatar,
          voiceNotesEnabled: true,
          members: generatedMembers,
          messages: msgs
        });
      }
      void flushWorkspaceSave({
        whatsappAndroidChats: nextWaAndroid,
        activeState: {
          currentApp: 'whatsapp_android',
          whatsappAndroidScreen: 'conversation',
          selectedWhatsAppAndroidChatId: chatId
        }
      });
    } else if (appType === 'tiktok_android') {
      const chatId = `gen-tta-chat-${Date.now()}`;
      const msgs: TikTokMessage[] = [];
      if (!turns.some((t) => Boolean(t.dateDivider))) {
        msgs.push({
          id: `tta-div-${Date.now()}`,
          dateDivider: 'Today',
          sender: 'system',
          text: '',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          msgs.push({
            id: `tta-gen-div-${Date.now()}-${idx}`,
            dateDivider: turn.dateDivider,
            sender: 'system',
            text: '',
            time: ''
          });
          return;
        }
        const isMe = turn.sender === 'me';
        const matched = generatedMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        msgs.push({
          id: `tta-gen-${Date.now()}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName: !isMe && isGroup ? turn.senderName || matched?.name : undefined,
          senderAvatar: !isMe && isGroup ? matched?.avatar || resolvedAvatar : undefined,
          text: cleanHumanChatText(turn.text),
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? 'seen' : undefined
        });
      });
      const lastNonDiv = [...msgs].reverse().find((m) => !m.dateDivider);
      const newChat: TikTokChat = {
        id: chatId,
        name: resolvedName,
        handle: `@${resolvedName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
        avatarUrl: resolvedAvatar,
        storyRing: 'teal',
        isFollowed: true,
        isGroup,
        groupActive: isGroup ? false : undefined,
        groupTopic: resolvedTopic,
        groupMembers: generatedMembers,
        voiceNotesEnabled: isGroup ? true : undefined,
        defaultDeliveryStatus: 'seen',
        lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : 'Tap to chat'),
        date: lastNonDiv?.time || 'Just now',
        unreadCount: 0,
        messages: msgs
      };
      const nextTtAndroid = [newChat, ...tiktokAndroidChats];
      setTiktokAndroidChats(nextTtAndroid);
      setCurrentApp('tiktok_android');
      setSelectedTikTokAndroidChatId(chatId);
      setTiktokAndroidScreen('conversation');
      syncThreadSnapshot('tiktok_android', chatId, resolvedName, msgs);
      if (isGroup) {
        void publishGroupRoom({
          appType: 'tiktok_android',
          chatId,
          name: resolvedName,
          topic: resolvedTopic,
          avatar: resolvedAvatar,
          voiceNotesEnabled: true,
          members: generatedMembers,
          messages: msgs
        });
      }
      void flushWorkspaceSave({
        tiktokAndroidChats: nextTtAndroid,
        activeState: {
          currentApp: 'tiktok_android',
          tiktokAndroidScreen: 'conversation',
          selectedTikTokAndroidChatId: chatId
        }
      });
    } else {
      const chatId = `gen-tga-chat-${Date.now()}`;
      const msgs: TelegramMessage[] = [];
      if (!turns.some((t) => Boolean(t.dateDivider))) {
        msgs.push({
          id: `tga-div-${Date.now()}`,
          dateDivider: 'Today',
          sender: 'system',
          text: '',
          time: ''
        });
      }
      turns.forEach((turn, idx) => {
        if (turn.dateDivider) {
          msgs.push({
            id: `tga-gen-div-${Date.now()}-${idx}`,
            dateDivider: turn.dateDivider,
            sender: 'system',
            text: '',
            time: ''
          });
          return;
        }
        const isMe = turn.sender === 'me';
        const matched = generatedMembers?.find(
          (m) => m.name.toLowerCase() === (turn.senderName || '').toLowerCase()
        );
        const imgAttachment = turn.attachmentUrl
          ? { type: 'image' as const, url: turn.attachmentUrl }
          : undefined;
        msgs.push({
          id: `tga-gen-${Date.now()}-${idx}`,
          sender: isMe ? 'me' : 'other',
          senderName: !isMe && isGroup ? turn.senderName || matched?.name : undefined,
          senderAvatar: !isMe && isGroup ? matched?.avatar || resolvedAvatar : undefined,
          text: cleanHumanChatText(turn.text),
          attachment: imgAttachment,
          time: turn.time || formatAdvancingTurnTime(idx, turns.length),
          status: isMe ? 'read' : undefined
        });
      });
      const lastNonDiv = [...msgs].reverse().find((m) => !m.dateDivider);
      const newChat: TelegramChat = {
        id: chatId,
        name: resolvedName,
        avatarType: 'user',
        avatarUrl: resolvedAvatar,
        isGroup,
        groupActive: isGroup ? false : undefined,
        groupTopic: resolvedTopic,
        groupMembers: generatedMembers,
        voiceNotesEnabled: isGroup ? true : undefined,
        isOnline: true,
        subtitle: isGroup ? `${generatedMembers?.length || 4} members · paused` : 'online',
        lastMessage: lastNonDiv?.text || (lastNonDiv?.attachment ? '📷 Photo' : 'Tap to chat'),
        date: lastNonDiv?.time || 'Just now',
        unreadCount: 0,
        messages: msgs
      };
      const nextTgAndroid = [newChat, ...telegramAndroidChats];
      setTelegramAndroidChats(nextTgAndroid);
      setCurrentApp('telegram_android');
      setSelectedTelegramAndroidChatId(chatId);
      setTelegramAndroidScreen('conversation');
      syncThreadSnapshot('telegram_android', chatId, resolvedName, msgs);
      if (isGroup) {
        void publishGroupRoom({
          appType: 'telegram_android',
          chatId,
          name: resolvedName,
          topic: resolvedTopic,
          avatar: resolvedAvatar,
          voiceNotesEnabled: true,
          members: generatedMembers,
          messages: msgs
        });
      }
      void flushWorkspaceSave({
        telegramAndroidChats: nextTgAndroid,
        activeState: {
          currentApp: 'telegram_android',
          telegramAndroidScreen: 'conversation',
          selectedTelegramAndroidChatId: chatId
        }
      });
    }

    showToast(`Created "${resolvedName}" in ${appType} & saved!`, '✨');
  };

  // Messenger send message handler (supports active group chats + voice notes, replyTo, channel views & direct auto-replies)
  const handleSendMessage = async (
    text: string,
    attachment?: any,
    sender: 'me' | string = 'me',
    replyTo?: ReplyReference
  ) => {
    try {
      const targetChatId = selectedChatId;
      const currentConv = conversations.find((c) => c.id === targetChatId);
      const msgTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const cleanedText = cleanHumanChatText(text);
      const msgContent =
        cleanedText ||
        (attachment?.type === 'audio' ? '🎤 Voice Note' : attachment ? '📷 Photo' : '');

      if (sender === 'me') {
        const allowed = await authorizeAndLogChatMessage(
          'messenger',
          targetChatId,
          currentConv?.title || targetChatId,
          'me',
          msgContent,
          msgTime
        );
        if (!allowed) return;
      } else {
        syncThreadSnapshot('messenger', targetChatId, currentConv?.title || targetChatId, [
          ...(currentConv?.messages || []),
          { id: Date.now(), text: msgContent, sender, time: msgTime }
        ]);
      }

      if (soundEnabled) {
        if (sender === 'me') {
          playSentSound();
        } else {
          playReceiveSound();
        }
      }

      const defaultStatus: DeliveryStatus = currentConv?.defaultDeliveryStatus || 'read';
      const newMsg: Message = {
        id: Date.now(),
        text: cleanedText,
        sender,
        time: msgTime,
        timestamp: Date.now(),
        attachment,
        replyTo,
        viewsCount: currentConv?.isChannel ? Math.floor(150 + Math.random() * 650) : undefined,
        status: sender === 'me' ? defaultStatus : undefined
      };

      const needAutoDiv =
        sender !== 'system' &&
        shouldInsertTodayDivider(currentConv?.messages || [], currentConv?.autoCreateDivider);
      const autoDivMsg: Message | null = needAutoDiv
        ? { id: `div-auto-${Date.now()}`, text: '', dateDivider: 'TODAY', sender: 'system', time: '' }
        : null;
      const appendedMsgs = autoDivMsg ? [autoDivMsg, newMsg] : [newMsg];
      const historyWithNewMsg = [...(currentConv?.messages || []), ...appendedMsgs];

      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id === targetChatId) {
            return {
              ...conv,
              lastMessage: msgContent,
              lastMessageTime: 'Just now',
              unread: sender !== 'me',
              unreadCount: sender !== 'me' ? (conv.unreadCount || 0) + 1 : 0,
              messages: [...conv.messages, ...appendedMsgs]
            };
          }
          return conv;
        })
      );

      if (sender === 'me' && currentConv?.isGroup && currentConv.groupInviteCode) {
        syncSharedGroupMessage(currentConv.groupInviteCode, newMsg);
      }

      // Active Group Chat realistic multi-member replies & optional voice notes + random quote replies
      if (sender === 'me' && currentConv?.isGroup && currentConv.groupActive === true) {
        const members =
          currentConv.groupMembers && currentConv.groupMembers.length > 0
            ? currentConv.groupMembers
            : generateRandomGroupMembers(4);
        const topic = currentConv.groupTopic || SAMPLE_GROUP_TOPICS[0];

        setIsTyping(true);
        void fetchGroupReplies({
          authToken,
          appType: 'messenger',
          groupName: currentConv.title,
          groupTopic: topic,
          members,
          userMessage: msgContent,
          voiceNotesEnabled: currentConv.voiceNotesEnabled !== false,
          recentMessages: historyWithNewMsg.map((m) => ({
            id: m.id,
            sender: m.senderName || m.sender,
            senderName: m.senderName,
            text: m.text
          }))
        }).then((replies) => {
          if (!replies || replies.length === 0) {
            setIsTyping(false);
            return;
          }
          replies.forEach((reply, idx) => {
            setTimeout(() => {
              if (idx === replies.length - 1) setIsTyping(false);
              if (soundEnabled) playReceiveSound();

              const replyTime = new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
              });
              const voiceAttach =
                reply.isVoiceNote && currentConv.voiceNotesEnabled !== false
                  ? {
                      type: 'audio' as const,
                      url: 'voice-note',
                      duration: reply.duration || '0:06'
                    }
                  : undefined;

              const cleanReplyText = cleanHumanChatText(reply.text);
              const replyMsg: Message = {
                id: `grp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
                text: cleanReplyText,
                sender: `member-${idx}-${reply.senderName.toLowerCase().replace(/\s+/g, '-')}`,
                senderName: reply.senderName,
                senderAvatar: reply.senderAvatar,
                time: replyTime,
                timestamp: Date.now(),
                attachment: voiceAttach,
                replyTo: reply.replyTo
              };

              const st = bgStateRef.current;
              const isStillViewing =
                st.currentApp === 'messenger' &&
                (st.isDesktopView || st.currentScreen === 'conversation') &&
                st.selectedChatId === targetChatId;

              setConversations((prev) =>
                prev.map((conv) => {
                  if (conv.id !== targetChatId) return conv;
                  const updatedMessages = [...conv.messages, replyMsg];
                  syncThreadSnapshot('messenger', targetChatId, conv.title, updatedMessages);
                  return {
                    ...conv,
                    lastMessage: voiceAttach
                      ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                      : `${reply.senderName.split(' ')[0]}: ${cleanReplyText}`,
                    lastMessageTime: 'Just now',
                    unread: isStillViewing ? conv.unread : true,
                    unreadCount: isStillViewing ? conv.unreadCount || 0 : (conv.unreadCount || 0) + 1,
                    messages: updatedMessages
                  };
                })
              );
            }, 950 + idx * 1250);
          });
        });
        return;
      }

      // Automated 1-on-1 reply logic based on user profile settings
      const autoReplyConfig = currentConv?.participant.autoReply;

      if (sender === 'me' && autoReplyConfig?.enabled && currentConv) {
        const delay = autoReplyConfig.delayMs || 1500;
        const typingTimer = setTimeout(() => {
          setIsTyping(true);
        }, Math.max(200, delay * 0.35));

        const replyPromise = fetchContextualAutoReply({
          authToken,
          appType: 'messenger',
          contactName: currentConv.participant.name,
          userMessage: msgContent,
          config: autoReplyConfig,
          recentMessages: historyWithNewMsg.map((m) => ({ sender: m.sender, text: m.text }))
        });
        const delayPromise = new Promise<void>((resolve) => setTimeout(resolve, delay));

        void Promise.all([replyPromise, delayPromise]).then(([replyText]) => {
          clearTimeout(typingTimer);
          setIsTyping(false);
          if (soundEnabled) {
            playReceiveSound();
          }

          const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const replyMsg: Message = {
            id: Date.now() + 1,
            text: replyText,
            sender: currentConv.participant.id,
            time: replyTime,
            timestamp: Date.now()
          };

          setConversations((prev) =>
            prev.map((conv) => {
              if (conv.id === targetChatId) {
                const updatedMessages = [...conv.messages, replyMsg];
                syncThreadSnapshot('messenger', targetChatId, conv.title, updatedMessages);
                return {
                  ...conv,
                  lastMessage: replyText,
                  lastMessageTime: 'Just now',
                  messages: updatedMessages
                };
              }
              return conv;
            })
          );
        });
      }
    } catch {
      showToast('Failed to send message.', '⚠️');
    }
  };

  // Messenger edit message handler (supports editing text, image attachments, time, sender side, status)
  const handleEditMessage = (messageId: number | string, updated: Partial<Message>) => {
    if (soundEnabled) {
      playPopSound();
    }
    const nextConvs = conversations.map((conv) => {
      if (conv.id === selectedChatId) {
        const updatedMessages = conv.messages.map((m) =>
          m.id === messageId ? { ...m, ...updated, isEdited: true } : m
        );
        syncThreadSnapshot('messenger', conv.id, conv.title, updatedMessages);
        const isLast = messageId === conv.messages[conv.messages.length - 1]?.id;
        const nextLast = (() => {
          if (!isLast) return conv.lastMessage;
          if ('attachment' in updated) {
            if (updated.attachment) {
              return (updated.text ?? '').trim() || (updated.attachment.type === 'audio' ? '🎤 Voice Note' : '📷 Photo');
            }
            return updated.text ?? '';
          }
          return updated.text !== undefined ? (updated.text || conv.lastMessage) : conv.lastMessage;
        })();
        return {
          ...conv,
          lastMessage: nextLast,
          messages: updatedMessages
        };
      }
      return conv;
    });
    setConversations(nextConvs);
    void flushWorkspaceSave({ conversations: nextConvs });
  };

  // Messenger delete message handler (with confirmation)
  const handleDeleteMessage = (messageId: number | string) => {
    requestDeleteConfirm(
      'Delete Message?',
      'Remove this message or divider from the conversation?',
      () => {
        if (soundEnabled) {
          playPopSound();
        }
        const nextConvs = conversations.map((conv) => {
          if (conv.id === selectedChatId) {
            const filtered = conv.messages.filter((m) => m.id !== messageId);
            syncThreadSnapshot('messenger', conv.id, conv.title, filtered);
            const lastNonDiv = [...filtered].reverse().find((m) => !m.dateDivider && m.text);
            return {
              ...conv,
              messages: filtered,
              lastMessage: lastNonDiv?.text || 'No messages'
            };
          }
          return conv;
        });
        setConversations(nextConvs);
        void flushWorkspaceSave({ conversations: nextConvs });
        showToast('Message deleted', '🗑️');
      }
    );
  };

  // Delete entire Messenger chat (with confirmation)
  const handleDeleteMessengerChat = (chatId: string) => {
    const targetConv = conversations.find((c) => c.id === chatId);
    requestDeleteConfirm(
      'Delete Chat?',
      `Delete "${targetConv?.title || 'this conversation'}" and all of its messages? This cannot be undone.`,
      () => {
        if (soundEnabled) playPopSound();
        const nextConvs = conversations.filter((c) => c.id !== chatId);
        setConversations(nextConvs);
        let nextSelectedId = selectedChatId;
        let nextScreen = currentScreen;
        if (selectedChatId === chatId) {
          nextSelectedId = nextConvs[0]?.id || '';
          setSelectedChatId(nextSelectedId);
          nextScreen = 'inbox';
          setCurrentScreen('inbox');
        }
        if (profileModalUser) {
          setProfileModalUser(null);
        }
        if (authToken) {
          fetch(`/api/chats/messenger/${encodeURIComponent(chatId)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` }
          }).catch(() => {});
        }
        void flushWorkspaceSave({
          conversations: nextConvs,
          activeState: {
            currentApp,
            currentScreen: nextScreen,
            activeTab,
            selectedChatId: nextSelectedId,
            whatsappScreen,
            selectedWhatsAppChatId,
            telegramScreen,
            selectedTelegramChatId
          }
        });
        showToast('Chat deleted', '🗑️');
      },
      'Delete Chat'
    );
  };

  // Messenger add chat date divider handler
  const handleAddDateDivider = (text: string) => {
    if (soundEnabled) {
      playPopSound();
    }
    const dividerMsg: Message = {
      id: `div-${Date.now()}`,
      text: '',
      dateDivider: text,
      sender: 'system',
      time: ''
    };
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === selectedChatId ? { ...conv, messages: [...conv.messages, dividerMsg] } : conv
      )
    );
  };

  // WhatsApp send message handler (supports active group chats + voice notes, replyTo, channel views & direct auto-replies)
  const handleSendWhatsAppMessage = async (
    text: string,
    sender: 'me' | 'other' = 'me',
    attachment?: any,
    replyTo?: ReplyReference
  ) => {
    try {
      const targetChatId = selectedWhatsAppChatId;
      const activeChat = whatsappChats.find((c) => c.id === targetChatId);
      const msgTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const cleanedText = cleanHumanChatText(text);
      const msgContent =
        cleanedText ||
        (attachment?.type === 'audio' ? '🎤 Voice Note' : attachment ? '📷 Photo' : '');

      if (sender === 'me') {
        const allowed = await authorizeAndLogChatMessage(
          'whatsapp',
          targetChatId,
          activeChat?.name || targetChatId,
          'me',
          msgContent,
          msgTime
        );
        if (!allowed) return;
      } else {
        syncThreadSnapshot('whatsapp', targetChatId, activeChat?.name || targetChatId, [
          ...(activeChat?.messages || []),
          { id: `wa-${Date.now()}`, text: msgContent, sender, time: msgTime }
        ]);
      }

      if (soundEnabled) {
        if (sender === 'me') {
          playSentSound();
        } else {
          playReceiveSound();
        }
      }

      const defaultStatus: DeliveryStatus = activeChat?.defaultDeliveryStatus || 'read';
      const newMsg: WhatsAppMessage = {
        id: `wa-${Date.now()}`,
        sender,
        text: cleanedText,
        attachment,
        replyTo,
        viewsCount: activeChat?.isChannel ? Math.floor(180 + Math.random() * 720) : undefined,
        time: msgTime,
        status: sender === 'me' ? defaultStatus : undefined
      };

      const needAutoDiv = shouldInsertTodayDivider(
        activeChat?.messages || [],
        activeChat?.autoCreateDivider
      );
      const autoDivMsg: WhatsAppMessage | null = needAutoDiv
        ? {
            id: `wa-div-auto-${Date.now()}`,
            text: '',
            dateDivider: getStarterDateDivider('whatsapp', whatsappAutoAbbreviateDivider),
            sender: 'system',
            time: ''
          }
        : null;
      const appendedMsgs = autoDivMsg ? [autoDivMsg, newMsg] : [newMsg];
      const historyWithNewMsg = [...(activeChat?.messages || []), ...appendedMsgs];

      setWhatsappChats((prev) =>
        prev.map((c) => {
          if (c.id === targetChatId) {
            return {
              ...c,
              lastMessage: msgContent,
              lastMessageStatus: sender === 'me' ? defaultStatus : undefined,
              date: 'Just now',
              unreadCount: sender !== 'me' ? (c.unreadCount || 0) + 1 : 0,
              messages: [...c.messages, ...appendedMsgs]
            };
          }
          return c;
        })
      );

      if (sender === 'me' && activeChat?.isGroup && activeChat.groupInviteCode) {
        syncSharedGroupMessage(activeChat.groupInviteCode, newMsg);
      }

      // Active WhatsApp Group Chat realistic multi-member replies & optional voice notes + random quote replies
      if (sender === 'me' && activeChat?.isGroup && activeChat.groupActive === true) {
        const members =
          activeChat.groupMembers && activeChat.groupMembers.length > 0
            ? activeChat.groupMembers
            : generateRandomGroupMembers(4);
        const topic = activeChat.groupTopic || SAMPLE_GROUP_TOPICS[0];

        void fetchGroupReplies({
          authToken,
          appType: 'whatsapp',
          groupName: activeChat.name,
          groupTopic: topic,
          members,
          userMessage: msgContent,
          voiceNotesEnabled: activeChat.voiceNotesEnabled !== false,
          recentMessages: historyWithNewMsg.map((m) => ({
            id: m.id,
            sender: m.senderName || m.sender,
            senderName: m.senderName,
            text: m.text
          }))
        }).then((replies) => {
          replies.forEach((reply, idx) => {
            setTimeout(() => {
              if (soundEnabled) playReceiveSound();
              const voiceAttach =
                reply.isVoiceNote && activeChat.voiceNotesEnabled !== false
                  ? {
                      type: 'audio' as const,
                      url: 'voice-note',
                      duration: reply.duration || '0:06'
                    }
                  : undefined;

              const cleanReplyText = cleanHumanChatText(reply.text);
              const replyMsg: WhatsAppMessage = {
                id: `wa-grp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
                sender: 'other',
                senderName: reply.senderName,
                senderAvatar: reply.senderAvatar,
                text: cleanReplyText,
                attachment: voiceAttach,
                replyTo: reply.replyTo,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: 'read'
              };

              const st = bgStateRef.current;
              const isStillViewing =
                st.currentApp === 'whatsapp' &&
                (st.isDesktopView || st.whatsappScreen === 'conversation') &&
                st.selectedWhatsAppChatId === targetChatId;

              setWhatsappChats((prev) =>
                prev.map((c) => {
                  if (c.id !== targetChatId) return c;
                  const updatedMessages = [...c.messages, replyMsg];
                  syncThreadSnapshot('whatsapp', targetChatId, c.name, updatedMessages);
                  return {
                    ...c,
                    lastMessage: voiceAttach
                      ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                      : `${reply.senderName.split(' ')[0]}: ${cleanReplyText}`,
                    date: 'Just now',
                    unreadCount: isStillViewing ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                    messages: updatedMessages
                  };
                })
              );
            }, 950 + idx * 1250);
          });
        });
        return;
      }

      // WhatsApp 1-on-1 automated reply logic based on user profile setup
      const waAutoReplyConfig = activeChat?.autoReply;

      if (sender === 'me' && waAutoReplyConfig?.enabled && activeChat) {
        const delay = waAutoReplyConfig.delayMs || 1800;
        const replyPromise = fetchContextualAutoReply({
          authToken,
          appType: 'whatsapp',
          contactName: activeChat.name,
          userMessage: msgContent,
          config: waAutoReplyConfig,
          recentMessages: historyWithNewMsg.map((m) => ({ sender: m.sender, text: m.text }))
        });
        const delayPromise = new Promise<void>((resolve) => setTimeout(resolve, delay));

        void Promise.all([replyPromise, delayPromise]).then(([replyText]) => {
          if (soundEnabled) {
            playReceiveSound();
          }
          const replyMsg: WhatsAppMessage = {
            id: `wa-auto-${Date.now()}`,
            sender: 'other',
            text: replyText,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: 'read'
          };
          setWhatsappChats((prev) =>
            prev.map((c) => {
              if (c.id === targetChatId) {
                const updatedMessages = [...c.messages, replyMsg];
                syncThreadSnapshot('whatsapp', targetChatId, c.name, updatedMessages);
                return {
                  ...c,
                  lastMessage: replyMsg.text,
                  date: 'Just now',
                  messages: updatedMessages
                };
              }
              return c;
            })
          );
        });
      }
    } catch {
      showToast('Failed to send WhatsApp message.', '⚠️');
    }
  };

  // Edit WhatsApp message handler (supports editing text, image attachments, time, sender side, status)
  const handleEditWhatsAppMessage = (
    messageId: string | number,
    updated: Partial<WhatsAppMessage>
  ) => {
    if (soundEnabled) {
      playPopSound();
    }
    const nextWa = whatsappChats.map((c) => {
      if (c.id === selectedWhatsAppChatId) {
        const updatedMessages = c.messages.map((m) =>
          m.id === messageId ? { ...m, ...updated, isEdited: true } : m
        );
        syncThreadSnapshot('whatsapp', c.id, c.name, updatedMessages);
        const isLast = messageId === c.messages[c.messages.length - 1]?.id;
        const nextLast = (() => {
          if (!isLast) return c.lastMessage;
          if ('attachment' in updated) {
            if (updated.attachment) {
              return (updated.text ?? '').trim() || (updated.attachment.type === 'audio' ? '🎤 Voice Note' : '📷 Photo');
            }
            return updated.text ?? '';
          }
          return updated.text !== undefined ? (updated.text || c.lastMessage) : c.lastMessage;
        })();
        return {
          ...c,
          lastMessage: nextLast,
          messages: updatedMessages
        };
      }
      return c;
    });
    setWhatsappChats(nextWa);
    void flushWorkspaceSave({ whatsappChats: nextWa });
  };

  // Delete WhatsApp message handler (with confirmation)
  const handleDeleteWhatsAppMessage = (messageId: string | number) => {
    requestDeleteConfirm(
      'Delete WhatsApp Message?',
      'Remove this message or divider from the conversation?',
      () => {
        if (soundEnabled) {
          playPopSound();
        }
        const nextWa = whatsappChats.map((c) => {
          if (c.id === selectedWhatsAppChatId) {
            const filtered = c.messages.filter((m) => m.id !== messageId);
            syncThreadSnapshot('whatsapp', c.id, c.name, filtered);
            const lastNonDiv = [...filtered].reverse().find((m) => !m.dateDivider && m.text);
            return {
              ...c,
              messages: filtered,
              lastMessage: lastNonDiv?.text || 'No messages'
            };
          }
          return c;
        });
        setWhatsappChats(nextWa);
        void flushWorkspaceSave({ whatsappChats: nextWa });
        showToast('Message deleted', '🗑️');
      }
    );
  };

  // Delete entire WhatsApp chat (with confirmation)
  const handleDeleteWhatsAppChat = (chatId: string) => {
    const targetWa = whatsappChats.find((c) => c.id === chatId);
    requestDeleteConfirm(
      'Delete WhatsApp Chat?',
      `Delete "${targetWa?.name || 'this chat'}" and all of its messages? This cannot be undone.`,
      () => {
        if (soundEnabled) playPopSound();
        const nextWa = whatsappChats.filter((c) => c.id !== chatId);
        setWhatsappChats(nextWa);
        let nextSelectedWaId = selectedWhatsAppChatId;
        let nextWaScreen = whatsappScreen;
        if (selectedWhatsAppChatId === chatId) {
          nextSelectedWaId = nextWa[0]?.id || '';
          setSelectedWhatsAppChatId(nextSelectedWaId);
          nextWaScreen = 'chats';
          setWhatsappScreen('chats');
        }
        if (authToken) {
          fetch(`/api/chats/whatsapp/${encodeURIComponent(chatId)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` }
          }).catch(() => {});
        }
        void flushWorkspaceSave({
          whatsappChats: nextWa,
          activeState: {
            currentApp,
            currentScreen,
            activeTab,
            selectedChatId,
            whatsappScreen: nextWaScreen,
            selectedWhatsAppChatId: nextSelectedWaId,
            telegramScreen,
            selectedTelegramChatId
          }
        });
        showToast('Chat deleted', '🗑️');
      },
      'Delete Chat'
    );
  };

  const handleDeleteSelectedWhatsAppChats = (chatIds: string[]) => {
    if (chatIds.length === 0) return;
    requestDeleteConfirm(
      `Delete ${chatIds.length} Selected Chat${chatIds.length > 1 ? 's' : ''}?`,
      `Are you sure you want to delete ${chatIds.length} selected WhatsApp chat${chatIds.length > 1 ? 's' : ''}?`,
      () => {
        if (soundEnabled) playPopSound();
        const idSet = new Set(chatIds);
        const nextWa = whatsappChats.filter((c) => !idSet.has(c.id));
        setWhatsappChats(nextWa);
        let nextSelectedWaId = selectedWhatsAppChatId;
        let nextWaScreen = whatsappScreen;
        if (idSet.has(selectedWhatsAppChatId)) {
          nextSelectedWaId = nextWa[0]?.id || '';
          setSelectedWhatsAppChatId(nextSelectedWaId);
          nextWaScreen = 'chats';
          setWhatsappScreen('chats');
        }
        if (authToken) {
          chatIds.forEach((id) => {
            fetch(`/api/chats/whatsapp/${encodeURIComponent(id)}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${authToken}` }
            }).catch(() => {});
          });
        }
        void flushWorkspaceSave({
          whatsappChats: nextWa,
          activeState: {
            currentApp,
            currentScreen,
            activeTab,
            selectedChatId,
            whatsappScreen: nextWaScreen,
            selectedWhatsAppChatId: nextSelectedWaId,
            telegramScreen,
            selectedTelegramChatId
          }
        });
        showToast(`Deleted ${chatIds.length} chat${chatIds.length > 1 ? 's' : ''}`, '🗑️');
      },
      `Delete (${chatIds.length})`
    );
  };

  const handleTogglePinWhatsAppChat = (chatId: string) => {
    if (soundEnabled) playPopSound();
    setWhatsappChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, isPinned: !c.isPinned } : c))
    );
  };

  // WhatsApp add chat date divider handler
  const handleAddWhatsAppDateDivider = (text: string) => {
    if (soundEnabled) {
      playPopSound();
    }
    const dividerMsg: WhatsAppMessage = {
      id: `wa-div-${Date.now()}`,
      text: '',
      dateDivider: text,
      sender: 'system',
      time: ''
    };
    setWhatsappChats((prev) =>
      prev.map((c) =>
        c.id === selectedWhatsAppChatId ? { ...c, messages: [...c.messages, dividerMsg] } : c
      )
    );
  };

  // Update WhatsApp chat details (name, avatar, wallpaper, delivery status, online status)
  const handleUpdateWhatsAppChat = (updated: Partial<WhatsAppChat>) => {
    if (soundEnabled) {
      playPopSound();
    }
    setWhatsappChats((prev) =>
      prev.map((c) => {
        if (c.id !== selectedWhatsAppChatId) return c;
        const nextMessages = updated.defaultDeliveryStatus
          ? c.messages.map((m) =>
              m.sender === 'me' ? { ...m, status: updated.defaultDeliveryStatus } : m
            )
          : c.messages;
        const lastMsg = nextMessages[nextMessages.length - 1];
        return {
          ...c,
          ...updated,
          messages: nextMessages,
          lastMessageStatus:
            updated.defaultDeliveryStatus && lastMsg?.sender === 'me'
              ? updated.defaultDeliveryStatus
              : c.lastMessageStatus
        };
      })
    );
  };

  // Create new WhatsApp conversation (direct, active group chat, or broadcast channel)
  const handleCreateWhatsAppChat = (
    name: string,
    avatarUrl?: string,
    groupOptions?: {
      isGroup: boolean;
      isChannel?: boolean;
      groupTopic?: string;
      groupMembers?: User[];
      voiceNotesEnabled?: boolean;
      channelDescription?: string;
    }
  ) => {
    if (soundEnabled) {
      playPopSound();
    }
    const id = `wa-chat-${Date.now()}`;
    const isGroup = Boolean(groupOptions?.isGroup);
    const isChannel = Boolean(groupOptions?.isChannel);
    const members =
      isGroup || isChannel
        ? groupOptions?.groupMembers?.length
          ? groupOptions.groupMembers
          : isGroup
            ? generateRandomGroupMembers(4)
            : []
        : undefined;
    const topic = isGroup ? groupOptions?.groupTopic || SAMPLE_GROUP_TOPICS[0] : undefined;
    const subs = isChannel
      ? Math.max(Math.floor(150 + Math.random() * 850), members?.length || 0)
      : undefined;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newChat: WhatsAppChat = {
      id,
      name,
      avatarType: 'user',
      avatarUrl: avatarUrl || pickUniqueAvatar(collectUsedAvatars(), name),
      avatarColor: isChannel ? '#ede9fe' : '#d1f4cc',
      isGroup,
      isChannel,
      channelDescription: isChannel ? groupOptions?.channelDescription : undefined,
      subscribersCount: subs,
      groupActive: isGroup ? false : undefined,
      groupTopic: topic,
      groupMembers: members,
      voiceNotesEnabled: isGroup ? groupOptions?.voiceNotesEnabled !== false : undefined,
      unreadCount: 0,
      subtitle: isGroup
        ? `${members?.length || 4} random members · paused`
        : isChannel
          ? `${subs} subscribers · channel`
          : 'online',
      lastMessage: isGroup
        ? `Hey everyone! Glad we started "${name}" to talk about ${topic}.`
        : isChannel
          ? `Welcome to ${name}! Stay tuned for live broadcasts and updates.`
          : 'Tap to start conversation',
      date: 'Just now',
      messages: [
        {
          id: `wa-div-${Date.now()}`,
          dateDivider: getStarterDateDivider('whatsapp', whatsappAutoAbbreviateDivider),
          sender: 'system',
          text: '',
          time: ''
        },
        ...(isGroup && members?.[0]
          ? [
              {
                id: `wa-grp-init-${Date.now()}`,
                sender: 'other' as const,
                senderName: members[0].name,
                senderAvatar: members[0].avatar,
                text: `Hey everyone! Glad we started "${name}" to talk about ${topic}.`,
                time: nowTime
              }
            ]
          : isChannel
            ? [
                {
                  id: `wa-ch-init-${Date.now()}`,
                  sender: 'me' as const,
                  text: `Welcome to ${name}! Stay tuned for live broadcasts and updates.`,
                  time: nowTime,
                  viewsCount: Math.floor(140 + Math.random() * 400),
                  status: 'read' as const
                }
              ]
            : [])
      ]
    };
    const nextWaList = [newChat, ...whatsappChats];
    setWhatsappChats(nextWaList);
    setSelectedWhatsAppChatId(id);
    setWhatsappScreen('conversation');
    void flushWorkspaceSave({
      whatsappChats: nextWaList,
      activeState: {
        currentApp: 'whatsapp',
        whatsappScreen: 'conversation',
        selectedWhatsAppChatId: id
      }
    });
    if (isGroup) {
      void publishGroupRoom({
        appType: 'whatsapp',
        chatId: id,
        name,
        topic,
        avatar: newChat.avatarUrl,
        voiceNotesEnabled: newChat.voiceNotesEnabled,
        members,
        messages: newChat.messages
      });
    }
  };

  // ==================== WHATSAPP (ANDROID) HANDLERS ====================
  const handleSendWhatsAppAndroidMessage = async (
    text: string,
    sender: 'me' | 'other' = 'me',
    attachment?: any,
    replyTo?: ReplyReference
  ) => {
    try {
      const targetChatId = selectedWhatsAppAndroidChatId;
      const activeChat = whatsappAndroidChats.find((c) => c.id === targetChatId);
      const msgTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const cleanedText = cleanHumanChatText(text);
      const msgContent =
        cleanedText ||
        (attachment?.type === 'audio' ? '🎤 Voice Note' : attachment ? '📷 Photo' : '');

      if (sender === 'me') {
        const allowed = await authorizeAndLogChatMessage(
          'whatsapp_android',
          targetChatId,
          activeChat?.name || targetChatId,
          'me',
          msgContent,
          msgTime
        );
        if (!allowed) return;
      } else {
        syncThreadSnapshot('whatsapp_android', targetChatId, activeChat?.name || targetChatId, [
          ...(activeChat?.messages || []),
          { id: `waa-${Date.now()}`, text: msgContent, sender, time: msgTime }
        ]);
      }

      if (soundEnabled) {
        if (sender === 'me') {
          playSentSound();
        } else {
          playReceiveSound();
        }
      }

      const defaultStatus: DeliveryStatus = activeChat?.defaultDeliveryStatus || 'read';
      const newMsg: WhatsAppMessage = {
        id: `waa-${Date.now()}`,
        sender,
        text: cleanedText,
        attachment,
        replyTo,
        viewsCount: activeChat?.isChannel ? Math.floor(180 + Math.random() * 720) : undefined,
        time: msgTime,
        status: sender === 'me' ? defaultStatus : undefined
      };

      const needAutoDiv = shouldInsertTodayDivider(
        activeChat?.messages || [],
        activeChat?.autoCreateDivider
      );
      const autoDivMsg: WhatsAppMessage | null = needAutoDiv
        ? { id: `waa-div-auto-${Date.now()}`, text: '', dateDivider: 'TODAY', sender: 'system', time: '' }
        : null;
      const appendedMsgs = autoDivMsg ? [autoDivMsg, newMsg] : [newMsg];
      const historyWithNewMsg = [...(activeChat?.messages || []), ...appendedMsgs];

      setWhatsappAndroidChats((prev) =>
        prev.map((c) => {
          if (c.id === targetChatId) {
            return {
              ...c,
              lastMessage: msgContent,
              lastMessageStatus: sender === 'me' ? defaultStatus : undefined,
              date: 'Just now',
              unreadCount: sender !== 'me' ? (c.unreadCount || 0) + 1 : 0,
              messages: [...c.messages, ...appendedMsgs]
            };
          }
          return c;
        })
      );

      if (sender === 'me' && activeChat?.isGroup && activeChat.groupInviteCode) {
        syncSharedGroupMessage(activeChat.groupInviteCode, newMsg);
      }

      if (sender === 'me' && activeChat?.isGroup && activeChat.groupActive === true) {
        const members =
          activeChat.groupMembers && activeChat.groupMembers.length > 0
            ? activeChat.groupMembers
            : generateRandomGroupMembers(4);
        const topic = activeChat.groupTopic || SAMPLE_GROUP_TOPICS[0];

        void fetchGroupReplies({
          authToken,
          appType: 'whatsapp_android',
          groupName: activeChat.name,
          groupTopic: topic,
          members,
          userMessage: msgContent,
          voiceNotesEnabled: activeChat.voiceNotesEnabled !== false,
          recentMessages: historyWithNewMsg.map((m) => ({
            id: m.id,
            sender: m.senderName || m.sender,
            senderName: m.senderName,
            text: m.text
          }))
        }).then((replies) => {
          replies.forEach((reply, idx) => {
            setTimeout(() => {
              if (soundEnabled) playReceiveSound();
              const voiceAttach =
                reply.isVoiceNote && activeChat.voiceNotesEnabled !== false
                  ? {
                      type: 'audio' as const,
                      url: 'voice-note',
                      duration: reply.duration || '0:06'
                    }
                  : undefined;

              const cleanReplyText = cleanHumanChatText(reply.text);
              const replyMsg: WhatsAppMessage = {
                id: `waa-grp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
                sender: 'other',
                senderName: reply.senderName,
                senderAvatar: reply.senderAvatar,
                text: cleanReplyText,
                attachment: voiceAttach,
                replyTo: reply.replyTo,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: 'read'
              };

              const st = bgStateRef.current;
              const isStillViewing =
                st.currentApp === 'whatsapp_android' &&
                (st.isDesktopView || st.whatsappAndroidScreen === 'conversation') &&
                st.selectedWhatsAppAndroidChatId === targetChatId;

              setWhatsappAndroidChats((prev) =>
                prev.map((c) => {
                  if (c.id !== targetChatId) return c;
                  const updatedMessages = [...c.messages, replyMsg];
                  syncThreadSnapshot('whatsapp_android', targetChatId, c.name, updatedMessages);
                  return {
                    ...c,
                    lastMessage: voiceAttach
                      ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                      : `${reply.senderName.split(' ')[0]}: ${cleanReplyText}`,
                    date: 'Just now',
                    unreadCount: isStillViewing ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                    messages: updatedMessages
                  };
                })
              );
            }, 950 + idx * 1250);
          });
        });
        return;
      }

      const waaAutoReplyConfig = activeChat?.autoReply;
      if (sender === 'me' && waaAutoReplyConfig?.enabled && activeChat) {
        const delay = waaAutoReplyConfig.delayMs || 1800;
        const replyPromise = fetchContextualAutoReply({
          authToken,
          appType: 'whatsapp_android',
          contactName: activeChat.name,
          userMessage: msgContent,
          config: waaAutoReplyConfig,
          recentMessages: historyWithNewMsg.map((m) => ({ sender: m.sender, text: m.text }))
        });
        const delayPromise = new Promise<void>((resolve) => setTimeout(resolve, delay));

        void Promise.all([replyPromise, delayPromise]).then(([replyText]) => {
          if (soundEnabled) {
            playReceiveSound();
          }
          const replyMsg: WhatsAppMessage = {
            id: `waa-auto-${Date.now()}`,
            sender: 'other',
            text: replyText,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: 'read'
          };
          setWhatsappAndroidChats((prev) =>
            prev.map((c) => {
              if (c.id === targetChatId) {
                const updatedMessages = [...c.messages, replyMsg];
                syncThreadSnapshot('whatsapp_android', targetChatId, c.name, updatedMessages);
                return {
                  ...c,
                  lastMessage: replyMsg.text,
                  date: 'Just now',
                  messages: updatedMessages
                };
              }
              return c;
            })
          );
        });
      }
    } catch {
      showToast('Failed to send WhatsApp Android message.', '⚠️');
    }
  };

  const handleEditWhatsAppAndroidMessage = (
    messageId: string | number,
    updated: Partial<WhatsAppMessage>
  ) => {
    if (soundEnabled) {
      playPopSound();
    }
    const nextWaa = whatsappAndroidChats.map((c) => {
      if (c.id === selectedWhatsAppAndroidChatId) {
        const updatedMessages = c.messages.map((m) =>
          m.id === messageId ? { ...m, ...updated, isEdited: true } : m
        );
        syncThreadSnapshot('whatsapp_android', c.id, c.name, updatedMessages);
        const isLast = messageId === c.messages[c.messages.length - 1]?.id;
        const nextLast = (() => {
          if (!isLast) return c.lastMessage;
          if ('attachment' in updated) {
            if (updated.attachment) {
              return (updated.text ?? '').trim() || (updated.attachment.type === 'audio' ? '🎤 Voice Note' : '📷 Photo');
            }
            return updated.text ?? '';
          }
          return updated.text !== undefined ? (updated.text || c.lastMessage) : c.lastMessage;
        })();
        return {
          ...c,
          lastMessage: nextLast,
          messages: updatedMessages
        };
      }
      return c;
    });
    setWhatsappAndroidChats(nextWaa);
    void flushWorkspaceSave({ whatsappAndroidChats: nextWaa });
  };

  const handleDeleteWhatsAppAndroidMessage = (messageId: string | number) => {
    requestDeleteConfirm(
      'Delete WhatsApp Message?',
      'Remove this message or divider from the conversation?',
      () => {
        if (soundEnabled) {
          playPopSound();
        }
        const nextWaa = whatsappAndroidChats.map((c) => {
          if (c.id === selectedWhatsAppAndroidChatId) {
            const filtered = c.messages.filter((m) => m.id !== messageId);
            syncThreadSnapshot('whatsapp_android', c.id, c.name, filtered);
            const lastNonDiv = [...filtered].reverse().find((m) => !m.dateDivider && m.text);
            return {
              ...c,
              messages: filtered,
              lastMessage: lastNonDiv?.text || 'No messages'
            };
          }
          return c;
        });
        setWhatsappAndroidChats(nextWaa);
        void flushWorkspaceSave({ whatsappAndroidChats: nextWaa });
        showToast('Message deleted', '🗑️');
      }
    );
  };

  const handleDeleteWhatsAppAndroidChat = (chatId: string) => {
    const targetWaa = whatsappAndroidChats.find((c) => c.id === chatId);
    requestDeleteConfirm(
      'Delete WhatsApp Chat?',
      `Delete "${targetWaa?.name || 'this chat'}" and all of its messages? This cannot be undone.`,
      () => {
        if (soundEnabled) playPopSound();
        const nextWaa = whatsappAndroidChats.filter((c) => c.id !== chatId);
        setWhatsappAndroidChats(nextWaa);
        let nextSelectedWaaId = selectedWhatsAppAndroidChatId;
        let nextWaaScreen = whatsappAndroidScreen;
        if (selectedWhatsAppAndroidChatId === chatId) {
          nextSelectedWaaId = nextWaa[0]?.id || '';
          setSelectedWhatsAppAndroidChatId(nextSelectedWaaId);
          nextWaaScreen = 'chats';
          setWhatsappAndroidScreen('chats');
        }
        if (authToken) {
          fetch(`/api/chats/whatsapp_android/${encodeURIComponent(chatId)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` }
          }).catch(() => {});
        }
        void flushWorkspaceSave({
          whatsappAndroidChats: nextWaa,
          activeState: {
            currentApp,
            currentScreen,
            activeTab,
            selectedChatId,
            whatsappAndroidScreen: nextWaaScreen,
            selectedWhatsAppAndroidChatId: nextSelectedWaaId
          }
        });
        showToast('Chat deleted', '🗑️');
      },
      'Delete Chat'
    );
  };

  const handleDeleteSelectedWhatsAppAndroidChats = (chatIds: string[]) => {
    if (chatIds.length === 0) return;
    requestDeleteConfirm(
      `Delete ${chatIds.length} Selected Chat${chatIds.length > 1 ? 's' : ''}?`,
      `Are you sure you want to delete ${chatIds.length} selected WhatsApp Android chat${chatIds.length > 1 ? 's' : ''}?`,
      () => {
        if (soundEnabled) playPopSound();
        const idSet = new Set(chatIds);
        const nextWaa = whatsappAndroidChats.filter((c) => !idSet.has(c.id));
        setWhatsappAndroidChats(nextWaa);
        let nextSelectedWaaId = selectedWhatsAppAndroidChatId;
        let nextWaaScreen = whatsappAndroidScreen;
        if (idSet.has(selectedWhatsAppAndroidChatId)) {
          nextSelectedWaaId = nextWaa[0]?.id || '';
          setSelectedWhatsAppAndroidChatId(nextSelectedWaaId);
          nextWaaScreen = 'chats';
          setWhatsappAndroidScreen('chats');
        }
        if (authToken) {
          chatIds.forEach((id) => {
            fetch(`/api/chats/whatsapp_android/${encodeURIComponent(id)}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${authToken}` }
            }).catch(() => {});
          });
        }
        void flushWorkspaceSave({
          whatsappAndroidChats: nextWaa,
          activeState: {
            currentApp,
            currentScreen,
            activeTab,
            selectedChatId,
            whatsappAndroidScreen: nextWaaScreen,
            selectedWhatsAppAndroidChatId: nextSelectedWaaId
          }
        });
        showToast(`Deleted ${chatIds.length} chat${chatIds.length > 1 ? 's' : ''}`, '🗑️');
      },
      `Delete (${chatIds.length})`
    );
  };

  const handleTogglePinWhatsAppAndroidChat = (chatId: string) => {
    if (soundEnabled) playPopSound();
    setWhatsappAndroidChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, isPinned: !c.isPinned } : c))
    );
  };

  const handleAddWhatsAppAndroidDateDivider = (text: string) => {
    if (soundEnabled) {
      playPopSound();
    }
    const dividerMsg: WhatsAppMessage = {
      id: `waa-div-${Date.now()}`,
      text: '',
      dateDivider: text,
      sender: 'system',
      time: ''
    };
    setWhatsappAndroidChats((prev) =>
      prev.map((c) =>
        c.id === selectedWhatsAppAndroidChatId ? { ...c, messages: [...c.messages, dividerMsg] } : c
      )
    );
  };

  const handleUpdateWhatsAppAndroidChat = (updated: Partial<WhatsAppChat>) => {
    if (soundEnabled) {
      playPopSound();
    }
    setWhatsappAndroidChats((prev) =>
      prev.map((c) => {
        if (c.id !== selectedWhatsAppAndroidChatId) return c;
        const nextMessages = updated.defaultDeliveryStatus
          ? c.messages.map((m) =>
              m.sender === 'me' ? { ...m, status: updated.defaultDeliveryStatus } : m
            )
          : c.messages;
        const lastMsg = nextMessages[nextMessages.length - 1];
        return {
          ...c,
          ...updated,
          messages: nextMessages,
          lastMessageStatus:
            updated.defaultDeliveryStatus && lastMsg?.sender === 'me'
              ? updated.defaultDeliveryStatus
              : c.lastMessageStatus
        };
      })
    );
  };

  const handleCreateWhatsAppAndroidChat = (
    name: string,
    avatarUrl?: string,
    groupOptions?: {
      isGroup: boolean;
      isChannel?: boolean;
      groupTopic?: string;
      groupMembers?: User[];
      voiceNotesEnabled?: boolean;
      channelDescription?: string;
    }
  ) => {
    if (soundEnabled) {
      playPopSound();
    }
    const id = `waa-chat-${Date.now()}`;
    const isGroup = Boolean(groupOptions?.isGroup);
    const isChannel = Boolean(groupOptions?.isChannel);
    const members =
      isGroup || isChannel
        ? groupOptions?.groupMembers?.length
          ? groupOptions.groupMembers
          : isGroup
            ? generateRandomGroupMembers(4)
            : []
        : undefined;
    const topic = isGroup ? groupOptions?.groupTopic || SAMPLE_GROUP_TOPICS[0] : undefined;
    const subs = isChannel
      ? Math.max(Math.floor(150 + Math.random() * 850), members?.length || 0)
      : undefined;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newChat: WhatsAppChat = {
      id,
      name,
      avatarType: 'user',
      avatarUrl: avatarUrl || pickUniqueAvatar(collectUsedAvatars(), name),
      avatarColor: isChannel ? '#ede9fe' : '#d1f4cc',
      isGroup,
      isChannel,
      channelDescription: isChannel ? groupOptions?.channelDescription : undefined,
      subscribersCount: subs,
      groupActive: isGroup ? false : undefined,
      groupTopic: topic,
      groupMembers: members,
      voiceNotesEnabled: isGroup ? groupOptions?.voiceNotesEnabled !== false : undefined,
      unreadCount: 0,
      subtitle: isGroup
        ? `${members?.length || 4} random members · paused`
        : isChannel
          ? `${subs} subscribers · channel`
          : 'online',
      lastMessage: isGroup
        ? `Hey everyone! Glad we started "${name}" to talk about ${topic}.`
        : isChannel
          ? `Welcome to ${name}! Stay tuned for live broadcasts and updates.`
          : 'Tap to start conversation',
      date: 'Just now',
      messages: [
        {
          id: `waa-div-${Date.now()}`,
          dateDivider: 'TODAY',
          sender: 'system',
          text: '',
          time: ''
        },
        ...(isGroup && members?.[0]
          ? [
              {
                id: `waa-grp-init-${Date.now()}`,
                sender: 'other' as const,
                senderName: members[0].name,
                senderAvatar: members[0].avatar,
                text: `Hey everyone! Glad we started "${name}" to talk about ${topic}.`,
                time: nowTime
              }
            ]
          : isChannel
            ? [
                {
                  id: `waa-ch-init-${Date.now()}`,
                  sender: 'me' as const,
                  text: `Welcome to ${name}! Stay tuned for live broadcasts and updates.`,
                  time: nowTime,
                  viewsCount: Math.floor(140 + Math.random() * 400),
                  status: 'read' as const
                }
              ]
            : [])
      ]
    };
    const nextWaAndroidList = [newChat, ...whatsappAndroidChats];
    setWhatsappAndroidChats(nextWaAndroidList);
    setSelectedWhatsAppAndroidChatId(id);
    setWhatsappAndroidScreen('conversation');
    void flushWorkspaceSave({
      whatsappAndroidChats: nextWaAndroidList,
      activeState: {
        currentApp: 'whatsapp_android',
        whatsappAndroidScreen: 'conversation',
        selectedWhatsAppAndroidChatId: id
      }
    });
    if (isGroup) {
      void publishGroupRoom({
        appType: 'whatsapp_android',
        chatId: id,
        name,
        topic,
        avatar: newChat.avatarUrl,
        voiceNotesEnabled: newChat.voiceNotesEnabled,
        members,
        messages: newChat.messages
      });
    }
  };

  // Telegram send message handler (supports active group chats + voice notes, replyTo, channel views & direct auto-replies)
  const handleSendTelegramMessage = async (
    text: string,
    sender: 'me' | 'other' = 'me',
    attachment?: any,
    replyTo?: ReplyReference
  ) => {
    try {
      const targetChatId = selectedTelegramChatId;
      const activeChat = telegramChats.find((c) => c.id === targetChatId);
      const msgTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const cleanedText = cleanHumanChatText(text);
      const msgContent =
        cleanedText ||
        (attachment?.type === 'audio' ? '🎤 Voice Note' : attachment ? '📷 Photo' : '');

      if (sender === 'me') {
        const allowed = await authorizeAndLogChatMessage(
          'telegram',
          targetChatId,
          activeChat?.name || targetChatId,
          'me',
          msgContent,
          msgTime
        );
        if (!allowed) return;
      } else {
        syncThreadSnapshot('telegram', targetChatId, activeChat?.name || targetChatId, [
          ...(activeChat?.messages || []),
          { id: `tg-${Date.now()}`, text: msgContent, sender, time: msgTime }
        ]);
      }

      if (soundEnabled) {
        if (sender === 'me') {
          playSentSound();
        } else {
          playReceiveSound();
        }
      }

      const defaultStatus: 'sent' | 'read' =
        activeChat?.defaultDeliveryStatus === 'sent' ? 'sent' : 'read';
      const newMsg: TelegramMessage = {
        id: `tg-${Date.now()}`,
        sender,
        text: cleanedText,
        attachment,
        replyTo,
        viewsCount: activeChat?.isChannel ? Math.floor(220 + Math.random() * 900) : undefined,
        time: msgTime,
        status: sender === 'me' ? defaultStatus : undefined
      };

      const needAutoDiv = shouldInsertTodayDivider(
        activeChat?.messages || [],
        activeChat?.autoCreateDivider
      );
      const autoDivMsg: TelegramMessage | null = needAutoDiv
        ? { id: `tg-div-auto-${Date.now()}`, text: '', dateDivider: 'Today', sender: 'system', time: '' }
        : null;
      const appendedMsgs = autoDivMsg ? [autoDivMsg, newMsg] : [newMsg];
      const historyWithNewMsg = [...(activeChat?.messages || []), ...appendedMsgs];

      setTelegramChats((prev) =>
        prev.map((c) => {
          if (c.id === targetChatId) {
            return {
              ...c,
              lastMessage: msgContent,
              date: 'Just now',
              unreadCount: sender !== 'me' ? (c.unreadCount || 0) + 1 : 0,
              messages: [...c.messages, ...appendedMsgs]
            };
          }
          return c;
        })
      );

      if (sender === 'me' && activeChat?.isGroup && activeChat.groupInviteCode) {
        syncSharedGroupMessage(activeChat.groupInviteCode, newMsg);
      }

      // Active Telegram Group Chat realistic multi-member replies & optional voice notes + random quote replies
      if (sender === 'me' && activeChat?.isGroup && activeChat.groupActive === true) {
        const members =
          activeChat.groupMembers && activeChat.groupMembers.length > 0
            ? activeChat.groupMembers
            : generateRandomGroupMembers(4);
        const topic = activeChat.groupTopic || SAMPLE_GROUP_TOPICS[0];

        void fetchGroupReplies({
          authToken,
          appType: 'telegram',
          groupName: activeChat.name,
          groupTopic: topic,
          members,
          userMessage: msgContent,
          voiceNotesEnabled: activeChat.voiceNotesEnabled !== false,
          recentMessages: historyWithNewMsg.map((m) => ({
            id: m.id,
            sender: m.senderName || m.sender,
            senderName: m.senderName,
            text: m.text
          }))
        }).then((replies) => {
          replies.forEach((reply, idx) => {
            setTimeout(() => {
              if (soundEnabled) playReceiveSound();
              const voiceAttach =
                reply.isVoiceNote && activeChat.voiceNotesEnabled !== false
                  ? {
                      type: 'audio' as const,
                      url: 'voice-note',
                      duration: reply.duration || '0:06'
                    }
                  : undefined;

              const cleanReplyText = cleanHumanChatText(reply.text);
              const replyMsg: TelegramMessage = {
                id: `tg-grp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
                sender: 'other',
                senderName: reply.senderName,
                senderAvatar: reply.senderAvatar,
                text: cleanReplyText,
                attachment: voiceAttach,
                replyTo: reply.replyTo,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              };

              const st = bgStateRef.current;
              const isStillViewing =
                st.currentApp === 'telegram' &&
                (st.isDesktopView || st.telegramScreen === 'conversation') &&
                st.selectedTelegramChatId === targetChatId;

              setTelegramChats((prev) =>
                prev.map((c) => {
                  if (c.id !== targetChatId) return c;
                  const updatedMessages = [...c.messages, replyMsg];
                  syncThreadSnapshot('telegram', targetChatId, c.name, updatedMessages);
                  return {
                    ...c,
                    lastMessage: voiceAttach
                      ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                      : `${reply.senderName.split(' ')[0]}: ${cleanReplyText}`,
                    date: 'Just now',
                    unreadCount: isStillViewing ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                    messages: updatedMessages
                  };
                })
              );
            }, 950 + idx * 1250);
          });
        });
        return;
      }

      // Telegram 1-on-1 automated reply logic based on contact profile setup
      const tgAutoReplyConfig = activeChat?.autoReply;

      if (sender === 'me' && tgAutoReplyConfig?.enabled && activeChat) {
        const delay = tgAutoReplyConfig.delayMs || 1500;
        const replyPromise = fetchContextualAutoReply({
          authToken,
          appType: 'telegram',
          contactName: activeChat.name,
          userMessage: msgContent,
          config: tgAutoReplyConfig,
          recentMessages: historyWithNewMsg.map((m) => ({ sender: m.sender, text: m.text }))
        });
        const delayPromise = new Promise<void>((resolve) => setTimeout(resolve, delay));

        void Promise.all([replyPromise, delayPromise]).then(([replyText]) => {
          if (soundEnabled) {
            playReceiveSound();
          }
          const replyMsg: TelegramMessage = {
            id: `tg-auto-${Date.now()}`,
            sender: 'other',
            text: replyText,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };
          setTelegramChats((prev) =>
            prev.map((c) => {
              if (c.id === targetChatId) {
                const updatedMessages = [...c.messages, replyMsg];
                syncThreadSnapshot('telegram', targetChatId, c.name, updatedMessages);
                return {
                  ...c,
                  lastMessage: replyMsg.text,
                  date: 'Just now',
                  messages: updatedMessages
                };
              }
              return c;
            })
          );
        });
      }
    } catch {
      showToast('Failed to send Telegram message.', '⚠️');
    }
  };

  // Edit Telegram message handler (text, image attachment, time, sender side)
  const handleEditTelegramMessage = (
    messageId: string | number,
    updated: Partial<TelegramMessage>
  ) => {
    if (soundEnabled) {
      playPopSound();
    }
    const nextTg = telegramChats.map((c) => {
      if (c.id === selectedTelegramChatId) {
        const updatedMessages = c.messages.map((m) =>
          m.id === messageId ? { ...m, ...updated, isEdited: true } : m
        );
        syncThreadSnapshot('telegram', c.id, c.name, updatedMessages);
        const isLast = messageId === c.messages[c.messages.length - 1]?.id;
        const nextLast = (() => {
          if (!isLast) return c.lastMessage;
          if ('attachment' in updated) {
            if (updated.attachment) {
              return (updated.text ?? '').trim() || (updated.attachment.type === 'audio' ? '🎤 Voice Note' : '📷 Photo');
            }
            return updated.text ?? '';
          }
          return updated.text !== undefined ? (updated.text || c.lastMessage) : c.lastMessage;
        })();
        return {
          ...c,
          lastMessage: nextLast,
          messages: updatedMessages
        };
      }
      return c;
    });
    setTelegramChats(nextTg);
    void flushWorkspaceSave({ telegramChats: nextTg });
  };

  // Delete Telegram message handler (with confirmation)
  const handleDeleteTelegramMessage = (messageId: string | number) => {
    requestDeleteConfirm(
      'Delete Telegram Message?',
      'Remove this message or divider from the conversation?',
      () => {
        if (soundEnabled) {
          playPopSound();
        }
        const nextTg = telegramChats.map((c) => {
          if (c.id === selectedTelegramChatId) {
            const filtered = c.messages.filter((m) => m.id !== messageId);
            syncThreadSnapshot('telegram', c.id, c.name, filtered);
            const lastNonDiv = [...filtered].reverse().find((m) => !m.dateDivider && m.text);
            return {
              ...c,
              messages: filtered,
              lastMessage: lastNonDiv?.text || 'No messages'
            };
          }
          return c;
        });
        setTelegramChats(nextTg);
        void flushWorkspaceSave({ telegramChats: nextTg });
        showToast('Message deleted', '🗑️');
      }
    );
  };

  // Delete entire Telegram chat (with confirmation)
  const handleDeleteTelegramChat = (chatId: string) => {
    const targetTg = telegramChats.find((c) => c.id === chatId);
    requestDeleteConfirm(
      'Delete Telegram Chat?',
      `Delete "${targetTg?.name || 'this chat'}" and all of its messages? This cannot be undone.`,
      () => {
        if (soundEnabled) playPopSound();
        const nextTg = telegramChats.filter((c) => c.id !== chatId);
        setTelegramChats(nextTg);
        let nextSelectedTgId = selectedTelegramChatId;
        let nextTgScreen = telegramScreen;
        if (selectedTelegramChatId === chatId) {
          nextSelectedTgId = nextTg[0]?.id || '';
          setSelectedTelegramChatId(nextSelectedTgId);
          nextTgScreen = 'chats';
          setTelegramScreen('chats');
        }
        if (authToken) {
          fetch(`/api/chats/telegram/${encodeURIComponent(chatId)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` }
          }).catch(() => {});
        }
        void flushWorkspaceSave({
          telegramChats: nextTg,
          activeState: {
            currentApp,
            currentScreen,
            activeTab,
            selectedChatId,
            whatsappScreen,
            selectedWhatsAppChatId,
            telegramScreen: nextTgScreen,
            selectedTelegramChatId: nextSelectedTgId
          }
        });
        showToast('Chat deleted', '🗑️');
      },
      'Delete Chat'
    );
  };

  const handleTogglePinTelegramChat = (chatId: string) => {
    if (soundEnabled) playPopSound();
    setTelegramChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, isPinned: !c.isPinned } : c))
    );
  };

  // Add Telegram date divider handler
  const handleAddTelegramDateDivider = (text: string) => {
    if (soundEnabled) {
      playPopSound();
    }
    const dividerMsg: TelegramMessage = {
      id: `tg-div-${Date.now()}`,
      text: '',
      dateDivider: text,
      sender: 'system',
      time: ''
    };
    setTelegramChats((prev) =>
      prev.map((c) =>
        c.id === selectedTelegramChatId
          ? { ...c, messages: [...c.messages, dividerMsg] }
          : c
      )
    );
  };

  // Update Telegram chat details (name, subtitle, avatarEmoji, autoReply, delivery status)
  const handleUpdateTelegramChat = (updated: Partial<TelegramChat>) => {
    if (soundEnabled) {
      playPopSound();
    }
    setTelegramChats((prev) =>
      prev.map((c) => {
        if (c.id !== selectedTelegramChatId) return c;
        const nextStatus = updated.defaultDeliveryStatus
          ? updated.defaultDeliveryStatus === 'sent'
            ? ('sent' as const)
            : ('read' as const)
          : undefined;
        const nextMessages = nextStatus
          ? c.messages.map((m) => (m.sender === 'me' ? { ...m, status: nextStatus } : m))
          : c.messages;
        return {
          ...c,
          ...updated,
          messages: nextMessages
        };
      })
    );
  };

  // Create new Telegram conversation (direct, active group chat, or broadcast channel)
  const handleCreateTelegramChat = (
    name: string,
    emojiOrAvatar: string,
    subtitle?: string,
    isImage?: boolean,
    groupOptions?: {
      isGroup: boolean;
      isChannel?: boolean;
      groupTopic?: string;
      groupMembers?: User[];
      voiceNotesEnabled?: boolean;
      channelDescription?: string;
    }
  ) => {
    if (soundEnabled) {
      playPopSound();
    }
    const id = `tg-chat-${Date.now()}`;
    const isGroup = Boolean(groupOptions?.isGroup);
    const isChannel = Boolean(groupOptions?.isChannel);
    const members =
      isGroup || isChannel
        ? groupOptions?.groupMembers?.length
          ? groupOptions.groupMembers
          : isGroup
            ? generateRandomGroupMembers(4)
            : []
        : undefined;
    const topic = isGroup ? groupOptions?.groupTopic || SAMPLE_GROUP_TOPICS[0] : undefined;
    const subs = isChannel
      ? Math.max(Math.floor(150 + Math.random() * 900), members?.length || 0)
      : undefined;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newChat: TelegramChat = {
      id,
      name,
      avatarType: 'user',
      avatarUrl: isImage ? emojiOrAvatar : pickUniqueAvatar(collectUsedAvatars(), name),
      avatarEmoji: !isImage && !isGroup && !isChannel ? emojiOrAvatar : isChannel ? '📢' : '✨',
      subtitle:
        subtitle ||
        (isGroup
          ? `${members?.length || 4} random members · paused`
          : isChannel
            ? `${subs} subscribers · channel`
            : 'online'),
      isGroup,
      isChannel,
      channelDescription: isChannel ? groupOptions?.channelDescription : undefined,
      subscribersCount: subs,
      groupActive: isGroup ? false : undefined,
      groupTopic: topic,
      groupMembers: members,
      voiceNotesEnabled: isGroup ? groupOptions?.voiceNotesEnabled !== false : undefined,
      unreadCount: 0,
      lastMessage: isGroup
        ? `Hey everyone! Kickstarting "${name}". Today's topic is ${topic}.`
        : isChannel
          ? `Welcome to ${name}! Updates and live broadcasts will appear here.`
          : 'Tap to start conversation',
      date: 'Just now',
      messages: [
        {
          id: `tg-div-${Date.now()}`,
          dateDivider: 'Today',
          sender: 'system',
          text: '',
          time: ''
        },
        ...(isGroup && members?.[0]
          ? [
              {
                id: `tg-grp-init-${Date.now()}`,
                sender: 'other' as const,
                senderName: members[0].name,
                senderAvatar: members[0].avatar,
                text: `Hey everyone! Kickstarting "${name}". Today's topic is ${topic}.`,
                time: nowTime
              }
            ]
          : isChannel
            ? [
                {
                  id: `tg-ch-init-${Date.now()}`,
                  sender: 'me' as const,
                  text: `Welcome to ${name}! Updates and live broadcasts will appear here.`,
                  time: nowTime,
                  viewsCount: Math.floor(180 + Math.random() * 520),
                  status: 'read' as const
                }
              ]
            : [])
      ]
    };
    const nextTgList = [newChat, ...telegramChats];
    setTelegramChats(nextTgList);
    setSelectedTelegramChatId(id);
    setTelegramScreen('conversation');
    void flushWorkspaceSave({
      telegramChats: nextTgList,
      activeState: {
        currentApp: 'telegram',
        telegramScreen: 'conversation',
        selectedTelegramChatId: id
      }
    });
    if (isGroup) {
      void publishGroupRoom({
        appType: 'telegram',
        chatId: id,
        name,
        topic,
        avatar: newChat.avatarUrl,
        voiceNotesEnabled: newChat.voiceNotesEnabled,
        members,
        messages: newChat.messages
      });
    }
  };

  // ==================== TELEGRAM (ANDROID) HANDLERS ====================
  const handleSendTelegramAndroidMessage = async (
    text: string,
    sender: 'me' | 'other' = 'me',
    attachment?: any,
    replyTo?: ReplyReference
  ) => {
    try {
      const targetChatId = selectedTelegramAndroidChatId;
      const activeChat = telegramAndroidChats.find((c) => c.id === targetChatId);
      const msgTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const cleanedText = cleanHumanChatText(text);
      const msgContent =
        cleanedText ||
        (attachment?.type === 'audio' ? '🎤 Voice Note' : attachment ? '📷 Photo' : '');

      if (sender === 'me') {
        const allowed = await authorizeAndLogChatMessage(
          'telegram_android',
          targetChatId,
          activeChat?.name || targetChatId,
          'me',
          msgContent,
          msgTime
        );
        if (!allowed) return;
      } else {
        syncThreadSnapshot('telegram_android', targetChatId, activeChat?.name || targetChatId, [
          ...(activeChat?.messages || []),
          { id: `tga-${Date.now()}`, text: msgContent, sender, time: msgTime }
        ]);
      }

      if (soundEnabled) {
        if (sender === 'me') {
          playSentSound();
        } else {
          playReceiveSound();
        }
      }

      const defaultStatus: 'sent' | 'read' =
        activeChat?.defaultDeliveryStatus === 'sent' ? 'sent' : 'read';
      const newMsg: TelegramMessage = {
        id: `tga-${Date.now()}`,
        sender,
        text: cleanedText,
        attachment,
        replyTo,
        viewsCount: activeChat?.isChannel ? Math.floor(220 + Math.random() * 900) : undefined,
        time: msgTime,
        status: sender === 'me' ? defaultStatus : undefined
      };

      const needAutoDiv = shouldInsertTodayDivider(
        activeChat?.messages || [],
        activeChat?.autoCreateDivider
      );
      const autoDivMsg: TelegramMessage | null = needAutoDiv
        ? { id: `tga-div-auto-${Date.now()}`, text: '', dateDivider: 'Today', sender: 'system', time: '' }
        : null;
      const appendedMsgs = autoDivMsg ? [autoDivMsg, newMsg] : [newMsg];
      const historyWithNewMsg = [...(activeChat?.messages || []), ...appendedMsgs];

      setTelegramAndroidChats((prev) =>
        prev.map((c) => {
          if (c.id === targetChatId) {
            return {
              ...c,
              lastMessage: msgContent,
              date: 'Just now',
              unreadCount: sender !== 'me' ? (c.unreadCount || 0) + 1 : 0,
              messages: [...c.messages, ...appendedMsgs]
            };
          }
          return c;
        })
      );

      if (sender === 'me' && activeChat?.isGroup && activeChat.groupInviteCode) {
        syncSharedGroupMessage(activeChat.groupInviteCode, newMsg);
      }

      if (sender === 'me' && activeChat?.isGroup && activeChat.groupActive === true) {
        const members =
          activeChat.groupMembers && activeChat.groupMembers.length > 0
            ? activeChat.groupMembers
            : generateRandomGroupMembers(4);
        const topic = activeChat.groupTopic || SAMPLE_GROUP_TOPICS[0];

        void fetchGroupReplies({
          authToken,
          appType: 'telegram_android',
          groupName: activeChat.name,
          groupTopic: topic,
          members,
          userMessage: msgContent,
          voiceNotesEnabled: activeChat.voiceNotesEnabled !== false,
          recentMessages: historyWithNewMsg.map((m) => ({
            id: m.id,
            sender: m.senderName || m.sender,
            senderName: m.senderName,
            text: m.text
          }))
        }).then((replies) => {
          replies.forEach((reply, idx) => {
            setTimeout(() => {
              if (soundEnabled) playReceiveSound();
              const voiceAttach =
                reply.isVoiceNote && activeChat.voiceNotesEnabled !== false
                  ? {
                      type: 'audio' as const,
                      url: 'voice-note',
                      duration: reply.duration || '0:06'
                    }
                  : undefined;

              const cleanReplyText = cleanHumanChatText(reply.text);
              const replyMsg: TelegramMessage = {
                id: `tga-grp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
                sender: 'other',
                senderName: reply.senderName,
                senderAvatar: reply.senderAvatar,
                text: cleanReplyText,
                attachment: voiceAttach,
                replyTo: reply.replyTo,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              };

              const st = bgStateRef.current;
              const isStillViewing =
                st.currentApp === 'telegram_android' &&
                (st.isDesktopView || st.telegramAndroidScreen === 'conversation') &&
                st.selectedTelegramAndroidChatId === targetChatId;

              setTelegramAndroidChats((prev) =>
                prev.map((c) => {
                  if (c.id !== targetChatId) return c;
                  const updatedMessages = [...c.messages, replyMsg];
                  syncThreadSnapshot('telegram_android', targetChatId, c.name, updatedMessages);
                  return {
                    ...c,
                    lastMessage: voiceAttach
                      ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                      : `${reply.senderName.split(' ')[0]}: ${cleanReplyText}`,
                    date: 'Just now',
                    unreadCount: isStillViewing ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                    messages: updatedMessages
                  };
                })
              );
            }, 950 + idx * 1250);
          });
        });
        return;
      }

      const tgaAutoReplyConfig = activeChat?.autoReply;
      if (sender === 'me' && tgaAutoReplyConfig?.enabled && activeChat) {
        const delay = tgaAutoReplyConfig.delayMs || 1500;
        const replyPromise = fetchContextualAutoReply({
          authToken,
          appType: 'telegram_android',
          contactName: activeChat.name,
          userMessage: msgContent,
          config: tgaAutoReplyConfig,
          recentMessages: historyWithNewMsg.map((m) => ({ sender: m.sender, text: m.text }))
        });
        const delayPromise = new Promise<void>((resolve) => setTimeout(resolve, delay));

        void Promise.all([replyPromise, delayPromise]).then(([replyText]) => {
          if (soundEnabled) {
            playReceiveSound();
          }
          const replyMsg: TelegramMessage = {
            id: `tga-auto-${Date.now()}`,
            sender: 'other',
            text: replyText,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };
          setTelegramAndroidChats((prev) =>
            prev.map((c) => {
              if (c.id === targetChatId) {
                const updatedMessages = [...c.messages, replyMsg];
                syncThreadSnapshot('telegram_android', targetChatId, c.name, updatedMessages);
                return {
                  ...c,
                  lastMessage: replyMsg.text,
                  date: 'Just now',
                  messages: updatedMessages
                };
              }
              return c;
            })
          );
        });
      }
    } catch {
      showToast('Failed to send Telegram Android message.', '⚠️');
    }
  };

  const handleEditTelegramAndroidMessage = (
    messageId: string | number,
    updated: Partial<TelegramMessage>
  ) => {
    if (soundEnabled) {
      playPopSound();
    }
    const nextTga = telegramAndroidChats.map((c) => {
      if (c.id === selectedTelegramAndroidChatId) {
        const updatedMessages = c.messages.map((m) =>
          m.id === messageId ? { ...m, ...updated, isEdited: true } : m
        );
        syncThreadSnapshot('telegram_android', c.id, c.name, updatedMessages);
        const isLast = messageId === c.messages[c.messages.length - 1]?.id;
        const nextLast = (() => {
          if (!isLast) return c.lastMessage;
          if ('attachment' in updated) {
            if (updated.attachment) {
              return (updated.text ?? '').trim() || (updated.attachment.type === 'audio' ? '🎤 Voice Note' : '📷 Photo');
            }
            return updated.text ?? '';
          }
          return updated.text !== undefined ? (updated.text || c.lastMessage) : c.lastMessage;
        })();
        return {
          ...c,
          lastMessage: nextLast,
          messages: updatedMessages
        };
      }
      return c;
    });
    setTelegramAndroidChats(nextTga);
    void flushWorkspaceSave({ telegramAndroidChats: nextTga });
  };

  const handleDeleteTelegramAndroidMessage = (messageId: string | number) => {
    requestDeleteConfirm(
      'Delete Telegram Message?',
      'Remove this message or divider from the conversation?',
      () => {
        if (soundEnabled) {
          playPopSound();
        }
        const nextTga = telegramAndroidChats.map((c) => {
          if (c.id === selectedTelegramAndroidChatId) {
            const filtered = c.messages.filter((m) => m.id !== messageId);
            syncThreadSnapshot('telegram_android', c.id, c.name, filtered);
            const lastNonDiv = [...filtered].reverse().find((m) => !m.dateDivider && m.text);
            return {
              ...c,
              messages: filtered,
              lastMessage: lastNonDiv?.text || 'No messages'
            };
          }
          return c;
        });
        setTelegramAndroidChats(nextTga);
        void flushWorkspaceSave({ telegramAndroidChats: nextTga });
        showToast('Message deleted', '🗑️');
      }
    );
  };

  const handleDeleteTelegramAndroidChat = (chatId: string) => {
    const targetTga = telegramAndroidChats.find((c) => c.id === chatId);
    requestDeleteConfirm(
      'Delete Telegram Chat?',
      `Delete "${targetTga?.name || 'this chat'}" and all of its messages? This cannot be undone.`,
      () => {
        if (soundEnabled) playPopSound();
        const nextTga = telegramAndroidChats.filter((c) => c.id !== chatId);
        setTelegramAndroidChats(nextTga);
        let nextSelectedTgaId = selectedTelegramAndroidChatId;
        let nextTgaScreen = telegramAndroidScreen;
        if (selectedTelegramAndroidChatId === chatId) {
          nextSelectedTgaId = nextTga[0]?.id || '';
          setSelectedTelegramAndroidChatId(nextSelectedTgaId);
          nextTgaScreen = 'chats';
          setTelegramAndroidScreen('chats');
        }
        if (authToken) {
          fetch(`/api/chats/telegram_android/${encodeURIComponent(chatId)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` }
          }).catch(() => {});
        }
        void flushWorkspaceSave({
          telegramAndroidChats: nextTga,
          activeState: {
            currentApp,
            currentScreen,
            activeTab,
            selectedChatId,
            telegramAndroidScreen: nextTgaScreen,
            selectedTelegramAndroidChatId: nextSelectedTgaId
          }
        });
        showToast('Chat deleted', '🗑️');
      },
      'Delete Chat'
    );
  };

  const handleTogglePinTelegramAndroidChat = (chatId: string) => {
    if (soundEnabled) playPopSound();
    setTelegramAndroidChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, isPinned: !c.isPinned } : c))
    );
  };

  const handleAddTelegramAndroidDateDivider = (text: string) => {
    if (soundEnabled) {
      playPopSound();
    }
    const dividerMsg: TelegramMessage = {
      id: `tga-div-${Date.now()}`,
      text: '',
      dateDivider: text,
      sender: 'system',
      time: ''
    };
    setTelegramAndroidChats((prev) =>
      prev.map((c) =>
        c.id === selectedTelegramAndroidChatId
          ? { ...c, messages: [...c.messages, dividerMsg] }
          : c
      )
    );
  };

  const handleUpdateTelegramAndroidChat = (updated: Partial<TelegramChat>) => {
    if (soundEnabled) {
      playPopSound();
    }
    setTelegramAndroidChats((prev) =>
      prev.map((c) => {
        if (c.id !== selectedTelegramAndroidChatId) return c;
        const nextStatus = updated.defaultDeliveryStatus
          ? updated.defaultDeliveryStatus === 'sent'
            ? ('sent' as const)
            : ('read' as const)
          : undefined;
        const nextMessages = nextStatus
          ? c.messages.map((m) => (m.sender === 'me' ? { ...m, status: nextStatus } : m))
          : c.messages;
        return {
          ...c,
          ...updated,
          messages: nextMessages
        };
      })
    );
  };

  const handleCreateTelegramAndroidChat = (
    name: string,
    emojiOrAvatar: string,
    subtitle?: string,
    isImage?: boolean,
    groupOptions?: {
      isGroup: boolean;
      isChannel?: boolean;
      groupTopic?: string;
      groupMembers?: User[];
      voiceNotesEnabled?: boolean;
      channelDescription?: string;
    }
  ) => {
    if (soundEnabled) {
      playPopSound();
    }
    const id = `tga-chat-${Date.now()}`;
    const isGroup = Boolean(groupOptions?.isGroup);
    const isChannel = Boolean(groupOptions?.isChannel);
    const members =
      isGroup || isChannel
        ? groupOptions?.groupMembers?.length
          ? groupOptions.groupMembers
          : isGroup
            ? generateRandomGroupMembers(4)
            : []
        : undefined;
    const topic = isGroup ? groupOptions?.groupTopic || SAMPLE_GROUP_TOPICS[0] : undefined;
    const subs = isChannel
      ? Math.max(Math.floor(150 + Math.random() * 900), members?.length || 0)
      : undefined;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newChat: TelegramChat = {
      id,
      name,
      avatarType: 'user',
      avatarUrl: isImage ? emojiOrAvatar : pickUniqueAvatar(collectUsedAvatars(), name),
      avatarEmoji: !isImage && !isGroup && !isChannel ? emojiOrAvatar : isChannel ? '📢' : '✨',
      subtitle:
        subtitle ||
        (isGroup
          ? `${members?.length || 4} random members · paused`
          : isChannel
            ? `${subs} subscribers · channel`
            : 'online'),
      isGroup,
      isChannel,
      channelDescription: isChannel ? groupOptions?.channelDescription : undefined,
      subscribersCount: subs,
      groupActive: isGroup ? false : undefined,
      groupTopic: topic,
      groupMembers: members,
      voiceNotesEnabled: isGroup ? groupOptions?.voiceNotesEnabled !== false : undefined,
      unreadCount: 0,
      lastMessage: isGroup
        ? `Hey everyone! Kickstarting "${name}". Today's topic is ${topic}.`
        : isChannel
          ? `Welcome to ${name}! Updates and live broadcasts will appear here.`
          : 'Tap to start conversation',
      date: 'Just now',
      messages: [
        {
          id: `tga-div-${Date.now()}`,
          dateDivider: 'Today',
          sender: 'system',
          text: '',
          time: ''
        },
        ...(isGroup && members?.[0]
          ? [
              {
                id: `tga-grp-init-${Date.now()}`,
                sender: 'other' as const,
                senderName: members[0].name,
                senderAvatar: members[0].avatar,
                text: `Hey everyone! Kickstarting "${name}". Today's topic is ${topic}.`,
                time: nowTime
              }
            ]
          : isChannel
            ? [
                {
                  id: `tga-ch-init-${Date.now()}`,
                  sender: 'me' as const,
                  text: `Welcome to ${name}! Updates and live broadcasts will appear here.`,
                  time: nowTime,
                  viewsCount: Math.floor(180 + Math.random() * 520),
                  status: 'read' as const
                }
              ]
            : [])
      ]
    };
    const nextTgaList = [newChat, ...telegramAndroidChats];
    setTelegramAndroidChats(nextTgaList);
    setSelectedTelegramAndroidChatId(id);
    setTelegramAndroidScreen('conversation');
    void flushWorkspaceSave({
      telegramAndroidChats: nextTgaList,
      activeState: {
        currentApp: 'telegram_android',
        telegramAndroidScreen: 'conversation',
        selectedTelegramAndroidChatId: id
      }
    });
    if (isGroup) {
      void publishGroupRoom({
        appType: 'telegram_android',
        chatId: id,
        name,
        topic,
        avatar: newChat.avatarUrl,
        voiceNotesEnabled: newChat.voiceNotesEnabled,
        members,
        messages: newChat.messages
      });
    }
  };

  // ==================== iMESSAGE HANDLERS ====================
  const handleSendIMessage = async (
    text: string,
    sender: 'me' | 'other' = 'me',
    attachment?: any,
    replyTo?: ReplyReference
  ) => {
    try {
      const targetChatId = selectedIMessageChatId;
      const activeChat = imessageChats.find((c) => c.id === targetChatId);
      const msgTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const cleanedText = cleanHumanChatText(text);
      const msgContent =
        cleanedText ||
        (attachment?.type === 'audio' ? '🎤 Voice Note' : attachment ? '📷 Photo' : '');

      if (sender === 'me') {
        const allowed = await authorizeAndLogChatMessage(
          'imessage',
          targetChatId,
          activeChat?.name || targetChatId,
          'me',
          msgContent,
          msgTime
        );
        if (!allowed) return;
      } else {
        syncThreadSnapshot('imessage', targetChatId, activeChat?.name || targetChatId, [
          ...(activeChat?.messages || []),
          { id: `im-${Date.now()}`, text: msgContent, sender, time: msgTime }
        ]);
      }

      if (soundEnabled) {
        if (sender === 'me') playSentSound();
        else playReceiveSound();
      }

      const defaultStatus = activeChat?.defaultDeliveryStatus || 'delivered';
      const newMsg: IMessageMessage = {
        id: `im-${Date.now()}`,
        sender,
        text: cleanedText,
        attachment,
        replyTo,
        time: msgTime,
        status: sender === 'me' ? defaultStatus : undefined
      };

      const needAutoDiv = shouldInsertTodayDivider(
        activeChat?.messages || [],
        activeChat?.autoCreateDivider
      );
      const autoDivMsg: IMessageMessage | null = needAutoDiv
        ? { id: `im-div-auto-${Date.now()}`, text: '', dateDivider: 'Today', sender: 'system', time: '' }
        : null;
      const appendedMsgs = autoDivMsg ? [autoDivMsg, newMsg] : [newMsg];
      const historyWithNewMsg = [...(activeChat?.messages || []), ...appendedMsgs];

      setImessageChats((prev) =>
        prev.map((c) => {
          if (c.id !== targetChatId) return c;
          return {
            ...c,
            lastMessage: msgContent,
            date: 'Just now',
            unreadCount: sender !== 'me' ? (c.unreadCount || 0) + 1 : 0,
            messages: [...c.messages, ...appendedMsgs]
          };
        })
      );

      if (sender === 'me' && activeChat?.isGroup && activeChat.groupInviteCode) {
        syncSharedGroupMessage(activeChat.groupInviteCode, newMsg);
      }

      if (sender === 'me' && activeChat?.isGroup && activeChat.groupActive === true) {
        const members =
          activeChat.groupMembers && activeChat.groupMembers.length > 0
            ? activeChat.groupMembers
            : generateRandomGroupMembers(4);
        const topic = activeChat.groupTopic || SAMPLE_GROUP_TOPICS[0];

        void fetchGroupReplies({
          authToken,
          appType: 'imessage',
          groupName: activeChat.name,
          groupTopic: topic,
          members,
          userMessage: msgContent,
          voiceNotesEnabled: activeChat.voiceNotesEnabled !== false,
          recentMessages: historyWithNewMsg.map((m) => ({
            id: m.id,
            sender: m.senderName || m.sender,
            senderName: m.senderName,
            text: m.text
          }))
        }).then((replies) => {
          replies.forEach((reply, idx) => {
            setTimeout(() => {
              if (soundEnabled) playReceiveSound();
              const voiceAttach =
                reply.isVoiceNote && activeChat.voiceNotesEnabled !== false
                  ? {
                      type: 'audio' as const,
                      url: 'voice-note',
                      duration: reply.duration || '0:06'
                    }
                  : undefined;

              const cleanReplyText = cleanHumanChatText(reply.text);
              const replyMsg: IMessageMessage = {
                id: `im-grp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
                sender: 'other',
                senderName: reply.senderName,
                senderAvatar: reply.senderAvatar,
                text: cleanReplyText,
                attachment: voiceAttach,
                replyTo: reply.replyTo,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              };

              const st = bgStateRef.current;
              const isStillViewing =
                st.currentApp === 'imessage' &&
                (st.isDesktopView || st.imessageScreen === 'conversation') &&
                st.selectedIMessageChatId === targetChatId;

              setImessageChats((prev) =>
                prev.map((c) => {
                  if (c.id !== targetChatId) return c;
                  const updatedMessages = [...c.messages, replyMsg];
                  syncThreadSnapshot('imessage', targetChatId, c.name, updatedMessages);
                  return {
                    ...c,
                    lastMessage: voiceAttach
                      ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                      : `${reply.senderName.split(' ')[0]}: ${cleanReplyText}`,
                    date: 'Just now',
                    unreadCount: isStillViewing ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                    messages: updatedMessages
                  };
                })
              );
            }, 950 + idx * 1250);
          });
        });
        return;
      }

      const imAutoReplyConfig = activeChat?.autoReply;
      if (sender === 'me' && imAutoReplyConfig?.enabled && activeChat) {
        const delay = imAutoReplyConfig.delayMs || 1400;
        const replyPromise = fetchContextualAutoReply({
          authToken,
          appType: 'imessage',
          contactName: activeChat.name,
          userMessage: msgContent,
          config: imAutoReplyConfig,
          recentMessages: historyWithNewMsg.map((m) => ({ sender: m.sender, text: m.text }))
        });
        const delayPromise = new Promise<void>((resolve) => setTimeout(resolve, delay));

        void Promise.all([replyPromise, delayPromise]).then(([replyText]) => {
          if (soundEnabled) playReceiveSound();
          const replyMsg: IMessageMessage = {
            id: `im-auto-${Date.now()}`,
            sender: 'other',
            text: replyText,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };
          setImessageChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetChatId) return c;
              const updatedMessages = [...c.messages, replyMsg];
              syncThreadSnapshot('imessage', targetChatId, c.name, updatedMessages);
              return {
                ...c,
                lastMessage: replyMsg.text,
                date: 'Just now',
                messages: updatedMessages
              };
            })
          );
        });
      }
    } catch {
      showToast('Failed to send iMessage.', '⚠️');
    }
  };

  const handleEditIMessage = (messageId: string | number, updated: Partial<IMessageMessage>) => {
    if (soundEnabled) playPopSound();
    const nextIm = imessageChats.map((c) => {
      if (c.id !== selectedIMessageChatId) return c;
      const updatedMessages = c.messages.map((m) =>
        m.id === messageId ? { ...m, ...updated, isEdited: true } : m
      );
      syncThreadSnapshot('imessage', c.id, c.name, updatedMessages);
      const isLast = messageId === c.messages[c.messages.length - 1]?.id;
      const nextLast = (() => {
        if (!isLast) return c.lastMessage;
        if ('attachment' in updated) {
          if (updated.attachment) {
            return (updated.text ?? '').trim() || (updated.attachment.type === 'audio' ? '🎤 Voice Note' : '📷 Photo');
          }
          return updated.text ?? '';
        }
        return updated.text !== undefined ? (updated.text || c.lastMessage) : c.lastMessage;
      })();
      return {
        ...c,
        lastMessage: nextLast,
        messages: updatedMessages
      };
    });
    setImessageChats(nextIm);
    void flushWorkspaceSave({ imessageChats: nextIm });
  };

  const handleDeleteIMessage = (messageId: string | number) => {
    requestDeleteConfirm(
      'Delete iMessage?',
      'Remove this message or date divider from the conversation?',
      () => {
        if (soundEnabled) playPopSound();
        const nextIm = imessageChats.map((c) => {
          if (c.id !== selectedIMessageChatId) return c;
          const filtered = c.messages.filter((m) => m.id !== messageId);
          syncThreadSnapshot('imessage', c.id, c.name, filtered);
          const lastNonDiv = [...filtered].reverse().find((m) => !m.dateDivider && m.text);
          return {
            ...c,
            messages: filtered,
            lastMessage: lastNonDiv?.text || 'No messages'
          };
        });
        setImessageChats(nextIm);
        void flushWorkspaceSave({ imessageChats: nextIm });
        showToast('Message deleted', '🗑️');
      }
    );
  };

  const handleDeleteIMessageChat = (chatId: string) => {
    const targetIm = imessageChats.find((c) => c.id === chatId);
    requestDeleteConfirm(
      'Delete Conversation?',
      `Delete "${targetIm?.name || 'this conversation'}" and all of its messages? This cannot be undone.`,
      () => {
        if (soundEnabled) playPopSound();
        const nextIm = imessageChats.filter((c) => c.id !== chatId);
        setImessageChats(nextIm);
        let nextSelectedImId = selectedIMessageChatId;
        let nextImScreen = imessageScreen;
        if (selectedIMessageChatId === chatId) {
          nextSelectedImId = nextIm[0]?.id || '';
          setSelectedIMessageChatId(nextSelectedImId);
          nextImScreen = 'chats';
          setImessageScreen('chats');
        }
        if (authToken) {
          fetch(`/api/chats/imessage/${encodeURIComponent(chatId)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` }
          }).catch(() => {});
        }
        void flushWorkspaceSave({
          imessageChats: nextIm,
          activeState: {
            currentApp,
            imessageScreen: nextImScreen,
            selectedIMessageChatId: nextSelectedImId
          }
        });
        showToast('Conversation deleted', '🗑️');
      },
      'Delete Chat'
    );
  };

  const handleTogglePinIMessageChat = (chatId: string) => {
    if (soundEnabled) playPopSound();
    setImessageChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, isPinned: !c.isPinned } : c))
    );
  };

  const handleAddIMessageDateDivider = (text: string) => {
    if (soundEnabled) playPopSound();
    const dividerMsg: IMessageMessage = {
      id: `im-div-${Date.now()}`,
      text: '',
      dateDivider: text,
      sender: 'system',
      time: ''
    };
    setImessageChats((prev) =>
      prev.map((c) =>
        c.id === selectedIMessageChatId ? { ...c, messages: [...c.messages, dividerMsg] } : c
      )
    );
  };

  const handleUpdateIMessageChat = (updated: Partial<IMessageChat>) => {
    if (soundEnabled) playPopSound();
    setImessageChats((prev) =>
      prev.map((c) => {
        if (c.id !== selectedIMessageChatId) return c;
        const nextMessages = updated.defaultDeliveryStatus
          ? c.messages.map((m) =>
              m.sender === 'me' ? { ...m, status: updated.defaultDeliveryStatus } : m
            )
          : c.messages;
        return { ...c, ...updated, messages: nextMessages };
      })
    );
  };

  const handleCreateIMessageChat = (
    name: string,
    avatarUrl: string,
    groupOptions?: {
      isGroup: boolean;
      groupTopic?: string;
      groupMembers?: User[];
      voiceNotesEnabled?: boolean;
      isUnknownSender?: boolean;
    }
  ) => {
    if (soundEnabled) playPopSound();
    const id = `im-chat-${Date.now()}`;
    const isGroup = Boolean(groupOptions?.isGroup);
    const members = isGroup
      ? groupOptions?.groupMembers?.length
        ? groupOptions.groupMembers
        : generateRandomGroupMembers(4)
      : undefined;
    const topic = isGroup ? groupOptions?.groupTopic || SAMPLE_GROUP_TOPICS[0] : undefined;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newChat: IMessageChat = {
      id,
      name,
      phoneOrHandle: name,
      avatarUrl: avatarUrl || (isGroup ? AVATARS.group : undefined),
      isUnknownSender: !isGroup ? groupOptions?.isUnknownSender ?? true : false,
      isGroup,
      groupActive: isGroup ? false : undefined,
      groupTopic: topic,
      groupMembers: members,
      voiceNotesEnabled: isGroup ? groupOptions?.voiceNotesEnabled !== false : undefined,
      defaultDeliveryStatus: 'delivered',
      unreadCount: 0,
      lastMessage: isGroup
        ? `Hey everyone! Kickstarting "${name}" on ${topic}.`
        : 'New iMessage conversation',
      date: 'Just now',
      messages: [
        {
          id: `im-div-${Date.now()}`,
          dateDivider: 'Today',
          sender: 'system',
          text: '',
          time: ''
        },
        ...(isGroup && members?.[0]
          ? [
              {
                id: `im-grp-init-${Date.now()}`,
                sender: 'other' as const,
                senderName: members[0].name,
                senderAvatar: members[0].avatar,
                text: `Hey everyone! Kickstarting "${name}" to discuss ${topic}.`,
                time: nowTime
              }
            ]
          : [])
      ]
    };

    const nextImList = [newChat, ...imessageChats];
    setImessageChats(nextImList);
    setSelectedIMessageChatId(id);
    setImessageScreen('conversation');
    void flushWorkspaceSave({
      imessageChats: nextImList,
      activeState: {
        currentApp: 'imessage',
        imessageScreen: 'conversation',
        selectedIMessageChatId: id
      }
    });
    if (isGroup) {
      void publishGroupRoom({
        appType: 'imessage',
        chatId: id,
        name,
        topic,
        avatar: newChat.avatarUrl,
        voiceNotesEnabled: newChat.voiceNotesEnabled,
        members,
        messages: newChat.messages
      });
    }
  };

  // ==================== TIKTOK HANDLERS ====================
  const handleSendTikTokMessage = async (
    text: string,
    sender: 'me' | 'other' = 'me',
    attachment?: any,
    replyTo?: ReplyReference,
    extra?: { isBigEmoji?: boolean }
  ) => {
    try {
      const targetChatId = selectedTikTokChatId;
      const activeChat = tiktokChats.find((c) => c.id === targetChatId);
      const msgTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const cleanedText = cleanHumanChatText(text);
      const msgContent =
        cleanedText ||
        (attachment?.type === 'audio' ? '🎤 Voice Note' : attachment ? '📷 Photo' : '');

      if (sender === 'me') {
        const allowed = await authorizeAndLogChatMessage(
          'tiktok',
          targetChatId,
          activeChat?.name || targetChatId,
          'me',
          msgContent,
          msgTime
        );
        if (!allowed) return;
      } else {
        syncThreadSnapshot('tiktok', targetChatId, activeChat?.name || targetChatId, [
          ...(activeChat?.messages || []),
          { id: `tt-${Date.now()}`, text: msgContent, sender, time: msgTime }
        ]);
      }

      if (soundEnabled) {
        if (sender === 'me') playSentSound();
        else playReceiveSound();
      }

      const defaultStatus = activeChat?.defaultDeliveryStatus || 'seen';
      const newMsg: TikTokMessage = {
        id: `tt-${Date.now()}`,
        sender,
        text: cleanedText,
        attachment,
        replyTo,
        isBigEmoji: extra?.isBigEmoji,
        time: msgTime,
        status: sender === 'me' ? defaultStatus : undefined
      };

      const needAutoDiv = shouldInsertTodayDivider(
        activeChat?.messages || [],
        activeChat?.autoCreateDivider
      );
      const autoDivMsg: TikTokMessage | null = needAutoDiv
        ? { id: `tt-div-auto-${Date.now()}`, text: '', dateDivider: `Today ${msgTime}`, sender: 'system', time: '' }
        : null;
      const appendedMsgs = autoDivMsg ? [autoDivMsg, newMsg] : [newMsg];
      const historyWithNewMsg = [...(activeChat?.messages || []), ...appendedMsgs];

      setTiktokChats((prev) =>
        prev.map((c) => {
          if (c.id !== targetChatId) return c;
          return {
            ...c,
            lastMessage: msgContent,
            date: 'Just now',
            unreadCount: sender !== 'me' ? (c.unreadCount || 0) + 1 : 0,
            messages: [...c.messages, ...appendedMsgs]
          };
        })
      );

      if (sender === 'me' && activeChat?.isGroup && activeChat.groupInviteCode) {
        syncSharedGroupMessage(activeChat.groupInviteCode, newMsg);
      }

      if (sender === 'me' && activeChat?.isGroup && activeChat.groupActive === true) {
        const members =
          activeChat.groupMembers && activeChat.groupMembers.length > 0
            ? activeChat.groupMembers
            : generateRandomGroupMembers(4);
        const topic = activeChat.groupTopic || SAMPLE_GROUP_TOPICS[0];

        void fetchGroupReplies({
          authToken,
          appType: 'tiktok',
          groupName: activeChat.name,
          groupTopic: topic,
          members,
          userMessage: msgContent,
          voiceNotesEnabled: activeChat.voiceNotesEnabled !== false,
          recentMessages: historyWithNewMsg.map((m) => ({
            id: m.id,
            sender: m.senderName || m.sender,
            senderName: m.senderName,
            text: m.text
          }))
        }).then((replies) => {
          replies.forEach((reply, idx) => {
            setTimeout(() => {
              if (soundEnabled) playReceiveSound();
              const voiceAttach =
                reply.isVoiceNote && activeChat.voiceNotesEnabled !== false
                  ? {
                      type: 'audio' as const,
                      url: 'voice-note',
                      duration: reply.duration || '0:08'
                    }
                  : undefined;

              const cleanReplyText = cleanHumanChatText(reply.text);
              const replyMsg: TikTokMessage = {
                id: `tt-grp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
                sender: 'other',
                senderName: reply.senderName,
                senderAvatar: reply.senderAvatar,
                text: cleanReplyText,
                attachment: voiceAttach,
                replyTo: reply.replyTo,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              };

              const st = bgStateRef.current;
              const isStillViewing =
                st.currentApp === 'tiktok' &&
                (st.isDesktopView || st.tiktokScreen === 'conversation') &&
                st.selectedTikTokChatId === targetChatId;

              setTiktokChats((prev) =>
                prev.map((c) => {
                  if (c.id !== targetChatId) return c;
                  const updatedMessages = [...c.messages, replyMsg];
                  syncThreadSnapshot('tiktok', targetChatId, c.name, updatedMessages);
                  return {
                    ...c,
                    lastMessage: voiceAttach
                      ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                      : `${reply.senderName.split(' ')[0]}: ${cleanReplyText}`,
                    date: 'Just now',
                    unreadCount: isStillViewing ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                    messages: updatedMessages
                  };
                })
              );
            }, 950 + idx * 1250);
          });
        });
        return;
      }

      const ttAutoReplyConfig = activeChat?.autoReply;
      if (sender === 'me' && ttAutoReplyConfig?.enabled && activeChat) {
        const delay = ttAutoReplyConfig.delayMs || 1400;
        const replyPromise = fetchContextualAutoReply({
          authToken,
          appType: 'tiktok',
          contactName: activeChat.name,
          userMessage: msgContent,
          config: ttAutoReplyConfig,
          recentMessages: historyWithNewMsg.map((m) => ({ sender: m.sender, text: m.text }))
        });
        const delayPromise = new Promise<void>((resolve) => setTimeout(resolve, delay));

        void Promise.all([replyPromise, delayPromise]).then(([replyText]) => {
          if (soundEnabled) playReceiveSound();
          const replyMsg: TikTokMessage = {
            id: `tt-auto-${Date.now()}`,
            sender: 'other',
            text: replyText,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };
          setTiktokChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetChatId) return c;
              const updatedMessages = [...c.messages, replyMsg];
              syncThreadSnapshot('tiktok', targetChatId, c.name, updatedMessages);
              return {
                ...c,
                lastMessage: replyMsg.text,
                date: 'Just now',
                messages: updatedMessages
              };
            })
          );
        });
      }
    } catch {
      showToast('Failed to send TikTok message.', '⚠️');
    }
  };

  const handleEditTikTokMessage = (messageId: string | number, updated: Partial<TikTokMessage>) => {
    if (soundEnabled) playPopSound();
    const nextTt = tiktokChats.map((c) => {
      if (c.id !== selectedTikTokChatId) return c;
      const updatedMessages = c.messages.map((m) =>
        m.id === messageId ? { ...m, ...updated, isEdited: true } : m
      );
      syncThreadSnapshot('tiktok', c.id, c.name, updatedMessages);
      const isLast = messageId === c.messages[c.messages.length - 1]?.id;
      const nextLast = (() => {
        if (!isLast) return c.lastMessage;
        if ('attachment' in updated) {
          if (updated.attachment) {
            return (updated.text ?? '').trim() || (updated.attachment.type === 'audio' ? '🎤 Voice Note' : '📷 Photo');
          }
          return updated.text ?? '';
        }
        return updated.text !== undefined ? (updated.text || c.lastMessage) : c.lastMessage;
      })();
      return {
        ...c,
        lastMessage: nextLast,
        messages: updatedMessages
      };
    });
    setTiktokChats(nextTt);
    void flushWorkspaceSave({ tiktokChats: nextTt });
  };

  const handleDeleteTikTokMessage = (messageId: string | number) => {
    requestDeleteConfirm(
      'Delete TikTok Message?',
      'Remove this message or divider from the conversation?',
      () => {
        if (soundEnabled) playPopSound();
        const nextTt = tiktokChats.map((c) => {
          if (c.id !== selectedTikTokChatId) return c;
          const filtered = c.messages.filter((m) => m.id !== messageId);
          syncThreadSnapshot('tiktok', c.id, c.name, filtered);
          const lastNonDiv = [...filtered].reverse().find((m) => !m.dateDivider && m.text);
          return {
            ...c,
            messages: filtered,
            lastMessage: lastNonDiv?.text || 'No messages'
          };
        });
        setTiktokChats(nextTt);
        void flushWorkspaceSave({ tiktokChats: nextTt });
        showToast('Message deleted', '🗑️');
      }
    );
  };

  const handleDeleteTikTokChat = (chatId: string) => {
    const targetTt = tiktokChats.find((c) => c.id === chatId);
    requestDeleteConfirm(
      'Delete TikTok Chat?',
      `Delete "${targetTt?.name || 'this chat'}" and all of its messages? This cannot be undone.`,
      () => {
        if (soundEnabled) playPopSound();
        const nextTt = tiktokChats.filter((c) => c.id !== chatId);
        setTiktokChats(nextTt);
        let nextSelectedTtId = selectedTikTokChatId;
        let nextTtScreen = tiktokScreen;
        if (selectedTikTokChatId === chatId) {
          nextSelectedTtId = nextTt[0]?.id || '';
          setSelectedTikTokChatId(nextSelectedTtId);
          nextTtScreen = 'inbox';
          setTiktokScreen('inbox');
        }
        if (authToken) {
          fetch(`/api/chats/tiktok/${encodeURIComponent(chatId)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` }
          }).catch(() => {});
        }
        void flushWorkspaceSave({
          tiktokChats: nextTt,
          activeState: {
            currentApp,
            tiktokScreen: nextTtScreen,
            selectedTikTokChatId: nextSelectedTtId
          }
        });
        showToast('Chat deleted', '🗑️');
      },
      'Delete Chat'
    );
  };

  const handleTogglePinTikTokChat = (chatId: string) => {
    if (soundEnabled) playPopSound();
    setTiktokChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, isPinned: !c.isPinned } : c))
    );
  };

  const handleAddTikTokDateDivider = (text: string) => {
    if (soundEnabled) playPopSound();
    const dividerMsg: TikTokMessage = {
      id: `tt-div-${Date.now()}`,
      text: '',
      dateDivider: text,
      sender: 'system',
      time: ''
    };
    setTiktokChats((prev) =>
      prev.map((c) =>
        c.id === selectedTikTokChatId ? { ...c, messages: [...c.messages, dividerMsg] } : c
      )
    );
  };

  const handleUpdateTikTokChat = (updated: Partial<TikTokChat>) => {
    if (soundEnabled) playPopSound();
    setTiktokChats((prev) =>
      prev.map((c) => {
        if (c.id !== selectedTikTokChatId) return c;
        const nextMessages = updated.defaultDeliveryStatus
          ? c.messages.map((m) =>
              m.sender === 'me' ? { ...m, status: updated.defaultDeliveryStatus } : m
            )
          : c.messages;
        return { ...c, ...updated, messages: nextMessages };
      })
    );
  };

  const handleCreateTikTokChat = (
    name: string,
    handle: string,
    avatarUrl: string,
    groupOptions?: {
      isGroup: boolean;
      groupTopic?: string;
      groupMembers?: User[];
      voiceNotesEnabled?: boolean;
    }
  ) => {
    if (soundEnabled) playPopSound();
    const id = `tt-chat-${Date.now()}`;
    const isGroup = Boolean(groupOptions?.isGroup);
    const members = isGroup
      ? groupOptions?.groupMembers?.length
        ? groupOptions.groupMembers
        : generateRandomGroupMembers(4)
      : undefined;
    const topic = isGroup ? groupOptions?.groupTopic || SAMPLE_GROUP_TOPICS[0] : undefined;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newChat: TikTokChat = {
      id,
      name,
      handle,
      avatarUrl: avatarUrl || pickUniqueAvatar(collectUsedAvatars(), name),
      storyRing: 'teal',
      isFollowed: false,
      isGroup,
      groupActive: isGroup ? false : undefined,
      groupTopic: topic,
      groupMembers: members,
      voiceNotesEnabled: isGroup ? groupOptions?.voiceNotesEnabled !== false : undefined,
      defaultDeliveryStatus: 'seen',
      unreadCount: 0,
      lastMessage: isGroup
        ? `Hey everyone! Talking about ${topic}.`
        : 'Say hi on TikTok!',
      date: 'Just now',
      messages: [
        {
          id: `tt-div-${Date.now()}`,
          dateDivider: `Today ${nowTime}`,
          sender: 'system',
          text: '',
          time: ''
        },
        ...(isGroup && members?.[0]
          ? [
              {
                id: `tt-grp-init-${Date.now()}`,
                sender: 'other' as const,
                senderName: members[0].name,
                senderAvatar: members[0].avatar,
                text: `Hey everyone! Kickstarting "${name}" on ${topic}.`,
                time: nowTime
              }
            ]
          : [])
      ]
    };

    const nextTtList = [newChat, ...tiktokChats];
    setTiktokChats(nextTtList);
    setSelectedTikTokChatId(id);
    setTiktokScreen('conversation');
    void flushWorkspaceSave({
      tiktokChats: nextTtList,
      activeState: {
        currentApp: 'tiktok',
        tiktokScreen: 'conversation',
        selectedTikTokChatId: id
      }
    });
    if (isGroup) {
      void publishGroupRoom({
        appType: 'tiktok',
        chatId: id,
        name,
        topic,
        avatar: newChat.avatarUrl,
        voiceNotesEnabled: newChat.voiceNotesEnabled,
        members,
        messages: newChat.messages
      });
    }
  };

  // ==================== TIKTOK (ANDROID) HANDLERS ====================
  const handleSendTikTokAndroidMessage = async (
    text: string,
    sender: 'me' | 'other' = 'me',
    attachment?: any,
    replyTo?: ReplyReference,
    extra?: { isBigEmoji?: boolean }
  ) => {
    try {
      const targetChatId = selectedTikTokAndroidChatId;
      const activeChat = tiktokAndroidChats.find((c) => c.id === targetChatId);
      const msgTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const cleanedText = cleanHumanChatText(text);
      const msgContent =
        cleanedText ||
        (attachment?.type === 'audio' ? '🎤 Voice Note' : attachment ? '📷 Photo' : '');

      if (sender === 'me') {
        const allowed = await authorizeAndLogChatMessage(
          'tiktok_android',
          targetChatId,
          activeChat?.name || targetChatId,
          'me',
          msgContent,
          msgTime
        );
        if (!allowed) return;
      } else {
        syncThreadSnapshot('tiktok_android', targetChatId, activeChat?.name || targetChatId, [
          ...(activeChat?.messages || []),
          { id: `tta-${Date.now()}`, text: msgContent, sender, time: msgTime }
        ]);
      }

      if (soundEnabled) {
        if (sender === 'me') playSentSound();
        else playReceiveSound();
      }

      const defaultStatus = activeChat?.defaultDeliveryStatus || 'seen';
      const newMsg: TikTokMessage = {
        id: `tta-${Date.now()}`,
        sender,
        text: cleanedText,
        attachment,
        replyTo,
        isBigEmoji: extra?.isBigEmoji,
        time: msgTime,
        status: sender === 'me' ? defaultStatus : undefined
      };

      const needAutoDiv = shouldInsertTodayDivider(
        activeChat?.messages || [],
        activeChat?.autoCreateDivider
      );
      const autoDivMsg: TikTokMessage | null = needAutoDiv
        ? { id: `tta-div-auto-${Date.now()}`, text: '', dateDivider: `Today ${msgTime}`, sender: 'system', time: '' }
        : null;
      const appendedMsgs = autoDivMsg ? [autoDivMsg, newMsg] : [newMsg];
      const historyWithNewMsg = [...(activeChat?.messages || []), ...appendedMsgs];

      setTiktokAndroidChats((prev) =>
        prev.map((c) => {
          if (c.id !== targetChatId) return c;
          return {
            ...c,
            lastMessage: msgContent,
            date: 'Just now',
            unreadCount: sender !== 'me' ? (c.unreadCount || 0) + 1 : 0,
            messages: [...c.messages, ...appendedMsgs]
          };
        })
      );

      if (sender === 'me' && activeChat?.isGroup && activeChat.groupInviteCode) {
        syncSharedGroupMessage(activeChat.groupInviteCode, newMsg);
      }

      if (sender === 'me' && activeChat?.isGroup && activeChat.groupActive === true) {
        const members =
          activeChat.groupMembers && activeChat.groupMembers.length > 0
            ? activeChat.groupMembers
            : generateRandomGroupMembers(4);
        const topic = activeChat.groupTopic || SAMPLE_GROUP_TOPICS[0];

        void fetchGroupReplies({
          authToken,
          appType: 'tiktok_android',
          groupName: activeChat.name,
          groupTopic: topic,
          members,
          userMessage: msgContent,
          voiceNotesEnabled: activeChat.voiceNotesEnabled !== false,
          recentMessages: historyWithNewMsg.map((m) => ({
            id: m.id,
            sender: m.senderName || m.sender,
            senderName: m.senderName,
            text: m.text
          }))
        }).then((replies) => {
          replies.forEach((reply, idx) => {
            setTimeout(() => {
              if (soundEnabled) playReceiveSound();
              const voiceAttach =
                reply.isVoiceNote && activeChat.voiceNotesEnabled !== false
                  ? {
                      type: 'audio' as const,
                      url: 'voice-note',
                      duration: reply.duration || '0:08'
                    }
                  : undefined;

              const cleanReplyText = cleanHumanChatText(reply.text);
              const replyMsg: TikTokMessage = {
                id: `tta-grp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
                sender: 'other',
                senderName: reply.senderName,
                senderAvatar: reply.senderAvatar,
                text: cleanReplyText,
                attachment: voiceAttach,
                replyTo: reply.replyTo,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              };

              const st = bgStateRef.current;
              const isStillViewing =
                st.currentApp === 'tiktok_android' &&
                (st.isDesktopView || st.tiktokAndroidScreen === 'conversation') &&
                st.selectedTikTokAndroidChatId === targetChatId;

              setTiktokAndroidChats((prev) =>
                prev.map((c) => {
                  if (c.id !== targetChatId) return c;
                  const updatedMessages = [...c.messages, replyMsg];
                  syncThreadSnapshot('tiktok_android', targetChatId, c.name, updatedMessages);
                  return {
                    ...c,
                    lastMessage: voiceAttach
                      ? `${reply.senderName.split(' ')[0]}: 🎤 Voice note`
                      : `${reply.senderName.split(' ')[0]}: ${cleanReplyText}`,
                    date: 'Just now',
                    unreadCount: isStillViewing ? c.unreadCount || 0 : (c.unreadCount || 0) + 1,
                    messages: updatedMessages
                  };
                })
              );
            }, 950 + idx * 1250);
          });
        });
        return;
      }

      const ttaAutoReplyConfig = activeChat?.autoReply;
      if (sender === 'me' && ttaAutoReplyConfig?.enabled && activeChat) {
        const delay = ttaAutoReplyConfig.delayMs || 1400;
        const replyPromise = fetchContextualAutoReply({
          authToken,
          appType: 'tiktok_android',
          contactName: activeChat.name,
          userMessage: msgContent,
          config: ttaAutoReplyConfig,
          recentMessages: historyWithNewMsg.map((m) => ({ sender: m.sender, text: m.text }))
        });
        const delayPromise = new Promise<void>((resolve) => setTimeout(resolve, delay));

        void Promise.all([replyPromise, delayPromise]).then(([replyText]) => {
          if (soundEnabled) playReceiveSound();
          const replyMsg: TikTokMessage = {
            id: `tta-auto-${Date.now()}`,
            sender: 'other',
            text: replyText,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };
          setTiktokAndroidChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetChatId) return c;
              const updatedMessages = [...c.messages, replyMsg];
              syncThreadSnapshot('tiktok_android', targetChatId, c.name, updatedMessages);
              return {
                ...c,
                lastMessage: replyMsg.text,
                date: 'Just now',
                messages: updatedMessages
              };
            })
          );
        });
      }
    } catch {
      showToast('Failed to send TikTok Android message.', '⚠️');
    }
  };

  const handleEditTikTokAndroidMessage = (messageId: string | number, updated: Partial<TikTokMessage>) => {
    if (soundEnabled) playPopSound();
    const nextTta = tiktokAndroidChats.map((c) => {
      if (c.id !== selectedTikTokAndroidChatId) return c;
      const updatedMessages = c.messages.map((m) =>
        m.id === messageId ? { ...m, ...updated, isEdited: true } : m
      );
      syncThreadSnapshot('tiktok_android', c.id, c.name, updatedMessages);
      const isLast = messageId === c.messages[c.messages.length - 1]?.id;
      const nextLast = (() => {
        if (!isLast) return c.lastMessage;
        if ('attachment' in updated) {
          if (updated.attachment) {
            return (updated.text ?? '').trim() || (updated.attachment.type === 'audio' ? '🎤 Voice Note' : '📷 Photo');
          }
          return updated.text ?? '';
        }
        return updated.text !== undefined ? (updated.text || c.lastMessage) : c.lastMessage;
      })();
      return {
        ...c,
        lastMessage: nextLast,
        messages: updatedMessages
      };
    });
    setTiktokAndroidChats(nextTta);
    void flushWorkspaceSave({ tiktokAndroidChats: nextTta });
  };

  const handleDeleteTikTokAndroidMessage = (messageId: string | number) => {
    requestDeleteConfirm(
      'Delete TikTok Message?',
      'Remove this message or divider from the conversation?',
      () => {
        if (soundEnabled) playPopSound();
        const nextTta = tiktokAndroidChats.map((c) => {
          if (c.id !== selectedTikTokAndroidChatId) return c;
          const filtered = c.messages.filter((m) => m.id !== messageId);
          syncThreadSnapshot('tiktok_android', c.id, c.name, filtered);
          const lastNonDiv = [...filtered].reverse().find((m) => !m.dateDivider && m.text);
          return {
            ...c,
            messages: filtered,
            lastMessage: lastNonDiv?.text || 'No messages'
          };
        });
        setTiktokAndroidChats(nextTta);
        void flushWorkspaceSave({ tiktokAndroidChats: nextTta });
        showToast('Message deleted', '🗑️');
      }
    );
  };

  const handleDeleteTikTokAndroidChat = (chatId: string) => {
    const targetTta = tiktokAndroidChats.find((c) => c.id === chatId);
    requestDeleteConfirm(
      'Delete TikTok Chat?',
      `Delete "${targetTta?.name || 'this chat'}" and all of its messages? This cannot be undone.`,
      () => {
        if (soundEnabled) playPopSound();
        const nextTta = tiktokAndroidChats.filter((c) => c.id !== chatId);
        setTiktokAndroidChats(nextTta);
        let nextSelectedTtaId = selectedTikTokAndroidChatId;
        let nextTtaScreen = tiktokAndroidScreen;
        if (selectedTikTokAndroidChatId === chatId) {
          nextSelectedTtaId = nextTta[0]?.id || '';
          setSelectedTikTokAndroidChatId(nextSelectedTtaId);
          nextTtaScreen = 'inbox';
          setTiktokAndroidScreen('inbox');
        }
        if (authToken) {
          fetch(`/api/chats/tiktok_android/${encodeURIComponent(chatId)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authToken}` }
          }).catch(() => {});
        }
        void flushWorkspaceSave({
          tiktokAndroidChats: nextTta,
          activeState: {
            currentApp,
            tiktokAndroidScreen: nextTtaScreen,
            selectedTikTokAndroidChatId: nextSelectedTtaId
          }
        });
        showToast('Chat deleted', '🗑️');
      },
      'Delete Chat'
    );
  };

  const handleTogglePinTikTokAndroidChat = (chatId: string) => {
    if (soundEnabled) playPopSound();
    setTiktokAndroidChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, isPinned: !c.isPinned } : c))
    );
  };

  const handleAddTikTokAndroidDateDivider = (text: string) => {
    if (soundEnabled) playPopSound();
    const dividerMsg: TikTokMessage = {
      id: `tta-div-${Date.now()}`,
      text: '',
      dateDivider: text,
      sender: 'system',
      time: ''
    };
    setTiktokAndroidChats((prev) =>
      prev.map((c) =>
        c.id === selectedTikTokAndroidChatId ? { ...c, messages: [...c.messages, dividerMsg] } : c
      )
    );
  };

  const handleUpdateTikTokAndroidChat = (updated: Partial<TikTokChat>) => {
    if (soundEnabled) playPopSound();
    setTiktokAndroidChats((prev) =>
      prev.map((c) => {
        if (c.id !== selectedTikTokAndroidChatId) return c;
        const nextMessages = updated.defaultDeliveryStatus
          ? c.messages.map((m) =>
              m.sender === 'me' ? { ...m, status: updated.defaultDeliveryStatus } : m
            )
          : c.messages;
        return { ...c, ...updated, messages: nextMessages };
      })
    );
  };

  const handleCreateTikTokAndroidChat = (
    name: string,
    handle: string,
    avatarUrl: string,
    groupOptions?: {
      isGroup: boolean;
      groupTopic?: string;
      groupMembers?: User[];
      voiceNotesEnabled?: boolean;
    }
  ) => {
    if (soundEnabled) playPopSound();
    const id = `tta-chat-${Date.now()}`;
    const isGroup = Boolean(groupOptions?.isGroup);
    const members = isGroup
      ? groupOptions?.groupMembers?.length
        ? groupOptions.groupMembers
        : generateRandomGroupMembers(4)
      : undefined;
    const topic = isGroup ? groupOptions?.groupTopic || SAMPLE_GROUP_TOPICS[0] : undefined;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newChat: TikTokChat = {
      id,
      name,
      handle,
      avatarUrl: avatarUrl || pickUniqueAvatar(collectUsedAvatars(), name),
      storyRing: 'teal',
      isFollowed: false,
      isGroup,
      groupActive: isGroup ? false : undefined,
      groupTopic: topic,
      groupMembers: members,
      voiceNotesEnabled: isGroup ? groupOptions?.voiceNotesEnabled !== false : undefined,
      defaultDeliveryStatus: 'seen',
      unreadCount: 0,
      lastMessage: isGroup
        ? `Hey everyone! Talking about ${topic}.`
        : 'Say hi on TikTok!',
      date: 'Just now',
      messages: [
        {
          id: `tta-div-${Date.now()}`,
          dateDivider: `Today ${nowTime}`,
          sender: 'system',
          text: '',
          time: ''
        },
        ...(isGroup && members?.[0]
          ? [
              {
                id: `tta-grp-init-${Date.now()}`,
                sender: 'other' as const,
                senderName: members[0].name,
                senderAvatar: members[0].avatar,
                text: `Hey everyone! Kickstarting "${name}" on ${topic}.`,
                time: nowTime
              }
            ]
          : [])
      ]
    };

    const nextTtAndroidList = [newChat, ...tiktokAndroidChats];
    setTiktokAndroidChats(nextTtAndroidList);
    setSelectedTikTokAndroidChatId(id);
    setTiktokAndroidScreen('conversation');
    void flushWorkspaceSave({
      tiktokAndroidChats: nextTtAndroidList,
      activeState: {
        currentApp: 'tiktok_android',
        tiktokAndroidScreen: 'conversation',
        selectedTikTokAndroidChatId: id
      }
    });
    if (isGroup) {
      void publishGroupRoom({
        appType: 'tiktok_android',
        chatId: id,
        name,
        topic,
        avatar: newChat.avatarUrl,
        voiceNotesEnabled: newChat.voiceNotesEnabled,
        members,
        messages: newChat.messages
      });
    }
  };

  // Messenger update conversation details (such as wallpaper, defaultDeliveryStatus, group topic, members, voice notes)
  const handleUpdateMessengerConversation = (updated: Partial<Conversation>) => {
    if (soundEnabled) {
      playPopSound();
    }
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== selectedChatId) return c;
        const nextMessages = updated.defaultDeliveryStatus
          ? c.messages.map((m) =>
              m.sender === 'me' ? { ...m, status: updated.defaultDeliveryStatus } : m
            )
          : c.messages;
        return { ...c, ...updated, messages: nextMessages };
      })
    );
  };

  // Messenger create custom user & chat handler
  const handleCreateCustomMessengerUser = (user: User, initialMessage?: string) => {
    if (soundEnabled) {
      playPopSound();
    }
    const newConv: Conversation = {
      id: user.id,
      participant: user,
      title: user.name,
      lastMessage: initialMessage || 'Say hi 👋',
      lastMessageTime: 'Just now',
      unreadCount: 0,
      messages: [
        {
          id: `div-${Date.now()}`,
          text: '',
          dateDivider: 'TODAY',
          sender: 'system',
          time: ''
        },
        {
          id: `msg-${Date.now()}`,
          text: initialMessage || `👋 Say hello to ${user.name}!`,
          sender: initialMessage ? 'me' : 'system',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]
    };
    const nextConvs = [newConv, ...conversations];
    setConversations(nextConvs);
    setSelectedChatId(user.id);
    setCurrentScreen('conversation');
    setShowComposeModal(false);
    void flushWorkspaceSave({
      conversations: nextConvs,
      activeState: {
        currentApp: 'messenger',
        currentScreen: 'conversation',
        selectedChatId: user.id
      }
    });
  };

  // Messenger create active group chat handler
  const handleCreateMessengerGroup = (options: {
    name: string;
    avatar: string;
    topic: string;
    members: User[];
    voiceNotesEnabled: boolean;
    initialMessage?: string;
  }) => {
    if (soundEnabled) {
      playPopSound();
    }
    const groupId = `grp-${Date.now()}`;
    const members = options.members.length > 0 ? options.members : generateRandomGroupMembers(4);
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const starterMsg: Message = options.initialMessage
      ? {
          id: `msg-${Date.now()}`,
          text: cleanHumanChatText(options.initialMessage),
          sender: 'me',
          time: nowTime,
          timestamp: Date.now()
        }
      : {
          id: `msg-${Date.now()}`,
          text: `Hey everyone! Glad we started "${options.name}" to discuss ${options.topic}.`,
          sender: `member-0-${members[0].name.toLowerCase().replace(/\s+/g, '-')}`,
          senderName: members[0].name,
          senderAvatar: members[0].avatar,
          time: nowTime,
          timestamp: Date.now()
        };

    const newConv: Conversation = {
      id: groupId,
      participant: {
        id: groupId,
        name: options.name,
        handle: `@${options.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}`,
        avatar: options.avatar || AVATARS.group,
        isOnline: true,
        lastSeen: `${members.length + 1} members · paused`
      },
      isGroup: true,
      groupActive: false,
      groupTopic: options.topic,
      groupMembers: members,
      voiceNotesEnabled: options.voiceNotesEnabled,
      title: options.name,
      lastMessage: starterMsg.text,
      lastMessageTime: 'Just now',
      unreadCount: 0,
      messages: [
        {
          id: `div-${Date.now()}`,
          text: '',
          dateDivider: 'TODAY',
          sender: 'system',
          time: ''
        },
        starterMsg
      ]
    };
    const nextConvs = [newConv, ...conversations];
    setConversations(nextConvs);
    setSelectedChatId(groupId);
    setCurrentScreen('conversation');
    setShowComposeModal(false);
    void flushWorkspaceSave({
      conversations: nextConvs,
      activeState: {
        currentApp: 'messenger',
        currentScreen: 'conversation',
        selectedChatId: groupId
      }
    });
    void publishGroupRoom({
      appType: 'messenger',
      chatId: groupId,
      name: options.name,
      topic: options.topic,
      avatar: newConv.participant.avatar,
      voiceNotesEnabled: options.voiceNotesEnabled,
      members,
      messages: newConv.messages
    });
    showToast(`Group "${options.name}" created (paused until enabled)!`, '👥');
  };

  // Messenger create broadcast channel handler
  const handleCreateMessengerChannel = (options: {
    name: string;
    avatar: string;
    description: string;
    initialPost?: string;
    members?: User[];
  }) => {
    if (soundEnabled) {
      playPopSound();
    }
    const chId = `ch-${Date.now()}`;
    const members = options.members || [];
    const subs = Math.max(Math.floor(150 + Math.random() * 850), members.length);
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const postText = cleanHumanChatText(
      options.initialPost || `Welcome to ${options.name}! Broadcast updates and live streams will be posted here.`
    );
    const newConv: Conversation = {
      id: chId,
      participant: {
        id: chId,
        name: options.name,
        handle: `@${options.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
        avatar: options.avatar || AVATARS.group,
        isOnline: true,
        lastSeen: `${subs} subscribers`
      },
      isChannel: true,
      channelDescription: options.description,
      subscribersCount: subs,
      groupMembers: members,
      title: options.name,
      lastMessage: postText,
      lastMessageTime: 'Just now',
      unreadCount: 0,
      messages: [
        {
          id: `div-${Date.now()}`,
          text: '',
          dateDivider: 'TODAY',
          sender: 'system',
          time: ''
        },
        {
          id: `ch-msg-${Date.now()}`,
          text: postText,
          sender: 'me',
          time: nowTime,
          timestamp: Date.now(),
          viewsCount: Math.floor(140 + Math.random() * 460),
          status: 'read'
        }
      ]
    };
    const nextConvs = [newConv, ...conversations];
    setConversations(nextConvs);
    setSelectedChatId(chId);
    setCurrentScreen('conversation');
    setShowComposeModal(false);
    void flushWorkspaceSave({
      conversations: nextConvs,
      activeState: {
        currentApp: 'messenger',
        currentScreen: 'conversation',
        selectedChatId: chId
      }
    });
    showToast(`Broadcast channel "${options.name}" created!`, '📢');
  };

  // Add emoji reaction in Messenger
  const handleAddReaction = (messageId: number | string, emoji: string) => {
    if (soundEnabled) {
      playPopSound();
    }
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id === selectedChatId) {
          return {
            ...conv,
            messages: conv.messages.map((m) =>
              m.id === messageId ? { ...m, reaction: emoji } : m
            )
          };
        }
        return conv;
      })
    );
  };

  // Post a new story & track live story views (Messenger, WhatsApp, WhatsApp Android, Telegram, Telegram Android)
  const handleCreateStory = (
    newStory: Story,
    targetApp: 'messenger' | 'whatsapp' | 'whatsapp_android' | 'telegram' | 'telegram_android' = 'messenger'
  ) => {
    if (soundEnabled) {
      playPopSound();
    }
    setCreateStoryTarget(null);
    if (targetApp === 'whatsapp') {
      const nextWaStories = [newStory, ...whatsappStories];
      setWhatsappStories(nextWaStories);
      void flushWorkspaceSave({ whatsappStories: nextWaStories });
      return;
    }
    if (targetApp === 'whatsapp_android') {
      const nextWaaStories = [newStory, ...whatsappAndroidStories];
      setWhatsappAndroidStories(nextWaaStories);
      void flushWorkspaceSave({ whatsappAndroidStories: nextWaaStories });
      return;
    }
    if (targetApp === 'telegram') {
      const nextTgStories = [newStory, ...telegramStories];
      setTelegramStories(nextTgStories);
      void flushWorkspaceSave({ telegramStories: nextTgStories });
      return;
    }
    if (targetApp === 'telegram_android') {
      const nextTgaStories = [newStory, ...telegramAndroidStories];
      setTelegramAndroidStories(nextTgaStories);
      void flushWorkspaceSave({ telegramAndroidStories: nextTgaStories });
      return;
    }
    const nextStories = [newStory, ...stories];
    setStories(nextStories);
    void flushWorkspaceSave({ stories: nextStories });
  };

  const handleAutoGenerateStories = (
    targetApp: 'messenger' | 'whatsapp' | 'whatsapp_android' | 'telegram' | 'telegram_android' = 'messenger'
  ) => {
    if (soundEnabled) playPopSound();
    const usedAvatars = collectUsedAvatars();

    if (targetApp === 'whatsapp') {
      const pool: User[] = [
        ...whatsappChats
          .filter((c) => !c.isGroup && !c.isChannel && c.avatarUrl)
          .map((c) => ({
            id: c.id,
            name: c.name,
            handle: `@${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'user'}`,
            avatar: c.avatarUrl || AVATARS.rec1,
            isOnline: true
          })),
        ...conversations.filter((c) => !c.isGroup && !c.isChannel).map((c) => c.participant),
        ...recommendedFriends,
        ...moreUsers
      ];
      const excludeNames = [personalUser.name, ...whatsappStories.map((s) => s.user.name)];
      const batch = generateFriendStoriesBatch(pool, 4, excludeNames, usedAvatars);
      const nextWaStories = [...batch, ...whatsappStories];
      setWhatsappStories(nextWaStories);
      void flushWorkspaceSave({ whatsappStories: nextWaStories });
      showToast(`Added ${batch.length} WhatsApp status stories!`, '✨');
      return;
    }

    if (targetApp === 'whatsapp_android') {
      const pool: User[] = [
        ...whatsappAndroidChats
          .filter((c) => !c.isGroup && !c.isChannel && c.avatarUrl)
          .map((c) => ({
            id: c.id,
            name: c.name,
            handle: `@${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'user'}`,
            avatar: c.avatarUrl || AVATARS.rec1,
            isOnline: true
          })),
        ...conversations.filter((c) => !c.isGroup && !c.isChannel).map((c) => c.participant),
        ...recommendedFriends,
        ...moreUsers
      ];
      const excludeNames = [personalUser.name, ...whatsappAndroidStories.map((s) => s.user.name)];
      const batch = generateFriendStoriesBatch(pool, 4, excludeNames, usedAvatars);
      const nextWaaStories = [...batch, ...whatsappAndroidStories];
      setWhatsappAndroidStories(nextWaaStories);
      void flushWorkspaceSave({ whatsappAndroidStories: nextWaaStories });
      showToast(`Added ${batch.length} WhatsApp status stories!`, '✨');
      return;
    }

    if (targetApp === 'telegram') {
      const pool: User[] = [
        ...telegramChats
          .filter((c) => !c.isGroup && !c.isChannel && c.avatarUrl)
          .map((c) => ({
            id: c.id,
            name: c.name,
            handle: `@${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'user'}`,
            avatar: c.avatarUrl || AVATARS.rec1,
            isOnline: true
          })),
        ...conversations.filter((c) => !c.isGroup && !c.isChannel).map((c) => c.participant),
        ...recommendedFriends,
        ...moreUsers
      ];
      const excludeNames = [personalUser.name, ...telegramStories.map((s) => s.user.name)];
      const batch = generateFriendStoriesBatch(pool, 4, excludeNames, usedAvatars);
      const nextTgStories = [...batch, ...telegramStories];
      setTelegramStories(nextTgStories);
      void flushWorkspaceSave({ telegramStories: nextTgStories });
      showToast(`Added ${batch.length} Telegram friend stories!`, '✨');
      return;
    }

    if (targetApp === 'telegram_android') {
      const pool: User[] = [
        ...telegramAndroidChats
          .filter((c) => !c.isGroup && !c.isChannel && c.avatarUrl)
          .map((c) => ({
            id: c.id,
            name: c.name,
            handle: `@${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'user'}`,
            avatar: c.avatarUrl || AVATARS.rec1,
            isOnline: true
          })),
        ...conversations.filter((c) => !c.isGroup && !c.isChannel).map((c) => c.participant),
        ...recommendedFriends,
        ...moreUsers
      ];
      const excludeNames = [personalUser.name, ...telegramAndroidStories.map((s) => s.user.name)];
      const batch = generateFriendStoriesBatch(pool, 4, excludeNames, usedAvatars);
      const nextTgaStories = [...batch, ...telegramAndroidStories];
      setTelegramAndroidStories(nextTgaStories);
      void flushWorkspaceSave({ telegramAndroidStories: nextTgaStories });
      showToast(`Added ${batch.length} Telegram Android stories!`, '✨');
      return;
    }

    const pool: User[] = [
      ...conversations.filter((c) => !c.isGroup && !c.isChannel).map((c) => c.participant),
      ...recommendedFriends,
      ...moreUsers
    ];
    const excludeNames = [personalUser.name, ...stories.map((s) => s.user.name)];
    const batch = generateFriendStoriesBatch(pool, 4, excludeNames, usedAvatars);
    const nextStories = [batch, ...stories].flat();
    setStories(nextStories);
    void flushWorkspaceSave({ stories: nextStories });
    showToast(`Added ${batch.length} friends' stories!`, '✨');
  };

  const handleAutoGenerateUsersAndChats = useCallback(
    (target: AppType | 'all' = currentApp, countPerApp = 2, silent = false) => {
      const targetApps: AppType[] =
        target === 'all'
          ? [
              'messenger',
              'whatsapp',
              'telegram',
              'imessage',
              'tiktok',
              'whatsapp_android',
              'tiktok_android',
              'telegram_android'
            ]
          : [target];

      const usedAvatars = collectUsedAvatars();
      const existingNames = new Set<string>(
        [
          personalUser.name,
          ...conversations.map((c) => c.title),
          ...whatsappChats.map((c) => c.name),
          ...telegramChats.map((c) => c.name),
          ...imessageChats.map((c) => c.name),
          ...tiktokChats.map((c) => c.name),
          ...whatsappAndroidChats.map((c) => c.name),
          ...tiktokAndroidChats.map((c) => c.name),
          ...telegramAndroidChats.map((c) => c.name),
          ...recommendedFriends.map((u) => u.name),
          ...moreUsers.map((u) => u.name)
        ]
          .filter(Boolean)
          .map((n) => n.trim().toLowerCase())
      );

      let addedUsersCount = 0;
      const newDiscoveryUsers: User[] = [];
      let nextConversations = conversations;
      let nextWhatsappChats = whatsappChats;
      let nextTelegramChats = telegramChats;
      let nextImessageChats = imessageChats;
      let nextTiktokChats = tiktokChats;
      let nextWhatsappAndroidChats = whatsappAndroidChats;
      let nextTiktokAndroidChats = tiktokAndroidChats;
      let nextTelegramAndroidChats = telegramAndroidChats;

      const patch: {
        conversations?: Conversation[];
        whatsappChats?: WhatsAppChat[];
        telegramChats?: TelegramChat[];
        imessageChats?: IMessageChat[];
        tiktokChats?: TikTokChat[];
        whatsappAndroidChats?: WhatsAppChat[];
        tiktokAndroidChats?: TikTokChat[];
        telegramAndroidChats?: TelegramChat[];
        recommendedFriends?: User[];
        moreUsers?: User[];
      } = {};

      for (const app of targetApps) {
        const batch = generateAutoChatsForApp(
          app,
          countPerApp,
          Array.from(existingNames),
          usedAvatars,
          personalUser.name
        );

        batch.users.forEach((u) => {
          existingNames.add(u.name.trim().toLowerCase());
          if (u.avatar) usedAvatars.push(u.avatar);
          newDiscoveryUsers.push(u);
        });
        addedUsersCount += batch.users.length;

        if (app === 'messenger' && batch.conversations.length > 0) {
          nextConversations = [...batch.conversations, ...nextConversations];
          patch.conversations = nextConversations;
        } else if (app === 'whatsapp' && batch.whatsappChats.length > 0) {
          nextWhatsappChats = [...batch.whatsappChats, ...nextWhatsappChats];
          patch.whatsappChats = nextWhatsappChats;
        } else if (app === 'telegram' && batch.telegramChats.length > 0) {
          nextTelegramChats = [...batch.telegramChats, ...nextTelegramChats];
          patch.telegramChats = nextTelegramChats;
        } else if (app === 'imessage' && batch.imessageChats.length > 0) {
          nextImessageChats = [...batch.imessageChats, ...nextImessageChats];
          patch.imessageChats = nextImessageChats;
        } else if (app === 'tiktok' && batch.tiktokChats.length > 0) {
          nextTiktokChats = [...batch.tiktokChats, ...nextTiktokChats];
          patch.tiktokChats = nextTiktokChats;
        } else if (app === 'whatsapp_android' && batch.whatsappChats.length > 0) {
          nextWhatsappAndroidChats = [...batch.whatsappChats, ...nextWhatsappAndroidChats];
          patch.whatsappAndroidChats = nextWhatsappAndroidChats;
        } else if (app === 'tiktok_android' && batch.tiktokChats.length > 0) {
          nextTiktokAndroidChats = [...batch.tiktokChats, ...nextTiktokAndroidChats];
          patch.tiktokAndroidChats = nextTiktokAndroidChats;
        } else if (app === 'telegram_android' && batch.telegramChats.length > 0) {
          nextTelegramAndroidChats = [...batch.telegramChats, ...nextTelegramAndroidChats];
          patch.telegramAndroidChats = nextTelegramAndroidChats;
        }
      }

      if (patch.conversations) setConversations(patch.conversations);
      if (patch.whatsappChats) setWhatsappChats(patch.whatsappChats);
      if (patch.telegramChats) setTelegramChats(patch.telegramChats);
      if (patch.imessageChats) setImessageChats(patch.imessageChats);
      if (patch.tiktokChats) setTiktokChats(patch.tiktokChats);
      if (patch.whatsappAndroidChats) setWhatsappAndroidChats(patch.whatsappAndroidChats);
      if (patch.tiktokAndroidChats) setTiktokAndroidChats(patch.tiktokAndroidChats);
      if (patch.telegramAndroidChats) setTelegramAndroidChats(patch.telegramAndroidChats);

      if (newDiscoveryUsers.length > 0) {
        const nextRecs = [...newDiscoveryUsers.slice(0, 3), ...recommendedFriends].slice(0, 8);
        const nextMore = [...newDiscoveryUsers, ...moreUsers].slice(0, 12);
        setRecommendedFriends(nextRecs);
        setMoreUsers(nextMore);
        patch.recommendedFriends = nextRecs;
        patch.moreUsers = nextMore;
      }

      if (Object.keys(patch).length > 0) {
        if (soundEnabled && !silent) playPopSound();
        void flushWorkspaceSave(patch);
        if (!silent) {
          showToast(
            target === 'all'
              ? `Auto-generated ${addedUsersCount} users & chats across all 8 apps!`
              : `Auto-generated ${addedUsersCount} random users & chats!`,
            '✨'
          );
        }
      }
    },
    [
      currentApp,
      collectUsedAvatars,
      personalUser.name,
      conversations,
      whatsappChats,
      telegramChats,
      imessageChats,
      tiktokChats,
      whatsappAndroidChats,
      tiktokAndroidChats,
      telegramAndroidChats,
      recommendedFriends,
      moreUsers,
      soundEnabled,
      flushWorkspaceSave
    ]
  );

  // Cooldown-locked interval when Live Auto-Generate Chats is toggled ON
  useEffect(() => {
    if (!autoGenerateChatsEnabled || !authToken || !authUser?.uid) return;
    const interval = setInterval(() => {
      const now = Date.now();
      if (now - lastAutoChatGenAtRef.current < 45_000) return;
      lastAutoChatGenAtRef.current = now;
      handleAutoGenerateUsersAndChats(currentApp, 1, true);
    }, 50_000);
    return () => clearInterval(interval);
  }, [autoGenerateChatsEnabled, authToken, authUser?.uid, currentApp, handleAutoGenerateUsersAndChats]);

  const handleCreateSmartConversation = useCallback(
    (payload: SmartCreatorFinalPayload) => {
      const now = Date.now();
      const targetApp = payload.appType;
      const targetAppUser = getPersonalUserForApp(targetApp);
      const targetExistingId = payload.targetExistingChatId;
      const newChatId = targetExistingId || `smart-${targetApp}-${now}`;
      const lastItem = payload.messages[payload.messages.length - 1];
      const lastPreview =
        lastItem?.attachment?.type === 'image' && (!lastItem.text || !lastItem.text.trim())
          ? '📷 Photo'
          : lastItem?.text || 'New conversation';
      const lastTime = lastItem?.time || 'Now';
      const firstHasDivider = Boolean(payload.messages[0]?.dateDivider);
      const starterDivider = getStarterDateDivider(targetApp, whatsappAutoAbbreviateDivider);

      const normalizeDivider = (div?: string): string | undefined => {
        if (!div) return undefined;
        return targetApp === 'whatsapp' && whatsappAutoAbbreviateDivider
          ? abbreviateDateDividerText(div, false)
          : div;
      };

      const newContactUser: User = {
        id: newChatId,
        name: payload.contactName,
        handle: `@${payload.contactName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'contact'}`,
        avatar: payload.contactAvatar,
        bio: payload.contactDescription,
        isOnline: true,
        lastSeen: 'Active recently'
      };

      const nextRecs = [
        newContactUser,
        ...recommendedFriends.filter((u) => u.name.toLowerCase() !== payload.contactName.toLowerCase())
      ].slice(0, 10);
      setRecommendedFriends(nextRecs);

      if (targetApp === 'messenger') {
        const existingConv = targetExistingId
          ? conversations.find((c) => c.id === targetExistingId)
          : undefined;
        const mappedMessages: Message[] = [];
        if (
          !firstHasDivider &&
          (!existingConv ||
            !existingConv.messages.some((m) => typeof m.dateDivider === 'string' && m.dateDivider.trim()))
        ) {
          mappedMessages.push({
            id: `smart-div-init-${now}`,
            text: '',
            sender: 'system',
            time: '',
            dateDivider: starterDivider
          });
        }
        payload.messages.forEach((m, idx) => {
          const div = normalizeDivider(m.dateDivider);
          if (div) {
            mappedMessages.push({
              id: `smart-div-${now}-${idx}`,
              text: '',
              sender: 'system',
              time: '',
              dateDivider: div
            });
          }
          mappedMessages.push({
            id: m.id || `smart-m-${now}-${idx}`,
            text: m.text,
            sender: m.sender === 'me' ? 'me' : existingConv?.participant.id || newChatId,
            senderName: m.sender === 'me' ? payload.representedName : existingConv?.participant.name || payload.contactName,
            senderAvatar: m.sender === 'me' ? targetAppUser.avatar : existingConv?.participant.avatar || payload.contactAvatar,
            time: m.time,
            timestamp: now - (payload.messages.length - idx) * 60000,
            attachment: m.attachment,
            reaction: m.reaction,
            status: m.status,
            isRead: m.status === 'read'
          });
        });

        const updated = existingConv
          ? conversations.map((c) =>
              c.id === existingConv.id
                ? {
                    ...c,
                    lastMessage: lastPreview,
                    lastMessageTime: lastTime,
                    isSimulated: true,
                    messages: [...c.messages, ...mappedMessages]
                  }
                : c
            )
          : [
              {
                id: newChatId,
                participant: newContactUser,
                title: payload.contactName,
                lastMessage: lastPreview,
                lastMessageTime: lastTime,
                unreadCount: 0,
                unread: false,
                defaultDeliveryStatus: payload.defaultDeliveryStatus,
                isSimulated: true,
                messages: mappedMessages
              } as Conversation,
              ...conversations
            ];
        setConversations(updated);
        setSelectedChatId(existingConv?.id || newChatId);
        setCurrentApp('messenger');
        setCurrentScreen('conversation');
        setShowSmartCreatorPage(false);
        setSmartCreatorTargetChat(null);
        void flushWorkspaceSave({
          conversations: updated,
          recommendedFriends: nextRecs,
          activeState: {
            currentApp: 'messenger',
            currentScreen: 'conversation',
            selectedChatId: existingConv?.id || newChatId
          }
        });
      } else if (targetApp === 'whatsapp' || targetApp === 'whatsapp_android') {
        const list = targetApp === 'whatsapp' ? whatsappChats : whatsappAndroidChats;
        const existingChat = targetExistingId
          ? list.find((c) => c.id === targetExistingId)
          : undefined;
        const mappedMessages: WhatsAppMessage[] = [];
        if (
          !firstHasDivider &&
          (!existingChat ||
            !existingChat.messages.some((m) => typeof m.dateDivider === 'string' && m.dateDivider.trim()))
        ) {
          mappedMessages.push({
            id: `smart-div-init-${now}`,
            text: '',
            sender: 'system',
            time: '',
            dateDivider: starterDivider
          });
        }
        payload.messages.forEach((m, idx) => {
          const div = normalizeDivider(m.dateDivider);
          if (div) {
            mappedMessages.push({
              id: `smart-div-${now}-${idx}`,
              text: '',
              sender: 'system',
              time: '',
              dateDivider: div
            });
          }
          mappedMessages.push({
            id: m.id || `smart-wa-${now}-${idx}`,
            text: m.text,
            sender: m.sender,
            senderName: m.sender === 'me' ? payload.representedName : existingChat?.name || payload.contactName,
            senderAvatar: m.sender === 'me' ? targetAppUser.avatar : existingChat?.avatarUrl || payload.contactAvatar,
            time: m.time,
            status: m.status,
            attachment: m.attachment
          });
        });

        const updatedList = existingChat
          ? list.map((c) =>
              c.id === existingChat.id
                ? {
                    ...c,
                    lastMessage: lastPreview,
                    lastMessageStatus: lastItem?.sender === 'me' ? lastItem.status : c.lastMessageStatus,
                    date: lastTime,
                    isSimulated: true,
                    messages: [...c.messages, ...mappedMessages]
                  }
                : c
            )
          : [
              {
                id: newChatId,
                name: payload.contactName,
                avatarType: 'user',
                avatarUrl: payload.contactAvatar,
                subtitle: payload.contactDescription,
                bio: payload.contactDescription,
                isOnline: true,
                defaultDeliveryStatus: payload.defaultDeliveryStatus,
                lastMessage: lastPreview,
                lastMessageStatus: lastItem?.sender === 'me' ? lastItem.status : undefined,
                date: lastTime,
                unreadCount: 0,
                isSimulated: true,
                messages: mappedMessages
              } as WhatsAppChat,
              ...list
            ];

        if (targetApp === 'whatsapp') {
          setWhatsappChats(updatedList);
          setSelectedWhatsAppChatId(existingChat?.id || newChatId);
          setCurrentApp('whatsapp');
          setWhatsappScreen('conversation');
          setShowSmartCreatorPage(false);
          setSmartCreatorTargetChat(null);
          void flushWorkspaceSave({
            whatsappChats: updatedList,
            recommendedFriends: nextRecs,
            activeState: {
              currentApp: 'whatsapp',
              whatsappScreen: 'conversation',
              selectedWhatsAppChatId: existingChat?.id || newChatId
            }
          });
        } else {
          setWhatsappAndroidChats(updatedList);
          setSelectedWhatsAppAndroidChatId(existingChat?.id || newChatId);
          setCurrentApp('whatsapp_android');
          setWhatsappAndroidScreen('conversation');
          setShowSmartCreatorPage(false);
          setSmartCreatorTargetChat(null);
          void flushWorkspaceSave({
            whatsappAndroidChats: updatedList,
            recommendedFriends: nextRecs,
            activeState: {
              currentApp: 'whatsapp_android',
              whatsappAndroidScreen: 'conversation',
              selectedWhatsAppAndroidChatId: existingChat?.id || newChatId
            }
          });
        }
      } else if (targetApp === 'telegram' || targetApp === 'telegram_android') {
        const list = targetApp === 'telegram' ? telegramChats : telegramAndroidChats;
        const existingChat = targetExistingId
          ? list.find((c) => c.id === targetExistingId)
          : undefined;
        const mappedMessages: TelegramMessage[] = [];
        if (
          !firstHasDivider &&
          (!existingChat ||
            !existingChat.messages.some((m) => typeof m.dateDivider === 'string' && m.dateDivider.trim()))
        ) {
          mappedMessages.push({
            id: `smart-div-init-${now}`,
            text: '',
            sender: 'system',
            time: '',
            dateDivider: starterDivider
          });
        }
        payload.messages.forEach((m, idx) => {
          const div = normalizeDivider(m.dateDivider);
          if (div) {
            mappedMessages.push({
              id: `smart-div-${now}-${idx}`,
              text: '',
              sender: 'system',
              time: '',
              dateDivider: div
            });
          }
          mappedMessages.push({
            id: m.id || `smart-tg-${now}-${idx}`,
            text: m.text,
            sender: m.sender,
            senderName: m.sender === 'me' ? payload.representedName : existingChat?.name || payload.contactName,
            senderAvatar: m.sender === 'me' ? targetAppUser.avatar : existingChat?.avatarUrl || payload.contactAvatar,
            time: m.time,
            status: m.status === 'sent' ? 'sent' : 'read',
            attachment: m.attachment
          });
        });

        const updated = existingChat
          ? list.map((c) =>
              c.id === existingChat.id
                ? {
                    ...c,
                    lastMessage: lastPreview,
                    date: lastTime,
                    isSimulated: true,
                    messages: [...c.messages, ...mappedMessages]
                  }
                : c
            )
          : [
              {
                id: newChatId,
                name: payload.contactName,
                avatarType: 'user',
                avatarUrl: payload.contactAvatar,
                subtitle: payload.contactDescription,
                bio: payload.contactDescription,
                isOnline: true,
                defaultDeliveryStatus: payload.defaultDeliveryStatus === 'sent' ? 'sent' : 'read',
                lastMessage: lastPreview,
                date: lastTime,
                unreadCount: 0,
                isSimulated: true,
                messages: mappedMessages
              } as TelegramChat,
              ...list
            ];

        if (targetApp === 'telegram') {
          setTelegramChats(updated);
          setSelectedTelegramChatId(existingChat?.id || newChatId);
          setCurrentApp('telegram');
          setTelegramScreen('conversation');
          setShowSmartCreatorPage(false);
          setSmartCreatorTargetChat(null);
          void flushWorkspaceSave({
            telegramChats: updated,
            recommendedFriends: nextRecs,
            activeState: {
              currentApp: 'telegram',
              telegramScreen: 'conversation',
              selectedTelegramChatId: existingChat?.id || newChatId
            }
          });
        } else {
          setTelegramAndroidChats(updated);
          setSelectedTelegramAndroidChatId(existingChat?.id || newChatId);
          setCurrentApp('telegram_android');
          setTelegramAndroidScreen('conversation');
          setShowSmartCreatorPage(false);
          setSmartCreatorTargetChat(null);
          void flushWorkspaceSave({
            telegramAndroidChats: updated,
            recommendedFriends: nextRecs,
            activeState: {
              currentApp: 'telegram_android',
              telegramAndroidScreen: 'conversation',
              selectedTelegramAndroidChatId: existingChat?.id || newChatId
            }
          });
        }
      } else if (targetApp === 'imessage') {
        const existingChat = targetExistingId
          ? imessageChats.find((c) => c.id === targetExistingId)
          : undefined;
        const mappedMessages: IMessageMessage[] = [];
        if (
          !firstHasDivider &&
          (!existingChat ||
            !existingChat.messages.some((m) => typeof m.dateDivider === 'string' && m.dateDivider.trim()))
        ) {
          mappedMessages.push({
            id: `smart-div-init-${now}`,
            text: '',
            sender: 'system',
            time: '',
            dateDivider: starterDivider
          });
        }
        payload.messages.forEach((m, idx) => {
          const div = normalizeDivider(m.dateDivider);
          if (div) {
            mappedMessages.push({
              id: `smart-div-${now}-${idx}`,
              text: '',
              sender: 'system',
              time: '',
              dateDivider: div
            });
          }
          mappedMessages.push({
            id: m.id || `smart-im-${now}-${idx}`,
            text: m.text,
            sender: m.sender,
            senderName: m.sender === 'me' ? payload.representedName : existingChat?.name || payload.contactName,
            senderAvatar: m.sender === 'me' ? targetAppUser.avatar : existingChat?.avatarUrl || payload.contactAvatar,
            time: m.time,
            status: m.status,
            attachment: m.attachment
          });
        });

        const updated = existingChat
          ? imessageChats.map((c) =>
              c.id === existingChat.id
                ? {
                    ...c,
                    lastMessage: lastPreview,
                    date: lastTime,
                    isSimulated: true,
                    messages: [...c.messages, ...mappedMessages]
                  }
                : c
            )
          : [
              {
                id: newChatId,
                name: payload.contactName,
                phoneOrHandle: newContactUser.handle,
                avatarUrl: payload.contactAvatar,
                bio: payload.contactDescription,
                defaultDeliveryStatus: payload.defaultDeliveryStatus,
                lastMessage: lastPreview,
                date: lastTime,
                unreadCount: 0,
                isSimulated: true,
                messages: mappedMessages
              } as IMessageChat,
              ...imessageChats
            ];
        setImessageChats(updated);
        setSelectedIMessageChatId(existingChat?.id || newChatId);
        setCurrentApp('imessage');
        setImessageScreen('conversation');
        setShowSmartCreatorPage(false);
        setSmartCreatorTargetChat(null);
        void flushWorkspaceSave({
          imessageChats: updated,
          recommendedFriends: nextRecs,
          activeState: {
            currentApp: 'imessage',
            imessageScreen: 'conversation',
            selectedIMessageChatId: existingChat?.id || newChatId
          }
        });
      } else {
        const list = targetApp === 'tiktok' ? tiktokChats : tiktokAndroidChats;
        const existingChat = targetExistingId
          ? list.find((c) => c.id === targetExistingId)
          : undefined;
        const mappedMessages: TikTokMessage[] = [];
        if (
          !firstHasDivider &&
          (!existingChat ||
            !existingChat.messages.some((m) => typeof m.dateDivider === 'string' && m.dateDivider.trim()))
        ) {
          mappedMessages.push({
            id: `smart-div-init-${now}`,
            text: '',
            sender: 'system',
            time: '',
            dateDivider: starterDivider
          });
        }
        payload.messages.forEach((m, idx) => {
          const div = normalizeDivider(m.dateDivider);
          if (div) {
            mappedMessages.push({
              id: `smart-div-${now}-${idx}`,
              text: '',
              sender: 'system',
              time: '',
              dateDivider: div
            });
          }
          mappedMessages.push({
            id: m.id || `smart-tt-${now}-${idx}`,
            text: m.text,
            sender: m.sender,
            senderName: m.sender === 'me' ? payload.representedName : existingChat?.name || payload.contactName,
            senderAvatar: m.sender === 'me' ? targetAppUser.avatar : existingChat?.avatarUrl || payload.contactAvatar,
            time: m.time,
            status: m.status === 'sent' ? 'sent' : 'seen',
            attachment: m.attachment
          });
        });

        const updatedList = existingChat
          ? list.map((c) =>
              c.id === existingChat.id
                ? {
                    ...c,
                    lastMessage: lastPreview,
                    date: lastTime,
                    isSimulated: true,
                    messages: [...c.messages, ...mappedMessages]
                  }
                : c
            )
          : [
              {
                id: newChatId,
                name: payload.contactName,
                handle: newContactUser.handle,
                avatarUrl: payload.contactAvatar,
                bio: payload.contactDescription,
                isOnline: true,
                defaultDeliveryStatus: payload.defaultDeliveryStatus === 'sent' ? 'sent' : 'seen',
                lastMessage: lastPreview,
                date: lastTime,
                unreadCount: 0,
                isSimulated: true,
                messages: mappedMessages
              } as TikTokChat,
              ...list
            ];

        if (targetApp === 'tiktok') {
          setTiktokChats(updatedList);
          setSelectedTikTokChatId(existingChat?.id || newChatId);
          setCurrentApp('tiktok');
          setTiktokScreen('conversation');
          setShowSmartCreatorPage(false);
          setSmartCreatorTargetChat(null);
          void flushWorkspaceSave({
            tiktokChats: updatedList,
            recommendedFriends: nextRecs,
            activeState: {
              currentApp: 'tiktok',
              tiktokScreen: 'conversation',
              selectedTikTokChatId: existingChat?.id || newChatId
            }
          });
        } else {
          setTiktokAndroidChats(updatedList);
          setSelectedTikTokAndroidChatId(existingChat?.id || newChatId);
          setCurrentApp('tiktok_android');
          setTiktokAndroidScreen('conversation');
          setShowSmartCreatorPage(false);
          setSmartCreatorTargetChat(null);
          void flushWorkspaceSave({
            tiktokAndroidChats: updatedList,
            recommendedFriends: nextRecs,
            activeState: {
              currentApp: 'tiktok_android',
              tiktokAndroidScreen: 'conversation',
              selectedTikTokAndroidChatId: existingChat?.id || newChatId
            }
          });
        }
      }

      if (soundEnabled) playPopSound();
      showToast(
        targetExistingId
          ? `Added ${payload.messages.length} messages to ${payload.contactName}!`
          : `Created simulated conversation with ${payload.contactName}!`,
        '✅'
      );
    },
    [
      recommendedFriends,
      getPersonalUserForApp,
      conversations,
      whatsappChats,
      whatsappAndroidChats,
      telegramChats,
      telegramAndroidChats,
      imessageChats,
      tiktokChats,
      tiktokAndroidChats,
      soundEnabled,
      whatsappAutoAbbreviateDivider,
      flushWorkspaceSave
    ]
  );

  const lastRootBackAtRef = useRef<number>(0);
  const allowBrowserExitRef = useRef<boolean>(false);

  const isInPhoneConversation =
    !isDesktopView &&
    ((currentApp === 'messenger' && currentScreen === 'conversation') ||
      (currentApp === 'whatsapp' && whatsappScreen === 'conversation') ||
      (currentApp === 'telegram' && telegramScreen === 'conversation') ||
      (currentApp === 'imessage' && imessageScreen === 'conversation') ||
      (currentApp === 'tiktok' && tiktokScreen === 'conversation') ||
      (currentApp === 'whatsapp_android' && whatsappAndroidScreen === 'conversation') ||
      (currentApp === 'tiktok_android' && tiktokAndroidScreen === 'conversation') ||
      (currentApp === 'telegram_android' && telegramAndroidScreen === 'conversation'));

  const isInNonChatRootTab =
    (currentApp === 'messenger' && (isDesktopView || currentScreen === 'inbox') && activeTab !== 'chats') ||
    (currentApp === 'tiktok' && tiktokScreen === 'profile') ||
    (currentApp === 'tiktok_android' && tiktokAndroidScreen === 'profile');

  useDeviceBackHandler(Boolean(pendingDeleteConfirm), () => setPendingDeleteConfirm(null), BACK_PRIORITY.CONFIRM_DIALOG);
  useDeviceBackHandler(showHelpModal, () => setShowHelpModal(false), BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(showAdminModal, () => {
    setShowAdminModal(false);
    if (authToken) refreshMe(authToken);
  }, BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(showWalletModal, () => {
    setShowWalletModal(false);
    if (authToken) refreshMe(authToken);
  }, BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(showAppProfileModal, () => setShowAppProfileModal(false), BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(showSmartCreatorPage, () => {
    setShowSmartCreatorPage(false);
    setSmartCreatorTargetChat(null);
  }, BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(showHistoryGeneratorModal, () => setShowHistoryGeneratorModal(false), BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(Boolean(profileModalUser), () => setProfileModalUser(null), BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(showComposeModal, () => setShowComposeModal(false), BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(showJoinGroupModal, () => setShowJoinGroupModal(false), BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(showJoinLiveModal, () => setShowJoinLiveModal(false), BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(Boolean(liveCallModal || joinedLiveRoom), () => {
    setLiveCallModal(null);
    setJoinedLiveRoom(null);
  }, BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(Boolean(callModal), () => setCallModal(null), BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(activeStoryView !== null, () => setActiveStoryView(null), BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(createStoryTarget !== null, () => setCreateStoryTarget(null), BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(showMetaAi, () => setShowMetaAi(false), BACK_PRIORITY.ROOT_MODAL);
  useDeviceBackHandler(showAppSwitcherModal, () => setShowAppSwitcherModal(false), BACK_PRIORITY.ROOT_MODAL);

  useDeviceBackHandler(
    isInPhoneConversation,
    () => {
      if (currentApp === 'messenger') setCurrentScreen('inbox');
      else if (currentApp === 'whatsapp') setWhatsappScreen('chats');
      else if (currentApp === 'telegram') setTelegramScreen('chats');
      else if (currentApp === 'imessage') setImessageScreen('chats');
      else if (currentApp === 'tiktok') setTiktokScreen('inbox');
      else if (currentApp === 'whatsapp_android') setWhatsappAndroidScreen('chats');
      else if (currentApp === 'tiktok_android') setTiktokAndroidScreen('inbox');
      else if (currentApp === 'telegram_android') setTelegramAndroidScreen('chats');
    },
    BACK_PRIORITY.CONVERSATION
  );

  useDeviceBackHandler(
    isInNonChatRootTab,
    () => {
      if (currentApp === 'messenger') setActiveTab('chats');
      else if (currentApp === 'tiktok') setTiktokScreen('inbox');
      else if (currentApp === 'tiktok_android') setTiktokAndroidScreen('inbox');
    },
    BACK_PRIORITY.APP_TAB
  );

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      let removed = false;
      let handlePromise: Promise<{ remove: () => Promise<void> }> | null = null;
      try {
        handlePromise = CapacitorApp.addListener('backButton', () => {
          if (runTopDeviceBackHandler()) return;
          const now = Date.now();
          if (now - lastRootBackAtRef.current < 2000) {
            CapacitorApp.exitApp().catch(() => {});
          } else {
            lastRootBackAtRef.current = now;
            showToast('Press back again to exit app', '⬅️');
          }
        });
        handlePromise.catch(() => {});
      } catch {}
      return () => {
        removed = true;
        if (handlePromise) {
          void handlePromise.then((h) => (removed ? h.remove() : Promise.resolve())).catch(() => {});
        }
      };
    }

    if (typeof window === 'undefined') return;
    const GUARD_KEY = '__chattedBackGuard';
    const ensureHistoryGuard = () => {
      if (allowBrowserExitRef.current) return;
      try {
        const rawState = window.history.state;
        const baseState =
          rawState && typeof rawState === 'object' && !Array.isArray(rawState)
            ? (rawState as Record<string, unknown>)
            : {};
        if (!baseState[GUARD_KEY]) {
          window.history.pushState({ ...baseState, [GUARD_KEY]: true }, '', window.location.href);
        }
      } catch {}
    };

    ensureHistoryGuard();
    const onInteract = () => ensureHistoryGuard();
    const onPopState = () => {
      if (allowBrowserExitRef.current) return;
      if (runTopDeviceBackHandler()) {
        ensureHistoryGuard();
        return;
      }
      const now = Date.now();
      if (now - lastRootBackAtRef.current < 2000) {
        allowBrowserExitRef.current = true;
        window.setTimeout(() => {
          allowBrowserExitRef.current = false;
        }, 1200);
        return;
      }
      lastRootBackAtRef.current = now;
      showToast('Press back again to leave app', '⬅️');
      ensureHistoryGuard();
    };

    window.addEventListener('pointerdown', onInteract, { passive: true });
    window.addEventListener('keydown', onInteract, { passive: true });
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('keydown', onInteract);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const handleNavBarBack = useCallback(() => {
    if (runTopDeviceBackHandler()) return;
    setShowAppSwitcherModal(true);
  }, []);

  const handleNavBarHome = useCallback(() => {
    if (currentApp === 'messenger') {
      setCurrentScreen('inbox');
      setActiveTab('chats');
    } else if (currentApp === 'whatsapp') {
      setWhatsappScreen('chats');
    } else if (currentApp === 'telegram') {
      setTelegramScreen('chats');
    } else if (currentApp === 'imessage') {
      setImessageScreen('chats');
    } else if (currentApp === 'tiktok') {
      setTiktokScreen('inbox');
    } else if (currentApp === 'whatsapp_android') {
      setWhatsappAndroidScreen('chats');
    } else if (currentApp === 'tiktok_android') {
      setTiktokAndroidScreen('inbox');
    } else if (currentApp === 'telegram_android') {
      setTelegramAndroidScreen('chats');
    }
  }, [currentApp]);

  const handleDeleteStory = (
    storyId: string,
    targetApp: 'messenger' | 'whatsapp' | 'whatsapp_android' | 'telegram' | 'telegram_android' = 'messenger'
  ) => {
    const list =
      targetApp === 'whatsapp'
        ? whatsappStories
        : targetApp === 'whatsapp_android'
          ? whatsappAndroidStories
          : targetApp === 'telegram'
            ? telegramStories
            : targetApp === 'telegram_android'
              ? telegramAndroidStories
              : stories;
    const targetStory = list.find((s) => s.id === storyId);

    requestDeleteConfirm(
      'Delete Story?',
      `Delete ${targetStory?.isMine ? 'your' : `${targetStory?.user.name || 'this'}'s`} story? This cannot be undone.`,
      () => {
        if (soundEnabled) {
          playPopSound();
        }
        const nextList = list.filter((s) => s.id !== storyId);
        if (targetApp === 'whatsapp') {
          setWhatsappStories(nextList);
          void flushWorkspaceSave({ whatsappStories: nextList });
        } else if (targetApp === 'whatsapp_android') {
          setWhatsappAndroidStories(nextList);
          void flushWorkspaceSave({ whatsappAndroidStories: nextList });
        } else if (targetApp === 'telegram') {
          setTelegramStories(nextList);
          void flushWorkspaceSave({ telegramStories: nextList });
        } else if (targetApp === 'telegram_android') {
          setTelegramAndroidStories(nextList);
          void flushWorkspaceSave({ telegramAndroidStories: nextList });
        } else {
          setStories(nextList);
          void flushWorkspaceSave({ stories: nextList });
        }
        setActiveStoryView((prev) => {
          if (!prev || prev.app !== targetApp) return prev;
          if (nextList.length === 0) return null;
          return { ...prev, index: Math.min(prev.index, nextList.length - 1) };
        });
        showToast('Story deleted', '🗑️');
      },
      'Delete Story'
    );
  };

  const handleStoryView = useCallback(
    (
      storyId: string,
      targetApp: 'messenger' | 'whatsapp' | 'whatsapp_android' | 'telegram' | 'telegram_android' = 'messenger'
    ) => {
      const updater = (prev: Story[]) =>
        prev.map((s) => {
          if (s.id !== storyId) return s;
          if (s.viewedByMe) {
            return { ...s, isViewed: true };
          }
          return {
            ...s,
            isViewed: true,
            viewedByMe: true,
            viewsCount: (s.viewsCount ?? 0) + 1
          };
        });
      if (targetApp === 'whatsapp') {
        setWhatsappStories(updater);
      } else if (targetApp === 'whatsapp_android') {
        setWhatsappAndroidStories(updater);
      } else if (targetApp === 'telegram') {
        setTelegramStories(updater);
      } else if (targetApp === 'telegram_android') {
        setTelegramAndroidStories(updater);
      } else {
        setStories(updater);
      }
    },
    []
  );

  // Story reply handler
  const handleStoryReply = (storyUser: string, message: string) => {
    if (soundEnabled) {
      playSentSound();
    }
    showToast(`Replied to ${storyUser}'s story: "${message}"`, '💬');
  };

  // Add friend handler
  const handleAddFriend = (user: User) => {
    if (soundEnabled) {
      playPopSound();
    }
    setRecommendedFriends((prev) => prev.filter((u) => u.id !== user.id));
    setMoreUsers((prev) => prev.filter((u) => u.id !== user.id));
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        avatar: user.avatar,
        userName: user.name,
        actionText: 'sent you a friend request',
        time: 'Just now',
        read: false,
        type: 'friend'
      },
      ...prev
    ]);
    showToast(`Friend request sent to ${user.name}`, '👋');
  };

  const handleDismissFriend = (userId: string) => {
    setRecommendedFriends((prev) => prev.filter((u) => u.id !== userId));
    setMoreUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  // Start new chat with user
  const handleSelectNewUser = (user: User) => {
    const existing = conversations.find((c) => c.participant.id === user.id);
    if (existing) {
      setSelectedChatId(existing.id);
      setCurrentScreen('conversation');
    } else {
      const newConv: Conversation = {
        id: user.id,
        participant: user,
        title: user.name,
        lastMessage: 'Say hi 👋',
        lastMessageTime: 'Now',
        unreadCount: 0,
        messages: [
          {
            id: `div-${Date.now()}`,
            text: '',
            dateDivider: 'TODAY',
            sender: 'system',
            time: ''
          },
          {
            id: Date.now(),
            text: `👋 Say hello to ${user.name}!`,
            sender: 'system',
            time: 'Just now'
          }
        ]
      };
      const nextConvs = [newConv, ...conversations];
      setConversations(nextConvs);
      setSelectedChatId(user.id);
      setCurrentScreen('conversation');
      void flushWorkspaceSave({
        conversations: nextConvs,
        activeState: {
          currentApp: 'messenger',
          currentScreen: 'conversation',
          selectedChatId: user.id
        }
      });
    }
  };

  // Unread badge count
  const unreadChatsCount = conversations.filter((c) => c.unread || c.unreadCount > 0).length;
  const unreadNotifsCount = notifications.filter((n) => !n.read).length;

  // Require user sign-in to use the app
  if (authLoading) {
    return (
      <div className="min-h-[100dvh] w-full flex items-center justify-center bg-[#f7f9fc] dark:bg-neutral-950 text-neutral-600 dark:text-neutral-300 text-sm font-semibold">
        Loading your workspace...
      </div>
    );
  }

  if (!authUser || !authToken) {
    return (
      <>
        <OfflineIndicator />
        <AuthGateModal
          onAuthenticated={(payload) => {
            savedResumeAttemptedRef.current = false;
            setAuthToken(payload.token);
            setAuthUser(payload.user);
            setPlatformSettings(payload.settings);
            setDepositMethods(payload.depositMethods || []);
            setPerAppProfiles(payload.user.perAppProfiles || {});
            try {
              localStorage.setItem('applet_auth_token', payload.token);
            } catch {}
            if (payload.saveAccount !== false) {
              upsertSavedAccount(payload.user, payload.rememberToken);
            } else {
              removeSavedAccount(payload.user.uid);
            }
            setSavedAccountsVersion((v) => v + 1);
            void syncUserProfileToFirestore({
              displayName: payload.user.displayName,
              photoUrl: payload.user.photoUrl,
              perAppProfiles: payload.user.perAppProfiles
            });
          }}
        />
        <ToastContainer />
      </>
    );
  }

  return (
    <div
      style={{
        backgroundColor: isPhoneScreenFit && !isDesktopView ? navTheme.bgHex : undefined
      }}
      className={`h-[100dvh] w-full overflow-hidden flex flex-col items-center select-none transition-colors relative ${
        isPhoneScreenFit && !isDesktopView
          ? 'p-0'
          : 'bg-[#f0f2f5] dark:bg-neutral-950 p-0 sm:px-4 sm:pb-4 sm:pt-1'
      }`}
    >
      {websiteWatermarkText && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 flex flex-wrap items-center justify-center gap-20 opacity-[0.055] dark:opacity-[0.07] overflow-hidden select-none"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <span
              key={i}
              className="text-base sm:text-lg font-black uppercase tracking-widest text-neutral-900 dark:text-white -rotate-24 whitespace-nowrap"
            >
              {websiteWatermarkText}
            </span>
          ))}
        </div>
      )}
      <OfflineIndicator />
      {/* Top Viewport Control Bar (Always visible on sm+ so all desktop/tablet actions stay accessible without overflow) */}
      <div
        className={`hidden sm:flex shrink-0 flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 font-medium z-30 ${
          isPhoneScreenFit && !isDesktopView
            ? 'w-full px-4 py-1.5 border-b border-black/10 dark:border-white/10 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md'
            : 'w-full max-w-5xl px-1 py-1.5'
        }`}
      >
        <div className="flex items-center gap-2 shrink-0">
            {/* Active app indicator */}
            <span className="font-bold text-[#0064e0] text-sm">
              {effectiveAppName} ·{' '}
              {currentApp === 'messenger'
                ? 'Messenger'
                : currentApp === 'whatsapp'
                  ? 'WhatsApp Business'
                  : currentApp === 'telegram'
                    ? 'Telegram'
                    : currentApp === 'imessage'
                      ? 'iMessage'
                      : currentApp === 'tiktok'
                        ? 'TikTok'
                        : currentApp === 'whatsapp_android'
                          ? 'WhatsApp (Android)'
                          : currentApp === 'tiktok_android'
                            ? 'TikTok (Android)'
                            : 'Telegram (Android)'}
            </span>
            <span>·</span>
            <span>8-App Switcher Active</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* User App Profile Button */}
            {(() => {
              const activeTopProfile = getPersonalUserForApp(currentApp);
              return (
                <button
                  type="button"
                  onClick={() => setShowAppProfileModal(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 font-semibold shadow-2xs hover:bg-neutral-50 dark:hover:bg-neutral-800 transition cursor-pointer"
                  title="My Profile, Daily Free Credits & VIP Subscription"
                >
                  {activeTopProfile.avatar ? (
                    <img src={activeTopProfile.avatar} alt={activeTopProfile.name} className="w-4 h-4 rounded-full object-cover" />
                  ) : (
                    <UserIcon className="w-3.5 h-3.5 text-[#007aff]" />
                  )}
                  <span className="max-w-[90px] truncate">{activeTopProfile.name}</span>
                </button>
              );
            })()}

            {/* Credits Wallet Button */}
            <button
              type="button"
              onClick={() => openWalletWithMode('credits')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300/60 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold shadow-2xs hover:opacity-90 transition cursor-pointer"
            >
              <Coins className="w-3.5 h-3.5" />
              <span>{authUser.role === 'admin' ? '∞ Credits' : `${authUser.credits} Credits`}</span>
            </button>

            {/* Admin Control Center Button */}
            {authUser.role === 'admin' && (
              <button
                type="button"
                onClick={() => setShowAdminModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#007aff] hover:bg-[#0066d6] text-white font-semibold shadow-2xs transition cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin Panel</span>
              </button>
            )}

            {/* Smart Conversation Creator Desktop Button */}
            <button
              type="button"
              onClick={() => openSmartCreator()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-300/70 dark:border-indigo-700/60 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold shadow-2xs hover:opacity-90 transition cursor-pointer"
              title="Open Standalone Smart Conversation Creator"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Smart Creator</span>
            </button>

            {/* Quick App Switcher button in desktop bar */}
            <button
              type="button"
              onClick={() => setShowAppSwitcherModal(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold shadow-2xs transition cursor-pointer ${
                currentApp === 'telegram' || currentApp === 'telegram_android'
                  ? 'bg-[#2481cc]/15 hover:bg-[#2481cc]/25 border-[#2481cc]/40 text-[#2481cc]'
                  : currentApp === 'whatsapp' || currentApp === 'whatsapp_android'
                    ? 'bg-[#25d366]/15 hover:bg-[#25d366]/25 border-[#25d366]/40 text-[#128c7e] dark:text-[#25d366]'
                    : currentApp === 'imessage'
                      ? 'bg-[#34c759]/15 hover:bg-[#34c759]/25 border-[#34c759]/40 text-[#248a3d] dark:text-[#30d158]'
                      : currentApp === 'tiktok' || currentApp === 'tiktok_android'
                        ? 'bg-[#fe2c55]/15 hover:bg-[#fe2c55]/25 border-[#fe2c55]/40 text-[#fe2c55]'
                        : 'bg-[#0084fe]/15 hover:bg-[#0084fe]/25 border-[#0084fe]/40 text-[#0064e0] dark:text-[#0084fe]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Switch Apps (8)</span>
            </button>

            {/* Phone Screen Fit Toggle */}
            <button
              onClick={togglePhoneScreenFit}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold shadow-2xs transition cursor-pointer ${
                isPhoneScreenFit
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700'
                  : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 border-neutral-200 dark:border-neutral-800'
              }`}
              title={isPhoneScreenFit ? "Switch to Phone Frame with Bezel" : "Fit user phone screen without phone frame style"}
            >
              {isPhoneScreenFit ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Phone Frame</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-300" />
                  <span>Fit Phone Screen</span>
                </>
              )}
            </button>

            {/* Desktop/Phone View toggle */}
            <button
              onClick={() => setIsDesktopView(!isDesktopView)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg shadow-2xs hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 transition cursor-pointer"
            >
              {isDesktopView ? (
                <>
                  <Smartphone className="w-3.5 h-3.5 text-[#0084fe]" />
                  <span>Phone View</span>
                </>
              ) : (
                <>
                  <Monitor className="w-3.5 h-3.5 text-[#0084fe]" />
                  <span>Desktop Split View</span>
                </>
              )}
            </button>
          </div>
        </div>

      {/* Main Container: either Phone Mockup or Desktop Split View */}
      {isDesktopView ? (
        /* ================= DESKTOP SPLIT VIEW ================= */
        <div className="w-full max-w-5xl flex-1 min-h-0 max-h-[860px] bg-white dark:bg-neutral-900 rounded-none sm:rounded-3xl shadow-2xl border border-neutral-200/80 dark:border-neutral-800 overflow-hidden flex flex-col">
          <div className="flex-1 min-h-0 flex overflow-hidden">
          {currentApp === 'messenger' ? (
            /* MESSENGER DESKTOP SPLIT */
            <>
              {/* Left Sidebar: Inbox / Tabs */}
              <div className="relative w-[42%] sm:w-[270px] md:w-[320px] lg:w-[360px] shrink-0 border-r border-neutral-200 dark:border-neutral-800 flex flex-col h-full overflow-hidden">
                {activeTab === 'chats' && (
                  <InboxView
                    conversations={conversations}
                    stories={stories}
                    currentUser={getPersonalUserForApp('messenger')}
                    recommendedFriends={recommendedFriends}
                    moreUsers={moreUsers}
                    authUser={authUser}
                    activeFilter={activeFilter}
                    onFilterChange={setActiveFilter}
                    onSelectChat={(id) => {
                      setSelectedChatId(id);
                      setConversations((prev) =>
                        prev.map((c) =>
                          c.id === id ? { ...c, unread: false, unreadCount: 0 } : c
                        )
                      );
                    }}
                    onOpenMetaAi={() => setShowMetaAi(true)}
                    onDeleteChat={handleDeleteMessengerChat}
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                    onSelectStory={(idx) => setActiveStoryView({ app: 'messenger', index: idx })}
                    onCreateStory={() => setCreateStoryTarget('messenger')}
                    onAutoGenerateStories={() => handleAutoGenerateStories('messenger')}
                    onDeleteStory={(storyId) => handleDeleteStory(storyId, 'messenger')}
                    onComposeNew={() => setShowComposeModal(true)}
                    onStartChat={handleSelectNewUser}
                    onAddFriend={handleAddFriend}
                    onDismissFriend={handleDismissFriend}
                    onRefreshDiscovery={handleRefreshDiscovery}
                    onSwitchApp={() => setShowAppSwitcherModal(true)}
                    onOpenWallet={() => openWalletWithMode('credits')}
                    onOpenAdmin={() => setShowAdminModal(true)}
                    onOpenProfile={() => setShowAppProfileModal(true)}
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'messenger', {
                        title: activeConversation?.title || 'Messenger Group Call',
                        topic: activeConversation?.groupTopic,
                        avatar: activeConversation?.participant.avatar,
                        members: activeConversation?.groupMembers
                      })
                    }
                    onStartLiveStream={() =>
                      handleLaunchLiveOrGroupCall('live-stream', 'messenger', {
                        title: activeConversation?.title || 'Messenger Live Stream',
                        topic: activeConversation?.groupTopic,
                        avatar: activeConversation?.participant.avatar,
                        members: activeConversation?.groupMembers
                      })
                    }
                    onJoinLiveStream={() => setShowJoinLiveModal(true)}
                    onJoinGroup={() => setShowJoinGroupModal(true)}
                    onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('messenger', 2)}
                    onOpenSmartCreator={() => openSmartCreator()}
                  />
                )}

                {activeTab === 'stories' && (
                  <StoriesTab
                    stories={stories}
                    currentUser={getPersonalUserForApp('messenger')}
                    onSelectStory={(idx) => setActiveStoryView({ app: 'messenger', index: idx })}
                    onCreateStory={() => setCreateStoryTarget('messenger')}
                    onAutoGenerateStories={() => handleAutoGenerateStories('messenger')}
                    onDeleteStory={(storyId) => handleDeleteStory(storyId, 'messenger')}
                  />
                )}

                {activeTab === 'notifications' && (
                  <NotificationsTab
                    notifications={notifications}
                    onMarkAllAsRead={() =>
                      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                    }
                    onSelectNotification={(item) => {
                      if (item.type === 'message' || item.type === 'reaction') {
                        if (conversations[0]?.id) setSelectedChatId(conversations[0].id);
                        setActiveTab('chats');
                      }
                    }}
                  />
                )}

                {activeTab === 'menu' && (
                  <MenuTab
                    currentUser={getPersonalUserForApp('messenger')}
                    hasCustomAppProfile={Boolean(perAppProfiles.messenger)}
                    isDarkMode={isDarkMode}
                    onToggleDarkMode={handleToggleGlobalDarkMode}
                    themePreference={themePreference}
                    onSetThemePreference={handleSetThemePreference}
                    isDesktopView={isDesktopView}
                    onToggleDesktopView={() => setIsDesktopView(!isDesktopView)}
                    isPhoneScreenFit={isPhoneScreenFit}
                    onTogglePhoneScreenFit={togglePhoneScreenFit}
                    soundEnabled={soundEnabled}
                    onToggleSound={() => setSoundEnabled(!soundEnabled)}
                    activeStatus={activeStatus}
                    onToggleActiveStatus={() => setActiveStatus(!activeStatus)}
                    onSwitchApp={() => handleSwitchApp('whatsapp')}
                    onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                    authUser={authUser}
                    onOpenWallet={() => openWalletWithMode('credits')}
                    onOpenAdmin={() => setShowAdminModal(true)}
                    onOpenProfile={() => setShowAppProfileModal(true)}
                    onUpdatePersonalAvatar={handleUpdatePersonalAvatar}
                    onUpdatePersonalProfile={handleUpdatePersonalProfile}
                    onLogout={handleLogout}
                    showNavigationBar={showNavigationBar}
                    onToggleNavigationBar={toggleNavigationBar}
                    selectedNavButtons={selectedNavButtons}
                    onToggleNavButton={handleToggleNavButton}
                    navButtonStyle={navButtonStyle}
                    onSelectNavButtonStyle={handleSelectNavButtonStyle}
                    onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('messenger', 2)}
                    onOpenSmartCreator={() => openSmartCreator()}
                    onOpenHelp={() => setShowHelpModal(true)}
                  />
                )}

                {/* Bottom Tabs */}
                <BottomTabsBar
                  activeTab={activeTab}
                  setActiveTab={setActiveTab}
                  unreadChatsCount={unreadChatsCount}
                  unreadNotifsCount={unreadNotifsCount}
                />
              </div>

              {/* Right Pane: Conversation */}
              <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden bg-white dark:bg-neutral-900">
                {activeConversation ? (
                  <ConversationView
                    conversation={activeConversation}
                    currentUser={getPersonalUserForApp('messenger')}
                    onBack={() => {}}
                    onSendMessage={handleSendMessage}
                    onEditMessage={handleEditMessage}
                    onDeleteMessage={handleDeleteMessage}
                    onAddDateDivider={handleAddDateDivider}
                    onAddReaction={handleAddReaction}
                    onStartCall={(isVideo) =>
                      setCallModal({ isVideo, user: activeConversation.participant })
                    }
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'messenger', {
                        title: activeConversation.title,
                        topic: activeConversation.groupTopic,
                        avatar: activeConversation.participant.avatar,
                        members: activeConversation.groupMembers
                      })
                    }
                    onStartLiveStream={() =>
                      handleLaunchLiveOrGroupCall('live-stream', 'messenger', {
                        title: activeConversation.title,
                        topic: activeConversation.groupTopic,
                        avatar: activeConversation.participant.avatar,
                        members: activeConversation.groupMembers
                      })
                    }
                    onViewProfile={(u) => setProfileModalUser(u)}
                    onUpdateWallpaper={(wp) => handleUpdateMessengerConversation({ wallpaper: wp })}
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    watermarkText={chatWatermarkText}
                    isDarkMode={isDarkMode}
                    isTyping={isTyping}
                  />
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                    <div className="max-w-sm space-y-3">
                      <h3 className="text-base font-bold text-neutral-900 dark:text-white">No Messenger Chat Selected</h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Customize your profile photo and name first, then create a new chat or launch Smart Chat Creator to start chatting.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAppProfileModal(true)}
                          className="px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
                        >
                          Edit Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowComposeModal(true)}
                          className="px-3.5 py-2 rounded-lg bg-[#0084fe] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                        >
                          New Chat
                        </button>
                        <button
                          type="button"
                          onClick={() => openSmartCreator()}
                          className="px-3.5 py-2 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold hover:opacity-90 cursor-pointer"
                        >
                          Smart Creator
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : currentApp === 'whatsapp' ? (
            /* WHATSAPP DESKTOP SPLIT */
            <>
              {/* Left Sidebar: WhatsApp Chats List ("Front Page") */}
              <div className="w-[42%] sm:w-[270px] md:w-[320px] lg:w-[360px] shrink-0 border-r border-neutral-200 dark:border-neutral-800 flex flex-col h-full overflow-hidden">
                <WhatsAppChatsView
                  chats={whatsappChats}
                  currentUser={getPersonalUserForApp('whatsapp')}
                  hasCustomAppProfile={Boolean(perAppProfiles.whatsapp)}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={handleToggleGlobalDarkMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  soundEnabled={soundEnabled}
                  onToggleSound={() => setSoundEnabled(!soundEnabled)}
                  onSelectChat={(id) => {
                    setSelectedWhatsAppChatId(id);
                    setWhatsappChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                  }}
                  onDeleteChat={handleDeleteWhatsAppChat}
                  onDeleteSelectedChats={handleDeleteSelectedWhatsAppChats}
                  onTogglePinChat={handleTogglePinWhatsAppChat}
                  stories={whatsappStories}
                  onSelectStory={(idx) => setActiveStoryView({ app: 'whatsapp', index: idx })}
                  onCreateStory={() => setCreateStoryTarget('whatsapp')}
                  onAutoGenerateStories={() => handleAutoGenerateStories('whatsapp')}
                  onDeleteStory={(storyId) => handleDeleteStory(storyId, 'whatsapp')}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onSwitchApp={() => handleSwitchApp('telegram')}
                  onOpenAppSwitcherMenu={() => setShowAppSwitcherModal(true)}
                  onOpenMetaAi={() => setShowMetaAi(true)}
                  onCreateChat={handleCreateWhatsAppChat}
                  onStartGroupCall={() =>
                    handleLaunchLiveOrGroupCall('group-call', 'whatsapp', {
                      title: activeWhatsAppChat?.name || 'WhatsApp Group Call',
                      topic: activeWhatsAppChat?.groupTopic,
                      avatar: activeWhatsAppChat?.avatarUrl,
                      members: activeWhatsAppChat?.groupMembers
                    })
                  }
                  onStartLiveStream={() =>
                    handleLaunchLiveOrGroupCall('live-stream', 'whatsapp', {
                      title: activeWhatsAppChat?.name || 'WhatsApp Live Stream',
                      topic: activeWhatsAppChat?.groupTopic,
                      avatar: activeWhatsAppChat?.avatarUrl,
                      members: activeWhatsAppChat?.groupMembers
                    })
                  }
                  onJoinLiveStream={() => setShowJoinLiveModal(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalAvatar={handleUpdatePersonalAvatar}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('whatsapp', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              </div>

              {/* Right Pane: WhatsApp Conversation ("Back Page") */}
              <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
                {activeWhatsAppChat ? (
                  <WhatsAppConversationView
                    chat={activeWhatsAppChat}
                    onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                    onBack={() => {}}
                    onSendMessage={handleSendWhatsAppMessage}
                    onEditMessage={handleEditWhatsAppMessage}
                    onDeleteMessage={handleDeleteWhatsAppMessage}
                    onAddDateDivider={handleAddWhatsAppDateDivider}
                    onUpdateChat={handleUpdateWhatsAppChat}
                    onStartCall={(isVideo) =>
                      setCallModal({
                        isVideo,
                        user: {
                          id: activeWhatsAppChat.id,
                          name: activeWhatsAppChat.name,
                          handle: `@${activeWhatsAppChat.id}`,
                          avatar: activeWhatsAppChat.avatarUrl || AVATARS.rec1
                        }
                      })
                    }
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'whatsapp', {
                        title: activeWhatsAppChat.name,
                        topic: activeWhatsAppChat.groupTopic,
                        avatar: activeWhatsAppChat.avatarUrl,
                        members: activeWhatsAppChat.groupMembers
                      })
                    }
                    onStartLiveStream={() =>
                      handleLaunchLiveOrGroupCall('live-stream', 'whatsapp', {
                        title: activeWhatsAppChat.name,
                        topic: activeWhatsAppChat.groupTopic,
                        avatar: activeWhatsAppChat.avatarUrl,
                        members: activeWhatsAppChat.groupMembers
                      })
                    }
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onOpenSmartCreator={() =>
                      openSmartCreator(
                        !activeWhatsAppChat.isGroup && !activeWhatsAppChat.isChannel
                          ? { appType: 'whatsapp', chatId: activeWhatsAppChat.id }
                          : undefined
                      )
                    }
                    autoAbbreviateDivider={whatsappAutoAbbreviateDivider}
                    onToggleAutoAbbreviateDivider={toggleWhatsappAutoAbbreviateDivider}
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    onDeleteChat={() => handleDeleteWhatsAppChat(activeWhatsAppChat.id)}
                    watermarkText={chatWatermarkText}
                    showStatusBar={!isPhoneScreenFit}
                    isDarkMode={isDarkMode}
                  />
                ) : (
                  <div className={`flex-1 flex flex-col items-center justify-center p-8 text-center ${isDarkMode ? 'bg-[#0b141a] text-white' : 'bg-[#efeae2] text-neutral-900'}`}>
                    <div className={`max-w-sm rounded-2xl border p-6 space-y-3 ${isDarkMode ? 'bg-[#111b21] border-white/10' : 'bg-white border-neutral-200'}`}>
                      <h3 className="text-base font-bold">No WhatsApp Chat Selected</h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Set up your profile and use the + button in the sidebar or Smart Creator to start a new chat.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAppProfileModal(true)}
                          className="px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold hover:opacity-85 cursor-pointer"
                        >
                          Edit Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => openSmartCreator()}
                          className="px-3.5 py-2 rounded-lg bg-[#25d366] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                        >
                          Smart Creator
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : currentApp === 'telegram' ? (
            /* TELEGRAM DESKTOP SPLIT */
            <>
              {/* Left Sidebar: Telegram Chats List ("Front Page") */}
              <div
                className={`w-[42%] sm:w-[270px] md:w-[320px] lg:w-[360px] shrink-0 border-r flex flex-col h-full overflow-hidden ${
                  telegramLiteMode ? 'border-neutral-200 bg-white' : 'border-white/10 bg-[#000000]'
                }`}
              >
                <TelegramChatsView
                  chats={telegramChats}
                  currentUser={getPersonalUserForApp('telegram')}
                  hasCustomAppProfile={Boolean(perAppProfiles.telegram)}
                  onSelectChat={(id) => {
                    setSelectedTelegramChatId(id);
                    setTelegramChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                  }}
                  onDeleteChat={handleDeleteTelegramChat}
                  onTogglePinChat={handleTogglePinTelegramChat}
                  stories={telegramStories}
                  onSelectStory={(idx) => setActiveStoryView({ app: 'telegram', index: idx })}
                  onCreateStory={() => setCreateStoryTarget('telegram')}
                  onAutoGenerateStories={() => handleAutoGenerateStories('telegram')}
                  onDeleteStory={(storyId) => handleDeleteStory(storyId, 'telegram')}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                  onCreateChat={handleCreateTelegramChat}
                  onStartGroupCall={() =>
                    handleLaunchLiveOrGroupCall('group-call', 'telegram', {
                      title: activeTelegramChat?.name || 'Telegram Voice/Video Call',
                      topic: activeTelegramChat?.groupTopic,
                      avatar: activeTelegramChat?.avatarUrl,
                      members: activeTelegramChat?.groupMembers
                    })
                  }
                  onStartLiveStream={() =>
                    handleLaunchLiveOrGroupCall('live-stream', 'telegram', {
                      title: activeTelegramChat?.name || 'Telegram Live Stream',
                      topic: activeTelegramChat?.groupTopic,
                      avatar: activeTelegramChat?.avatarUrl,
                      members: activeTelegramChat?.groupMembers
                    })
                  }
                  onJoinLiveStream={() => setShowJoinLiveModal(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isLiteMode={telegramLiteMode}
                  onToggleLiteMode={toggleTelegramLiteMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalAvatar={handleUpdatePersonalAvatar}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('telegram', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              </div>

              {/* Right Pane: Telegram Conversation ("Back Page") */}
              <div
                className={`flex-1 min-w-0 flex flex-col h-full overflow-hidden ${
                  telegramLiteMode ? 'bg-white' : 'bg-[#0e0e12]'
                }`}
              >
                {activeTelegramChat ? (
                  <TelegramConversationView
                    chat={activeTelegramChat}
                    onBack={() => {}}
                    onSendMessage={handleSendTelegramMessage}
                    onEditMessage={handleEditTelegramMessage}
                    onDeleteMessage={handleDeleteTelegramMessage}
                    onAddDateDivider={handleAddTelegramDateDivider}
                    onUpdateChat={handleUpdateTelegramChat}
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'telegram', {
                        title: activeTelegramChat.name,
                        topic: activeTelegramChat.groupTopic,
                        avatar: activeTelegramChat.avatarUrl,
                        members: activeTelegramChat.groupMembers
                      })
                    }
                    onStartLiveStream={() =>
                      handleLaunchLiveOrGroupCall('live-stream', 'telegram', {
                        title: activeTelegramChat.name,
                        topic: activeTelegramChat.groupTopic,
                        avatar: activeTelegramChat.avatarUrl,
                        members: activeTelegramChat.groupMembers
                      })
                    }
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onOpenSmartCreator={() =>
                      openSmartCreator(
                        !activeTelegramChat.isGroup && !activeTelegramChat.isChannel
                          ? { appType: 'telegram', chatId: activeTelegramChat.id }
                          : undefined
                      )
                    }
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    onDeleteChat={() => handleDeleteTelegramChat(activeTelegramChat.id)}
                    watermarkText={chatWatermarkText}
                    showStatusBar={!isPhoneScreenFit}
                    isLiteMode={telegramLiteMode}
                    onToggleLiteMode={toggleTelegramLiteMode}
                  />
                ) : (
                  <div className={`flex-1 flex flex-col items-center justify-center p-8 text-center ${telegramLiteMode ? 'text-neutral-900' : 'text-white'}`}>
                    <div className={`max-w-sm rounded-2xl border p-6 space-y-3 ${telegramLiteMode ? 'bg-neutral-50 border-neutral-200' : 'bg-[#1c1c1e] border-white/10'}`}>
                      <h3 className="text-base font-bold">No Telegram Chat Selected</h3>
                      <p className="text-xs text-[#8e8e93]">
                        Update your profile and create a new Telegram chat or use Smart Creator to begin.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAppProfileModal(true)}
                          className="px-3.5 py-2 rounded-lg border border-neutral-500/30 text-xs font-semibold hover:opacity-85 cursor-pointer"
                        >
                          Edit Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => openSmartCreator()}
                          className="px-3.5 py-2 rounded-lg bg-[#2aabee] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                        >
                          Smart Creator
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : currentApp === 'imessage' ? (
            /* iMESSAGE DESKTOP SPLIT */
            <>
              <div
                className={`w-[42%] sm:w-[270px] md:w-[320px] lg:w-[360px] shrink-0 border-r flex flex-col h-full overflow-hidden ${
                  isDarkMode ? 'border-white/10 bg-black' : 'border-neutral-200 bg-white'
                }`}
              >
                <IMessageInboxView
                  chats={imessageChats}
                  currentUser={getPersonalUserForApp('imessage')}
                  hasCustomAppProfile={Boolean(perAppProfiles.imessage)}
                  onSelectChat={(id) => {
                    setSelectedIMessageChatId(id);
                    setImessageChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                  }}
                  onDeleteChat={handleDeleteIMessageChat}
                  onTogglePinChat={handleTogglePinIMessageChat}
                  onCreateChat={handleCreateIMessageChat}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={handleToggleGlobalDarkMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalAvatar={handleUpdatePersonalAvatar}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('imessage', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              </div>

              <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
                {activeIMessageChat ? (
                  <IMessageConversationView
                    chat={activeIMessageChat}
                    totalUnreadCount={imessageChats.reduce((s, c) => s + (c.unreadCount || 0), 0)}
                    usedAvatars={collectUsedAvatars()}
                    onBack={() => {}}
                    onSendMessage={handleSendIMessage}
                    onEditMessage={handleEditIMessage}
                    onDeleteMessage={handleDeleteIMessage}
                    onDeleteChat={() => handleDeleteIMessageChat(activeIMessageChat.id)}
                    onAddDateDivider={handleAddIMessageDateDivider}
                    onUpdateChat={handleUpdateIMessageChat}
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onOpenSmartCreator={() =>
                      openSmartCreator(
                        !activeIMessageChat.isGroup
                          ? { appType: 'imessage', chatId: activeIMessageChat.id }
                          : undefined
                      )
                    }
                    onEnsureGroupInvite={() => handleEnsureGroupInvite('imessage', activeIMessageChat.id)}
                    onStartCall={(isVideo) =>
                      setCallModal({
                        isVideo,
                        user: {
                          id: activeIMessageChat.id,
                          name: activeIMessageChat.name,
                          handle: activeIMessageChat.phoneOrHandle || activeIMessageChat.name,
                          avatar: activeIMessageChat.avatarUrl || AVATARS.rec1
                        }
                      })
                    }
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'imessage', {
                        title: activeIMessageChat.name,
                        topic: activeIMessageChat.groupTopic,
                        avatar: activeIMessageChat.avatarUrl,
                        members: activeIMessageChat.groupMembers
                      })
                    }
                    isDarkMode={isDarkMode}
                    showStatusBar={!isPhoneScreenFit}
                    watermarkText={chatWatermarkText}
                  />
                ) : (
                  <div className={`flex-1 flex flex-col items-center justify-center p-8 text-center ${isDarkMode ? 'bg-black text-white' : 'bg-white text-neutral-900'}`}>
                    <div className={`max-w-sm rounded-2xl border p-6 space-y-3 ${isDarkMode ? 'bg-[#1c1c1e] border-white/10' : 'bg-neutral-50 border-neutral-200'}`}>
                      <h3 className="text-base font-bold">No iMessage Chat Selected</h3>
                      <p className="text-xs text-[#8e8e93]">
                        Customize your profile and compose a new message or launch Smart Creator to start chatting.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAppProfileModal(true)}
                          className="px-3.5 py-2 rounded-lg border border-neutral-500/30 text-xs font-semibold hover:opacity-85 cursor-pointer"
                        >
                          Edit Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => openSmartCreator()}
                          className="px-3.5 py-2 rounded-lg bg-[#007aff] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                        >
                          Smart Creator
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : currentApp === 'tiktok' ? (
            /* TIKTOK DESKTOP SPLIT */
            <>
              <div
                className={`w-[42%] sm:w-[270px] md:w-[320px] lg:w-[360px] shrink-0 border-r flex flex-col h-full overflow-hidden ${
                  isDarkMode ? 'border-white/10 bg-black' : 'border-neutral-200 bg-white'
                }`}
              >
                <TikTokInboxView
                  chats={tiktokChats}
                  profile={tiktokProfile}
                  onUpdateProfile={(updates) => setTiktokProfile((prev) => ({ ...prev, ...updates }))}
                  activeTab={tiktokScreen === 'profile' ? 'profile' : 'inbox'}
                  onChangeTab={(tab) => setTiktokScreen(tab)}
                  currentUser={getPersonalUserForApp('tiktok')}
                  hasCustomAppProfile={Boolean(perAppProfiles.tiktok)}
                  onSelectChat={(id) => {
                    setSelectedTikTokChatId(id);
                    setTiktokChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                  }}
                  onDeleteChat={handleDeleteTikTokChat}
                  onTogglePinChat={handleTogglePinTikTokChat}
                  onCreateChat={handleCreateTikTokChat}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={handleToggleGlobalDarkMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenAccountProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('tiktok', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              </div>

              <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
                {activeTikTokChat ? (
                  <TikTokConversationView
                    chat={activeTikTokChat}
                    onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                    usedAvatars={collectUsedAvatars()}
                    onBack={() => {}}
                    onSendMessage={handleSendTikTokMessage}
                    onEditMessage={handleEditTikTokMessage}
                    onDeleteMessage={handleDeleteTikTokMessage}
                    onDeleteChat={() => handleDeleteTikTokChat(activeTikTokChat.id)}
                    onAddDateDivider={handleAddTikTokDateDivider}
                    onUpdateChat={handleUpdateTikTokChat}
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onOpenSmartCreator={() =>
                      openSmartCreator(
                        !activeTikTokChat.isGroup
                          ? { appType: 'tiktok', chatId: activeTikTokChat.id }
                          : undefined
                      )
                    }
                    onEnsureGroupInvite={() => handleEnsureGroupInvite('tiktok', activeTikTokChat.id)}
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'tiktok', {
                        title: activeTikTokChat.name,
                        topic: activeTikTokChat.groupTopic,
                        avatar: activeTikTokChat.avatarUrl,
                        members: activeTikTokChat.groupMembers
                      })
                    }
                    isDarkMode={isDarkMode}
                    showStatusBar={!isPhoneScreenFit}
                    watermarkText={chatWatermarkText}
                  />
                ) : (
                  <div className={`flex-1 flex flex-col items-center justify-center p-8 text-center ${isDarkMode ? 'bg-black text-white' : 'bg-white text-neutral-900'}`}>
                    <div className={`max-w-sm rounded-2xl border p-6 space-y-3 ${isDarkMode ? 'bg-[#1c1c1e] border-white/10' : 'bg-neutral-50 border-neutral-200'}`}>
                      <h3 className="text-base font-bold">No TikTok Chat Selected</h3>
                      <p className="text-xs text-[#8e8e93]">
                        Set up your profile and create a new TikTok DM or launch Smart Creator to start chatting.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAppProfileModal(true)}
                          className="px-3.5 py-2 rounded-lg border border-neutral-500/30 text-xs font-semibold hover:opacity-85 cursor-pointer"
                        >
                          Edit Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => openSmartCreator()}
                          className="px-3.5 py-2 rounded-lg bg-[#fe2c55] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                        >
                          Smart Creator
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : currentApp === 'whatsapp_android' ? (
            /* WHATSAPP ANDROID DESKTOP SPLIT */
            <>
              <div
                className={`w-[42%] sm:w-[270px] md:w-[320px] lg:w-[360px] shrink-0 border-r flex flex-col h-full overflow-hidden ${
                  isDarkMode ? 'border-white/10 bg-[#0b141a]' : 'border-neutral-200 bg-white'
                }`}
              >
                <AndroidWhatsAppChatsView
                  chats={whatsappAndroidChats}
                  currentUser={getPersonalUserForApp('whatsapp_android')}
                  hasCustomAppProfile={Boolean(perAppProfiles.whatsapp_android)}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={handleToggleGlobalDarkMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  soundEnabled={soundEnabled}
                  onToggleSound={() => setSoundEnabled(!soundEnabled)}
                  onSelectChat={(id) => {
                    setSelectedWhatsAppAndroidChatId(id);
                    setWhatsappAndroidChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                  }}
                  onDeleteChat={handleDeleteWhatsAppAndroidChat}
                  onDeleteSelectedChats={handleDeleteSelectedWhatsAppAndroidChats}
                  onTogglePinChat={handleTogglePinWhatsAppAndroidChat}
                  stories={whatsappAndroidStories}
                  onSelectStory={(idx) => setActiveStoryView({ app: 'whatsapp_android', index: idx })}
                  onCreateStory={() => setCreateStoryTarget('whatsapp_android')}
                  onAutoGenerateStories={() => handleAutoGenerateStories('whatsapp_android')}
                  onDeleteStory={(storyId) => handleDeleteStory(storyId, 'whatsapp_android')}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onSwitchApp={() => handleSwitchApp('tiktok_android')}
                  onOpenAppSwitcherMenu={() => setShowAppSwitcherModal(true)}
                  onOpenMetaAi={() => setShowMetaAi(true)}
                  onCreateChat={handleCreateWhatsAppAndroidChat}
                  onStartGroupCall={() =>
                    handleLaunchLiveOrGroupCall('group-call', 'whatsapp_android', {
                      title: activeWhatsAppAndroidChat?.name || 'WhatsApp Group Call',
                      topic: activeWhatsAppAndroidChat?.groupTopic,
                      avatar: activeWhatsAppAndroidChat?.avatarUrl,
                      members: activeWhatsAppAndroidChat?.groupMembers
                    })
                  }
                  onStartLiveStream={() =>
                    handleLaunchLiveOrGroupCall('live-stream', 'whatsapp_android', {
                      title: activeWhatsAppAndroidChat?.name || 'WhatsApp Live Stream',
                      topic: activeWhatsAppAndroidChat?.groupTopic,
                      avatar: activeWhatsAppAndroidChat?.avatarUrl,
                      members: activeWhatsAppAndroidChat?.groupMembers
                    })
                  }
                  onJoinLiveStream={() => setShowJoinLiveModal(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalAvatar={handleUpdatePersonalAvatar}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('whatsapp_android', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              </div>

              <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
                {activeWhatsAppAndroidChat ? (
                  <WhatsAppConversationView
                    chat={activeWhatsAppAndroidChat}
                    isAndroid
                    onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                    onBack={() => {}}
                    onSendMessage={handleSendWhatsAppAndroidMessage}
                    onEditMessage={handleEditWhatsAppAndroidMessage}
                    onDeleteMessage={handleDeleteWhatsAppAndroidMessage}
                    onAddDateDivider={handleAddWhatsAppAndroidDateDivider}
                    onUpdateChat={handleUpdateWhatsAppAndroidChat}
                    onStartCall={(isVideo) =>
                      setCallModal({
                        isVideo,
                        user: {
                          id: activeWhatsAppAndroidChat.id,
                          name: activeWhatsAppAndroidChat.name,
                          handle: `@${activeWhatsAppAndroidChat.id}`,
                          avatar: activeWhatsAppAndroidChat.avatarUrl || AVATARS.rec1
                        }
                      })
                    }
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'whatsapp_android', {
                        title: activeWhatsAppAndroidChat.name,
                        topic: activeWhatsAppAndroidChat.groupTopic,
                        avatar: activeWhatsAppAndroidChat.avatarUrl,
                        members: activeWhatsAppAndroidChat.groupMembers
                      })
                    }
                    onStartLiveStream={() =>
                      handleLaunchLiveOrGroupCall('live-stream', 'whatsapp_android', {
                        title: activeWhatsAppAndroidChat.name,
                        topic: activeWhatsAppAndroidChat.groupTopic,
                        avatar: activeWhatsAppAndroidChat.avatarUrl,
                        members: activeWhatsAppAndroidChat.groupMembers
                      })
                    }
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onOpenSmartCreator={() =>
                      openSmartCreator(
                        !activeWhatsAppAndroidChat.isGroup && !activeWhatsAppAndroidChat.isChannel
                          ? { appType: 'whatsapp_android', chatId: activeWhatsAppAndroidChat.id }
                          : undefined
                      )
                    }
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    onDeleteChat={() => handleDeleteWhatsAppAndroidChat(activeWhatsAppAndroidChat.id)}
                    watermarkText={chatWatermarkText}
                    showStatusBar={!isPhoneScreenFit}
                    isDarkMode={isDarkMode}
                  />
                ) : (
                  <div className={`flex-1 flex flex-col items-center justify-center p-8 text-center ${isDarkMode ? 'bg-[#0b141a] text-white' : 'bg-[#efeae2] text-neutral-900'}`}>
                    <div className={`max-w-sm rounded-2xl border p-6 space-y-3 ${isDarkMode ? 'bg-[#111b21] border-white/10' : 'bg-white border-neutral-200'}`}>
                      <h3 className="text-base font-bold">No WhatsApp Chat Selected</h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        Customize your profile and start a new Android WhatsApp chat or open Smart Creator.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAppProfileModal(true)}
                          className="px-3.5 py-2 rounded-lg border border-neutral-500/30 text-xs font-semibold hover:opacity-85 cursor-pointer"
                        >
                          Edit Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => openSmartCreator()}
                          className="px-3.5 py-2 rounded-lg bg-[#1dab61] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                        >
                          Smart Creator
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : currentApp === 'tiktok_android' ? (
            /* TIKTOK ANDROID DESKTOP SPLIT */
            <>
              <div
                className={`w-[42%] sm:w-[270px] md:w-[320px] lg:w-[360px] shrink-0 border-r flex flex-col h-full overflow-hidden ${
                  isDarkMode ? 'border-white/10 bg-black' : 'border-neutral-200 bg-white'
                }`}
              >
                <AndroidTikTokInboxView
                  chats={tiktokAndroidChats}
                  profile={tiktokAndroidProfile}
                  onUpdateProfile={(updates) => setTiktokAndroidProfile((prev) => ({ ...prev, ...updates }))}
                  activeTab={tiktokAndroidScreen === 'profile' ? 'profile' : 'inbox'}
                  onChangeTab={(tab) => setTiktokAndroidScreen(tab)}
                  currentUser={getPersonalUserForApp('tiktok_android')}
                  hasCustomAppProfile={Boolean(perAppProfiles.tiktok_android)}
                  onSelectChat={(id) => {
                    setSelectedTikTokAndroidChatId(id);
                    setTiktokAndroidChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                  }}
                  onDeleteChat={handleDeleteTikTokAndroidChat}
                  onTogglePinChat={handleTogglePinTikTokAndroidChat}
                  onCreateChat={handleCreateTikTokAndroidChat}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={handleToggleGlobalDarkMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenAccountProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('tiktok_android', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              </div>

              <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
                {activeTikTokAndroidChat ? (
                  <TikTokConversationView
                    chat={activeTikTokAndroidChat}
                    isAndroid
                    onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                    usedAvatars={collectUsedAvatars()}
                    onBack={() => {}}
                    onSendMessage={handleSendTikTokAndroidMessage}
                    onEditMessage={handleEditTikTokAndroidMessage}
                    onDeleteMessage={handleDeleteTikTokAndroidMessage}
                    onDeleteChat={() => handleDeleteTikTokAndroidChat(activeTikTokAndroidChat.id)}
                    onAddDateDivider={handleAddTikTokAndroidDateDivider}
                    onUpdateChat={handleUpdateTikTokAndroidChat}
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onOpenSmartCreator={() =>
                      openSmartCreator(
                        !activeTikTokAndroidChat.isGroup
                          ? { appType: 'tiktok_android', chatId: activeTikTokAndroidChat.id }
                          : undefined
                      )
                    }
                    onEnsureGroupInvite={() => handleEnsureGroupInvite('tiktok_android', activeTikTokAndroidChat.id)}
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'tiktok_android', {
                        title: activeTikTokAndroidChat.name,
                        topic: activeTikTokAndroidChat.groupTopic,
                        avatar: activeTikTokAndroidChat.avatarUrl,
                        members: activeTikTokAndroidChat.groupMembers
                      })
                    }
                    isDarkMode={isDarkMode}
                    showStatusBar={!isPhoneScreenFit}
                    watermarkText={chatWatermarkText}
                  />
                ) : (
                  <div className={`flex-1 flex flex-col items-center justify-center p-8 text-center ${isDarkMode ? 'bg-black text-white' : 'bg-white text-neutral-900'}`}>
                    <div className={`max-w-sm rounded-2xl border p-6 space-y-3 ${isDarkMode ? 'bg-[#1c1c1e] border-white/10' : 'bg-neutral-50 border-neutral-200'}`}>
                      <h3 className="text-base font-bold">No TikTok Chat Selected</h3>
                      <p className="text-xs text-[#8e8e93]">
                        Set up your profile and create a new TikTok DM or launch Smart Creator to start chatting.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAppProfileModal(true)}
                          className="px-3.5 py-2 rounded-lg border border-neutral-500/30 text-xs font-semibold hover:opacity-85 cursor-pointer"
                        >
                          Edit Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => openSmartCreator()}
                          className="px-3.5 py-2 rounded-lg bg-[#fe2c55] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                        >
                          Smart Creator
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* TELEGRAM ANDROID DESKTOP SPLIT */
            <>
              <div
                className={`w-[42%] sm:w-[270px] md:w-[320px] lg:w-[360px] shrink-0 border-r flex flex-col h-full overflow-hidden ${
                  telegramLiteMode ? 'border-neutral-200 bg-white' : 'border-white/10 bg-[#17212b]'
                }`}
              >
                <TelegramChatsView
                  isAndroid
                  chats={telegramAndroidChats}
                  currentUser={getPersonalUserForApp('telegram_android')}
                  hasCustomAppProfile={Boolean(perAppProfiles.telegram_android)}
                  onSelectChat={(id) => {
                    setSelectedTelegramAndroidChatId(id);
                    setTelegramAndroidChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                  }}
                  onDeleteChat={handleDeleteTelegramAndroidChat}
                  onTogglePinChat={handleTogglePinTelegramAndroidChat}
                  stories={telegramAndroidStories}
                  onSelectStory={(idx) => setActiveStoryView({ app: 'telegram_android', index: idx })}
                  onCreateStory={() => setCreateStoryTarget('telegram_android')}
                  onAutoGenerateStories={() => handleAutoGenerateStories('telegram_android')}
                  onDeleteStory={(storyId) => handleDeleteStory(storyId, 'telegram_android')}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                  onCreateChat={handleCreateTelegramAndroidChat}
                  onStartGroupCall={() =>
                    handleLaunchLiveOrGroupCall('group-call', 'telegram_android', {
                      title: activeTelegramAndroidChat?.name || 'Telegram Voice/Video Call',
                      topic: activeTelegramAndroidChat?.groupTopic,
                      avatar: activeTelegramAndroidChat?.avatarUrl,
                      members: activeTelegramAndroidChat?.groupMembers
                    })
                  }
                  onStartLiveStream={() =>
                    handleLaunchLiveOrGroupCall('live-stream', 'telegram_android', {
                      title: activeTelegramAndroidChat?.name || 'Telegram Live Stream',
                      topic: activeTelegramAndroidChat?.groupTopic,
                      avatar: activeTelegramAndroidChat?.avatarUrl,
                      members: activeTelegramAndroidChat?.groupMembers
                    })
                  }
                  onJoinLiveStream={() => setShowJoinLiveModal(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isLiteMode={telegramLiteMode}
                  onToggleLiteMode={toggleTelegramLiteMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalAvatar={handleUpdatePersonalAvatar}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('telegram_android', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              </div>

              <div
                className={`flex-1 min-w-0 flex flex-col h-full overflow-hidden ${
                  telegramLiteMode ? 'bg-white' : 'bg-[#0e1621]'
                }`}
              >
                {activeTelegramAndroidChat ? (
                  <TelegramConversationView
                    isAndroid
                    chat={activeTelegramAndroidChat}
                    onBack={() => {}}
                    onSendMessage={handleSendTelegramAndroidMessage}
                    onEditMessage={handleEditTelegramAndroidMessage}
                    onDeleteMessage={handleDeleteTelegramAndroidMessage}
                    onAddDateDivider={handleAddTelegramAndroidDateDivider}
                    onUpdateChat={handleUpdateTelegramAndroidChat}
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'telegram_android', {
                        title: activeTelegramAndroidChat.name,
                        topic: activeTelegramAndroidChat.groupTopic,
                        avatar: activeTelegramAndroidChat.avatarUrl,
                        members: activeTelegramAndroidChat.groupMembers
                      })
                    }
                    onStartLiveStream={() =>
                      handleLaunchLiveOrGroupCall('live-stream', 'telegram_android', {
                        title: activeTelegramAndroidChat.name,
                        topic: activeTelegramAndroidChat.groupTopic,
                        avatar: activeTelegramAndroidChat.avatarUrl,
                        members: activeTelegramAndroidChat.groupMembers
                      })
                    }
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onOpenSmartCreator={() =>
                      openSmartCreator(
                        !activeTelegramAndroidChat.isGroup && !activeTelegramAndroidChat.isChannel
                          ? { appType: 'telegram_android', chatId: activeTelegramAndroidChat.id }
                          : undefined
                      )
                    }
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    onDeleteChat={() => handleDeleteTelegramAndroidChat(activeTelegramAndroidChat.id)}
                    watermarkText={chatWatermarkText}
                    showStatusBar={!isPhoneScreenFit}
                    isLiteMode={telegramLiteMode}
                    onToggleLiteMode={toggleTelegramLiteMode}
                  />
                ) : (
                  <div className={`flex-1 flex flex-col items-center justify-center p-8 text-center ${telegramLiteMode ? 'text-neutral-900' : 'text-white'}`}>
                    <div className={`max-w-sm rounded-2xl border p-6 space-y-3 ${telegramLiteMode ? 'bg-neutral-50 border-neutral-200' : 'bg-[#17212b] border-white/10'}`}>
                      <h3 className="text-base font-bold">No Telegram Chat Selected</h3>
                      <p className="text-xs text-[#8e8e93]">
                        Update your profile and create a new Telegram chat or launch Smart Creator to get started.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAppProfileModal(true)}
                          className="px-3.5 py-2 rounded-lg border border-neutral-500/30 text-xs font-semibold hover:opacity-85 cursor-pointer"
                        >
                          Edit Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => openSmartCreator()}
                          className="px-3.5 py-2 rounded-lg bg-[#2aabee] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                        >
                          Smart Creator
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
          </div>
          {showNavigationBar && (
            <AndroidNavBar
              isDarkMode={navIsDark}
              onBack={handleNavBarBack}
              onHome={handleNavBarHome}
              onRecents={() => setShowAppSwitcherModal(true)}
              visibleButtons={selectedNavButtons}
              buttonStyle={navButtonStyle}
              bgHex={navTheme.bgHex}
              borderHex={navTheme.borderHex}
              textHex={navTheme.textHex}
            />
          )}
        </div>
      ) : (
        /* ================= PHONE VIEW (SCREENSHOT ACCURATE) ================= */
        <div className={`w-full flex-1 min-h-0 bg-white dark:bg-neutral-900 relative overflow-hidden flex flex-col transition-all ${
          isPhoneScreenFit
            ? 'max-w-none rounded-none border-0 shadow-none'
            : 'max-w-md sm:max-h-[844px] sm:my-auto sm:rounded-[40px] shadow-2xl border-0 sm:border-[8px] sm:border-neutral-800 dark:sm:border-neutral-800'
        }`}>
          {/* Main Viewport Content */}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
            {currentApp === 'messenger' ? (
              /* MESSENGER PHONE VIEW */
              currentScreen === 'inbox' || !activeConversation ? (
                <>
                  {activeTab === 'chats' && (
                    <InboxView
                      conversations={conversations}
                      stories={stories}
                      currentUser={getPersonalUserForApp('messenger')}
                      recommendedFriends={recommendedFriends}
                      moreUsers={moreUsers}
                      authUser={authUser}
                      activeFilter={activeFilter}
                      onFilterChange={setActiveFilter}
                      onSelectChat={(id) => {
                        setSelectedChatId(id);
                        setConversations((prev) =>
                          prev.map((c) =>
                            c.id === id ? { ...c, unread: false, unreadCount: 0 } : c
                          )
                        );
                        setCurrentScreen('conversation');
                      }}
                      onDeleteChat={handleDeleteMessengerChat}
                      onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                      onOpenMetaAi={() => setShowMetaAi(true)}
                      onSelectStory={(idx) => setActiveStoryView({ app: 'messenger', index: idx })}
                      onCreateStory={() => setCreateStoryTarget('messenger')}
                      onAutoGenerateStories={() => handleAutoGenerateStories('messenger')}
                      onDeleteStory={(storyId) => handleDeleteStory(storyId, 'messenger')}
                      onComposeNew={() => setShowComposeModal(true)}
                      onStartChat={handleSelectNewUser}
                      onAddFriend={handleAddFriend}
                      onDismissFriend={handleDismissFriend}
                      onRefreshDiscovery={handleRefreshDiscovery}
                      onSwitchApp={() => setShowAppSwitcherModal(true)}
                      onOpenWallet={() => openWalletWithMode('credits')}
                      onOpenAdmin={() => setShowAdminModal(true)}
                      onOpenProfile={() => setShowAppProfileModal(true)}
                      onStartGroupCall={() =>
                        handleLaunchLiveOrGroupCall('group-call', 'messenger', {
                          title: activeConversation?.title || 'Messenger Group Call',
                          topic: activeConversation?.groupTopic,
                          avatar: activeConversation?.participant.avatar,
                          members: activeConversation?.groupMembers
                        })
                      }
                      onStartLiveStream={() =>
                        handleLaunchLiveOrGroupCall('live-stream', 'messenger', {
                          title: activeConversation?.title || 'Messenger Live Stream',
                          topic: activeConversation?.groupTopic,
                          avatar: activeConversation?.participant.avatar,
                          members: activeConversation?.groupMembers
                        })
                      }
                      onJoinLiveStream={() => setShowJoinLiveModal(true)}
                      onJoinGroup={() => setShowJoinGroupModal(true)}
                      showStatusBar={!isPhoneScreenFit}
                      onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('messenger', 2)}
                      onOpenSmartCreator={() => openSmartCreator()}
                    />
                  )}

                  {activeTab === 'stories' && (
                    <StoriesTab
                      stories={stories}
                      currentUser={getPersonalUserForApp('messenger')}
                      onSelectStory={(idx) => setActiveStoryView({ app: 'messenger', index: idx })}
                      onCreateStory={() => setCreateStoryTarget('messenger')}
                      onAutoGenerateStories={() => handleAutoGenerateStories('messenger')}
                      onDeleteStory={(storyId) => handleDeleteStory(storyId, 'messenger')}
                    />
                  )}

                  {activeTab === 'notifications' && (
                    <NotificationsTab
                      notifications={notifications}
                      onMarkAllAsRead={() =>
                        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                      }
                      onSelectNotification={(item) => {
                        if (item.type === 'message' || item.type === 'reaction') {
                          if (conversations[0]?.id) setSelectedChatId(conversations[0].id);
                          setCurrentScreen('conversation');
                        }
                      }}
                    />
                  )}

                  {activeTab === 'menu' && (
                    <MenuTab
                      currentUser={getPersonalUserForApp('messenger')}
                      hasCustomAppProfile={Boolean(perAppProfiles.messenger)}
                      isDarkMode={isDarkMode}
                      onToggleDarkMode={handleToggleGlobalDarkMode}
                      themePreference={themePreference}
                      onSetThemePreference={handleSetThemePreference}
                      isDesktopView={isDesktopView}
                      onToggleDesktopView={() => setIsDesktopView(!isDesktopView)}
                      isPhoneScreenFit={isPhoneScreenFit}
                      onTogglePhoneScreenFit={togglePhoneScreenFit}
                      soundEnabled={soundEnabled}
                      onToggleSound={() => setSoundEnabled(!soundEnabled)}
                      activeStatus={activeStatus}
                      onToggleActiveStatus={() => setActiveStatus(!activeStatus)}
                      onSwitchApp={() => handleSwitchApp('whatsapp')}
                      onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                      authUser={authUser}
                      onOpenWallet={() => openWalletWithMode('credits')}
                      onOpenAdmin={() => setShowAdminModal(true)}
                      onOpenProfile={() => setShowAppProfileModal(true)}
                      onUpdatePersonalAvatar={handleUpdatePersonalAvatar}
                      onUpdatePersonalProfile={handleUpdatePersonalProfile}
                      onLogout={handleLogout}
                      showNavigationBar={showNavigationBar}
                      onToggleNavigationBar={toggleNavigationBar}
                      selectedNavButtons={selectedNavButtons}
                      onToggleNavButton={handleToggleNavButton}
                      navButtonStyle={navButtonStyle}
                      onSelectNavButtonStyle={handleSelectNavButtonStyle}
                      onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('messenger', 2)}
                      onOpenSmartCreator={() => openSmartCreator()}
                      onOpenHelp={() => setShowHelpModal(true)}
                    />
                  )}

                  {/* Bottom Navigation Tabs */}
                  <BottomTabsBar
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                    unreadChatsCount={unreadChatsCount}
                    unreadNotifsCount={unreadNotifsCount}
                  />
                </>
              ) : (
                activeConversation && (
                  <ConversationView
                    conversation={activeConversation}
                    currentUser={getPersonalUserForApp('messenger')}
                    onBack={() => setCurrentScreen('inbox')}
                    onSendMessage={handleSendMessage}
                    onEditMessage={handleEditMessage}
                    onDeleteMessage={handleDeleteMessage}
                    onAddDateDivider={handleAddDateDivider}
                    onAddReaction={handleAddReaction}
                    onStartCall={(isVideo) =>
                      setCallModal({ isVideo, user: activeConversation.participant })
                    }
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'messenger', {
                        title: activeConversation.title,
                        topic: activeConversation.groupTopic,
                        avatar: activeConversation.participant.avatar,
                        members: activeConversation.groupMembers
                      })
                    }
                    onStartLiveStream={() =>
                      handleLaunchLiveOrGroupCall('live-stream', 'messenger', {
                        title: activeConversation.title,
                        topic: activeConversation.groupTopic,
                        avatar: activeConversation.participant.avatar,
                        members: activeConversation.groupMembers
                      })
                    }
                    onViewProfile={(u) => setProfileModalUser(u)}
                    onUpdateWallpaper={(wp) => handleUpdateMessengerConversation({ wallpaper: wp })}
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    watermarkText={chatWatermarkText}
                    isDarkMode={isDarkMode}
                    isTyping={isTyping}
                    showStatusBar={!isPhoneScreenFit}
                  />
                )
              )
            ) : currentApp === 'whatsapp' ? (
              /* WHATSAPP BUSINESS PHONE VIEW */
              whatsappScreen === 'chats' || !activeWhatsAppChat ? (
                /* FRONT PAGE: WhatsApp Chats List matching image_08e26a6b.png */
                <WhatsAppChatsView
                  chats={whatsappChats}
                  currentUser={getPersonalUserForApp('whatsapp')}
                  hasCustomAppProfile={Boolean(perAppProfiles.whatsapp)}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={handleToggleGlobalDarkMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  soundEnabled={soundEnabled}
                  onToggleSound={() => setSoundEnabled(!soundEnabled)}
                  onSelectChat={(id) => {
                    setSelectedWhatsAppChatId(id);
                    setWhatsappChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                    setWhatsappScreen('conversation');
                  }}
                  onDeleteChat={handleDeleteWhatsAppChat}
                  onDeleteSelectedChats={handleDeleteSelectedWhatsAppChats}
                  onTogglePinChat={handleTogglePinWhatsAppChat}
                  stories={whatsappStories}
                  onSelectStory={(idx) => setActiveStoryView({ app: 'whatsapp', index: idx })}
                  onCreateStory={() => setCreateStoryTarget('whatsapp')}
                  onAutoGenerateStories={() => handleAutoGenerateStories('whatsapp')}
                  onDeleteStory={(storyId) => handleDeleteStory(storyId, 'whatsapp')}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onSwitchApp={() => handleSwitchApp('telegram')}
                  onOpenAppSwitcherMenu={() => setShowAppSwitcherModal(true)}
                  onOpenMetaAi={() => setShowMetaAi(true)}
                  onCreateChat={handleCreateWhatsAppChat}
                  onStartGroupCall={() =>
                    handleLaunchLiveOrGroupCall('group-call', 'whatsapp', {
                      title: activeWhatsAppChat?.name || 'WhatsApp Group Call',
                      topic: activeWhatsAppChat?.groupTopic,
                      avatar: activeWhatsAppChat?.avatarUrl,
                      members: activeWhatsAppChat?.groupMembers
                    })
                  }
                  onStartLiveStream={() =>
                    handleLaunchLiveOrGroupCall('live-stream', 'whatsapp', {
                      title: activeWhatsAppChat?.name || 'WhatsApp Live Stream',
                      topic: activeWhatsAppChat?.groupTopic,
                      avatar: activeWhatsAppChat?.avatarUrl,
                      members: activeWhatsAppChat?.groupMembers
                    })
                  }
                  onJoinLiveStream={() => setShowJoinLiveModal(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalAvatar={handleUpdatePersonalAvatar}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('whatsapp', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              ) : (
                /* BACK PAGE: WhatsApp Conversation matching image_c5e032d7.png */
                activeWhatsAppChat && (
                  <WhatsAppConversationView
                    chat={activeWhatsAppChat}
                    onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                    onBack={() => setWhatsappScreen('chats')}
                    onSendMessage={handleSendWhatsAppMessage}
                    onEditMessage={handleEditWhatsAppMessage}
                    onDeleteMessage={handleDeleteWhatsAppMessage}
                    onAddDateDivider={handleAddWhatsAppDateDivider}
                    onUpdateChat={handleUpdateWhatsAppChat}
                    onStartCall={(isVideo) =>
                      setCallModal({
                        isVideo,
                        user: {
                          id: activeWhatsAppChat.id,
                          name: activeWhatsAppChat.name,
                          handle: `@${activeWhatsAppChat.id}`,
                          avatar: activeWhatsAppChat.avatarUrl || AVATARS.rec1
                        }
                      })
                    }
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'whatsapp', {
                        title: activeWhatsAppChat.name,
                        topic: activeWhatsAppChat.groupTopic,
                        avatar: activeWhatsAppChat.avatarUrl,
                        members: activeWhatsAppChat.groupMembers
                      })
                    }
                    onStartLiveStream={() =>
                      handleLaunchLiveOrGroupCall('live-stream', 'whatsapp', {
                        title: activeWhatsAppChat.name,
                        topic: activeWhatsAppChat.groupTopic,
                        avatar: activeWhatsAppChat.avatarUrl,
                        members: activeWhatsAppChat.groupMembers
                      })
                    }
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onOpenSmartCreator={() =>
                      openSmartCreator(
                        !activeWhatsAppChat.isGroup && !activeWhatsAppChat.isChannel
                          ? { appType: 'whatsapp', chatId: activeWhatsAppChat.id }
                          : undefined
                      )
                    }
                    autoAbbreviateDivider={whatsappAutoAbbreviateDivider}
                    onToggleAutoAbbreviateDivider={toggleWhatsappAutoAbbreviateDivider}
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    onDeleteChat={() => handleDeleteWhatsAppChat(activeWhatsAppChat.id)}
                    watermarkText={chatWatermarkText}
                    showStatusBar={!isPhoneScreenFit}
                    isDarkMode={isDarkMode}
                  />
                )
              )
            ) : currentApp === 'telegram' ? (
              /* TELEGRAM PHONE VIEW matching image_f6aca134.png and image_22e6aad5.png */
              telegramScreen === 'chats' || !activeTelegramChat ? (
                /* FRONT PAGE: Telegram Chats screen */
                <TelegramChatsView
                  chats={telegramChats}
                  currentUser={getPersonalUserForApp('telegram')}
                  hasCustomAppProfile={Boolean(perAppProfiles.telegram)}
                  onSelectChat={(id) => {
                    setSelectedTelegramChatId(id);
                    setTelegramChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                    setTelegramScreen('conversation');
                  }}
                  onDeleteChat={handleDeleteTelegramChat}
                  onTogglePinChat={handleTogglePinTelegramChat}
                  stories={telegramStories}
                  onSelectStory={(idx) => setActiveStoryView({ app: 'telegram', index: idx })}
                  onCreateStory={() => setCreateStoryTarget('telegram')}
                  onAutoGenerateStories={() => handleAutoGenerateStories('telegram')}
                  onDeleteStory={(storyId) => handleDeleteStory(storyId, 'telegram')}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                  onCreateChat={handleCreateTelegramChat}
                  onStartGroupCall={() =>
                    handleLaunchLiveOrGroupCall('group-call', 'telegram', {
                      title: activeTelegramChat?.name || 'Telegram Voice/Video Call',
                      topic: activeTelegramChat?.groupTopic,
                      avatar: activeTelegramChat?.avatarUrl,
                      members: activeTelegramChat?.groupMembers
                    })
                  }
                  onStartLiveStream={() =>
                    handleLaunchLiveOrGroupCall('live-stream', 'telegram', {
                      title: activeTelegramChat?.name || 'Telegram Live Stream',
                      topic: activeTelegramChat?.groupTopic,
                      avatar: activeTelegramChat?.avatarUrl,
                      members: activeTelegramChat?.groupMembers
                    })
                  }
                  onJoinLiveStream={() => setShowJoinLiveModal(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isLiteMode={telegramLiteMode}
                  onToggleLiteMode={toggleTelegramLiteMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalAvatar={handleUpdatePersonalAvatar}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('telegram', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              ) : (
                /* BACK PAGE: Telegram Conversation */
                activeTelegramChat && (
                  <TelegramConversationView
                    chat={activeTelegramChat}
                    onBack={() => setTelegramScreen('chats')}
                    onSendMessage={handleSendTelegramMessage}
                    onEditMessage={handleEditTelegramMessage}
                    onDeleteMessage={handleDeleteTelegramMessage}
                    onAddDateDivider={handleAddTelegramDateDivider}
                    onUpdateChat={handleUpdateTelegramChat}
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'telegram', {
                        title: activeTelegramChat.name,
                        topic: activeTelegramChat.groupTopic,
                        avatar: activeTelegramChat.avatarUrl,
                        members: activeTelegramChat.groupMembers
                      })
                    }
                    onStartLiveStream={() =>
                      handleLaunchLiveOrGroupCall('live-stream', 'telegram', {
                        title: activeTelegramChat.name,
                        topic: activeTelegramChat.groupTopic,
                        avatar: activeTelegramChat.avatarUrl,
                        members: activeTelegramChat.groupMembers
                      })
                    }
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onOpenSmartCreator={() =>
                      openSmartCreator(
                        !activeTelegramChat.isGroup && !activeTelegramChat.isChannel
                          ? { appType: 'telegram', chatId: activeTelegramChat.id }
                          : undefined
                      )
                    }
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    onDeleteChat={() => handleDeleteTelegramChat(activeTelegramChat.id)}
                    watermarkText={chatWatermarkText}
                    showStatusBar={!isPhoneScreenFit}
                    isLiteMode={telegramLiteMode}
                    onToggleLiteMode={toggleTelegramLiteMode}
                  />
                )
              )
            ) : currentApp === 'imessage' ? (
              /* iMESSAGE PHONE VIEW */
              imessageScreen === 'chats' || !activeIMessageChat ? (
                <IMessageInboxView
                  chats={imessageChats}
                  currentUser={getPersonalUserForApp('imessage')}
                  hasCustomAppProfile={Boolean(perAppProfiles.imessage)}
                  onSelectChat={(id) => {
                    setSelectedIMessageChatId(id);
                    setImessageChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                    setImessageScreen('conversation');
                  }}
                  onDeleteChat={handleDeleteIMessageChat}
                  onTogglePinChat={handleTogglePinIMessageChat}
                  onCreateChat={handleCreateIMessageChat}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={handleToggleGlobalDarkMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalAvatar={handleUpdatePersonalAvatar}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('imessage', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              ) : (
                activeIMessageChat && (
                  <IMessageConversationView
                    chat={activeIMessageChat}
                    totalUnreadCount={imessageChats.reduce((s, c) => s + (c.unreadCount || 0), 0)}
                    usedAvatars={collectUsedAvatars()}
                    onBack={() => setImessageScreen('chats')}
                    onSendMessage={handleSendIMessage}
                    onEditMessage={handleEditIMessage}
                    onDeleteMessage={handleDeleteIMessage}
                    onDeleteChat={() => handleDeleteIMessageChat(activeIMessageChat.id)}
                    onAddDateDivider={handleAddIMessageDateDivider}
                    onUpdateChat={handleUpdateIMessageChat}
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onOpenSmartCreator={() =>
                      openSmartCreator(
                        !activeIMessageChat.isGroup
                          ? { appType: 'imessage', chatId: activeIMessageChat.id }
                          : undefined
                      )
                    }
                    onEnsureGroupInvite={() => handleEnsureGroupInvite('imessage', activeIMessageChat.id)}
                    onStartCall={(isVideo) =>
                      setCallModal({
                        isVideo,
                        user: {
                          id: activeIMessageChat.id,
                          name: activeIMessageChat.name,
                          handle: activeIMessageChat.phoneOrHandle || activeIMessageChat.name,
                          avatar: activeIMessageChat.avatarUrl || AVATARS.rec1
                        }
                      })
                    }
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'imessage', {
                        title: activeIMessageChat.name,
                        topic: activeIMessageChat.groupTopic,
                        avatar: activeIMessageChat.avatarUrl,
                        members: activeIMessageChat.groupMembers
                      })
                    }
                    isDarkMode={isDarkMode}
                    showStatusBar={!isPhoneScreenFit}
                    watermarkText={chatWatermarkText}
                  />
                )
              )
            ) : currentApp === 'tiktok' ? (
              /* TIKTOK PHONE VIEW */
              tiktokScreen === 'conversation' && activeTikTokChat ? (
                <TikTokConversationView
                  chat={activeTikTokChat}
                  onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                  usedAvatars={collectUsedAvatars()}
                  onBack={() => setTiktokScreen('inbox')}
                  onSendMessage={handleSendTikTokMessage}
                  onEditMessage={handleEditTikTokMessage}
                  onDeleteMessage={handleDeleteTikTokMessage}
                  onDeleteChat={() => handleDeleteTikTokChat(activeTikTokChat.id)}
                  onAddDateDivider={handleAddTikTokDateDivider}
                  onUpdateChat={handleUpdateTikTokChat}
                  onSaveChat={() => flushWorkspaceSave(undefined, true)}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                  onOpenSmartCreator={() =>
                    openSmartCreator(
                      !activeTikTokChat.isGroup
                        ? { appType: 'tiktok', chatId: activeTikTokChat.id }
                        : undefined
                    )
                  }
                  onEnsureGroupInvite={() => handleEnsureGroupInvite('tiktok', activeTikTokChat.id)}
                  onStartGroupCall={() =>
                    handleLaunchLiveOrGroupCall('group-call', 'tiktok', {
                      title: activeTikTokChat.name,
                      topic: activeTikTokChat.groupTopic,
                      avatar: activeTikTokChat.avatarUrl,
                      members: activeTikTokChat.groupMembers
                    })
                  }
                  isDarkMode={isDarkMode}
                  showStatusBar={!isPhoneScreenFit}
                  watermarkText={chatWatermarkText}
                />
              ) : (
                <TikTokInboxView
                  chats={tiktokChats}
                  profile={tiktokProfile}
                  onUpdateProfile={(updates) => setTiktokProfile((prev) => ({ ...prev, ...updates }))}
                  activeTab={tiktokScreen === 'profile' ? 'profile' : 'inbox'}
                  onChangeTab={(tab) => setTiktokScreen(tab)}
                  currentUser={getPersonalUserForApp('tiktok')}
                  hasCustomAppProfile={Boolean(perAppProfiles.tiktok)}
                  onSelectChat={(id) => {
                    setSelectedTikTokChatId(id);
                    setTiktokChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                    setTiktokScreen('conversation');
                  }}
                  onDeleteChat={handleDeleteTikTokChat}
                  onTogglePinChat={handleTogglePinTikTokChat}
                  onCreateChat={handleCreateTikTokChat}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={handleToggleGlobalDarkMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenAccountProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('tiktok', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              )
            ) : currentApp === 'whatsapp_android' ? (
              /* WHATSAPP ANDROID PHONE VIEW */
              whatsappAndroidScreen === 'chats' || !activeWhatsAppAndroidChat ? (
                <AndroidWhatsAppChatsView
                  chats={whatsappAndroidChats}
                  currentUser={getPersonalUserForApp('whatsapp_android')}
                  hasCustomAppProfile={Boolean(perAppProfiles.whatsapp_android)}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={handleToggleGlobalDarkMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  soundEnabled={soundEnabled}
                  onToggleSound={() => setSoundEnabled(!soundEnabled)}
                  onSelectChat={(id) => {
                    setSelectedWhatsAppAndroidChatId(id);
                    setWhatsappAndroidChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                    setWhatsappAndroidScreen('conversation');
                  }}
                  onDeleteChat={handleDeleteWhatsAppAndroidChat}
                  onDeleteSelectedChats={handleDeleteSelectedWhatsAppAndroidChats}
                  onTogglePinChat={handleTogglePinWhatsAppAndroidChat}
                  stories={whatsappAndroidStories}
                  onSelectStory={(idx) => setActiveStoryView({ app: 'whatsapp_android', index: idx })}
                  onCreateStory={() => setCreateStoryTarget('whatsapp_android')}
                  onAutoGenerateStories={() => handleAutoGenerateStories('whatsapp_android')}
                  onDeleteStory={(storyId) => handleDeleteStory(storyId, 'whatsapp_android')}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onSwitchApp={() => handleSwitchApp('tiktok_android')}
                  onOpenAppSwitcherMenu={() => setShowAppSwitcherModal(true)}
                  onOpenMetaAi={() => setShowMetaAi(true)}
                  onCreateChat={handleCreateWhatsAppAndroidChat}
                  onStartGroupCall={() =>
                    handleLaunchLiveOrGroupCall('group-call', 'whatsapp_android', {
                      title: activeWhatsAppAndroidChat?.name || 'WhatsApp Group Call',
                      topic: activeWhatsAppAndroidChat?.groupTopic,
                      avatar: activeWhatsAppAndroidChat?.avatarUrl,
                      members: activeWhatsAppAndroidChat?.groupMembers
                    })
                  }
                  onStartLiveStream={() =>
                    handleLaunchLiveOrGroupCall('live-stream', 'whatsapp_android', {
                      title: activeWhatsAppAndroidChat?.name || 'WhatsApp Live Stream',
                      topic: activeWhatsAppAndroidChat?.groupTopic,
                      avatar: activeWhatsAppAndroidChat?.avatarUrl,
                      members: activeWhatsAppAndroidChat?.groupMembers
                    })
                  }
                  onJoinLiveStream={() => setShowJoinLiveModal(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalAvatar={handleUpdatePersonalAvatar}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('whatsapp_android', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              ) : (
                activeWhatsAppAndroidChat && (
                  <WhatsAppConversationView
                    chat={activeWhatsAppAndroidChat}
                    isAndroid
                    onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                    onBack={() => setWhatsappAndroidScreen('chats')}
                    onSendMessage={handleSendWhatsAppAndroidMessage}
                    onEditMessage={handleEditWhatsAppAndroidMessage}
                    onDeleteMessage={handleDeleteWhatsAppAndroidMessage}
                    onAddDateDivider={handleAddWhatsAppAndroidDateDivider}
                    onUpdateChat={handleUpdateWhatsAppAndroidChat}
                    onStartCall={(isVideo) =>
                      setCallModal({
                        isVideo,
                        user: {
                          id: activeWhatsAppAndroidChat.id,
                          name: activeWhatsAppAndroidChat.name,
                          handle: `@${activeWhatsAppAndroidChat.id}`,
                          avatar: activeWhatsAppAndroidChat.avatarUrl || AVATARS.rec1
                        }
                      })
                    }
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'whatsapp_android', {
                        title: activeWhatsAppAndroidChat.name,
                        topic: activeWhatsAppAndroidChat.groupTopic,
                        avatar: activeWhatsAppAndroidChat.avatarUrl,
                        members: activeWhatsAppAndroidChat.groupMembers
                      })
                    }
                    onStartLiveStream={() =>
                      handleLaunchLiveOrGroupCall('live-stream', 'whatsapp_android', {
                        title: activeWhatsAppAndroidChat.name,
                        topic: activeWhatsAppAndroidChat.groupTopic,
                        avatar: activeWhatsAppAndroidChat.avatarUrl,
                        members: activeWhatsAppAndroidChat.groupMembers
                      })
                    }
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onOpenSmartCreator={() =>
                      openSmartCreator(
                        !activeWhatsAppAndroidChat.isGroup && !activeWhatsAppAndroidChat.isChannel
                          ? { appType: 'whatsapp_android', chatId: activeWhatsAppAndroidChat.id }
                          : undefined
                      )
                    }
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    onDeleteChat={() => handleDeleteWhatsAppAndroidChat(activeWhatsAppAndroidChat.id)}
                    watermarkText={chatWatermarkText}
                    showStatusBar={!isPhoneScreenFit}
                    isDarkMode={isDarkMode}
                  />
                )
              )
            ) : currentApp === 'tiktok_android' ? (
              /* TIKTOK ANDROID PHONE VIEW */
              tiktokAndroidScreen === 'conversation' && activeTikTokAndroidChat ? (
                <TikTokConversationView
                  chat={activeTikTokAndroidChat}
                  isAndroid
                  onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                  usedAvatars={collectUsedAvatars()}
                  onBack={() => setTiktokAndroidScreen('inbox')}
                  onSendMessage={handleSendTikTokAndroidMessage}
                  onEditMessage={handleEditTikTokAndroidMessage}
                  onDeleteMessage={handleDeleteTikTokAndroidMessage}
                  onDeleteChat={() => handleDeleteTikTokAndroidChat(activeTikTokAndroidChat.id)}
                  onAddDateDivider={handleAddTikTokAndroidDateDivider}
                  onUpdateChat={handleUpdateTikTokAndroidChat}
                  onSaveChat={() => flushWorkspaceSave(undefined, true)}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                  onOpenSmartCreator={() =>
                    openSmartCreator(
                      !activeTikTokAndroidChat.isGroup
                        ? { appType: 'tiktok_android', chatId: activeTikTokAndroidChat.id }
                        : undefined
                    )
                  }
                  onEnsureGroupInvite={() => handleEnsureGroupInvite('tiktok_android', activeTikTokAndroidChat.id)}
                  onStartGroupCall={() =>
                    handleLaunchLiveOrGroupCall('group-call', 'tiktok_android', {
                      title: activeTikTokAndroidChat.name,
                      topic: activeTikTokAndroidChat.groupTopic,
                      avatar: activeTikTokAndroidChat.avatarUrl,
                      members: activeTikTokAndroidChat.groupMembers
                    })
                  }
                  isDarkMode={isDarkMode}
                  showStatusBar={!isPhoneScreenFit}
                  watermarkText={chatWatermarkText}
                />
              ) : (
                <AndroidTikTokInboxView
                  chats={tiktokAndroidChats}
                  profile={tiktokAndroidProfile}
                  onUpdateProfile={(updates) => setTiktokAndroidProfile((prev) => ({ ...prev, ...updates }))}
                  activeTab={tiktokAndroidScreen === 'profile' ? 'profile' : 'inbox'}
                  onChangeTab={(tab) => setTiktokAndroidScreen(tab)}
                  currentUser={getPersonalUserForApp('tiktok_android')}
                  hasCustomAppProfile={Boolean(perAppProfiles.tiktok_android)}
                  onSelectChat={(id) => {
                    setSelectedTikTokAndroidChatId(id);
                    setTiktokAndroidChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                    setTiktokAndroidScreen('conversation');
                  }}
                  onDeleteChat={handleDeleteTikTokAndroidChat}
                  onTogglePinChat={handleTogglePinTikTokAndroidChat}
                  onCreateChat={handleCreateTikTokAndroidChat}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={handleToggleGlobalDarkMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenAccountProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('tiktok_android', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              )
            ) : (
              /* TELEGRAM ANDROID PHONE VIEW */
              telegramAndroidScreen === 'chats' || !activeTelegramAndroidChat ? (
                <TelegramChatsView
                  isAndroid
                  chats={telegramAndroidChats}
                  currentUser={getPersonalUserForApp('telegram_android')}
                  hasCustomAppProfile={Boolean(perAppProfiles.telegram_android)}
                  onSelectChat={(id) => {
                    setSelectedTelegramAndroidChatId(id);
                    setTelegramAndroidChats((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
                    );
                    setTelegramAndroidScreen('conversation');
                  }}
                  onDeleteChat={handleDeleteTelegramAndroidChat}
                  onTogglePinChat={handleTogglePinTelegramAndroidChat}
                  stories={telegramAndroidStories}
                  onSelectStory={(idx) => setActiveStoryView({ app: 'telegram_android', index: idx })}
                  onCreateStory={() => setCreateStoryTarget('telegram_android')}
                  onAutoGenerateStories={() => handleAutoGenerateStories('telegram_android')}
                  onDeleteStory={(storyId) => handleDeleteStory(storyId, 'telegram_android')}
                  onOpenHistoryGenerator={() => handleOpenHistoryGenerator(true)}
                  onOpenAppSwitcher={() => setShowAppSwitcherModal(true)}
                  onCreateChat={handleCreateTelegramAndroidChat}
                  onStartGroupCall={() =>
                    handleLaunchLiveOrGroupCall('group-call', 'telegram_android', {
                      title: activeTelegramAndroidChat?.name || 'Telegram Voice/Video Call',
                      topic: activeTelegramAndroidChat?.groupTopic,
                      avatar: activeTelegramAndroidChat?.avatarUrl,
                      members: activeTelegramAndroidChat?.groupMembers
                    })
                  }
                  onStartLiveStream={() =>
                    handleLaunchLiveOrGroupCall('live-stream', 'telegram_android', {
                      title: activeTelegramAndroidChat?.name || 'Telegram Live Stream',
                      topic: activeTelegramAndroidChat?.groupTopic,
                      avatar: activeTelegramAndroidChat?.avatarUrl,
                      members: activeTelegramAndroidChat?.groupMembers
                    })
                  }
                  onJoinLiveStream={() => setShowJoinLiveModal(true)}
                  onJoinGroup={() => setShowJoinGroupModal(true)}
                  showStatusBar={!isPhoneScreenFit}
                  isLiteMode={telegramLiteMode}
                  onToggleLiteMode={toggleTelegramLiteMode}
                  themePreference={themePreference}
                  onSetThemePreference={handleSetThemePreference}
                  isPhoneScreenFit={isPhoneScreenFit}
                  onTogglePhoneScreenFit={togglePhoneScreenFit}
                  authUser={authUser}
                  onOpenWallet={() => openWalletWithMode('credits')}
                  onOpenAdmin={() => setShowAdminModal(true)}
                  onOpenProfile={() => setShowAppProfileModal(true)}
                  onUpdatePersonalAvatar={handleUpdatePersonalAvatar}
                  onUpdatePersonalProfile={handleUpdatePersonalProfile}
                  onLogout={handleLogout}
                  showNavigationBar={showNavigationBar}
                  onToggleNavigationBar={toggleNavigationBar}
                  selectedNavButtons={selectedNavButtons}
                  onToggleNavButton={handleToggleNavButton}
                  navButtonStyle={navButtonStyle}
                  onSelectNavButtonStyle={handleSelectNavButtonStyle}
                  onAutoGenerateChats={() => handleAutoGenerateUsersAndChats('telegram_android', 2)}
                  onOpenSmartCreator={() => openSmartCreator()}
                  onOpenHelp={() => setShowHelpModal(true)}
                />
              ) : (
                activeTelegramAndroidChat && (
                  <TelegramConversationView
                    isAndroid
                    chat={activeTelegramAndroidChat}
                    onBack={() => setTelegramAndroidScreen('chats')}
                    onSendMessage={handleSendTelegramAndroidMessage}
                    onEditMessage={handleEditTelegramAndroidMessage}
                    onDeleteMessage={handleDeleteTelegramAndroidMessage}
                    onAddDateDivider={handleAddTelegramAndroidDateDivider}
                    onUpdateChat={handleUpdateTelegramAndroidChat}
                    onStartGroupCall={() =>
                      handleLaunchLiveOrGroupCall('group-call', 'telegram_android', {
                        title: activeTelegramAndroidChat.name,
                        topic: activeTelegramAndroidChat.groupTopic,
                        avatar: activeTelegramAndroidChat.avatarUrl,
                        members: activeTelegramAndroidChat.groupMembers
                      })
                    }
                    onStartLiveStream={() =>
                      handleLaunchLiveOrGroupCall('live-stream', 'telegram_android', {
                        title: activeTelegramAndroidChat.name,
                        topic: activeTelegramAndroidChat.groupTopic,
                        avatar: activeTelegramAndroidChat.avatarUrl,
                        members: activeTelegramAndroidChat.groupMembers
                      })
                    }
                    onOpenHistoryGenerator={() => handleOpenHistoryGenerator(false)}
                    onOpenSmartCreator={() =>
                      openSmartCreator(
                        !activeTelegramAndroidChat.isGroup && !activeTelegramAndroidChat.isChannel
                          ? { appType: 'telegram_android', chatId: activeTelegramAndroidChat.id }
                          : undefined
                      )
                    }
                    onSaveChat={() => flushWorkspaceSave(undefined, true)}
                    onDeleteChat={() => handleDeleteTelegramAndroidChat(activeTelegramAndroidChat.id)}
                    watermarkText={chatWatermarkText}
                    showStatusBar={!isPhoneScreenFit}
                    isLiteMode={telegramLiteMode}
                    onToggleLiteMode={toggleTelegramLiteMode}
                  />
                )
              )
            )}
          </div>
          {showNavigationBar && (
            <AndroidNavBar
              isDarkMode={navIsDark}
              onBack={handleNavBarBack}
              onHome={handleNavBarHome}
              onRecents={() => setShowAppSwitcherModal(true)}
              visibleButtons={selectedNavButtons}
              buttonStyle={navButtonStyle}
              bgHex={navTheme.bgHex}
              borderHex={navTheme.borderHex}
              textHex={navTheme.textHex}
            />
          )}
        </div>
      )}

      {/* ================= MODALS ================= */}
      {/* App Switcher Modal (Preserves active Stay-In-Chat screen when switching) */}
      {showAppSwitcherModal && (
        <AppSwitcherModal
          currentApp={currentApp}
          onSelectApp={(app) => {
            handleSwitchApp(app);
          }}
          onClose={() => setShowAppSwitcherModal(false)}
          isPhoneScreenFit={isPhoneScreenFit}
          onTogglePhoneScreenFit={togglePhoneScreenFit}
          themePreference={themePreference}
          onSetThemePreference={handleSetThemePreference}
          authUser={authUser}
          onOpenWallet={() => openWalletWithMode('credits')}
          onOpenAdmin={() => setShowAdminModal(true)}
          onOpenProfile={() => setShowAppProfileModal(true)}
          onLogout={handleLogout}
          showNavigationBar={showNavigationBar}
          onToggleNavigationBar={toggleNavigationBar}
          selectedNavButtons={selectedNavButtons}
          onToggleNavButton={handleToggleNavButton}
          navButtonStyle={navButtonStyle}
          onSelectNavButtonStyle={handleSelectNavButtonStyle}
          autoGenerateChatsEnabled={autoGenerateChatsEnabled}
          onToggleAutoGenerateChats={toggleAutoGenerateChats}
          onAutoGenerateAppChats={(target) => handleAutoGenerateUsersAndChats(target, 2)}
          onOpenSmartCreator={() => openSmartCreator()}
          onOpenHelp={() => {
            setShowAppSwitcherModal(false);
            setShowHelpModal(true);
          }}
        />
      )}

      {/* Meta AI Search Modal */}
      {showMetaAi && (
        <MetaAIModal
          conversations={conversations}
          onClose={() => setShowMetaAi(false)}
          onSelectChat={(id) => {
            setSelectedChatId(id);
            setCurrentScreen('conversation');
          }}
        />
      )}

      {/* Create Story Modal */}
      {createStoryTarget && (
        <CreateStoryModal
          currentUser={personalUser}
          onClose={() => setCreateStoryTarget(null)}
          onCreateStory={(newStory) => handleCreateStory(newStory, createStoryTarget)}
        />
      )}

      {/* Story Viewer Modal */}
      {activeStoryView !== null && (() => {
        const activeStoriesList =
          activeStoryView.app === 'whatsapp'
            ? whatsappStories
            : activeStoryView.app === 'whatsapp_android'
              ? whatsappAndroidStories
              : activeStoryView.app === 'telegram'
                ? telegramStories
                : activeStoryView.app === 'telegram_android'
                  ? telegramAndroidStories
                  : stories;
        if (activeStoriesList.length === 0) return null;
        return (
          <StoryViewer
            stories={activeStoriesList}
            initialIndex={Math.min(activeStoryView.index, activeStoriesList.length - 1)}
            onClose={() => setActiveStoryView(null)}
            onReply={handleStoryReply}
            onStoryView={(storyId) => handleStoryView(storyId, activeStoryView.app)}
            onDeleteStory={(storyId) => handleDeleteStory(storyId, activeStoryView.app)}
          />
        );
      })()}

      {/* Audio / Video Call Simulation Modal */}
      {callModal && (
        <CallModal
          user={callModal.user}
          isVideo={callModal.isVideo}
          onClose={() => setCallModal(null)}
        />
      )}

      {/* Live Stream & Group Call Modal */}
      {(liveCallModal || joinedLiveRoom) && (
        <LiveStreamGroupCallModal
          mode={joinedLiveRoom ? 'live-stream' : liveCallModal!.mode}
          appType={joinedLiveRoom ? joinedLiveRoom.appType : liveCallModal!.appType}
          title={joinedLiveRoom ? joinedLiveRoom.title : liveCallModal!.title}
          topic={joinedLiveRoom ? joinedLiveRoom.topic : liveCallModal?.topic}
          avatar={joinedLiveRoom ? joinedLiveRoom.hostAvatar : liveCallModal?.avatar}
          members={liveCallModal?.members || []}
          hostName={joinedLiveRoom ? joinedLiveRoom.hostName : personalUser.name}
          hostAvatar={joinedLiveRoom ? joinedLiveRoom.hostAvatar : personalUser.avatar}
          authToken={authToken}
          defaultVideoUrl={platformSettings.defaultLiveStreamVideoUrl}
          initialRoom={joinedLiveRoom}
          onClose={() => {
            setLiveCallModal(null);
            setJoinedLiveRoom(null);
          }}
        />
      )}

      {/* Join Live Stream by Invite Code Modal */}
      {showJoinLiveModal && (
        <JoinLiveModal
          authToken={authToken}
          onClose={() => setShowJoinLiveModal(false)}
          onJoinedRoom={(room) => {
            setShowJoinLiveModal(false);
            setJoinedLiveRoom(room);
          }}
        />
      )}

      {/* Join Shared Group Chat by Invite Code Modal */}
      {showJoinGroupModal && (
        <JoinGroupModal
          authToken={authToken}
          onClose={() => setShowJoinGroupModal(false)}
          onJoinedGroup={handleJoinedGroup}
        />
      )}

      {/* Prompt & Image Reference Chat History Generator Modal */}
      {showHistoryGeneratorModal && (
        <ChatHistoryGeneratorModal
          authToken={authToken}
          appType={currentApp}
          contactName={
            currentApp === 'messenger'
              ? activeConversation?.title || ''
              : currentApp === 'whatsapp'
                ? activeWhatsAppChat?.name || ''
                : currentApp === 'telegram'
                  ? activeTelegramChat?.name || ''
                  : currentApp === 'imessage'
                    ? activeIMessageChat?.name || ''
                    : currentApp === 'tiktok'
                      ? activeTikTokChat?.name || ''
                      : currentApp === 'whatsapp_android'
                        ? activeWhatsAppAndroidChat?.name || ''
                        : currentApp === 'tiktok_android'
                          ? activeTikTokAndroidChat?.name || ''
                          : activeTelegramAndroidChat?.name || ''
          }
          isGroup={
            currentApp === 'messenger'
              ? Boolean(activeConversation?.isGroup)
              : currentApp === 'whatsapp'
                ? Boolean(activeWhatsAppChat?.isGroup)
                : currentApp === 'telegram'
                  ? Boolean(activeTelegramChat?.isGroup)
                  : currentApp === 'imessage'
                    ? Boolean(activeIMessageChat?.isGroup)
                    : currentApp === 'tiktok'
                      ? Boolean(activeTikTokChat?.isGroup)
                      : currentApp === 'whatsapp_android'
                        ? Boolean(activeWhatsAppAndroidChat?.isGroup)
                        : currentApp === 'tiktok_android'
                          ? Boolean(activeTikTokAndroidChat?.isGroup)
                          : Boolean(activeTelegramAndroidChat?.isGroup)
          }
          members={
            currentApp === 'messenger'
              ? activeConversation?.groupMembers?.map((m) => m.name)
              : currentApp === 'whatsapp'
                ? activeWhatsAppChat?.groupMembers?.map((m) => m.name)
                : currentApp === 'telegram'
                  ? activeTelegramChat?.groupMembers?.map((m) => m.name)
                  : currentApp === 'imessage'
                    ? activeIMessageChat?.groupMembers?.map((m) => m.name)
                    : currentApp === 'tiktok'
                      ? activeTikTokChat?.groupMembers?.map((m) => m.name)
                      : currentApp === 'whatsapp_android'
                        ? activeWhatsAppAndroidChat?.groupMembers?.map((m) => m.name)
                        : currentApp === 'tiktok_android'
                          ? activeTikTokAndroidChat?.groupMembers?.map((m) => m.name)
                          : activeTelegramAndroidChat?.groupMembers?.map((m) => m.name)
          }
          chatContextByApp={{
            messenger: {
              contactName: (activeConversation || conversations[0])?.title || '',
              isGroup: Boolean((activeConversation || conversations[0])?.isGroup),
              members: (activeConversation || conversations[0])?.groupMembers?.map((m) => m.name) || [],
              hasActiveChat: Boolean(activeConversation || conversations[0]),
              existingMessages: ((activeConversation || conversations[0])?.messages || [])
                .filter((m) => m.sender !== 'system' && Boolean(m.text))
                .slice(-10)
                .map((m) => ({
                  sender: m.sender === 'me' ? 'me' : 'other',
                  senderName: m.senderName,
                  text: m.text
                })),
              existingContactNames: conversations.map((c) => c.title)
            },
            whatsapp: {
              contactName: (activeWhatsAppChat || whatsappChats[0])?.name || '',
              isGroup: Boolean((activeWhatsAppChat || whatsappChats[0])?.isGroup),
              members: (activeWhatsAppChat || whatsappChats[0])?.groupMembers?.map((m) => m.name) || [],
              hasActiveChat: Boolean(activeWhatsAppChat || whatsappChats[0]),
              existingMessages: ((activeWhatsAppChat || whatsappChats[0])?.messages || [])
                .filter((m) => m.sender !== 'system' && Boolean(m.text))
                .slice(-10)
                .map((m) => ({
                  sender: m.sender === 'me' ? 'me' : 'other',
                  senderName: m.senderName,
                  text: m.text
                })),
              existingContactNames: whatsappChats.map((c) => c.name)
            },
            telegram: {
              contactName: (activeTelegramChat || telegramChats[0])?.name || '',
              isGroup: Boolean((activeTelegramChat || telegramChats[0])?.isGroup),
              members: (activeTelegramChat || telegramChats[0])?.groupMembers?.map((m) => m.name) || [],
              hasActiveChat: Boolean(activeTelegramChat || telegramChats[0]),
              existingMessages: ((activeTelegramChat || telegramChats[0])?.messages || [])
                .filter((m) => m.sender !== 'system' && Boolean(m.text))
                .slice(-10)
                .map((m) => ({
                  sender: m.sender === 'me' ? 'me' : 'other',
                  senderName: m.senderName,
                  text: m.text
                })),
              existingContactNames: telegramChats.map((c) => c.name)
            },
            imessage: {
              contactName: (activeIMessageChat || imessageChats[0])?.name || '',
              isGroup: Boolean((activeIMessageChat || imessageChats[0])?.isGroup),
              members: (activeIMessageChat || imessageChats[0])?.groupMembers?.map((m) => m.name) || [],
              hasActiveChat: Boolean(activeIMessageChat || imessageChats[0]),
              existingMessages: ((activeIMessageChat || imessageChats[0])?.messages || [])
                .filter((m) => m.sender !== 'system' && Boolean(m.text))
                .slice(-10)
                .map((m) => ({
                  sender: m.sender === 'me' ? 'me' : 'other',
                  senderName: m.senderName,
                  text: m.text
                })),
              existingContactNames: imessageChats.map((c) => c.name)
            },
            tiktok: {
              contactName: (activeTikTokChat || tiktokChats[0])?.name || '',
              isGroup: Boolean((activeTikTokChat || tiktokChats[0])?.isGroup),
              members: (activeTikTokChat || tiktokChats[0])?.groupMembers?.map((m) => m.name) || [],
              hasActiveChat: Boolean(activeTikTokChat || tiktokChats[0]),
              existingMessages: ((activeTikTokChat || tiktokChats[0])?.messages || [])
                .filter((m) => m.sender !== 'system' && Boolean(m.text))
                .slice(-10)
                .map((m) => ({
                  sender: m.sender === 'me' ? 'me' : 'other',
                  senderName: m.senderName,
                  text: m.text
                })),
              existingContactNames: tiktokChats.map((c) => c.name)
            },
            whatsapp_android: {
              contactName: (activeWhatsAppAndroidChat || whatsappAndroidChats[0])?.name || '',
              isGroup: Boolean((activeWhatsAppAndroidChat || whatsappAndroidChats[0])?.isGroup),
              members: (activeWhatsAppAndroidChat || whatsappAndroidChats[0])?.groupMembers?.map((m) => m.name) || [],
              hasActiveChat: Boolean(activeWhatsAppAndroidChat || whatsappAndroidChats[0]),
              existingMessages: ((activeWhatsAppAndroidChat || whatsappAndroidChats[0])?.messages || [])
                .filter((m) => m.sender !== 'system' && Boolean(m.text))
                .slice(-10)
                .map((m) => ({
                  sender: m.sender === 'me' ? 'me' : 'other',
                  senderName: m.senderName,
                  text: m.text
                })),
              existingContactNames: whatsappAndroidChats.map((c) => c.name)
            },
            tiktok_android: {
              contactName: (activeTikTokAndroidChat || tiktokAndroidChats[0])?.name || '',
              isGroup: Boolean((activeTikTokAndroidChat || tiktokAndroidChats[0])?.isGroup),
              members: (activeTikTokAndroidChat || tiktokAndroidChats[0])?.groupMembers?.map((m) => m.name) || [],
              hasActiveChat: Boolean(activeTikTokAndroidChat || tiktokAndroidChats[0]),
              existingMessages: ((activeTikTokAndroidChat || tiktokAndroidChats[0])?.messages || [])
                .filter((m) => m.sender !== 'system' && Boolean(m.text))
                .slice(-10)
                .map((m) => ({
                  sender: m.sender === 'me' ? 'me' : 'other',
                  senderName: m.senderName,
                  text: m.text
                })),
              existingContactNames: tiktokAndroidChats.map((c) => c.name)
            },
            telegram_android: {
              contactName: (activeTelegramAndroidChat || telegramAndroidChats[0])?.name || '',
              isGroup: Boolean((activeTelegramAndroidChat || telegramAndroidChats[0])?.isGroup),
              members: (activeTelegramAndroidChat || telegramAndroidChats[0])?.groupMembers?.map((m) => m.name) || [],
              hasActiveChat: Boolean(activeTelegramAndroidChat || telegramAndroidChats[0]),
              existingMessages: ((activeTelegramAndroidChat || telegramAndroidChats[0])?.messages || [])
                .filter((m) => m.sender !== 'system' && Boolean(m.text))
                .slice(-10)
                .map((m) => ({
                  sender: m.sender === 'me' ? 'me' : 'other',
                  senderName: m.senderName,
                  text: m.text
                })),
              existingContactNames: telegramAndroidChats.map((c) => c.name)
            }
          }}
          defaultCreateNew={historyGeneratorDefaultNew}
          canBulkScreenshots={hasFeatureAccess(authUser, platformSettings, 'bulkScreenshots')}
          onRequireUpgrade={() => {
            setShowHistoryGeneratorModal(false);
            openWalletWithMode('vip');
          }}
          onClose={() => setShowHistoryGeneratorModal(false)}
          onInsertTurns={handleInsertGeneratedHistory}
          onCreateNewChat={handleCreateGeneratedChat}
          onQuickAutoGenerate={(target) => handleAutoGenerateUsersAndChats(target, 2)}
        />
      )}

      {/* Contact / Group / Channel Profile Modal */}
      {profileModalUser && (
        <ProfileModal
          user={profileModalUser}
          conversation={activeConversation}
          onClose={() => setProfileModalUser(null)}
          onStartCall={(isVideo) => {
            setProfileModalUser(null);
            setCallModal({ isVideo, user: profileModalUser });
          }}
          onStartGroupCall={() => {
            setProfileModalUser(null);
            handleLaunchLiveOrGroupCall('group-call', 'messenger', {
              title: activeConversation?.title || profileModalUser.name,
              topic: activeConversation?.groupTopic,
              avatar: activeConversation?.participant.avatar,
              members: activeConversation?.groupMembers
            });
          }}
          onStartLiveStream={() => {
            setProfileModalUser(null);
            handleLaunchLiveOrGroupCall('live-stream', 'messenger', {
              title: activeConversation?.title || profileModalUser.name,
              topic: activeConversation?.groupTopic,
              avatar: activeConversation?.participant.avatar,
              members: activeConversation?.groupMembers
            });
          }}
          onEnsureGroupInvite={
            activeConversation?.isGroup
              ? () => {
                  void handleEnsureGroupInvite('messenger', activeConversation.id);
                }
              : undefined
          }
          onUpdateUser={(updated) => {
            setConversations((prev) =>
              prev.map((c) =>
                c.participant.id === profileModalUser.id
                  ? {
                      ...c,
                      title: updated.name || c.title,
                      participant: { ...c.participant, ...updated }
                    }
                  : c
              )
            );
            setProfileModalUser((prev) => (prev ? { ...prev, ...updated } : null));
          }}
          onUpdateConversation={handleUpdateMessengerConversation}
          onUpdateWallpaper={(wallpaper) => {
            handleUpdateMessengerConversation({ wallpaper });
          }}
          onUpdateDefaultDeliveryStatus={(status) => {
            handleUpdateMessengerConversation({ defaultDeliveryStatus: status });
          }}
          onAddDateDivider={handleAddDateDivider}
          onSaveChat={() => flushWorkspaceSave(undefined, true)}
          onOpenSmartCreator={() => {
            const conv = activeConversation;
            setProfileModalUser(null);
            openSmartCreator(
              conv && !conv.isGroup && !conv.isChannel
                ? { appType: 'messenger', chatId: conv.id }
                : undefined
            );
          }}
          onDeleteChat={() => {
            setProfileModalUser(null);
            if (activeConversation) {
              handleDeleteMessengerChat(activeConversation.id);
            }
          }}
          isPhoneScreenFit={isPhoneScreenFit}
          onTogglePhoneScreenFit={togglePhoneScreenFit}
        />
      )}

      {/* Compose New Message / Group Chat / Broadcast Channel Modal */}
      {showComposeModal && (
        <ComposeModal
          contacts={[
            ...conversations.map((c) => c.participant),
            ...recommendedFriends,
            ...moreUsers
          ]}
          onClose={() => setShowComposeModal(false)}
          onSelectUser={handleSelectNewUser}
          onCreateCustomUser={handleCreateCustomMessengerUser}
          onCreateGroupChat={handleCreateMessengerGroup}
          onCreateChannel={handleCreateMessengerChannel}
        />
      )}

      {/* My App Profile, Daily Free Credits & Subscription Modal */}
      {showAppProfileModal && authToken && authUser && (
        <AppProfileModal
          authToken={authToken}
          user={{
            ...authUser,
            displayName: personalUser.name,
            photoUrl: personalUser.avatar,
            perAppProfiles
          }}
          settings={platformSettings}
          myDeposits={myDeposits}
          personalAppName={personalAppName}
          onUpdatePersonalAppName={setPersonalAppName}
          perAppProfiles={perAppProfiles}
          onUpdatePerAppProfile={handleUpdatePerAppProfile}
          isSavedOnDevice={savedAccountsVersion >= 0 && isAccountSavedOnDevice(authUser.uid)}
          onToggleSaveOnDevice={() => {
            if (!authUser) return;
            if (isAccountSavedOnDevice(authUser.uid)) {
              removeSavedAccount(authUser.uid);
              setSavedAccountsVersion((v) => v + 1);
              showToast('Removed from Saved Accounts on this device', 'ℹ️');
            } else {
              upsertSavedAccount(authUser);
              setSavedAccountsVersion((v) => v + 1);
              showToast('Account saved on this device', '✅');
            }
          }}
          onDownloadBackup={handleDownloadAccountBackup}
          autoCreateDivider={autoCreateDivider}
          onToggleAutoCreateDivider={() => setAutoCreateDivider((v) => !v)}
          onClose={() => setShowAppProfileModal(false)}
          onUserUpdated={(updatedUser) => {
            setAuthUser(updatedUser);
            const nextName = updatedUser.displayName || DEFAULT_PROFILE_NAME;
            const nextAvatar = updatedUser.photoUrl || personalUser.avatar;
            setPersonalChatterName(nextName);
            if (updatedUser.photoUrl !== undefined) {
              setPersonalChatterAvatar(nextAvatar);
            }
            if (!perAppProfiles.tiktok) {
              setTiktokProfile((prev) => ({
                ...prev,
                displayName: nextName,
                handle: `@${nextName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}`,
                ...(updatedUser.photoUrl ? { avatarUrl: updatedUser.photoUrl } : {})
              }));
            }
            if (!perAppProfiles.tiktok_android) {
              setTiktokAndroidProfile((prev) => ({
                ...prev,
                displayName: nextName,
                handle: `@${nextName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}`,
                ...(updatedUser.photoUrl ? { avatarUrl: updatedUser.photoUrl } : {})
              }));
            }
            const syncStories = (prev: Story[]) =>
              prev.map((s) =>
                s.isMine
                  ? {
                      ...s,
                      user: {
                        ...s.user,
                        name: nextName,
                        avatar: nextAvatar
                      }
                    }
                  : s
              );
            setStories(syncStories);
            setWhatsappStories(syncStories);
            setWhatsappAndroidStories(syncStories);
            setTelegramStories(syncStories);
            setTelegramAndroidStories(syncStories);
            if (isAccountSavedOnDevice(updatedUser.uid)) {
              upsertSavedAccount(updatedUser);
            }
            void syncUserProfileToFirestore({
              displayName: nextName,
              photoUrl: nextAvatar
            });
          }}
          onAccountReset={(updatedUser, updatedDeposits, mode) => {
            handleAccountReset(updatedUser, updatedDeposits, mode);
          }}
          onOpenWallet={(mode) => {
            openWalletWithMode(mode || 'credits');
          }}
          onOpenAdmin={authUser.role === 'admin' ? () => setShowAdminModal(true) : undefined}
          onSignOut={handleLogout}
        />
      )}

      {/* Credits & Deposit Wallet Modal */}
      {showWalletModal && authToken && authUser && (
        <WalletModal
          authToken={authToken}
          user={authUser}
          settings={platformSettings}
          depositMethods={depositMethods}
          myDeposits={myDeposits}
          initialMode={walletInitialMode}
          onClose={() => {
            setShowWalletModal(false);
            refreshMe(authToken);
          }}
          onDepositsUpdated={(updatedDeposits) => {
            setMyDeposits(updatedDeposits);
            refreshMe(authToken);
          }}
        />
      )}

      {/* Admin Control Center Modal */}
      {showAdminModal && authToken && authUser?.role === 'admin' && (
        <AdminDashboardModal
          authToken={authToken}
          onClose={() => {
            setShowAdminModal(false);
            refreshMe(authToken);
          }}
          onSettingsSynced={(updatedSettings, activeMethods) => {
            setPlatformSettings(updatedSettings);
            setDepositMethods(activeMethods);
            refreshMe(authToken);
          }}
        />
      )}

      {/* Standalone Smart Conversation Creator Page */}
      {showSmartCreatorPage && (
        <SmartConversationCreatorPage
          initialApp={currentApp}
          existingChats={[
            ...conversations.map(
              (c): ExistingChatOption => ({
                id: c.id,
                appType: 'messenger',
                name: c.title,
                avatar: c.participant.avatar,
                subtitle: c.lastMessage,
                isGroup: Boolean(c.isGroup || c.isChannel)
              })
            ),
            ...whatsappChats.map(
              (c): ExistingChatOption => ({
                id: c.id,
                appType: 'whatsapp',
                name: c.name,
                avatar: c.avatarUrl || AVATARS.rec1,
                subtitle: c.lastMessage,
                isGroup: Boolean(c.isGroup || c.isChannel)
              })
            ),
            ...telegramChats.map(
              (c): ExistingChatOption => ({
                id: c.id,
                appType: 'telegram',
                name: c.name,
                avatar: c.avatarUrl || AVATARS.rec1,
                subtitle: c.lastMessage,
                isGroup: Boolean(c.isGroup || c.isChannel)
              })
            ),
            ...imessageChats.map(
              (c): ExistingChatOption => ({
                id: c.id,
                appType: 'imessage',
                name: c.name,
                avatar: c.avatarUrl || AVATARS.rec1,
                subtitle: c.lastMessage,
                isGroup: Boolean(c.isGroup)
              })
            ),
            ...tiktokChats.map(
              (c): ExistingChatOption => ({
                id: c.id,
                appType: 'tiktok',
                name: c.name,
                avatar: c.avatarUrl || AVATARS.rec1,
                subtitle: c.lastMessage,
                isGroup: Boolean(c.isGroup)
              })
            ),
            ...whatsappAndroidChats.map(
              (c): ExistingChatOption => ({
                id: c.id,
                appType: 'whatsapp_android',
                name: c.name,
                avatar: c.avatarUrl || AVATARS.rec1,
                subtitle: c.lastMessage,
                isGroup: Boolean(c.isGroup || c.isChannel)
              })
            ),
            ...tiktokAndroidChats.map(
              (c): ExistingChatOption => ({
                id: c.id,
                appType: 'tiktok_android',
                name: c.name,
                avatar: c.avatarUrl || AVATARS.rec1,
                subtitle: c.lastMessage,
                isGroup: Boolean(c.isGroup)
              })
            ),
            ...telegramAndroidChats.map(
              (c): ExistingChatOption => ({
                id: c.id,
                appType: 'telegram_android',
                name: c.name,
                avatar: c.avatarUrl || AVATARS.rec1,
                subtitle: c.lastMessage,
                isGroup: Boolean(c.isGroup || c.isChannel)
              })
            )
          ]}
          initialTargetChat={smartCreatorTargetChat}
          whatsappAutoAbbreviateDivider={whatsappAutoAbbreviateDivider}
          onToggleWhatsappAutoAbbreviateDivider={toggleWhatsappAutoAbbreviateDivider}
          myAvatar={getPersonalUserForApp(currentApp).avatar}
          usedAvatars={collectUsedAvatars()}
          isDarkMode={isDarkMode}
          onClose={() => {
            setShowSmartCreatorPage(false);
            setSmartCreatorTargetChat(null);
          }}
          onCreateConversation={handleCreateSmartConversation}
        />
      )}

      {/* Help Center Modal ("Help" -> "How to Use") */}
      {showHelpModal && (
        <HelpCenterModal
          onClose={() => setShowHelpModal(false)}
          currentApp={currentApp}
          isDarkMode={isDarkMode}
          onOpenSmartCreator={() => {
            setShowHelpModal(false);
            openSmartCreator();
          }}
          onOpenAppSwitcher={() => {
            setShowHelpModal(false);
            setShowAppSwitcherModal(true);
          }}
        />
      )}

      {/* Global Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(pendingDeleteConfirm)}
        title={pendingDeleteConfirm?.title || 'Confirm Delete'}
        message={pendingDeleteConfirm?.message || ''}
        confirmLabel={pendingDeleteConfirm?.confirmLabel || 'Delete'}
        isDarkMode={isDarkMode}
        onConfirm={() => {
          const action = pendingDeleteConfirm?.onConfirm;
          setPendingDeleteConfirm(null);
          action?.();
        }}
        onCancel={() => setPendingDeleteConfirm(null)}
      />

      {/* Global In-App Toast System */}
      <ToastContainer />
    </div>
  );
}

// Bottom Navigation Tabs Component for Messenger matching exact picture menu style
function BottomTabsBar({
  activeTab,
  setActiveTab,
  unreadChatsCount,
  unreadNotifsCount
}: {
  activeTab: 'chats' | 'stories' | 'notifications' | 'menu';
  setActiveTab: (tab: 'chats' | 'stories' | 'notifications' | 'menu') => void;
  unreadChatsCount: number;
  unreadNotifsCount: number;
}) {
  return (
    <div className="absolute bottom-0 inset-x-0 z-30 pointer-events-none pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 bg-gradient-to-t from-white via-white/85 to-transparent dark:from-neutral-950 dark:via-neutral-950/85">
      <div className="pointer-events-auto mx-4 mb-0.5 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md rounded-[34px] border border-neutral-300/80 dark:border-neutral-700 shadow-lg px-2.5 py-2 flex justify-between items-center select-none">
        {/* Chats */}
        <div
          onClick={() => setActiveTab('chats')}
          className={`flex-1 flex flex-col items-center justify-center cursor-pointer py-0.5 transition ${
            activeTab === 'chats'
              ? 'text-[#0084fe] font-bold'
              : 'text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300'
          }`}
        >
          <div
            className={`relative px-4 py-0.5 rounded-full transition flex items-center justify-center ${
              activeTab === 'chats'
                ? 'bg-[#e7f3ff] dark:bg-blue-950/60 text-[#0084fe]'
                : ''
            }`}
          >
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
              <path d="M12 2C6.477 2 2 6.145 2 11.258c0 2.914 1.455 5.518 3.735 7.205V22l3.385-1.859c.924.256 1.902.396 2.88.396 5.523 0 10-4.145 10-9.258C22 6.145 17.523 2 12 2z" />
            </svg>
            {unreadChatsCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                {unreadChatsCount}
              </span>
            )}
          </div>
          <span className="text-[10px] mt-0.5 font-bold">Chats</span>
        </div>

        {/* Stories */}
        <div
          onClick={() => setActiveTab('stories')}
          className={`flex-1 flex flex-col items-center justify-center cursor-pointer py-0.5 transition ${
            activeTab === 'stories'
              ? 'text-[#0084fe] font-bold'
              : 'text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300'
          }`}
        >
          <div
            className={`px-3 py-0.5 rounded-full transition ${
              activeTab === 'stories'
                ? 'bg-[#e7f3ff] dark:bg-blue-950/60 text-[#0084fe]'
                : ''
            }`}
          >
            <svg
              className="w-5 h-5 stroke-current fill-none"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <rect x="4" y="4" width="16" height="16" rx="3" />
              <path d="M9 4v16M15 4v16" />
            </svg>
          </div>
          <span className="text-[10px] mt-0.5 font-medium">Stories</span>
        </div>

        {/* Notifications */}
        <div
          onClick={() => setActiveTab('notifications')}
          className={`flex-1 flex flex-col items-center justify-center cursor-pointer py-0.5 relative transition ${
            activeTab === 'notifications'
              ? 'text-[#0084fe] font-bold'
              : 'text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300'
          }`}
        >
          <div
            className={`relative px-3 py-0.5 rounded-full transition ${
              activeTab === 'notifications'
                ? 'bg-[#e7f3ff] dark:bg-blue-950/60 text-[#0084fe]'
                : ''
            }`}
          >
            <svg
              className="w-5 h-5 stroke-current fill-none"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {unreadNotifsCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                {unreadNotifsCount}
              </span>
            )}
          </div>
          <span className="text-[10px] mt-0.5 font-medium">Notifications</span>
        </div>

        {/* Menu (exact matching the 4th tab with red badge) */}
        <div
          onClick={() => setActiveTab('menu')}
          className={`flex-1 flex flex-col items-center justify-center cursor-pointer py-0.5 relative transition ${
            activeTab === 'menu'
              ? 'text-[#0084fe] font-bold'
              : 'text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300'
          }`}
        >
          <div
            className={`relative px-3 py-0.5 rounded-full transition ${
              activeTab === 'menu'
                ? 'bg-[#e7f3ff] dark:bg-blue-950/60 text-[#0084fe]'
                : ''
            }`}
          >
            <svg
              className="w-5 h-5 stroke-current fill-none"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
            <div className="w-2.5 h-2.5 bg-red-500 rounded-full absolute top-0 -right-0.5 border border-white dark:border-neutral-900 shadow-xs" />
          </div>
          <span className="text-[10px] mt-0.5 font-medium">Menu</span>
        </div>
      </div>
    </div>
  );
}
