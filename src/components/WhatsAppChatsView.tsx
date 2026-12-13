import React, { useState, useRef } from 'react';
import { WhatsAppChat, User, AppType, AuthUser, ThemePreference, Story, NavButtonKey, NavButtonStyle } from '../types';
import { WhatsAppSettingsTab } from './WhatsAppSettingsTab';
import { NavBarSelector } from './NavBarSelector';
import { showToast } from '../utils/toast';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';
import {
  Camera,
  Plus,
  Search,
  Archive,
  Phone,
  Settings,
  Store,
  CircleDot,
  MessageSquare,
  Video,
  Check,
  CheckCheck,
  User as UserIcon,
  Layers,
  Users,
  Megaphone,
  Laptop,
  Star,
  CheckSquare,
  X,
  Upload,
  Calendar,
  Clock,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  Building,
  Image as ImageIcon,
  Coins,
  Shield,
  Mic,
  Radio,
  Trash2,
  Sparkles,
  Pin,
  Eye,
  Navigation,
  FileText,
  HelpCircle
} from 'lucide-react';
import { MemberManager } from './MemberManager';
import {
  SAMPLE_GROUP_TOPICS,
  generateRandomGroupMembers,
  compressImageFileToDataUrl
} from '../utils/randomUsers';

export function MetaAISwirlIcon({ className = "w-7.5 h-7.5" }: { className?: string }) {
  // 12-petal iridescent Meta AI spiral vortex matching image_ab774b22.png
  const petals = [
    { angle: 0, color: '#7c3aed' },   // 12:00 vivid violet
    { angle: 30, color: '#9333ea' },  // 1:00 purple
    { angle: 60, color: '#a855f7' },  // 2:00 bright purple
    { angle: 90, color: '#c026d3' },  // 3:00 fuchsia
    { angle: 120, color: '#d946ef' }, // 4:00 magenta
    { angle: 150, color: '#ec4899' }, // 5:00 pink
    { angle: 180, color: '#f43f5e' }, // 6:00 rose
    { angle: 210, color: '#fb7185' }, // 7:00 light rose / coral
    { angle: 240, color: '#38bdf8' }, // 8:00 sky cyan
    { angle: 270, color: '#0ea5e9' }, // 9:00 azure
    { angle: 300, color: '#2563eb' }, // 10:00 royal blue
    { angle: 330, color: '#4f46e5' }, // 11:00 deep indigo
  ];

  return (
    <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(50, 50)">
        {petals.map((p, idx) => (
          <rect
            key={idx}
            x="-4"
            y="-38"
            width="8"
            height="18"
            rx="4"
            fill={p.color}
            transform={`rotate(${p.angle}) rotate(-26, 0, -29)`}
          />
        ))}
      </g>
    </svg>
  );
}

interface WhatsAppChatsViewProps {
  chats: WhatsAppChat[];
  currentUser?: User;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
  themePreference?: ThemePreference;
  onSetThemePreference?: (pref: ThemePreference) => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onSelectChat: (chatId: string) => void;
  onSwitchApp: (app?: AppType) => void;
  onOpenAppSwitcherMenu?: () => void;
  onOpenMetaAi?: () => void;
  onCreateChat?: (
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
  ) => void;
  onStartGroupCall?: () => void;
  onStartLiveStream?: () => void;
  onJoinLiveStream?: () => void;
  onJoinGroup?: () => void;
  onDeleteChat?: (chatId: string) => void;
  onDeleteSelectedChats?: (chatIds: string[]) => void;
  onTogglePinChat?: (chatId: string) => void;
  stories?: Story[];
  onSelectStory?: (index: number) => void;
  onCreateStory?: () => void;
  onAutoGenerateStories?: () => void;
  onDeleteStory?: (storyId: string) => void;
  onOpenHistoryGenerator?: () => void;
  showStatusBar?: boolean;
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

export const WhatsAppChatsView: React.FC<WhatsAppChatsViewProps> = ({
  chats,
  currentUser = {
    id: 'me',
    name: 'You',
    handle: '@user',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'
  },
  isDarkMode = false,
  onToggleDarkMode = () => {},
  themePreference = 'auto',
  onSetThemePreference,
  soundEnabled = true,
  onToggleSound = () => {},
  onSelectChat,
  onSwitchApp,
  onOpenAppSwitcherMenu,
  onOpenMetaAi,
  onCreateChat,
  onStartGroupCall,
  onStartLiveStream,
  onJoinLiveStream,
  onJoinGroup,
  onDeleteChat,
  onDeleteSelectedChats,
  onTogglePinChat,
  stories = [],
  onSelectStory,
  onCreateStory,
  onAutoGenerateStories,
  onDeleteStory,
  onOpenHistoryGenerator,
  showStatusBar = true,
  isPhoneScreenFit,
  onTogglePhoneScreenFit,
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
  const [filter, setFilter] = useState<'all' | 'unread' | 'favorites' | 'groups' | 'channels' | string>('all');
  const [customFilters, setCustomFilters] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBottomTab, setActiveBottomTab] = useState<'updates' | 'calls' | 'tools' | 'chats' | 'settings'>('chats');
  const [showTopDotsMenu, setShowTopDotsMenu] = useState(false);

  // Active Multi-Select Mode
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedChatIds, setSelectedChatIds] = useState<string[]>([]);

