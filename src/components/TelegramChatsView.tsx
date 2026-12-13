import React, { useState, useRef } from 'react';
import { TelegramChat, AppType, AuthUser, ThemePreference, User, Story, NavButtonKey, NavButtonStyle } from '../types';
import {
  Search,
  Edit,
  X,
  Layers,
  Archive,
  Bookmark,
  Send,
  VolumeX,
  Check,
  User as UserIcon,
  MessageCircle,
  Upload,
  Plus,
  Smartphone,
  ChevronRight,
  Zap,
  Coins,
  Shield,
  Crown,
  LogOut,
  Laptop,
  Users,
  Mic,
  Radio,
  Video,
  Trash2,
  Sparkles,
  Pin,
  Eye,
  Edit3,
  Shuffle,
  Navigation,
  FileText,
  HelpCircle,
  Menu,
  Sun,
  Moon
} from 'lucide-react';
import { showToast } from '../utils/toast';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';
import { PWAInstallButton } from './PWAInstallButton';
import { MemberManager } from './MemberManager';
import { NavBarSelector } from './NavBarSelector';
import { AndroidStatusBar } from './AndroidChrome';
import {
  SAMPLE_GROUP_TOPICS,
  generateRandomGroupMembers,
  compressImageFileToDataUrl,
  DEFAULT_PROFILE_NAME,
  getRandomAvatarUrl
} from '../utils/randomUsers';
import { AVATARS } from '../data/initialData';

interface TelegramChatsViewProps {
  chats: TelegramChat[];
  currentUser?: User;
  onSelectChat: (chatId: string) => void;
  onDeleteChat?: (chatId: string) => void;
  onTogglePinChat?: (chatId: string) => void;
  stories?: Story[];
  onSelectStory?: (index: number) => void;
  onCreateStory?: () => void;
  onAutoGenerateStories?: () => void;
  onDeleteStory?: (storyId: string) => void;
  onOpenHistoryGenerator?: () => void;
  onOpenAppSwitcher: () => void;
  showStatusBar?: boolean;
  onCreateChat?: (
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
  ) => void;
  onStartGroupCall?: () => void;
  onStartLiveStream?: () => void;
  onJoinLiveStream?: () => void;
  onJoinGroup?: () => void;
  isLiteMode?: boolean;
  onToggleLiteMode?: () => void;
  themePreference?: ThemePreference;
  onSetThemePreference?: (pref: ThemePreference) => void;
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
  isAndroid?: boolean;
}