  // Modals
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatMode, setNewChatMode] = useState<'direct' | 'group' | 'channel'>('direct');
  const [newChatName, setNewChatName] = useState('');
  const [newChatAvatarUrl, setNewChatAvatarUrl] = useState('');
  const [newGroupTopic, setNewGroupTopic] = useState(SAMPLE_GROUP_TOPICS[0]);
  const [newGroupVoiceNotes, setNewGroupVoiceNotes] = useState(true);
  const [newGroupMembers, setNewGroupMembers] = useState<User[]>(() => generateRandomGroupMembers(4));
  const [newChannelMembers, setNewChannelMembers] = useState<User[]>([]);
  const [newChannelDesc, setNewChannelDesc] = useState('');

  const [showNewFilterModal, setShowNewFilterModal] = useState(false);
  const [newFilterName, setNewFilterName] = useState('');

  const [showLinkedDevicesModal, setShowLinkedDevicesModal] = useState(false);
  const [showStarredModal, setShowStarredModal] = useState(false);
  const [showArchivedModal, setShowArchivedModal] = useState(false);

  const hasOpenSubModal =
    showNewChatModal ||
    showNewFilterModal ||
    showLinkedDevicesModal ||
    showStarredModal ||
    showArchivedModal ||
    showTopDotsMenu ||
    isSelectMode;

  useDeviceBackHandler(
    hasOpenSubModal,
    () => {
      if (showNewChatModal) setShowNewChatModal(false);
      else if (showNewFilterModal) setShowNewFilterModal(false);
      else if (showLinkedDevicesModal) setShowLinkedDevicesModal(false);
      else if (showStarredModal) setShowStarredModal(false);
      else if (showArchivedModal) setShowArchivedModal(false);
      else if (showTopDotsMenu) setShowTopDotsMenu(false);
      else if (isSelectMode) {
        setIsSelectMode(false);
        setSelectedChatIds([]);
      }
    },
    BACK_PRIORITY.INBOX_SUBMODAL
  );

  useDeviceBackHandler(
    activeBottomTab !== 'chats',
    () => setActiveBottomTab('chats'),
    BACK_PRIORITY.APP_TAB
  );

  // Camera file input ref
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const newChatAvatarFileRef = useRef<HTMLInputElement>(null);

  // Status stories state
  const [myStatus, setMyStatus] = useState<string | null>(null);

  const toggleSelectChat = (id: string) => {
    setSelectedChatIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleCameraUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setMyStatus(event.target.result as string);
          showToast("Photo added to Your WhatsApp Status!", "📸");
          setActiveBottomTab('updates');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChatName.trim()) return;
    if (onCreateChat) {
      onCreateChat(
        newChatName.trim(),
        newChatAvatarUrl.trim() || undefined,
        newChatMode === 'group'
          ? {
              isGroup: true,
              groupTopic: newGroupTopic.trim() || SAMPLE_GROUP_TOPICS[0],
              groupMembers: newGroupMembers,
              voiceNotesEnabled: newGroupVoiceNotes
            }
          : newChatMode === 'channel'
            ? {
                isGroup: false,
                isChannel: true,
                groupMembers: newChannelMembers,
                channelDescription: newChannelDesc.trim() || 'Official WhatsApp channel updates'
              }
            : undefined
      );
    }
    const createdLabel = newChatName.trim();
    const createdMode = newChatMode;
    setNewChatName('');
    setNewChatAvatarUrl('');
    setNewChannelDesc('');
    setNewChannelMembers([]);
    setNewChatMode('direct');
    setShowNewChatModal(false);
    showToast(
      createdMode === 'group'
        ? `Created group "${createdLabel}" (paused until enabled)!`
        : createdMode === 'channel'
          ? `Created channel "${createdLabel}"!`
          : `Started conversation with ${createdLabel}!`,
      createdMode === 'group' ? '👥' : createdMode === 'channel' ? '📢' : '💬'
    );
  };

  const handleAddFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFilterName.trim()) return;
    setCustomFilters((prev) => [...prev, newFilterName.trim()]);
    setFilter(newFilterName.trim());
    setNewFilterName('');
    setShowNewFilterModal(false);
    showToast(`Added custom filter tab "${newFilterName.trim()}"!`, "🏷️");
  };

  const filteredChats = chats
    .filter((c) => {
      if (searchQuery.trim()) {
        return (
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
      if (filter === 'unread') return (c.unreadCount || 0) > 0;
      if (filter === 'favorites') return c.id === 'alvin' || c.id === 'business';
      if (filter === 'groups') return Boolean(c.isGroup) || c.avatarType === 'facebook';
      if (filter === 'channels') return Boolean(c.isChannel);
      return true;
    })
    .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)));

  return (
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 select-none overflow-hidden relative font-sans">
      {/* Hidden file input for phone camera uploads */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        onChange={handleCameraUpload}
        className="hidden"
      />

      {/* 1st Child: iOS Status Bar (Removed when Phone Screen View / Fit mode is on) */}
      {showStatusBar && (
        <div className="px-6 pt-3 pb-1 flex justify-between items-center text-sm font-semibold select-none bg-white dark:bg-neutral-900 z-10">
          <span className="flex items-center gap-1 font-bold text-base">
            8:20 <span className="text-xs">🌙</span>
          </span>
          <div className="flex items-center gap-1.5 text-neutral-900 dark:text-neutral-100">
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61L4.35 20.7a1 1 0 0 0 1.25 1.25l3.09-.62C10.23 21.68 11.1 22 12 22c4.97 0 9-4.03 9-9s-4.03-9-9-9z" />
            </svg>
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 4C7.31 4 3.07 5.9 0 8.98L12 21 24 8.98A16.88 16.88 0 0 0 12 4z" />
            </svg>
            <div className="w-6 h-3 border border-neutral-400 dark:border-neutral-500 rounded-xs p-0.5 flex items-center relative">
              <div className="w-4/5 h-full bg-[#34c759] rounded-2xs" />
              <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-black dark:text-white">
                ⚡
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Top Bar Actions (Header with top safe-area margin; front dashboard clutter buttons hidden while features stay in ••• and Settings) */}
      <div
        className={`px-4 ${
          showStatusBar ? 'py-1.5' : 'pt-[max(1rem,env(safe-area-inset-top))] pb-2'
        } flex items-center justify-between relative z-30 bg-white dark:bg-neutral-900`}
      >
        <div className="flex items-center gap-2">
          {/* Menu / Options button (...) */}
          <div className="relative">
            <button
              onClick={() => setShowTopDotsMenu(!showTopDotsMenu)}
              className="w-9 h-9 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition cursor-pointer"
              title="Menu Options"
            >
              <span className="font-bold tracking-widest text-sm leading-none">•••</span>
            </button>

            {/* Popup Context Menu matching iOS WhatsApp */}
            {showTopDotsMenu && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowTopDotsMenu(false)}
                />
                <div className="absolute top-11 left-0 z-40 w-56 max-h-[min(68dvh,420px)] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar bg-white/95 dark:bg-neutral-800/95 backdrop-blur-md rounded-2xl shadow-2xl border border-neutral-200/90 dark:border-neutral-700 py-1.5 text-xs font-medium divide-y divide-neutral-100 dark:divide-neutral-700/60 animate-in fade-in zoom-in-95 duration-100">
                  <div className="py-1">
                    <button
                      onClick={() => {
                        setShowTopDotsMenu(false);
                        setIsSelectMode(!isSelectMode);
                        setSelectedChatIds([]);
                        showToast(isSelectMode ? "Selection mode closed" : "Select chats mode active", "☑️");
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                    >
                      <CheckSquare className="w-4 h-4 text-neutral-500" />
                      <span>{isSelectMode ? 'Cancel Selection' : 'Select chats'}</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowTopDotsMenu(false);
                        setNewChatMode('group');
                        setNewGroupMembers(generateRandomGroupMembers(4));
                        setShowNewChatModal(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                    >
                      <Users className="w-4 h-4 text-neutral-500" />
                      <span>New group</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowTopDotsMenu(false);
                        setNewChatMode('channel');
                        setShowNewChatModal(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                    >
                      <Radio className="w-4 h-4 text-purple-500" />
                      <span>New channel</span>
                    </button>
                    {onStartGroupCall && (
                      <button
                        onClick={() => {
                          setShowTopDotsMenu(false);
                          onStartGroupCall();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                      >
                        <Video className="w-4 h-4 text-[#25d366]" />
                        <span>Start group call</span>
                      </button>
                    )}
                    {onStartLiveStream && (
                      <button
                        onClick={() => {
                          setShowTopDotsMenu(false);
                          onStartLiveStream();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                      >
                        <Radio className="w-4 h-4 text-rose-500" />
                        <span>Go live stream</span>
                      </button>
                    )}
                    {onJoinLiveStream && (
                      <button
                        onClick={() => {
                          setShowTopDotsMenu(false);
                          onJoinLiveStream();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                      >
                        <Radio className="w-4 h-4 text-sky-500" />
                        <span>Join live with code</span>
                      </button>
                    )}
                    {onJoinGroup && (
                      <button
                        onClick={() => {
                          setShowTopDotsMenu(false);
                          onJoinGroup();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                      >
                        <Users className="w-4 h-4 text-emerald-500" />
                        <span>Join group with code</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setShowTopDotsMenu(false);
                        setShowLinkedDevicesModal(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                    >
                      <Laptop className="w-4 h-4 text-neutral-500" />
                      <span>Linked devices</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowTopDotsMenu(false);
                        setShowStarredModal(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                    >
                      <Star className="w-4 h-4 text-neutral-500" />
                      <span>Starred messages</span>
                    </button>
                  </div>

                  {/* Account, Credits & Admin shortcuts */}
                  {authUser && (
                    <div className="py-1">
                      {onOpenProfile && (
                        <button
                          onClick={() => {
                            setShowTopDotsMenu(false);
                            onOpenProfile();
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                        >
                          <UserIcon className="w-4 h-4 text-[#25d366]" />
                          <span>My Profile & Settings</span>
                        </button>
                      )}
                      {onOpenWallet && (
                        <button
                          onClick={() => {
                            setShowTopDotsMenu(false);
                            onOpenWallet();
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                        >
                          <Coins className="w-4 h-4 text-amber-500" />
                          <span>Credits ({authUser.role === 'admin' ? '∞' : authUser.credits})</span>
                        </button>
                      )}
                      {authUser.role === 'admin' && onOpenAdmin && (
                        <button
                          onClick={() => {
                            setShowTopDotsMenu(false);
                            onOpenAdmin();
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-[#007aff] font-semibold"
                        >
                          <Shield className="w-4 h-4" />
                          <span>Admin Control Center</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* App Switcher, Auto-Gen & Navigation Buttons */}
                  <div className="py-1">
                    {onAutoGenerateChats && (
                      <button
                        onClick={() => {
                          setShowTopDotsMenu(false);
                          onAutoGenerateChats();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                      >
                        <Sparkles className="w-4 h-4 text-[#25d366]" />
                        <span>Auto-Generate Users &amp; Chats</span>
                      </button>
                    )}
                    {onOpenSmartCreator && (
                      <button
                        onClick={() => {
                          setShowTopDotsMenu(false);
                          onOpenSmartCreator();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                      >
                        <FileText className="w-4 h-4 text-[#0084fe]" />
                        <span>Smart Conversation Creator</span>
                      </button>
                    )}
                    {onToggleNavigationBar && (
                      <div className="px-3.5 py-2">
                        <button
                          onClick={() => {
                            onToggleNavigationBar();
                          }}
                          className="w-full flex items-center justify-between text-neutral-800 dark:text-neutral-100"
                        >
                          <span className="flex items-center gap-2.5">
                            <Navigation className="w-4 h-4 text-sky-500" />
                            <span>Navigation Buttons</span>
                          </span>
                          <span className={`text-[10px] font-bold ${showNavigationBar ? 'text-[#25d366]' : 'text-neutral-400'}`}>
                            {showNavigationBar ? 'ON' : 'OFF'}
                          </span>
                        </button>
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
                    {onOpenHelp && (
                      <button
                        onClick={() => {
                          setShowTopDotsMenu(false);
                          onOpenHelp();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-100"
                      >
                        <HelpCircle className="w-4 h-4 text-[#007aff]" />
                        <span>Help &amp; How to Use</span>
                      </button>
                    )}
                    {onOpenAppSwitcherMenu ? (
                      <button
                        onClick={() => {
                          setShowTopDotsMenu(false);
                          onOpenAppSwitcherMenu();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-[#0064e0] dark:text-blue-400 font-semibold"
                      >
                        <Layers className="w-4 h-4 text-[#0084fe]" />
                        <span>Switch Apps (8 · iPhone &amp; Android)</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setShowTopDotsMenu(false);
                          onSwitchApp('messenger');
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-[#0064e0] dark:text-blue-400 font-semibold"
                      >
                        <Layers className="w-4 h-4 text-[#0084fe]" />
                        <span>Switch to Messenger</span>
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Action icons: Camera and Plus (New Chat) */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => cameraInputRef.current?.click()}
            className="w-9 h-9 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition cursor-pointer"
            title="Upload photo from phone"
          >
            <Camera className="w-5 h-5 stroke-[1.8]" />
          </button>
          <button
            onClick={() => {
              setNewChatMode('direct');
              setShowNewChatModal(true);
            }}
            className="w-9 h-9 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center hover:opacity-85 transition shadow-xs cursor-pointer"
            title="Start New Chat"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Select Mode Banner */}
      {isSelectMode && (
        <div className="bg-[#25d366]/15 border-y border-[#25d366]/30 px-4 py-2 flex items-center justify-between text-xs font-semibold text-[#128c7e] dark:text-[#25d366] animate-in fade-in">
          <span>{selectedChatIds.length} chats selected</span>
          <div className="flex items-center gap-2">
            {selectedChatIds.length > 0 && onTogglePinChat && (
              <button
                type="button"
                onClick={() => {
                  selectedChatIds.forEach((id) => onTogglePinChat(id));
                  setIsSelectMode(false);
                  setSelectedChatIds([]);
                }}
                className="px-2 py-0.5 bg-amber-500 text-white rounded-md hover:bg-amber-600 transition flex items-center gap-1 cursor-pointer"
              >
                <Pin className="w-3 h-3" />
                <span>Pin</span>
              </button>
            )}
            {selectedChatIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  showToast(`Archived ${selectedChatIds.length} selected chats`, "📦");
                  setIsSelectMode(false);
                  setSelectedChatIds([]);
                }}
                className="px-2 py-0.5 bg-[#25d366] text-white rounded-md hover:bg-[#128c7e] transition"
              >
                Archive
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsSelectMode(false);
                setSelectedChatIds([]);
              }}
              className="text-neutral-500 hover:text-neutral-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* 3rd Child: Title "Chats" or Tab Header */}
      {activeBottomTab === 'chats' ? (
        <div className="px-4 pt-1 pb-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
            Chats
          </h1>
        </div>
      ) : null}

      {/* 4th Child: Main scrollable feed / settings view */}
      {activeBottomTab === 'settings' ? (
        <WhatsAppSettingsTab
          currentUser={currentUser}
          isDarkMode={isDarkMode}
          onToggleDarkMode={onToggleDarkMode}
          themePreference={themePreference}
          onSetThemePreference={onSetThemePreference}
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onSwitchApp={() => onSwitchApp('messenger')}
          onOpenAppSwitcher={onOpenAppSwitcherMenu}
          isPhoneScreenFit={isPhoneScreenFit}
          onTogglePhoneScreenFit={onTogglePhoneScreenFit}
          authUser={authUser}
          onOpenWallet={onOpenWallet}
          onOpenAdmin={onOpenAdmin}
          onOpenProfile={onOpenProfile}
          onUpdatePersonalAvatar={onUpdatePersonalAvatar}
          onUpdatePersonalProfile={onUpdatePersonalProfile}
          appType="whatsapp"
          hasCustomAppProfile={hasCustomAppProfile}
          onLogout={onLogout}
          showNavigationBar={showNavigationBar}
          onToggleNavigationBar={onToggleNavigationBar}
          selectedNavButtons={selectedNavButtons}
          onToggleNavButton={onToggleNavButton}
          navButtonStyle={navButtonStyle}
          onSelectNavButtonStyle={onSelectNavButtonStyle}
          onAutoGenerateChats={onAutoGenerateChats}
          onOpenSmartCreator={onOpenSmartCreator}
          onOpenHelp={onOpenHelp}
        />
      ) : activeBottomTab === 'tools' ? (
        /* WHATSAPP BUSINESS TOOLS TAB */
        <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-32 no-scrollbar">
          <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white px-1">
            Business Tools
          </h1>

          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-4 border border-neutral-200/80 dark:border-neutral-800 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#25d366]/20 text-[#128c7e] dark:text-[#25d366] flex items-center justify-center shrink-0">
                <Store className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-base text-neutral-900 dark:text-white">Meta Business One</h3>
                <p className="text-xs text-neutral-500">Official verified commercial agent account</p>
              </div>
            </div>

            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80 pt-1 text-xs">
              <div
                onClick={() => showToast("Business hours: Mon-Fri 9:00 AM - 6:00 PM", "🕒")}
                className="py-3 flex items-center justify-between cursor-pointer hover:opacity-80"
              >
                <div>
                  <span className="font-bold text-neutral-800 dark:text-neutral-200 block">Business Hours</span>
                  <span className="text-neutral-400">Open now · Closes at 6:00 PM</span>
                </div>
                <ChevronRight className="w-4 h-4 text-neutral-400" />
              </div>

              <div
                onClick={() => showToast("Catalog: 12 products listed online", "📦")}
                className="py-3 flex items-center justify-between cursor-pointer hover:opacity-80"
              >
                <div>
                  <span className="font-bold text-neutral-800 dark:text-neutral-200 block">Catalog & Storefront</span>
                  <span className="text-neutral-400">Showcase products and services directly in chat</span>
                </div>
                <ChevronRight className="w-4 h-4 text-neutral-400" />
              </div>

              <div
                onClick={() => showToast("Greeting Message is enabled", "👋")}
                className="py-3 flex items-center justify-between cursor-pointer hover:opacity-80"
              >
                <div>
                  <span className="font-bold text-neutral-800 dark:text-neutral-200 block">Greeting Message</span>
                  <span className="text-neutral-400">Automated welcome for first-time customers</span>
                </div>
                <ChevronRight className="w-4 h-4 text-neutral-400" />
              </div>

              <div
                onClick={() => showToast("Quick Replies: /thanks, /price, /hours", "⚡")}
                className="py-3 flex items-center justify-between cursor-pointer hover:opacity-80"
              >
                <div>
                  <span className="font-bold text-neutral-800 dark:text-neutral-200 block">Quick Replies</span>
                  <span className="text-neutral-400">Shortcuts for frequently asked questions</span>
                </div>
                <ChevronRight className="w-4 h-4 text-neutral-400" />
              </div>
            </div>
          </div>
        </div>
      ) : activeBottomTab === 'calls' ? (
        /* WHATSAPP CALLS TAB */
        <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-32 no-scrollbar">
          <div className="flex items-center justify-between px-1">
            <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
              Calls
            </h1>
            <button
              onClick={() => setShowNewChatModal(true)}
              className="text-xs font-bold text-[#25d366] hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Chat</span>
            </button>
          </div>

          {/* Call Link creation */}
          <div
            onClick={() => showToast("Call link copied to clipboard: https://call.whatsapp.com/v/921a", "🔗")}
            className="flex items-center gap-3.5 p-3.5 bg-neutral-100 dark:bg-neutral-800 rounded-2xl cursor-pointer hover:opacity-85 transition"
          >
            <div className="w-10 h-10 rounded-full bg-[#25d366] text-white flex items-center justify-center">
              <Phone className="w-5 h-5 fill-current" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="font-bold text-sm text-neutral-900 dark:text-white block">Create call link</span>
              <span className="text-xs text-neutral-500">Share a link for your WhatsApp call</span>
            </div>
          </div>

          {(onStartGroupCall || onStartLiveStream) && (
            <div className="grid grid-cols-2 gap-2.5">
              {onStartGroupCall && (
                <button
                  type="button"
                  onClick={onStartGroupCall}
                  className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-2.5 text-left hover:opacity-90 transition cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-[#25d366] text-white flex items-center justify-center shrink-0">
                    <Video className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-xs text-neutral-900 dark:text-white block truncate">Group Call</span>
                    <span className="text-[10px] text-neutral-500 block truncate">Multi-member</span>
                  </div>
                </button>
              )}
              {onStartLiveStream && (
                <button
                  type="button"
                  onClick={onStartLiveStream}
                  className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center gap-2.5 text-left hover:opacity-90 transition cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0">
                    <Radio className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-xs text-neutral-900 dark:text-white block truncate">Live Stream</span>
                    <span className="text-[10px] text-neutral-500 block truncate">Broadcast room</span>
                  </div>
                </button>
              )}
            </div>
          )}

          <h2 className="text-xs font-bold text-neutral-400 uppercase tracking-wider px-1 pt-2">
            Recent Calls
          </h2>

          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-100 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden shadow-2xs">
            <div className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#d1f4cc] text-[#2b7a37] flex items-center justify-center font-bold">
                  <UserIcon className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-neutral-900 dark:text-white">Alvin Gladston Fernandez Tan</h4>
                  <div className="flex items-center gap-1 text-xs text-neutral-500">
                    <span className="text-[#34c759]">↙ Incoming</span>
                    <span>· Yesterday, 8:15 PM</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  onSelectChat('alvin');
                }}
                className="w-9 h-9 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center text-[#25d366]"
              >
                <Phone className="w-5 h-5 fill-current" />
              </button>
            </div>

            <div className="flex items-center justify-between p-3.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#1877f2] text-white flex items-center justify-center font-bold">
                  f
                </div>
                <div>
                  <h4 className="font-bold text-sm text-neutral-900 dark:text-white">Facebook Support Agent</h4>
                  <div className="flex items-center gap-1 text-xs text-neutral-500">
                    <span className="text-neutral-400">↗ Outgoing (3m 12s)</span>
                    <span>· Nov 2</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  onSelectChat('facebook1');
                }}
                className="w-9 h-9 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center text-[#25d366]"
              >
                <Video className="w-5 h-5 stroke-[2]" />
              </button>
            </div>
          </div>
        </div>
      ) : activeBottomTab === 'updates' ? (
        /* WHATSAPP UPDATES / STATUS TAB */
        <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-32 no-scrollbar">
          <div className="flex items-center justify-between px-1 gap-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
              Updates
            </h1>
            {onAutoGenerateStories && (
              <button
                type="button"
                onClick={onAutoGenerateStories}
                className="px-3 py-1.5 rounded-full bg-[#25d366]/15 hover:bg-[#25d366]/25 text-[#128c7e] dark:text-[#25d366] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Auto Friends</span>
              </button>
            )}
          </div>

          {/* My Status */}
          <div
            onClick={() => (onCreateStory ? onCreateStory() : cameraInputRef.current?.click())}
            className="flex items-center gap-3.5 p-3.5 bg-neutral-50 dark:bg-neutral-800/60 rounded-2xl cursor-pointer hover:opacity-90 transition border border-neutral-100 dark:border-neutral-700/60"
          >
            <div className="relative">
              {myStatus || currentUser?.avatar ? (
                <img
                  src={myStatus || currentUser.avatar}
                  alt="My Status"
                  className="w-12 h-12 rounded-full aspect-square object-cover border-[1.5px] border-[#25d366]"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center">
                  <UserIcon className="w-6 h-6 text-neutral-500" />
                </div>
              )}
              <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#25d366] text-white flex items-center justify-center text-xs font-bold border border-white dark:border-neutral-900">
                +
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <span className="font-bold text-sm text-neutral-900 dark:text-white block">My status</span>
              <span className="text-xs text-neutral-500">
                {stories.some((s) => s.isMine)
                  ? `${stories.filter((s) => s.isMine).length} update(s) · Tap to add another`
                  : 'Tap to add status update'}
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                cameraInputRef.current?.click();
              }}
              className="w-8 h-8 rounded-full bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center text-neutral-600 dark:text-neutral-300 cursor-pointer"
              title="Quick upload status photo"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between px-1 pt-2">
            <h2 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">
              Recent Statuses ({stories.length})
            </h2>
          </div>

          <div className="space-y-2">
            {stories.map((story, idx) => (
              <div
                key={story.id}
                onClick={() =>
                  onSelectStory
                    ? onSelectStory(idx)
                    : showToast(`Viewing ${story.user.name}'s Status: ${story.caption || '✨'}`, '👀')
                }
                className="flex items-center gap-3.5 p-3 hover:bg-neutral-50 dark:hover:bg-neutral-800/40 rounded-2xl cursor-pointer transition group"
              >
                <div className="w-12 h-12 rounded-full aspect-square p-[2px] bg-[#25d366] shrink-0">
                  <img
                    src={story.user.avatar}
                    alt={story.user.name}
                    className="w-full h-full rounded-full object-cover border border-white dark:border-neutral-900"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="font-bold text-sm text-neutral-900 dark:text-white block truncate">
                    {story.isMine ? 'My Status' : story.user.name}
                  </span>
                  <div className="flex items-center gap-2 text-xs text-neutral-500">
                    <span>{story.timeAgo}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-0.5 text-[11px]">
                      <Eye className="w-3 h-3" />
                      <span>{story.viewsCount ?? (story.isMine ? 1 : 18)}</span>
                    </span>
                  </div>
                </div>
                {onDeleteStory && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteStory(story.id);
                    }}
                    className="w-8 h-8 rounded-full hover:bg-red-50 dark:hover:bg-red-950/40 text-neutral-400 hover:text-red-500 flex items-center justify-center transition cursor-pointer shrink-0"
                    title="Delete Status"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}

            {stories.length === 0 && (
              <div className="py-8 text-center space-y-2">
                <p className="text-xs text-neutral-400">No active status updates yet.</p>
                {onAutoGenerateStories && (
                  <button
                    type="button"
                    onClick={onAutoGenerateStories}
                    className="px-4 py-1.5 rounded-full bg-[#25d366] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate Friends' Stories</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* CHATS TAB LIST */
        <div className="flex-1 overflow-y-auto no-scrollbar pb-32">
          {/* Search Bar */}
          <div className="px-4 py-1">
            <div className="flex items-center gap-2 bg-[#f0f2f5] dark:bg-neutral-800 rounded-xl px-3 py-2 text-neutral-500 dark:text-neutral-400">
              <Search className="w-4 h-4 shrink-0 text-neutral-400" />
              <input
                type="text"
                placeholder="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent outline-none w-full text-sm text-neutral-900 dark:text-white placeholder-neutral-500 font-normal"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="p-0.5">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Pills matching image_ab774b22.png */}
          <div className="flex items-center gap-2 px-4 py-2.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setFilter('all')}
              className={`px-3.5 py-1 rounded-full text-xs font-semibold transition shrink-0 ${
                filter === 'all'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                  : 'border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3.5 py-1 rounded-full text-xs font-semibold transition shrink-0 ${
                filter === 'unread'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                  : 'border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100'
              }`}
            >
              Unread
            </button>
            <button
              onClick={() => setFilter('favorites')}
              className={`px-3.5 py-1 rounded-full text-xs font-semibold transition shrink-0 ${
                filter === 'favorites'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                  : 'border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100'
              }`}
            >
              Favorites
            </button>
            <button
              onClick={() => setFilter('groups')}
              className={`px-3.5 py-1 rounded-full text-xs font-semibold transition shrink-0 ${
                filter === 'groups'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                  : 'border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100'
              }`}
            >
              Groups
            </button>
            <button
              onClick={() => setFilter('channels')}
              className={`px-3.5 py-1 rounded-full text-xs font-semibold transition shrink-0 ${
                filter === 'channels'
                  ? 'bg-purple-600 text-white'
                  : 'border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100'
              }`}
            >
              Channels
            </button>

            {customFilters.map((cf) => (
              <button
                key={cf}
                onClick={() => setFilter(cf)}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold transition shrink-0 ${
                  filter === cf
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                    : 'border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100'
                }`}
              >
                {cf}
              </button>
            ))}

            {onOpenHistoryGenerator && (
              <button
                type="button"
                onClick={onOpenHistoryGenerator}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#128c7e] dark:bg-emerald-950/40 dark:text-[#25d366] border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-1 shrink-0 hover:opacity-85 transition cursor-pointer"
                title="Generate Chat from Prompt or Image Reference"
              >
                <Sparkles className="w-3 h-3" />
                <span>AI Chat</span>
              </button>
            )}

            <button
              onClick={() => setShowNewFilterModal(true)}
              className="w-6 h-6 rounded-full border border-neutral-300 dark:border-neutral-700 flex items-center justify-center text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 text-xs shrink-0"
              title="Add custom filter"
            >
              +
            </button>
          </div>

          {/* Archived row */}
          <div
            onClick={() => setShowArchivedModal(true)}
            className="flex items-center gap-3.5 px-4 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 cursor-pointer transition border-b border-neutral-100 dark:border-neutral-800/60"
          >
            <div className="w-6 h-6 flex items-center justify-center text-neutral-600 dark:text-neutral-400">
              <Archive className="w-5 h-5 stroke-[1.8]" />
            </div>
            <span className="text-sm font-semibold text-neutral-900 dark:text-white">
              Archived
            </span>
          </div>

          {/* Chat List Items matching image_ab774b22.png */}
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {filteredChats.map((chat) => (
              <div
                key={chat.id}
                onClick={() => {
                  if (isSelectMode) {
                    toggleSelectChat(chat.id);
                  } else {
                    onSelectChat(chat.id);
                  }
                }}
                className={`flex items-center px-4 py-3 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 active:bg-neutral-100 cursor-pointer transition ${
                  selectedChatIds.includes(chat.id) ? 'bg-[#25d366]/10' : ''
                }`}
              >
                {/* Select Checkbox if in Select Mode */}
                {isSelectMode && (
                  <div className="mr-3">
                    <input
                      type="checkbox"
                      checked={selectedChatIds.includes(chat.id)}
                      onChange={() => toggleSelectChat(chat.id)}
                      className="w-4 h-4 accent-[#25d366] rounded-xs cursor-pointer"
                    />
                  </div>
                )}

                {/* Avatar Icon */}
                <div className="relative w-13 h-13 rounded-full overflow-hidden shrink-0">
                  {chat.avatarUrl ? (
                    <img
                      src={chat.avatarUrl}
                      alt={chat.name}
                      className="w-full h-full rounded-full object-cover shadow-xs block"
                    />
                  ) : chat.avatarType === 'whatsapp' ? (
                    <div className="w-13 h-13 rounded-full bg-[#25d366] flex items-center justify-center shadow-xs">
                      <svg className="w-7 h-7 fill-white" viewBox="0 0 24 24">
                        <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.529 1.764.78 2.791.78 3.181 0 5.767-2.586 5.768-5.766 0-3.18-2.586-5.766-5.768-5.766zm9.969 5.766c0 5.485-4.457 9.943-9.969 9.943-1.69 0-3.32-.43-4.78-1.229l-5.251 1.348 1.405-5.118c-.899-1.528-1.374-3.267-1.374-4.944 0-5.485 4.457-9.938 9.969-9.938s10 4.453 10 9.938z" />
                      </svg>
                    </div>
                  ) : chat.avatarType === 'facebook' ? (
                    <div className="w-13 h-13 rounded-full bg-[#1877f2] flex items-center justify-center shadow-xs">
                      <svg className="w-7 h-7 fill-white" viewBox="0 0 24 24">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                      </svg>
                    </div>
                  ) : (
                    <div
                      className="w-13 h-13 rounded-full flex items-center justify-center shadow-xs"
                      style={{ backgroundColor: chat.avatarColor || '#d1f4cc' }}
                    >
                      <UserIcon className="w-7 h-7 text-[#2b7a37] fill-[#2b7a37]" />
                    </div>
                  )}
                </div>

                {/* Chat details */}
                <div className="ml-3 flex-1 min-w-0">
                  <div className="flex justify-between items-baseline gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h3 className="text-[15px] font-bold text-neutral-900 dark:text-white truncate">
                        {chat.name}
                      </h3>
                      {chat.isPinned && (
                        <span title="Pinned chat" className="shrink-0">
                          <Pin className="w-3.5 h-3.5 text-[#25d366]" />
                        </span>
                      )}
                      {chat.isGroup && (
                        <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-[#128c7e] dark:text-[#25d366] shrink-0">
                          GROUP
                        </span>
                      )}
                      {chat.isChannel && (
                        <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 shrink-0">
                          CHANNEL
                        </span>
                      )}
                    </div>
                    <span className={`text-[11px] font-medium shrink-0 ml-2 ${(chat.unreadCount || 0) > 0 ? 'text-[#25d366] font-semibold' : 'text-neutral-400'}`}>
                      {chat.date}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <div className="flex items-center text-xs text-neutral-500 dark:text-neutral-400 truncate min-w-0">
                      {chat.lastMessagePrefix === 'video' && (
                        <Video className="w-3.5 h-3.5 mr-1 shrink-0 text-neutral-500" />
                      )}
                      {chat.lastMessageStatus === 'sent' && (
                        <Check className="w-3.5 h-3.5 mr-1 shrink-0 text-neutral-400" />
                      )}
                      {chat.lastMessageStatus === 'delivered' && (
                        <CheckCheck className="w-3.5 h-3.5 mr-1 shrink-0 text-neutral-400" />
                      )}
                      {chat.lastMessageStatus === 'read' && (
                        <CheckCheck className="w-3.5 h-3.5 mr-1 shrink-0 text-[#53bdeb]" />
                      )}
                      <span className="truncate">{chat.lastMessage}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {(chat.unreadCount || 0) > 0 && (
                        <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-[#25d366] text-white text-[11px] font-bold flex items-center justify-center shadow-2xs">
                          {chat.unreadCount}
                        </span>
                      )}
                      {isSelectMode && onTogglePinChat && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onTogglePinChat(chat.id);
                          }}
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition cursor-pointer ${
                            chat.isPinned
                              ? 'bg-[#25d366]/15 text-[#25d366]'
                              : 'hover:bg-amber-50 dark:hover:bg-amber-950/30 text-neutral-400 hover:text-amber-500'
                          }`}
                          title={chat.isPinned ? 'Unpin chat' : 'Pin chat'}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {filteredChats.length === 0 && (
              <div className="py-12 px-5 text-center space-y-3">
                <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
                  {chats.length === 0 ? 'No WhatsApp chats yet' : 'No WhatsApp chats match your filter.'}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Set up your profile first, then create a chat or run Smart Creator.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {onOpenProfile && (
                    <button
                      type="button"
                      onClick={onOpenProfile}
                      className="px-3.5 py-2 rounded-full border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      Edit Profile
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowNewChatModal(true)}
                    className="px-4 py-2 bg-[#25d366] hover:bg-[#128c7e] text-white text-xs font-bold rounded-full inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Start New Chat</span>
                  </button>
                  {onOpenSmartCreator && (
                    <button
                      type="button"
                      onClick={onOpenSmartCreator}
                      className="px-3.5 py-2 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-bold inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Smart Creator</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* FLOATING META AI BUTTON */}
      <div className="absolute bottom-[calc(94px+env(safe-area-inset-bottom))] right-4 z-20">
        <button
          onClick={() => (onOpenMetaAi ? onOpenMetaAi() : showToast("Meta AI activated", "🌀"))}
          className="w-[52px] h-[52px] rounded-full bg-white dark:bg-[#1c1c1e] shadow-[0_4px_16px_rgba(0,0,0,0.12),0_1px_3px_rgba(0,0,0,0.06)] border border-neutral-200/50 dark:border-neutral-700/60 flex items-center justify-center hover:scale-108 active:scale-95 transition-all duration-200 cursor-pointer group"
          title="Ask Meta AI"
        >
          <MetaAISwirlIcon className="w-7.5 h-7.5 transition-transform duration-300 group-hover:rotate-45" />
        </button>
      </div>

      {/* FLOATING BOTTOM MENU BAR with mobile PWA safe-area spacing */}
      <div className="absolute bottom-0 inset-x-0 z-30 pointer-events-none pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 bg-gradient-to-t from-white via-white/85 to-transparent dark:from-neutral-950 dark:via-neutral-950/85">
        <div className="pointer-events-auto mx-4 mb-0.5 bg-[#f8f8f9]/96 dark:bg-[#1c1c1e]/96 backdrop-blur-xl rounded-[36px] border border-[#d2d2d7]/90 dark:border-neutral-700/80 shadow-[0_6px_22px_rgba(0,0,0,0.08)] px-2.5 py-2 flex justify-between items-center select-none">
          {/* 1. Updates */}
          <div
            onClick={() => setActiveBottomTab('updates')}
            className={`flex-1 flex flex-col items-center justify-center cursor-pointer py-0.5 transition ${
              activeBottomTab === 'updates'
                ? 'text-black dark:text-white font-bold'
                : 'text-[#1c1c1e] dark:text-neutral-200 hover:text-black dark:hover:text-white'
            }`}
          >
            <div
              className={`px-4 py-0.5 rounded-full transition flex items-center justify-center ${
                activeBottomTab === 'updates'
                  ? 'bg-[#e7e9ec] dark:bg-neutral-800'
                  : ''
              }`}
            >
              <svg className="w-6 h-6 stroke-current fill-none" strokeWidth="2" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="8.5" />
                <circle cx="12" cy="12" r="3.5" className="fill-current" />
              </svg>
            </div>
            <span className="text-[10px] mt-0.5 font-semibold">Updates</span>
          </div>

          {/* 2. Calls */}
          <div
            onClick={() => setActiveBottomTab('calls')}
            className={`flex-1 flex flex-col items-center justify-center cursor-pointer py-0.5 transition ${
              activeBottomTab === 'calls'
                ? 'text-black dark:text-white font-bold'
                : 'text-[#1c1c1e] dark:text-neutral-200 hover:text-black dark:hover:text-white'
            }`}
          >
            <div
              className={`px-4 py-0.5 rounded-full transition flex items-center justify-center ${
                activeBottomTab === 'calls'
                  ? 'bg-[#e7e9ec] dark:bg-neutral-800'
                  : ''
              }`}
            >
              <svg className="w-6 h-6 stroke-current fill-none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </div>
            <span className="text-[10px] mt-0.5 font-semibold">Calls</span>
          </div>

          {/* 3. Tools (Storefront) */}
          <div
            onClick={() => setActiveBottomTab('tools')}
            className={`flex-1 flex flex-col items-center justify-center cursor-pointer py-0.5 transition ${
              activeBottomTab === 'tools'
                ? 'text-black dark:text-white font-bold'
                : 'text-[#1c1c1e] dark:text-neutral-200 hover:text-black dark:hover:text-white'
            }`}
          >
            <div
              className={`px-4 py-0.5 rounded-full transition flex items-center justify-center ${
                activeBottomTab === 'tools'
                  ? 'bg-[#e7e9ec] dark:bg-neutral-800'
                  : ''
              }`}
            >
              <svg className="w-6 h-6 stroke-current fill-none" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M3 9l1-5h16l1 5" />
                <path d="M3 9a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0" />
                <path d="M4 11.5V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.5" />
                <path d="M9 21v-6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6" />
              </svg>
            </div>
            <span className="text-[10px] mt-0.5 font-semibold">Tools</span>
          </div>

          {/* 4. Chats (Active pill capsule matching image_ab774b22.png) */}
          <div
            onClick={() => setActiveBottomTab('chats')}
            className={`flex-1 flex flex-col items-center justify-center cursor-pointer py-0.5 transition ${
              activeBottomTab === 'chats'
                ? 'text-black dark:text-white'
                : 'text-[#1c1c1e] dark:text-neutral-200 hover:text-black dark:hover:text-white'
            }`}
          >
            <div
              className={`px-5 py-0.5 rounded-full transition flex items-center justify-center ${
                activeBottomTab === 'chats'
                  ? 'bg-[#e7e9ec] dark:bg-neutral-800 text-black dark:text-white'
                  : ''
              }`}
            >
              <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
              </svg>
            </div>
            <span className="text-[10px] mt-0.5 font-bold">Chats</span>
          </div>

          {/* 5. Settings (With green circular badge 2 matching image_ab774b22.png) */}
          <div
            onClick={() => setActiveBottomTab('settings')}
            className={`flex-1 flex flex-col items-center justify-center cursor-pointer py-0.5 relative transition ${
              activeBottomTab === 'settings'
                ? 'text-black dark:text-white font-bold'
                : 'text-[#1c1c1e] dark:text-neutral-200 hover:text-black dark:hover:text-white'
            }`}
          >
            <div
              className={`relative px-4 py-0.5 rounded-full transition flex items-center justify-center ${
                activeBottomTab === 'settings'
                  ? 'bg-[#e7e9ec] dark:bg-neutral-800'
                  : ''
              }`}
            >
              <svg className="w-6 h-6 stroke-current fill-none" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span className="absolute -top-1 -right-0.5 bg-[#25d366] text-white text-[9px] font-bold w-[18px] h-[18px] rounded-full flex items-center justify-center shadow-xs leading-none">
                2
              </span>
            </div>
            <span className="text-[10px] mt-0.5 font-semibold">Settings</span>
          </div>
        </div>
      </div>

      {/* ================= MODAL: START NEW WHATSAPP CHAT / GROUP ================= */}
      {showNewChatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-sm bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4 max-h-[88vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
              <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                {newChatMode === 'group' ? (
                  <Users className="w-4 h-4 text-[#25d366]" />
                ) : newChatMode === 'channel' ? (
                  <Radio className="w-4 h-4 text-purple-600" />
                ) : (
                  <Plus className="w-4 h-4 text-[#25d366]" />
                )}
                <span>
                  {newChatMode === 'group'
                    ? 'New Active Group Chat'
                    : newChatMode === 'channel'
                      ? 'New WhatsApp Channel'
                      : 'New WhatsApp Chat'}
                </span>
              </h3>
              <button
                onClick={() => setShowNewChatModal(false)}
                className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-black dark:hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => setNewChatMode('direct')}
                className={`py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                  newChatMode === 'direct'
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs'
                    : 'text-neutral-500'
                }`}
              >
                Direct
              </button>
              <button
                type="button"
                onClick={() => setNewChatMode('group')}
                className={`py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                  newChatMode === 'group'
                    ? 'bg-[#25d366] text-white shadow-2xs'
                    : 'text-neutral-500'
                }`}
              >
                <Users className="w-3 h-3" />
                <span>Group</span>
              </button>
              <button
                type="button"
                onClick={() => setNewChatMode('channel')}
                className={`py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                  newChatMode === 'channel'
                    ? 'bg-purple-600 text-white shadow-2xs'
                    : 'text-neutral-500'
                }`}
              >
                <Radio className="w-3 h-3" />
                <span>Channel</span>
              </button>
            </div>

            <form onSubmit={handleCreateChatSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  {newChatMode === 'group'
                    ? 'Group Name'
                    : newChatMode === 'channel'
                      ? 'Channel Name'
                      : 'Contact Name'}
                </label>
                <input
                  type="text"
                  required
                  value={newChatName}
                  onChange={(e) => setNewChatName(e.target.value)}
                  placeholder={
                    newChatMode === 'group'
                      ? 'e.g. Weekend Crew, Trading Desk'
                      : newChatMode === 'channel'
                        ? 'e.g. Market Signals Live'
                        : 'e.g. John Doe'
                  }
                  className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm font-semibold border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#25d366]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  {newChatMode === 'group'
                    ? 'Group Image'
                    : newChatMode === 'channel'
                      ? 'Channel Icon'
                      : 'Profile Avatar Image'}
                </label>
                <div className="flex items-center gap-3">
                  {newChatAvatarUrl ? (
                    <img
                      src={newChatAvatarUrl}
                      alt="Avatar"
                      className="w-12 h-12 rounded-full aspect-square object-cover border border-neutral-300 dark:border-neutral-700 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[#25d366]/20 text-[#128c7e] dark:text-[#25d366] flex items-center justify-center font-bold text-sm shrink-0">
                      {newChatName ? newChatName[0]?.toUpperCase() : newChatMode === 'group' ? 'GP' : newChatMode === 'channel' ? 'CH' : 'WA'}
                    </div>
                  )}
                  <div className="flex-1 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => newChatAvatarFileRef.current?.click()}
                      className="w-full py-1.5 px-3 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-neutral-200 dark:border-neutral-700 transition"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#25d366]" />
                      <span>Upload from Device</span>
                    </button>
                    <input
                      ref={newChatAvatarFileRef}
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const compressed = await compressImageFileToDataUrl(file, 320, 0.82);
                            setNewChatAvatarUrl(compressed);
                            showToast("Avatar image loaded from device", "🖼️");
                          } catch {
                            showToast("Could not load image", "⚠️");
                          }
                        }
                      }}
                      className="hidden"
                    />
                    <input
                      type="url"
                      value={newChatAvatarUrl}
                      onChange={(e) => setNewChatAvatarUrl(e.target.value)}
                      placeholder="Or enter image URL..."
                      className="w-full px-2.5 py-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg text-[11px] border border-neutral-300 dark:border-neutral-700 outline-none"
                    />
                  </div>
                </div>
              </div>

              {newChatMode === 'group' && (
                <div className="space-y-2.5 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                      Discussion Topic
                    </label>
                    <input
                      type="text"
                      value={newGroupTopic}
                      onChange={(e) => setNewGroupTopic(e.target.value)}
                      placeholder="What is the group discussing?"
                      className="w-full px-3 py-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-xs font-medium border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#25d366]"
                    />
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {SAMPLE_GROUP_TOPICS.slice(0, 4).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setNewGroupTopic(t)}
                          className={`text-[10px] px-2 py-0.5 rounded-full border transition cursor-pointer ${
                            newGroupTopic === t
                              ? 'bg-[#25d366] border-[#25d366] text-white font-bold'
                              : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                    <div className="flex items-center gap-2">
                      <Mic className="w-4 h-4 text-[#25d366]" />
                      <span className="text-xs font-bold">Enable Voice Notes</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNewGroupVoiceNotes(!newGroupVoiceNotes)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                        newGroupVoiceNotes
                          ? 'bg-[#25d366] text-white'
                          : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      {newGroupVoiceNotes ? 'On 🎙️' : 'Off'}
                    </button>
                  </div>

                  <MemberManager
                    members={newGroupMembers}
                    onChange={setNewGroupMembers}
                    label="Group Members"
                    accent="emerald"
                  />
                </div>
              )}

              {newChatMode === 'channel' && (
                <div className="space-y-2.5 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                      Channel Description
                    </label>
                    <textarea
                      rows={2}
                      value={newChannelDesc}
                      onChange={(e) => setNewChannelDesc(e.target.value)}
                      placeholder="What updates or broadcasts will this channel post?"
                      className="w-full px-3 py-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-xs border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <MemberManager
                    members={newChannelMembers}
                    onChange={setNewChannelMembers}
                    label="Channel Members"
                    accent="purple"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewChatModal(false)}
                  className="flex-1 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2 text-white rounded-xl text-xs font-bold transition shadow-xs ${
                    newChatMode === 'channel'
                      ? 'bg-purple-600 hover:bg-purple-700'
                      : 'bg-[#25d366] hover:bg-[#128c7e]'
                  }`}
                >
                  {newChatMode === 'group'
                    ? 'Create Active Group'
                    : newChatMode === 'channel'
                      ? 'Create Channel'
                      : 'Start Chat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD FILTER TAB ================= */}
      {showNewFilterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
              <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#25d366]" />
                <span>Add Custom Filter</span>
              </h3>
              <button
                onClick={() => setShowNewFilterModal(false)}
                className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-black dark:hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddFilterSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Filter Label
                </label>
                <input
                  type="text"
                  required
                  value={newFilterName}
                  onChange={(e) => setNewFilterName(e.target.value)}
                  placeholder="e.g. VIP, Work, Clients"
                  className="w-full px-3 py-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl text-sm font-semibold border border-neutral-300 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-[#25d366]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewFilterModal(false)}
                  className="flex-1 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-[#25d366] hover:bg-[#128c7e] text-white rounded-xl text-xs font-bold transition shadow-xs"
                >
                  Create Filter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: LINKED DEVICES ================= */}
      {showLinkedDevicesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
              <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                <Laptop className="w-4 h-4 text-[#34c759]" />
                <span>Linked Devices</span>
              </h3>
              <button
                onClick={() => setShowLinkedDevicesModal(false)}
                className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-black dark:hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-2xl flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#34c759]/20 text-[#34c759] flex items-center justify-center">
                  <Laptop className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-neutral-900 dark:text-white">Google Chrome (macOS)</h4>
                  <p className="text-[11px] text-[#34c759] font-medium">Active now · San Francisco, CA</p>
                </div>
              </div>

              <div className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-2xl flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-neutral-200 dark:bg-neutral-700 text-neutral-500 flex items-center justify-center">
                  <Laptop className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-neutral-900 dark:text-white">WhatsApp Web (Windows)</h4>
                  <p className="text-[11px] text-neutral-400">Last active yesterday at 9:45 PM</p>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setShowLinkedDevicesModal(false);
                showToast("Ready to scan QR Code on web.whatsapp.com", "📷");
              }}
              className="w-full py-2 bg-[#25d366] hover:bg-[#128c7e] text-white rounded-xl text-xs font-bold transition shadow-xs"
            >
              Link a Device
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: STARRED MESSAGES ================= */}
      {showStarredModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
              <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                <Star className="w-4 h-4 text-[#ff9500] fill-current" />
                <span>Starred Messages</span>
              </h3>
              <button
                onClick={() => setShowStarredModal(false)}
                className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-black dark:hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div
                onClick={() => {
                  setShowStarredModal(false);
                  onSelectChat('alvin');
                }}
                className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-2xl cursor-pointer hover:opacity-85 transition"
              >
                <div className="flex justify-between items-center text-[10px] text-neutral-400 mb-1">
                  <span className="font-bold text-neutral-700 dark:text-neutral-300">Alvin Gladston</span>
                  <span>7/24/26</span>
                </div>
                <p className="text-xs text-neutral-800 dark:text-neutral-200 font-medium">
                  "?? Need clarification on the pending invoice"
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowStarredModal(false)}
              className="w-full py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: ARCHIVED CHATS ================= */}
      {showArchivedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
              <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                <Archive className="w-4 h-4 text-neutral-500" />
                <span>Archived Chats</span>
              </h3>
              <button
                onClick={() => setShowArchivedModal(false)}
                className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 hover:text-black dark:hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-neutral-500">
              Chats remain archived when new messages are received.
            </p>

            <div
              onClick={() => {
                setShowArchivedModal(false);
                onSelectChat('facebook2');
              }}
              className="flex items-center gap-3 p-3 bg-neutral-50 dark:bg-neutral-800 rounded-2xl cursor-pointer hover:opacity-85 transition"
            >
              <div className="w-10 h-10 rounded-full bg-[#1877f2] flex items-center justify-center text-white font-bold shrink-0">
                f
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-neutral-900 dark:text-white">Facebook · Nelly Quote & Travel</h4>
                <p className="text-[11px] text-neutral-400 truncate">✓✓ Thank you for contacting Nelly Quote...</p>
              </div>
            </div>

            <button
              onClick={() => setShowArchivedModal(false)}
              className="w-full py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