export const TelegramChatsView: React.FC<TelegramChatsViewProps> = ({
  chats,
  currentUser,
  onSelectChat,
  onDeleteChat,
  onTogglePinChat,
  stories = [],
  onSelectStory,
  onCreateStory,
  onAutoGenerateStories,
  onDeleteStory,
  onOpenHistoryGenerator,
  onOpenAppSwitcher,
  showStatusBar = true,
  onCreateChat,
  onStartGroupCall,
  onStartLiveStream,
  onJoinLiveStream,
  onJoinGroup,
  isLiteMode = false,
  onToggleLiteMode,
  themePreference = 'auto',
  onSetThemePreference,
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
  onOpenHelp,
  isAndroid = false
}) => {
  const appId: AppType = isAndroid ? 'telegram_android' : 'telegram';
  const [activeFilter, setActiveFilter] = useState<'all' | 'private' | 'groups' | 'channels' | 'unread'>('all');
  const [showBirthdayBanner, setShowBirthdayBanner] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBottomTab, setActiveBottomTab] = useState<'contacts' | 'chats' | 'settings'>('chats');
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [draftProfileName, setDraftProfileName] = useState('');
  const [profileScope, setProfileScope] = useState<'app' | 'all'>('app');

  // New Chat Modal state
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatMode, setNewChatMode] = useState<'direct' | 'group' | 'channel'>('direct');
  const [newChatName, setNewChatName] = useState('');
  const [newChatSubtitle, setNewChatSubtitle] = useState('online');
  const [newChatEmoji, setNewChatEmoji] = useState('✨');
  const [newChatAvatarUrl, setNewChatAvatarUrl] = useState('');
  const [newGroupTopic, setNewGroupTopic] = useState(SAMPLE_GROUP_TOPICS[0]);
  const [newGroupVoiceNotes, setNewGroupVoiceNotes] = useState(true);
  const [newGroupMembers, setNewGroupMembers] = useState<User[]>(() => generateRandomGroupMembers(4));
  const [newChannelMembers, setNewChannelMembers] = useState<User[]>([]);
  const [newChannelDesc, setNewChannelDesc] = useState('');
  const newChatAvatarFileRef = useRef<HTMLInputElement>(null);
  const personalAvatarFileRef = useRef<HTMLInputElement>(null);

  useDeviceBackHandler(
    showNewChatModal || editingIdentity || isEditMode,
    () => {
      if (showNewChatModal) setShowNewChatModal(false);
      else if (editingIdentity) setEditingIdentity(false);
      else if (isEditMode) setIsEditMode(false);
    },
    BACK_PRIORITY.INBOX_SUBMODAL
  );

  useDeviceBackHandler(
    activeBottomTab !== 'chats',
    () => setActiveBottomTab('chats'),
    BACK_PRIORITY.APP_TAB
  );

  // Filtered chats based on tab and search (pinned first)
  const filteredChats = chats
    .filter((chat) => {
      if (searchQuery.trim()) {
        return (
          chat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          chat.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
      if (activeFilter === 'unread') return (chat.unreadCount || 0) > 0;
      if (activeFilter === 'channels') return chat.id === 'telegram' || Boolean(chat.isChannel);
      if (activeFilter === 'groups') return chat.id === 'archived' || Boolean(chat.isGroup);
      if (activeFilter === 'private') return !chat.isGroup && !chat.isChannel && chat.id !== 'archived' && chat.id !== 'telegram';
      return true;
    })
    .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)));

  const userContacts = chats.filter((c) => c.avatarType === 'user');
  const privateCount = chats.filter(
    (c) => !c.isGroup && !c.isChannel && c.id !== 'archived' && c.id !== 'telegram'
  ).length;
  const groupsCount = chats.filter((c) => c.id === 'archived' || Boolean(c.isGroup)).length;
  const channelsCount = chats.filter((c) => c.id === 'telegram' || Boolean(c.isChannel)).length;

  return (
    <div
      className={`flex-1 flex flex-col h-full select-none overflow-hidden relative font-sans transition-colors ${
        isLiteMode ? 'bg-white text-neutral-900' : 'bg-[#000000] text-white'
      }`}
    >
      {/* 1. Status Bar (Android Material or iOS; Removed when Phone Screen View / Fit mode is on) */}
      {showStatusBar &&
        (isAndroid ? (
          <AndroidStatusBar
            time="9:42"
            battery={68}
            isDarkMode={!isLiteMode}
            bgClassName={isLiteMode ? 'bg-[#ffffff] text-neutral-900' : 'bg-[#17212b] text-white'}
          />
        ) : (
          <div
            className={`px-6 pt-3 pb-1 flex justify-between items-center text-sm font-semibold select-none z-20 ${
              isLiteMode ? 'bg-white text-neutral-900' : 'bg-[#000000] text-white'
            }`}
          >
            <span className="flex items-center gap-1 font-bold text-base">
              8:56 <span className="text-xs">{isLiteMode ? '☀️' : '🌙'}</span>
            </span>
            <div className="flex items-center gap-1.5">
              <div className="flex items-end gap-0.5 h-3">
                <span className={`w-1 h-1.5 rounded-xs ${isLiteMode ? 'bg-neutral-900' : 'bg-white'}`} />
                <span className={`w-1 h-2.5 rounded-xs ${isLiteMode ? 'bg-neutral-900' : 'bg-white'}`} />
                <span className={`w-1 h-3 rounded-xs ${isLiteMode ? 'bg-neutral-900' : 'bg-white'}`} />
                <span className={`w-1 h-3 rounded-xs ${isLiteMode ? 'bg-neutral-900/30' : 'bg-white/40'}`} />
              </div>
              <svg className="w-4 h-4 fill-current ml-1" viewBox="0 0 24 24">
                <path d="M12 4C7.31 4 3.07 5.9 0 8.98L12 21 24 8.98A16.88 16.88 0 0 0 12 4z" />
              </svg>
              <div
                className={`w-6 h-3 border rounded-xs p-0.5 flex items-center ml-1 ${
                  isLiteMode ? 'border-neutral-400' : 'border-white/60'
                }`}
              >
                <div className={`w-4/5 h-full rounded-[2px] ${isLiteMode ? 'bg-[#34c759]' : 'bg-white'}`} />
              </div>
            </div>
          </div>
        ))}

      {/* 2. Top Header Navigation (Android Material header vs iOS Telegram header) */}
      {isAndroid ? (
        <div
          className={`px-3 ${
            showStatusBar ? 'py-2' : 'pt-[max(0.85rem,env(safe-area-inset-top))] pb-2'
          } flex items-center justify-between border-b z-20 ${
            isLiteMode
              ? 'bg-white border-neutral-200/80 text-neutral-900'
              : 'bg-[#17212b] border-white/10 text-white'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenAppSwitcher}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer shrink-0"
              title="Open App Switcher"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onOpenAppSwitcher}
              className="flex items-center gap-2 text-left cursor-pointer min-w-0"
              title="Tap to switch apps"
            >
              <span className="font-bold text-[19px] tracking-tight truncate">
                {activeBottomTab === 'contacts'
                  ? 'Contacts'
                  : activeBottomTab === 'settings'
                    ? 'Settings'
                    : 'Telegram'}
              </span>
            </button>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onToggleLiteMode && (
              <button
                type="button"
                onClick={onToggleLiteMode}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
                title={isLiteMode ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              >
                {isLiteMode ? <Moon className="w-4.5 h-4.5" /> : <Sun className="w-4.5 h-4.5" />}
              </button>
            )}
            {onOpenHistoryGenerator && (
              <button
                type="button"
                onClick={onOpenHistoryGenerator}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#2481cc] hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
                title="AI Chat History Generator"
              >
                <Sparkles className="w-4.5 h-4.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (activeBottomTab !== 'chats') setActiveBottomTab('chats');
                else setIsEditMode((p) => !p);
              }}
              className="px-2.5 py-1 rounded-full text-xs font-bold text-[#2481cc] hover:bg-[#2481cc]/10 cursor-pointer"
            >
              {activeBottomTab === 'chats' ? (isEditMode ? 'Done' : 'Pin') : 'Chats'}
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`px-4 ${
            showStatusBar ? 'py-2' : 'pt-[max(1rem,env(safe-area-inset-top))] pb-2'
          } flex items-center justify-between z-20 ${
            isLiteMode ? 'bg-white' : 'bg-[#000000]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-[48px]">
            <button
              type="button"
              onClick={() => {
                if (activeBottomTab !== 'chats') {
                  setActiveBottomTab('chats');
                } else {
                  setIsEditMode((p) => !p);
                }
              }}
              className={`text-[17px] font-normal hover:opacity-80 active:scale-95 transition cursor-pointer ${
                isLiteMode ? 'text-[#007aff]' : 'text-[#2481cc]'
              }`}
            >
              {activeBottomTab === 'chats' ? (isEditMode ? 'Done' : 'Edit') : 'Back'}
            </button>
          </div>

          {/* Center: Overlapping circular avatars + title */}
          <div className="flex items-center gap-2 cursor-pointer" onClick={onOpenAppSwitcher} title="Tap to switch apps">
            <div className="flex items-center -space-x-1.5">
              <img
                src={currentUser?.avatar || authUser?.photoUrl || AVATARS.me}
                alt="story"
                className={`inline-block h-6 w-6 rounded-full aspect-square border object-cover shrink-0 ${
                  isLiteMode ? 'border-white' : 'border-black'
                }`}
              />
              <img
                src={AVATARS.tio}
                alt="story"
                className={`inline-block h-6 w-6 rounded-full aspect-square border object-cover shrink-0 ${
                  isLiteMode ? 'border-white' : 'border-black'
                }`}
              />
            </div>
            <span
              className={`font-bold text-[17px] tracking-tight flex items-center gap-1.5 ${
                isLiteMode ? 'text-[#000000]' : 'text-white'
              }`}
            >
              {activeBottomTab === 'contacts'
                ? 'Contacts'
                : activeBottomTab === 'settings'
                  ? 'Settings'
                  : 'Chats'}
            </span>
          </div>

          {/* Right: AI Chat & Compose New Chat buttons */}
          <div className="flex items-center justify-end gap-1.5 min-w-[48px]">
            {onOpenHistoryGenerator && (
              <button
                type="button"
                onClick={onOpenHistoryGenerator}
                className={`w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition cursor-pointer ${
                  isLiteMode ? 'text-[#007aff]' : 'text-[#2481cc]'
                }`}
                title="Generate Chat from Prompt or Image Reference"
              >
                <Sparkles className="w-4.5 h-4.5 stroke-[2]" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowNewChatModal(true)}
              className={`w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition cursor-pointer ${
                isLiteMode ? 'text-[#007aff]' : 'text-[#2481cc]'
              }`}
              title="Create New Telegram Chat"
            >
              <Edit className="w-5 h-5 stroke-[2]" />
            </button>
          </div>
        </div>
      )}

      {/* ================= BODY VIEW BY TAB ================= */}
      {activeBottomTab === 'contacts' ? (
        /* CONTACTS TAB WITH START NEW CONVERSATION */
        <div className={`flex-1 overflow-y-auto ${isLiteMode ? 'bg-white' : 'bg-[#000000]'}`}>
          <div className="p-4 space-y-3">
            <button
              type="button"
              onClick={() => setShowNewChatModal(true)}
              className="w-full py-2.5 px-4 bg-[#2481cc] hover:bg-[#1b6eb1] text-white rounded-2xl text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Start New Conversation / Group / Channel</span>
            </button>
            {onAutoGenerateChats && (
              <button
                type="button"
                onClick={onAutoGenerateChats}
                className="w-full py-2 px-4 bg-purple-500/15 hover:bg-purple-500/25 text-purple-600 dark:text-purple-300 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Auto-Generate Users &amp; Chats</span>
              </button>
            )}

            {(onStartGroupCall || onStartLiveStream || onJoinLiveStream || onJoinGroup) && (
              <div className="grid grid-cols-2 gap-2">
                {onStartGroupCall && (
                  <button
                    type="button"
                    onClick={onStartGroupCall}
                    className={`p-2.5 rounded-2xl border flex items-center justify-center gap-1.5 text-[11px] font-bold cursor-pointer transition ${
                      isLiteMode
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-emerald-950/35 border-emerald-800/50 text-emerald-400 hover:bg-emerald-950/60'
                    }`}
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Group Call</span>
                  </button>
                )}
                {onStartLiveStream && (
                  <button
                    type="button"
                    onClick={onStartLiveStream}
                    className={`p-2.5 rounded-2xl border flex items-center justify-center gap-1.5 text-[11px] font-bold cursor-pointer transition ${
                      isLiteMode
                        ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'
                        : 'bg-rose-950/35 border-rose-800/50 text-rose-400 hover:bg-rose-950/60'
                    }`}
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>Go Live</span>
                  </button>
                )}
                {onJoinLiveStream && (
                  <button
                    type="button"
                    onClick={onJoinLiveStream}
                    className={`p-2.5 rounded-2xl border flex items-center justify-center gap-1.5 text-[11px] font-bold cursor-pointer transition ${
                      isLiteMode
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                        : 'bg-indigo-950/35 border-indigo-800/50 text-indigo-300 hover:bg-indigo-950/60'
                    }`}
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>Join Live</span>
                  </button>
                )}
                {onJoinGroup && (
                  <button
                    type="button"
                    onClick={onJoinGroup}
                    className={`p-2.5 rounded-2xl border flex items-center justify-center gap-1.5 text-[11px] font-bold cursor-pointer transition ${
                      isLiteMode
                        ? 'bg-teal-50 border-teal-200 text-teal-700 hover:bg-teal-100'
                        : 'bg-teal-950/35 border-teal-800/50 text-teal-300 hover:bg-teal-950/60'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Join Group</span>
                  </button>
                )}
              </div>
            )}

            <div className="pt-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#8e8e93] px-1 mb-2">
                Your Telegram Contacts ({userContacts.length})
              </h4>
              <div className={`divide-y rounded-2xl border overflow-hidden ${isLiteMode ? 'divide-neutral-100 border-neutral-200 bg-neutral-50/50' : 'divide-[#1c1c1e] border-white/10 bg-[#111114]'}`}>
                {userContacts.map((contact) => (
                  <div
                    key={contact.id}
                    onClick={() => onSelectChat(contact.id)}
                    className={`px-3.5 py-2.5 flex items-center gap-3 cursor-pointer transition ${
                      isLiteMode ? 'hover:bg-neutral-100' : 'hover:bg-white/5'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full overflow-hidden shrink-0">
                      {contact.avatarUrl ? (
                        <img src={contact.avatarUrl} alt={contact.name} className="w-full h-full object-cover rounded-full block" />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center text-lg"
                          style={{ backgroundColor: contact.avatarBg || '#59c2c8' }}
                        >
                          {contact.avatarEmoji || '🙈'}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className={`text-sm font-semibold truncate ${isLiteMode ? 'text-neutral-900' : 'text-white'}`}>
                        {contact.name}
                      </h3>
                      <p className="text-xs text-[#8e8e93] truncate">
                        {contact.subtitle || 'online'}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#2481cc]">Message</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : activeBottomTab === 'settings' ? (
        /* SETTINGS TAB (With Lite Mode, Screen Fit & App Switcher) */
        <div className={`flex-1 overflow-y-auto p-4 space-y-4 ${isLiteMode ? 'bg-[#f2f2f7]' : 'bg-[#000000]'}`}>
          {/* Profile Banner */}
          {(() => {
            const displayProfileName =
              currentUser?.name || authUser?.displayName || DEFAULT_PROFILE_NAME;
            const displayAvatar =
              currentUser?.avatar || authUser?.photoUrl || getRandomAvatarUrl();
            const handleSlug =
              '@' +
              (displayProfileName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '') ||
                'alex.arrow');

            return (
              <div
                onClick={() => {
                  if (!editingIdentity) onOpenProfile?.();
                }}
                className={`p-4 rounded-2xl border space-y-3 ${
                  isLiteMode ? 'bg-white border-neutral-200' : 'bg-[#1c1c1e] border-white/10'
                } ${onOpenProfile && !editingIdentity ? 'cursor-pointer hover:opacity-90 transition' : ''}`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="relative shrink-0">
                    <img
                      src={displayAvatar}
                      alt={displayProfileName}
                      className="w-14 h-14 rounded-full aspect-square object-cover shrink-0"
                    />
                    {(onUpdatePersonalProfile || onUpdatePersonalAvatar) && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            personalAvatarFileRef.current?.click();
                          }}
                          className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#2481cc] text-white flex items-center justify-center border border-white dark:border-black shadow-xs cursor-pointer"
                          title="Upload profile photo across all apps"
                        >
                          <Upload className="w-3 h-3" />
                        </button>
                        <input
                          ref={personalAvatarFileRef}
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              const url = await compressImageFileToDataUrl(file, 360, 0.85);
                              if (onUpdatePersonalProfile) {
                                onUpdatePersonalProfile({ avatar: url, scope: profileScope, appType: appId });
                              } else {
                                onUpdatePersonalAvatar?.(url);
                              }
                            } catch {
                              showToast('Could not upload image', '⚠️');
                            }
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3
                      className={`font-bold text-base truncate flex items-center gap-1.5 ${
                        isLiteMode ? 'text-neutral-900' : 'text-white'
                      }`}
                    >
                      <span className="truncate">{displayProfileName}</span>
                      {authUser?.isPremium && <Crown className="w-4 h-4 text-amber-500 shrink-0" />}
                    </h3>
                    <p className="text-xs text-[#8e8e93] truncate">
                      {authUser?.email || `+1 (555) 019-2834 · ${handleSlug}`}
                    </p>
                    {onOpenProfile && (
                      <p className="text-[11px] font-semibold text-[#2481cc] mt-0.5">
                        Tap to manage profile, free credits &amp; VIP
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(onUpdatePersonalProfile || onUpdatePersonalAvatar) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const nextAvatar = getRandomAvatarUrl([displayAvatar]);
                          if (onUpdatePersonalProfile) {
                            onUpdatePersonalProfile({ avatar: nextAvatar, scope: profileScope, appType: appId });
                          } else {
                            onUpdatePersonalAvatar?.(nextAvatar);
                          }
                        }}
                        className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition ${
                          isLiteMode
                            ? 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                            : 'bg-white/10 text-white hover:bg-white/20'
                        }`}
                        title="Use random profile image"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {onUpdatePersonalProfile && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDraftProfileName(displayProfileName);
                          setEditingIdentity((prev) => !prev);
                        }}
                        className="w-8 h-8 rounded-full bg-[#2481cc]/15 text-[#2481cc] flex items-center justify-center hover:bg-[#2481cc]/25 cursor-pointer transition"
                        title="Edit profile name"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {onOpenProfile && <ChevronRight className="w-4 h-4 text-[#8e8e93] shrink-0" />}
                  </div>
                </div>

                {onUpdatePersonalProfile && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`pt-2 border-t flex items-center justify-between gap-2 text-[11px] ${
                      isLiteMode ? 'border-neutral-100' : 'border-white/10'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-1 rounded-lg p-0.5 ${
                        isLiteMode ? 'bg-neutral-100' : 'bg-white/10'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setProfileScope('app')}
                        className={`px-2 py-0.5 rounded-md font-bold transition cursor-pointer ${
                          profileScope === 'app'
                            ? isLiteMode
                              ? 'bg-white text-[#2481cc] shadow-2xs'
                              : 'bg-[#2c2c2e] text-[#64b5f6] shadow-2xs'
                            : 'text-[#8e8e93]'
                        }`}
                      >
                        {isAndroid ? 'TG Android' : 'Telegram'} Only
                      </button>
                      <button
                        type="button"
                        onClick={() => setProfileScope('all')}
                        className={`px-2 py-0.5 rounded-md font-bold transition cursor-pointer ${
                          profileScope === 'all'
                            ? isLiteMode
                              ? 'bg-white text-[#2481cc] shadow-2xs'
                              : 'bg-[#2c2c2e] text-[#64b5f6] shadow-2xs'
                            : 'text-[#8e8e93]'
                        }`}
                      >
                        All Apps
                      </button>
                    </div>
                    {hasCustomAppProfile ? (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePersonalProfile({ appType: appId, scope: 'app', resetToGlobal: true })
                        }
                        className="text-[11px] font-bold text-amber-500 hover:underline cursor-pointer"
                      >
                        Reset to Global
                      </button>
                    ) : (
                      <span className="text-[10px] text-[#8e8e93]">
                        {profileScope === 'app' ? 'This app only' : 'All 8 apps'}
                      </span>
                    )}
                  </div>
                )}

                {editingIdentity && onUpdatePersonalProfile && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const trimmed = draftProfileName.trim() || DEFAULT_PROFILE_NAME;
                      onUpdatePersonalProfile({ name: trimmed, scope: profileScope, appType: appId });
                      setEditingIdentity(false);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className={`pt-2.5 border-t flex items-center gap-2 ${
                      isLiteMode ? 'border-neutral-100' : 'border-white/10'
                    }`}
                  >
                    <input
                      type="text"
                      value={draftProfileName}
                      onChange={(e) => setDraftProfileName(e.target.value)}
                      placeholder={DEFAULT_PROFILE_NAME}
                      className={`flex-1 px-3 py-1.5 rounded-xl border text-xs font-semibold outline-none focus:border-[#2481cc] ${
                        isLiteMode
                          ? 'bg-neutral-50 border-neutral-200 text-neutral-900'
                          : 'bg-[#2c2c2e] border-white/10 text-white'
                      }`}
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-xl bg-[#2481cc] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingIdentity(false)}
                      className={`p-1.5 rounded-xl cursor-pointer ${
                        isLiteMode ? 'bg-neutral-100 text-neutral-600' : 'bg-white/10 text-neutral-300'
                      }`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </form>
                )}
              </div>
            );
          })()}

          {/* Credits Wallet, Admin & Sign Out */}
          {authUser && (
            <div
              className={`rounded-2xl border divide-y overflow-hidden ${
                isLiteMode ? 'bg-white border-neutral-200 divide-neutral-100' : 'bg-[#1c1c1e] border-white/10 divide-white/5'
              }`}
            >
              {onOpenProfile && (
                <div
                  onClick={onOpenProfile}
                  className="px-4 py-3.5 flex items-center justify-between cursor-pointer hover:opacity-85 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-[#2481cc]/15 text-[#2481cc] flex items-center justify-center">
                      <UserIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className={`text-sm font-semibold ${isLiteMode ? 'text-neutral-900' : 'text-white'}`}>
                        My Profile, Daily Credits & VIP
                      </div>
                      <div className="text-[11px] text-[#8e8e93]">
                        {authUser.isPremium ? 'VIP Active · Edit name/photo & claim free coins' : 'Claim daily coins, start free trial or upgrade'}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#8e8e93]" />
                </div>
              )}
              {onOpenWallet && (
                <div
                  onClick={onOpenWallet}
                  className="px-4 py-3.5 flex items-center justify-between cursor-pointer hover:opacity-85 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                      <Coins className="w-4 h-4" />
                    </div>
                    <div>
                      <div className={`text-sm font-semibold ${isLiteMode ? 'text-neutral-900' : 'text-white'}`}>
                        Chat Credits & Deposit
                      </div>
                      <div className="text-[11px] text-[#8e8e93]">
                        {authUser.role === 'admin'
                          ? 'Unlimited Admin Balance'
                          : `${authUser.credits} credits available${authUser.isPremium ? ' · Premium' : ''}`}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#8e8e93]" />
                </div>
              )}

              {authUser.role === 'admin' && onOpenAdmin && (
                <div
                  onClick={onOpenAdmin}
                  className="px-4 py-3.5 flex items-center justify-between cursor-pointer hover:opacity-85 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-[#007aff]/15 text-[#007aff] flex items-center justify-center">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#007aff]">
                        Admin Control Center
                      </div>
                      <div className="text-[11px] text-[#8e8e93]">
                        Pricing, deposit methods, premium chat & all chats
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#007aff]" />
                </div>
              )}

              {onLogout && (
                <div
                  onClick={onLogout}
                  className="px-4 py-3.5 flex items-center justify-between cursor-pointer hover:opacity-85 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-red-500/15 text-red-500 flex items-center justify-center">
                      <LogOut className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-semibold text-red-500">Sign Out</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-red-400" />
                </div>
              )}
            </div>
          )}

          {/* Install App to Home Screen */}
          <PWAInstallButton variant="card" />

          {/* Appearance & Lite Mode Section */}
          <div
            className={`rounded-2xl border divide-y overflow-hidden ${
              isLiteMode ? 'bg-white border-neutral-200 divide-neutral-100' : 'bg-[#1c1c1e] border-white/10 divide-white/5'
            }`}
          >
            {onSetThemePreference && (
              <div className="px-4 py-3.5 space-y-2.5">
                <div
                  onClick={() =>
                    onSetThemePreference(themePreference === 'auto' ? (isLiteMode ? 'light' : 'dark') : 'auto')
                  }
                  className="flex items-center justify-between cursor-pointer hover:opacity-85 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center">
                      <Laptop className="w-4 h-4" />
                    </div>
                    <div>
                      <div className={`text-sm font-semibold ${isLiteMode ? 'text-neutral-900' : 'text-white'}`}>
                        Auto Theme (Match Device)
                      </div>
                      <div className="text-[11px] text-[#8e8e93]">
                        {themePreference === 'auto'
                          ? `Synced with device (${isLiteMode ? 'Light' : 'Dark'})`
                          : `Manual ${themePreference || 'custom'} mode active`}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                      themePreference === 'auto' ? 'bg-[#34c759] justify-end' : 'bg-neutral-600 justify-start'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 pl-11">
                  {(['auto', 'light', 'dark'] as const).map((pref) => (
                    <button
                      key={pref}
                      type="button"
                      onClick={() => onSetThemePreference(pref)}
                      className={`py-1 px-2 rounded-lg text-[11px] font-bold capitalize border transition cursor-pointer ${
                        themePreference === pref
                          ? 'bg-[#007aff] text-white border-[#007aff]'
                          : isLiteMode
                            ? 'bg-neutral-100 text-neutral-700 border-neutral-200'
                            : 'bg-white/5 text-[#8e8e93] border-white/10'
                      }`}
                    >
                      {pref}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {onToggleLiteMode && (
              <div
                onClick={onToggleLiteMode}
                className="px-4 py-3.5 flex items-center justify-between cursor-pointer hover:opacity-85 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <div className={`text-sm font-semibold ${isLiteMode ? 'text-neutral-900' : 'text-white'}`}>
                      Telegram Lite Mode
                    </div>
                    <div className="text-[11px] text-[#8e8e93]">
                      Light theme & reduced visual effects
                    </div>
                  </div>
                </div>
                <div
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                    isLiteMode ? 'bg-[#34c759] justify-end' : 'bg-neutral-600 justify-start'
                  }`}
                >
                  <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </div>
              </div>
            )}

            {onTogglePhoneScreenFit && (
              <div
                onClick={onTogglePhoneScreenFit}
                className="px-4 py-3.5 flex items-center justify-between cursor-pointer hover:opacity-85 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[#2481cc]/15 text-[#2481cc] flex items-center justify-center">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className={`text-sm font-semibold ${isLiteMode ? 'text-neutral-900' : 'text-white'}`}>
                      Fit Phone Screen
                    </div>
                    <div className="text-[11px] text-[#8e8e93]">
                      Full edge-to-edge display
                    </div>
                  </div>
                </div>
                <div
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                    isPhoneScreenFit ? 'bg-[#34c759] justify-end' : 'bg-neutral-600 justify-start'
                  }`}
                >
                  <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </div>
              </div>
            )}

            {onToggleNavigationBar && (
              <div className="px-4 py-3.5 hover:opacity-95 transition">
                <div
                  onClick={onToggleNavigationBar}
                  className="flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
                      <Navigation className="w-4 h-4" />
                    </div>
                    <div>
                      <div className={`text-sm font-semibold ${isLiteMode ? 'text-neutral-900' : 'text-white'}`}>
                        Navigation Buttons
                      </div>
                      <div className="text-[11px] text-[#8e8e93]">
                        {showNavigationBar ? 'On (Back, Home & Recents bar)' : 'Off (Default)'}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                      showNavigationBar ? 'bg-[#34c759] justify-end' : 'bg-neutral-600 justify-start'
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
                    isDarkMode={!isLiteMode}
                    accentHex="#229ed9"
                  />
                )}
              </div>
            )}

            {onAutoGenerateChats && (
              <div
                onClick={onAutoGenerateChats}
                className="px-4 py-3.5 flex items-center justify-between cursor-pointer hover:opacity-85 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <div className={`text-sm font-semibold ${isLiteMode ? 'text-neutral-900' : 'text-white'}`}>
                      Auto-Generate Users &amp; Chats
                    </div>
                    <div className="text-[11px] text-[#8e8e93]">
                      Instantly add random contacts &amp; Telegram threads
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8e8e93]" />
              </div>
            )}

            {onOpenSmartCreator && (
              <div
                onClick={onOpenSmartCreator}
                className="px-4 py-3.5 flex items-center justify-between cursor-pointer hover:opacity-85 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[#0084fe]/15 text-[#0084fe] flex items-center justify-center">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className={`text-sm font-semibold ${isLiteMode ? 'text-neutral-900' : 'text-white'}`}>
                      Smart Conversation Creator
                    </div>
                    <div className="text-[11px] text-[#8e8e93]">
                      Import multi-day chat &amp; replace uploaded photos
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8e8e93]" />
              </div>
            )}

            <div
              onClick={onOpenAppSwitcher}
              className="px-4 py-3.5 flex items-center justify-between cursor-pointer hover:opacity-85 transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-purple-500/15 text-purple-500 flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <div className={`text-sm font-semibold ${isLiteMode ? 'text-neutral-900' : 'text-white'}`}>
                    Switch App (8 Apps)
                  </div>
                  <div className="text-[11px] text-[#8e8e93]">
                    View &amp; switch all iPhone &amp; Android apps
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#8e8e93]" />
            </div>

            {onOpenHelp && (
              <div
                onClick={onOpenHelp}
                className="px-4 py-3.5 flex items-center justify-between cursor-pointer hover:opacity-85 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[#007aff]/15 text-[#007aff] flex items-center justify-center">
                    <HelpCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <div className={`text-sm font-semibold ${isLiteMode ? 'text-neutral-900' : 'text-white'}`}>
                      Help &amp; How to Use
                    </div>
                    <div className="text-[11px] text-[#8e8e93]">
                      Step-by-step topics &amp; visual guides
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8e8e93]" />
              </div>
            )}
          </div>
        </div>
      ) : (
        /* CHATS TAB */
        <>
          {/* 3. Search Bar */}
          <div className="px-4 pt-1 pb-2">
            <div
              className={`flex items-center justify-center gap-2 px-3 py-1.5 rounded-xl border focus-within:border-[#007aff]/40 transition ${
                isLiteMode
                  ? 'bg-[#e9e9eb] text-[#8e8e93] border-transparent'
                  : 'bg-[#1c1c1e] text-[#8e8e93] border-white/5'
              }`}
            >
              <Search className="w-4 h-4 text-[#8e8e93] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search"
                className={`bg-transparent text-[15px] placeholder-[#8e8e93] focus:outline-hidden w-full ${
                  isLiteMode ? 'text-[#000000]' : 'text-white'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[#8e8e93] hover:text-[#007aff]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* 4. Filter Tabs Bar */}
          <div
            className={`flex items-center gap-5 px-4 overflow-x-auto no-scrollbar border-b select-none text-[15px] ${
              isLiteMode ? 'border-[#c6c6c8]/50' : 'border-[#1c1c1e]'
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className={`pb-2 font-medium shrink-0 flex items-center gap-1 relative transition cursor-pointer ${
                activeFilter === 'all'
                  ? isLiteMode ? 'text-[#007aff] font-semibold' : 'text-[#2481cc] font-semibold'
                  : 'text-[#8e8e93] hover:text-[#007aff]'
              }`}
            >
              <span>All</span>
              {activeFilter === 'all' && (
                <span className={`absolute bottom-0 inset-x-0 h-[2.5px] rounded-full ${isLiteMode ? 'bg-[#007aff]' : 'bg-[#2481cc]'}`} />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('private')}
              className={`pb-2 font-medium shrink-0 flex items-center gap-1.5 relative transition cursor-pointer ${
                activeFilter === 'private'
                  ? isLiteMode ? 'text-[#007aff] font-semibold' : 'text-[#2481cc] font-semibold'
                  : 'text-[#8e8e93] hover:text-[#007aff]'
              }`}
            >
              <span>Private</span>
              <span
                className={`text-[11px] font-bold px-1.5 py-[1px] rounded-full ${
                  isLiteMode ? 'bg-[#e5e5ea] text-[#8e8e93]' : 'bg-[#2c2c2e] text-[#8e8e93]'
                }`}
              >
                {privateCount}
              </span>
              {activeFilter === 'private' && (
                <span className={`absolute bottom-0 inset-x-0 h-[2.5px] rounded-full ${isLiteMode ? 'bg-[#007aff]' : 'bg-[#2481cc]'}`} />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('groups')}
              className={`pb-2 font-medium shrink-0 flex items-center gap-1.5 relative transition cursor-pointer ${
                activeFilter === 'groups'
                  ? isLiteMode ? 'text-[#007aff] font-semibold' : 'text-[#2481cc] font-semibold'
                  : 'text-[#8e8e93] hover:text-[#007aff]'
              }`}
            >
              <span>Groups</span>
              <span
                className={`text-[11px] font-bold px-1.5 py-[1px] rounded-full ${
                  isLiteMode ? 'bg-[#e5e5ea] text-[#8e8e93]' : 'bg-[#2c2c2e] text-[#8e8e93]'
                }`}
              >
                {groupsCount}
              </span>
              {activeFilter === 'groups' && (
                <span className={`absolute bottom-0 inset-x-0 h-[2.5px] rounded-full ${isLiteMode ? 'bg-[#007aff]' : 'bg-[#2481cc]'}`} />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('channels')}
              className={`pb-2 font-medium shrink-0 flex items-center gap-1.5 relative transition cursor-pointer ${
                activeFilter === 'channels'
                  ? isLiteMode ? 'text-[#007aff] font-semibold' : 'text-[#2481cc] font-semibold'
                  : 'text-[#8e8e93] hover:text-[#007aff]'
              }`}
            >
              <span>Channels</span>
              <span className={`${isLiteMode ? 'bg-[#007aff]' : 'bg-[#2481cc]'} text-white text-[11px] font-bold px-1.5 py-[1px] rounded-full`}>{channelsCount}</span>
              {activeFilter === 'channels' && (
                <span className={`absolute bottom-0 inset-x-0 h-[2.5px] rounded-full ${isLiteMode ? 'bg-[#007aff]' : 'bg-[#2481cc]'}`} />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('unread')}
              className={`pb-2 font-medium shrink-0 flex items-center gap-1 relative transition cursor-pointer ${
                activeFilter === 'unread'
                  ? isLiteMode ? 'text-[#007aff] font-semibold' : 'text-[#2481cc] font-semibold'
                  : 'text-[#8e8e93] hover:text-[#007aff]'
              }`}
            >
              <span>Unread</span>
              {activeFilter === 'unread' && (
                <span className={`absolute bottom-0 inset-x-0 h-[2.5px] rounded-full ${isLiteMode ? 'bg-[#007aff]' : 'bg-[#2481cc]'}`} />
              )}
            </button>
          </div>

          {/* 5. Telegram Stories Bar */}
          <div
            className={`px-4 py-2.5 flex items-center gap-3 overflow-x-auto no-scrollbar border-b ${
              isLiteMode ? 'border-[#e5e5ea] bg-white' : 'border-[#1c1c1e] bg-[#000000]'
            }`}
          >
            {/* My Story */}
            <div
              onClick={() => (onCreateStory ? onCreateStory() : showToast('Tap + to add story', '✨'))}
              className="flex flex-col items-center shrink-0 cursor-pointer group w-13"
            >
              <div className="relative w-12 h-12 rounded-full">
                <img
                  src={currentUser?.avatar || authUser?.photoUrl || AVATARS.me}
                  alt="My Story"
                  className="w-12 h-12 rounded-full object-cover border border-white/20"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-[#2481cc] text-white flex items-center justify-center text-[11px] font-bold border border-black">
                  +
                </span>
              </div>
              <span className="text-[10px] text-[#8e8e93] mt-1 truncate w-full text-center">My Story</span>
            </div>

            {/* Auto Friends Stories */}
            {onAutoGenerateStories && (
              <div
                onClick={onAutoGenerateStories}
                className="flex flex-col items-center shrink-0 cursor-pointer group w-13"
                title="Auto-generate friends' stories"
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#2481cc] to-[#34c759] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition">
                  <Sparkles className="w-5 h-5" />
                </div>
                <span className="text-[10px] text-[#2481cc] font-semibold mt-1 truncate w-full text-center">
                  Auto
                </span>
              </div>
            )}

            {/* Friend & Own Stories */}
            {stories.map((story, idx) => (
              <div
                key={story.id}
                onClick={() => onSelectStory?.(idx)}
                className="flex flex-col items-center shrink-0 cursor-pointer group relative w-13"
              >
                <div className="relative">
                  <div className="w-12 h-12 rounded-full p-[2px] bg-gradient-to-tr from-[#2aabee] to-[#34c759]">
                    <img
                      src={story.user.avatar}
                      alt={story.user.name}
                      className={`w-full h-full rounded-full object-cover border ${
                        isLiteMode ? 'border-white' : 'border-black'
                      }`}
                    />
                  </div>
                  <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 px-1 rounded-full bg-black/75 text-white text-[8px] font-bold flex items-center gap-0.5">
                    <Eye className="w-2 h-2" />
                    <span>{story.viewsCount ?? (story.isMine ? 1 : 18)}</span>
                  </span>
                  {onDeleteStory && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteStory(story.id);
                      }}
                      className={`absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-red-600 text-white flex items-center justify-center shadow cursor-pointer transition ${
                        isEditMode ? 'opacity-100' : 'opacity-80 sm:opacity-0 sm:group-hover:opacity-100'
                      }`}
                      title="Delete story"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
                <span className={`text-[10px] mt-1 truncate w-full text-center ${isLiteMode ? 'text-neutral-700' : 'text-neutral-300'}`}>
                  {story.isMine ? 'You' : story.user.name}
                </span>
              </div>
            ))}
          </div>

          {/* Birthday Banner */}
          {showBirthdayBanner && (
            <div
              className={`px-4 py-2 border-b flex items-center justify-between ${
                isLiteMode ? 'bg-neutral-50 border-[#e5e5ea]' : 'bg-[#121214] border-white/5'
              }`}
            >
              <div className="flex-1 pr-2">
                <h4
                  className={`text-[14px] font-semibold flex items-center gap-1 ${
                    isLiteMode ? 'text-[#000000]' : 'text-white'
                  }`}
                >
                  Add your birthday! 🎂
                </h4>
                <p className="text-[12px] text-[#8e8e93]">Let your contacts know when to celebrate.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowBirthdayBanner(false)}
                className="text-[#8e8e93] hover:text-[#007aff] p-1 rounded-full transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 6. Chat List */}
          <div className={`flex-1 overflow-y-auto divide-y ${isLiteMode ? 'divide-[#e5e5ea] bg-white' : 'divide-[#1c1c1e]'}`}>
            {filteredChats.length === 0 && (
              <div className="px-6 py-12 text-center space-y-3">
                <p className={`text-sm font-semibold ${isLiteMode ? 'text-neutral-800' : 'text-white'}`}>
                  {chats.length === 0 ? 'No Telegram chats yet' : 'No Telegram chats match this filter.'}
                </p>
                <p className="text-xs text-[#8e8e93]">
                  Customize your profile and start a new chat or launch Smart Creator.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {onOpenProfile && (
                    <button
                      type="button"
                      onClick={onOpenProfile}
                      className="px-3.5 py-2 rounded-full border border-[#8e8e93]/30 text-xs font-semibold hover:opacity-85 cursor-pointer"
                    >
                      Edit Profile
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowNewChatModal(true)}
                    className="px-4 py-2 rounded-full bg-[#2481cc] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Chat</span>
                  </button>
                  {onOpenSmartCreator && (
                    <button
                      type="button"
                      onClick={onOpenSmartCreator}
                      className="px-3.5 py-2 rounded-full bg-neutral-800 text-white text-xs font-bold inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Smart Creator</span>
                    </button>
                  )}
                </div>
              </div>
            )}
            {filteredChats.map((chat) => {
              const lastMsgObj = chat.messages[chat.messages.length - 1];
              const isLastFromMe = lastMsgObj?.sender === 'me';

              return (
                <div
                  key={chat.id}
                  onClick={() => onSelectChat(chat.id)}
                  className={`px-4 py-2.5 flex items-center gap-3 cursor-pointer transition ${
                    isLiteMode ? 'hover:bg-neutral-50 active:bg-neutral-100' : 'hover:bg-[#1c1c1e]/60 active:bg-[#1c1c1e]'
                  }`}
                >
                  <div className="relative w-13 h-13 rounded-full overflow-hidden shrink-0">
                    {chat.avatarType === 'archive' ? (
                      <div className="w-full h-full rounded-full bg-[#2aabee] flex items-center justify-center shadow-sm">
                        <Archive className="w-7 h-7 text-white stroke-[2.2]" />
                      </div>
                    ) : chat.avatarType === 'telegram' ? (
                      <div className="w-full h-full rounded-full bg-[#229ed9] flex items-center justify-center shadow-sm">
                        <Send className="w-7 h-7 text-white fill-white -translate-x-0.5 translate-y-0.5" />
                      </div>
                    ) : chat.avatarType === 'saved' ? (
                      <div className="w-full h-full rounded-full bg-[#2aabee] flex items-center justify-center shadow-sm">
                        <Bookmark className="w-7 h-7 text-white fill-white" />
                      </div>
                    ) : chat.avatarUrl ? (
                      <img
                        src={chat.avatarUrl}
                        alt={chat.name}
                        className="w-full h-full rounded-full object-cover shadow-sm block"
                      />
                    ) : (
                      <div
                        className="w-full h-full rounded-full flex items-center justify-center shadow-sm text-2xl"
                        style={{ backgroundColor: chat.avatarBg || '#59c2c8' }}
                      >
                        {chat.avatarEmoji || '🙈'}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h3 className={`font-semibold text-[16px] truncate ${isLiteMode ? 'text-[#000000]' : 'text-white'}`}>
                          {chat.name}
                        </h3>
                        {chat.isPinned && (
                          <span title="Pinned chat" className="shrink-0">
                            <Pin className="w-3.5 h-3.5 text-[#2481cc]" />
                          </span>
                        )}
                        {chat.isGroup && (
                          <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#2481cc]/15 text-[#2481cc] shrink-0">
                            GROUP
                          </span>
                        )}
                        {chat.isChannel && (
                          <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-500 shrink-0">
                            CHANNEL
                          </span>
                        )}
                        {chat.isVerified && (
                          <span className="w-4 h-4 rounded-full bg-[#2aabee] text-white flex items-center justify-center shrink-0">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                        {chat.isMuted && <VolumeX className="w-3.5 h-3.5 text-[#c7c7cc] shrink-0" />}
                      </div>

                      {chat.date && (
                        <div className="flex items-center gap-1 shrink-0">
                          {isLastFromMe && (
                            <Check className="w-3.5 h-3.5 text-[#34c759] stroke-[2.5]" />
                          )}
                          <span className="text-[13px] text-[#8e8e93] font-normal">{chat.date}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[14px] text-[#8e8e93] truncate pr-2 line-clamp-1">{chat.lastMessage}</p>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {chat.unreadCount && chat.unreadCount > 0 ? (
                          <span
                            className={`shrink-0 min-w-5 h-5 px-1.5 rounded-full flex items-center justify-center text-[12px] font-bold ${
                              chat.badgeStyle === 'gray' || chat.isMuted
                                ? isLiteMode
                                  ? 'bg-[#c7c7cc] text-white'
                                  : 'bg-[#2c2c2e] text-[#8e8e93]'
                                : isLiteMode
                                  ? 'bg-[#007aff] text-white'
                                  : 'bg-[#2481cc] text-white'
                            }`}
                          >
                            {chat.unreadCount}
                          </span>
                        ) : null}
                        {isEditMode && onTogglePinChat && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onTogglePinChat(chat.id);
                            }}
                            className={`w-7 h-7 rounded-full flex items-center justify-center transition cursor-pointer ${
                              chat.isPinned
                                ? 'bg-[#2481cc]/20 text-[#2481cc]'
                                : 'hover:bg-[#2481cc]/15 text-[#8e8e93] hover:text-[#2481cc]'
                            }`}
                            title={chat.isPinned ? `Unpin ${chat.name}` : `Pin ${chat.name}`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Telegram Android Floating Compose FAB */}
      {isAndroid && activeBottomTab === 'chats' && (
        <button
          type="button"
          onClick={() => setShowNewChatModal(true)}
          className="absolute right-4 bottom-20 z-20 w-13 h-13 rounded-full bg-[#2481cc] hover:bg-[#1b6eb1] text-white shadow-xl flex items-center justify-center transition active:scale-95 cursor-pointer"
          title="New Telegram Chat"
        >
          <Edit className="w-5.5 h-5.5" />
        </button>
      )}

      {/* 7. Bottom Navigation Tab Bar (Contacts, Chats, Settings) */}
      <div
        className={`shrink-0 border-t px-6 pt-2 pb-[max(0.85rem,env(safe-area-inset-bottom))] flex items-center justify-around backdrop-blur-md z-20 ${
          isLiteMode ? 'border-[#c6c6c8]/60 bg-[#f8f8f8]/95' : 'border-[#1c1c1e] bg-[#000000]'
        }`}
      >
        <button
          type="button"
          onClick={() => setActiveBottomTab('contacts')}
          className={`flex flex-col items-center gap-1 cursor-pointer transition ${
            activeBottomTab === 'contacts'
              ? isLiteMode ? 'text-[#007aff]' : 'text-[#2481cc]'
              : 'text-[#8e8e93]'
          }`}
        >
          <div className="w-6 h-6 rounded-full border-2 border-current flex items-center justify-center">
            <UserIcon className="w-3.5 h-3.5" />
          </div>
          <span className="text-[10px] font-medium">Contacts</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveBottomTab('chats')}
          className={`flex flex-col items-center gap-1 cursor-pointer transition ${
            activeBottomTab === 'chats'
              ? isLiteMode ? 'text-[#007aff]' : 'text-[#2481cc]'
              : 'text-[#8e8e93]'
          }`}
        >
          <div className="relative">
            <MessageCircle
              className={`w-6 h-6 ${
                activeBottomTab === 'chats'
                  ? isLiteMode
                    ? 'fill-[#007aff] text-[#007aff]'
                    : 'fill-[#2481cc] text-[#2481cc]'
                  : 'text-[#8e8e93]'
              }`}
            />
          </div>
          <span className="text-[10px] font-medium">Chats</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveBottomTab('settings')}
          className={`flex flex-col items-center gap-1 cursor-pointer transition relative ${
            activeBottomTab === 'settings'
              ? isLiteMode ? 'text-[#007aff]' : 'text-[#2481cc]'
              : 'text-[#8e8e93]'
          }`}
        >
          <div className="relative">
            <img
              src={currentUser?.avatar || authUser?.photoUrl || AVATARS.me}
              alt="Settings avatar"
              className="w-6 h-6 rounded-full aspect-square object-cover"
            />
            <span className="absolute -top-1 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center">
              1
            </span>
          </div>
          <span className="text-[10px] font-medium">Settings</span>
        </button>
      </div>

      {/* ================= MODAL: CREATE NEW TELEGRAM CHAT / GROUP ================= */}
      {showNewChatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs select-none">
          <div
            className={`w-full max-w-sm rounded-3xl shadow-2xl border p-5 space-y-4 max-h-[88vh] overflow-y-auto no-scrollbar animate-in fade-in zoom-in-95 ${
              isLiteMode ? 'bg-white text-neutral-900 border-neutral-200' : 'bg-[#1c1c1e] text-white border-white/10'
            }`}
          >
            <div className={`flex items-center justify-between border-b pb-3 ${isLiteMode ? 'border-neutral-200' : 'border-white/10'}`}>
              <h3 className="font-bold text-base flex items-center gap-2">
                {newChatMode === 'group' ? (
                  <Users className="w-4 h-4 text-[#2481cc]" />
                ) : newChatMode === 'channel' ? (
                  <Radio className="w-4 h-4 text-purple-500" />
                ) : (
                  <Edit className="w-4 h-4 text-[#2481cc]" />
                )}
                <span>
                  {newChatMode === 'group'
                    ? 'New Active Telegram Group'
                    : newChatMode === 'channel'
                      ? 'New Telegram Channel'
                      : 'New Telegram Chat'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setShowNewChatModal(false)}
                className="text-[#8e8e93] hover:text-[#2481cc]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className={`grid grid-cols-3 gap-1 p-1 rounded-2xl ${isLiteMode ? 'bg-neutral-100' : 'bg-[#2c2c2e]'}`}>
              <button
                type="button"
                onClick={() => setNewChatMode('direct')}
                className={`py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                  newChatMode === 'direct'
                    ? isLiteMode ? 'bg-white text-neutral-900 shadow-2xs' : 'bg-[#1c1c1e] text-white shadow-2xs'
                    : 'text-[#8e8e93]'
                }`}
              >
                Direct
              </button>
              <button
                type="button"
                onClick={() => setNewChatMode('group')}
                className={`py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                  newChatMode === 'group' ? 'bg-[#2481cc] text-white shadow-2xs' : 'text-[#8e8e93]'
                }`}
              >
                <Users className="w-3 h-3" />
                <span>Group</span>
              </button>
              <button
                type="button"
                onClick={() => setNewChatMode('channel')}
                className={`py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                  newChatMode === 'channel' ? 'bg-purple-600 text-white shadow-2xs' : 'text-[#8e8e93]'
                }`}
              >
                <Radio className="w-3 h-3" />
                <span>Channel</span>
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newChatName.trim()) return;
                if (onCreateChat) {
                  onCreateChat(
                    newChatName.trim(),
                    newChatAvatarUrl || newChatEmoji,
                    newChatMode === 'group'
                      ? `${newGroupMembers.length} members · ${newGroupTopic.trim() || SAMPLE_GROUP_TOPICS[0]}`
                      : newChatMode === 'channel'
                        ? `${(Math.floor(Math.random() * 800) + 120)} subscribers`
                        : newChatSubtitle.trim() || 'online',
                    Boolean(newChatAvatarUrl),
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
                            channelDescription: newChannelDesc.trim() || 'Official Telegram broadcast channel'
                          }
                        : undefined
                  );
                }
                const createdName = newChatName.trim();
                const createdMode = newChatMode;
                setShowNewChatModal(false);
                setNewChatName('');
                setNewChatAvatarUrl('');
                setNewChannelDesc('');
                setNewChannelMembers([]);
                setNewChatMode('direct');
                showToast(
                  createdMode === 'group'
                    ? `Group "${createdName}" created (paused until enabled)!`
                    : createdMode === 'channel'
                      ? `Channel "${createdName}" created!`
                      : `New chat with ${createdName} created!`,
                  createdMode === 'channel' ? '📢' : '✈️'
                );
              }}
              className="space-y-3.5"
            >
              <div>
                <label className="block text-xs font-semibold text-[#8e8e93] mb-1.5">
                  {newChatMode === 'group'
                    ? 'Group Image (Emoji or Device Photo)'
                    : newChatMode === 'channel'
                      ? 'Channel Icon (Emoji or Device Photo)'
                      : 'Profile Avatar (Emoji or Device Photo)'}
                </label>
                <div className="flex items-center gap-3">
                  <div className="relative w-13 h-13 rounded-full overflow-hidden shrink-0">
                    {newChatAvatarUrl ? (
                      <img
                        src={newChatAvatarUrl}
                        alt="Avatar preview"
                        className="w-full h-full rounded-full aspect-square object-cover border border-[#2481cc] block"
                      />
                    ) : (
                      <div className="w-full h-full rounded-full bg-[#59c2c8] flex items-center justify-center text-2xl shadow-md">
                        {newChatEmoji}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => newChatAvatarFileRef.current?.click()}
                      className={`w-full py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                        isLiteMode
                          ? 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border-neutral-200'
                          : 'bg-[#2c2c2e] hover:bg-[#38383a] text-white border-white/10'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5 text-[#2481cc]" />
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
                            showToast('Device photo loaded', '🖼️');
                          } catch {
                            showToast('Could not load photo', '⚠️');
                          }
                        }
                      }}
                      className="hidden"
                    />

                    <div className="flex gap-1.5 pt-0.5">
                      {['✨', '🙈', '🦊', '👑', '🔥', '🌸', '💎'].map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => {
                            setNewChatEmoji(em);
                            setNewChatAvatarUrl('');
                          }}
                          className={`text-base p-0.5 rounded transition hover:scale-120 ${
                            !newChatAvatarUrl && newChatEmoji === em ? 'scale-120' : ''
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                  {newChatMode === 'group'
                    ? 'Group Name *'
                    : newChatMode === 'channel'
                      ? 'Channel Name *'
                      : 'Contact Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={newChatName}
                  onChange={(e) => setNewChatName(e.target.value)}
                  placeholder={
                    newChatMode === 'group'
                      ? 'e.g. Founders Circle'
                      : newChatMode === 'channel'
                        ? 'e.g. Market Signals Channel'
                        : 'e.g. Alex Rivers'
                  }
                  className={`w-full border rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:border-[#2481cc] ${
                    isLiteMode
                      ? 'bg-neutral-100 border-neutral-200 text-neutral-900'
                      : 'bg-[#2c2c2e] border-white/10 text-white'
                  }`}
                  autoFocus
                />
              </div>

              {newChatMode === 'direct' ? (
                <div>
                  <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                    Status / Subtitle
                  </label>
                  <input
                    type="text"
                    value={newChatSubtitle}
                    onChange={(e) => setNewChatSubtitle(e.target.value)}
                    placeholder="e.g. online or last seen 5m ago"
                    className={`w-full border rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:border-[#2481cc] ${
                      isLiteMode
                        ? 'bg-neutral-100 border-neutral-200 text-neutral-900'
                        : 'bg-[#2c2c2e] border-white/10 text-white'
                    }`}
                  />
                </div>
              ) : newChatMode === 'channel' ? (
                <div className={`space-y-2.5 pt-2 border-t ${isLiteMode ? 'border-neutral-200' : 'border-white/10'}`}>
                  <div>
                    <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                      Channel Description
                    </label>
                    <textarea
                      rows={2}
                      value={newChannelDesc}
                      onChange={(e) => setNewChannelDesc(e.target.value)}
                      placeholder="Broadcast announcements, news, and live streams..."
                      className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:border-purple-500 ${
                        isLiteMode
                          ? 'bg-neutral-100 border-neutral-200 text-neutral-900'
                          : 'bg-[#2c2c2e] border-white/10 text-white'
                      }`}
                    />
                  </div>
                  <MemberManager
                    members={newChannelMembers}
                    onChange={setNewChannelMembers}
                    label="Channel Members"
                    accent="purple"
                    isDarkMode={!isLiteMode}
                  />
                </div>
              ) : (
                <div className={`space-y-2.5 pt-2 border-t ${isLiteMode ? 'border-neutral-200' : 'border-white/10'}`}>
                  <div>
                    <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                      Group Discussion Topic
                    </label>
                    <input
                      type="text"
                      value={newGroupTopic}
                      onChange={(e) => setNewGroupTopic(e.target.value)}
                      placeholder="Set what members discuss..."
                      className={`w-full border rounded-xl px-3 py-1.5 text-xs focus:outline-hidden focus:border-[#2481cc] ${
                        isLiteMode
                          ? 'bg-neutral-100 border-neutral-200 text-neutral-900'
                          : 'bg-[#2c2c2e] border-white/10 text-white'
                      }`}
                    />
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {SAMPLE_GROUP_TOPICS.slice(0, 4).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setNewGroupTopic(t)}
                          className={`text-[10px] px-2 py-0.5 rounded-full border transition cursor-pointer ${
                            newGroupTopic === t
                              ? 'bg-[#2481cc] border-[#2481cc] text-white font-bold'
                              : isLiteMode
                                ? 'bg-neutral-100 border-neutral-200 text-neutral-600'
                                : 'bg-[#2c2c2e] border-white/10 text-neutral-300'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={`flex items-center justify-between p-2.5 rounded-xl border ${isLiteMode ? 'bg-neutral-50 border-neutral-200' : 'bg-[#2c2c2e] border-white/10'}`}>
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <Mic className="w-3.5 h-3.5 text-[#2481cc]" />
                      <span>Group Voice Notes</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNewGroupVoiceNotes(!newGroupVoiceNotes)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                        newGroupVoiceNotes ? 'bg-[#2481cc] text-white' : 'bg-neutral-500/30 text-[#8e8e93]'
                      }`}
                    >
                      {newGroupVoiceNotes ? 'On 🎙️' : 'Off'}
                    </button>
                  </div>

                  <MemberManager
                    members={newGroupMembers}
                    onChange={setNewGroupMembers}
                    label="Group Members"
                    accent="blue"
                    isDarkMode={!isLiteMode}
                  />
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewChatModal(false)}
                  className={`flex-1 py-2 rounded-xl border text-xs font-semibold ${
                    isLiteMode ? 'border-neutral-200 text-neutral-600' : 'border-white/10 text-[#8e8e93] hover:text-white'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2 text-white rounded-xl text-xs font-bold transition shadow-md ${
                    newChatMode === 'channel'
                      ? 'bg-purple-600 hover:bg-purple-700'
                      : 'bg-[#2481cc] hover:bg-[#1b6eb1]'
                  }`}
                >
                  {newChatMode === 'group'
                    ? 'Create Active Group'
                    : newChatMode === 'channel'
                      ? 'Create Channel'
                      : 'Create Chat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
