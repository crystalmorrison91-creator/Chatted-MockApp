import React, { useState, useRef } from 'react';
import { IMessageChat, AppType, AuthUser, ThemePreference, User, NavButtonKey, NavButtonStyle } from '../types';
import {
  Search,
  Mic,
  SquarePen,
  ChevronRight,
  SlidersHorizontal,
  Pin,
  Sparkles,
  Users,
  MessageSquarePlus,
  Layers,
  Moon,
  Sun,
  Smartphone,
  Shield,
  Coins,
  User as UserIcon,
  LogOut,
  X,
  Check,
  Upload,
  KeyRound,
  Laptop,
  Shuffle,
  Edit3,
  Camera,
  Navigation,
  FileText,
  HelpCircle
} from 'lucide-react';
import { showToast } from '../utils/toast';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';
import { PWAInstallButton } from './PWAInstallButton';
import { MemberManager } from './MemberManager';
import { NavBarSelector } from './NavBarSelector';
import {
  SAMPLE_GROUP_TOPICS,
  generateRandomGroupMembers,
  compressImageFileToDataUrl,
  DEFAULT_PROFILE_NAME,
  getRandomAvatarUrl
} from '../utils/randomUsers';

interface IMessageInboxViewProps {
  chats: IMessageChat[];
  currentUser?: User;
  onSelectChat: (chatId: string) => void;
  onDeleteChat?: (chatId: string) => void;
  onTogglePinChat?: (chatId: string) => void;
  onCreateChat?: (
    name: string,
    avatarUrl: string,
    groupOptions?: {
      isGroup: boolean;
      groupTopic?: string;
      groupMembers?: User[];
      voiceNotesEnabled?: boolean;
      isUnknownSender?: boolean;
    }
  ) => void;
  onOpenHistoryGenerator?: () => void;
  onJoinGroup?: () => void;
  onOpenAppSwitcher: () => void;
  showStatusBar?: boolean;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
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
}

const SilhouetteAvatar: React.FC<{ size?: 'lg' | 'md'; avatarUrl?: string; name: string }> = ({
  size = 'md',
  avatarUrl,
  name
}) => {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`${
          size === 'lg' ? 'w-20 h-20' : 'w-12 h-12'
        } rounded-full aspect-square object-cover shadow-xs border border-black/5 dark:border-white/10 block`}
      />
    );
  }
  return (
    <div
      className={`${
        size === 'lg' ? 'w-20 h-20' : 'w-12 h-12'
      } rounded-full bg-gradient-to-b from-[#a0a7b6] to-[#7c8393] flex items-center justify-center shadow-xs overflow-hidden shrink-0`}
    >
      <svg
        viewBox="0 0 24 24"
        className={`${size === 'lg' ? 'w-12 h-12 translate-y-1' : 'w-7 h-7 translate-y-0.5'} fill-white/95`}
      >
        <path d="M12 12c2.48 0 4.5-2.02 4.5-4.5S14.48 3 12 3 7.5 5.02 7.5 7.5 9.52 12 12 12zm0 2.25c-3.04 0-9 1.52-9 4.5V21h18v-2.25c0-2.98-5.96-4.5-9-4.5z" />
      </svg>
    </div>
  );
};

export const IMessageInboxView: React.FC<IMessageInboxViewProps> = ({
  chats,
  currentUser,
  onSelectChat,
  onDeleteChat,
  onTogglePinChat,
  onCreateChat,
  onOpenHistoryGenerator,
  onJoinGroup,
  onOpenAppSwitcher,
  showStatusBar = true,
  isDarkMode = false,
  onToggleDarkMode,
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
  onOpenHelp
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'unread' | 'unknown' | 'groups'>('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  // My Profile Name & Photo Modal
  const [showMyProfileModal, setShowMyProfileModal] = useState(false);
  const [profileScope, setProfileScope] = useState<'app' | 'all'>('app');
  const [draftMyName, setDraftMyName] = useState(
    currentUser?.name || authUser?.displayName || DEFAULT_PROFILE_NAME
  );
  const [draftMyAvatar, setDraftMyAvatar] = useState(
    currentUser?.avatar || authUser?.photoUrl || getRandomAvatarUrl()
  );
  const myAvatarFileRef = useRef<HTMLInputElement>(null);

  // New Chat / Group Modal
  const [showNewModal, setShowNewModal] = useState(false);
  const [newMode, setNewMode] = useState<'direct' | 'group'>('direct');
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState('');
  const [newUnknown, setNewUnknown] = useState(true);
  const [newTopic, setNewTopic] = useState(SAMPLE_GROUP_TOPICS[0]);
  const [newVoiceNotes, setNewVoiceNotes] = useState(true);
  const [newMembers, setNewMembers] = useState<User[]>(() => generateRandomGroupMembers(4));
  const avatarFileRef = useRef<HTMLInputElement>(null);

  useDeviceBackHandler(
    showNewModal || showMyProfileModal || showFilterMenu || isEditing,
    () => {
      if (showNewModal) setShowNewModal(false);
      else if (showMyProfileModal) setShowMyProfileModal(false);
      else if (showFilterMenu) setShowFilterMenu(false);
      else if (isEditing) setIsEditing(false);
    },
    BACK_PRIORITY.INBOX_SUBMODAL
  );

  const myDisplayName = currentUser?.name || authUser?.displayName || DEFAULT_PROFILE_NAME;
  const myDisplayAvatar = currentUser?.avatar || authUser?.photoUrl || '';

  const openMyProfileEditor = () => {
    setDraftMyName(myDisplayName);
    setDraftMyAvatar(myDisplayAvatar || getRandomAvatarUrl());
    setShowMyProfileModal(true);
  };

  const filteredChats = chats.filter((chat) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (
        !chat.name.toLowerCase().includes(q) &&
        !chat.lastMessage.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    if (filterMode === 'unread') return (chat.unreadCount || 0) > 0;
    if (filterMode === 'unknown') return Boolean(chat.isUnknownSender);
    if (filterMode === 'groups') return Boolean(chat.isGroup);
    return true;
  });

  const pinnedChats = filteredChats.filter((c) => c.isPinned);
  const regularChats = filteredChats.filter((c) => !c.isPinned);

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 320, 0.85);
      setNewAvatar(dataUrl);
    } catch {
      showToast('Could not read image', '⚠️');
    }
    e.target.value = '';
  };

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !onCreateChat) return;
    if (newMode === 'group') {
      onCreateChat(newName.trim(), newAvatar, {
        isGroup: true,
        groupTopic: newTopic.trim() || SAMPLE_GROUP_TOPICS[0],
        groupMembers: newMembers,
        voiceNotesEnabled: newVoiceNotes
      });
    } else {
      onCreateChat(newName.trim(), newAvatar, {
        isGroup: false,
        isUnknownSender: newUnknown
      });
    }
    setShowNewModal(false);
    setNewName('');
    setNewAvatar('');
  };

  return (
    <div
      className={`flex-1 flex flex-col h-full select-none overflow-hidden relative font-sans transition-colors ${
        isDarkMode ? 'bg-[#000000] text-white' : 'bg-white text-neutral-900'
      }`}
    >
      {/* 1. iOS Status Bar */}
      {showStatusBar && (
        <div
          className={`px-6 pt-3 pb-1 flex justify-between items-center text-[15px] font-semibold z-20 ${
            isDarkMode ? 'bg-[#000000] text-white' : 'bg-white text-black'
          }`}
        >
          <span className="font-bold tracking-tight flex items-center gap-1">
            1:41 <span className="text-xs">🌙</span>
          </span>
          <div className="flex items-center gap-1.5">
            <div className="flex items-end gap-0.5 h-3">
              <span className={`w-1 h-1.5 rounded-xs ${isDarkMode ? 'bg-white' : 'bg-black'}`} />
              <span className={`w-1 h-2 rounded-xs ${isDarkMode ? 'bg-white' : 'bg-black'}`} />
              <span className={`w-1 h-2.5 rounded-xs ${isDarkMode ? 'bg-white' : 'bg-black'}`} />
              <span className={`w-1 h-3 rounded-xs ${isDarkMode ? 'bg-white/35' : 'bg-black/25'}`} />
            </div>
            <svg className="w-4 h-4 fill-current ml-0.5" viewBox="0 0 24 24">
              <path d="M12 4C7.31 4 3.07 5.9 0 8.98L12 21 24 8.98A16.88 16.88 0 0 0 12 4z" />
            </svg>
            <div
              className={`w-6 h-3 rounded-xs border p-0.5 flex items-center ml-0.5 ${
                isDarkMode ? 'border-white/50' : 'border-black/40'
              }`}
            >
              <div className={`w-3/5 h-full rounded-[1px] ${isDarkMode ? 'bg-white' : 'bg-neutral-500'}`} />
            </div>
          </div>
        </div>
      )}

      {/* 2. Floating iOS Header */}
      <div
        className={`px-4 ${
          showStatusBar ? 'pt-2 pb-2' : 'pt-[max(0.85rem,env(safe-area-inset-top))] pb-2'
        } flex items-center justify-between z-20`}
      >
        <button
          type="button"
          onClick={() => setIsEditing((prev) => !prev)}
          className={`px-4 py-1.5 rounded-full text-[15px] font-medium transition cursor-pointer border ${
            isEditing
              ? 'bg-[#007aff] text-white border-[#007aff]'
              : isDarkMode
                ? 'bg-[#1c1c1e] text-white border-white/10'
                : 'bg-[#f4f4f6] text-black border-black/5 shadow-2xs'
          }`}
        >
          {isEditing ? 'Done' : 'Edit'}
        </button>

        <button
          type="button"
          onClick={onOpenAppSwitcher}
          className="flex flex-col items-center cursor-pointer hover:opacity-80 transition"
          title="Tap to switch apps"
        >
          <span className="font-bold text-[17px] leading-tight">Messages</span>
          <span className="text-[11px] text-[#8e8e93] leading-tight">
            {filterMode !== 'all' ? `Filtered: ${filterMode}` : 'Syncing with iCloud Paused'}
          </span>
        </button>

        <div className="relative flex items-center gap-2">
          {(onUpdatePersonalProfile || onUpdatePersonalAvatar || onOpenProfile) && (
            <button
              type="button"
              onClick={openMyProfileEditor}
              className={`w-9 h-9 rounded-full overflow-hidden border transition cursor-pointer shadow-2xs shrink-0 ${
                isDarkMode ? 'border-white/15 bg-[#1c1c1e]' : 'border-black/10 bg-[#f4f4f6]'
              }`}
              title={`${myDisplayName} · Edit Profile Name & Photo`}
            >
              {myDisplayAvatar ? (
                <img
                  src={myDisplayAvatar}
                  alt={myDisplayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#007aff]">
                  <UserIcon className="w-4 h-4" />
                </div>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowFilterMenu((prev) => !prev)}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer border ${
              isDarkMode
                ? 'bg-[#1c1c1e] text-white border-white/10'
                : 'bg-[#f4f4f6] text-black border-black/5 shadow-2xs'
            }`}
            title="Filter & Menu"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          {showFilterMenu && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setShowFilterMenu(false)}
              />
              <div
                className={`absolute right-0 mt-2 w-56 max-h-[min(68dvh,420px)] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar rounded-2xl shadow-2xl border py-1.5 z-40 text-sm animate-in fade-in zoom-in-95 ${
                  isDarkMode
                    ? 'bg-[#1c1c1e] text-white border-white/10'
                    : 'bg-white text-neutral-900 border-neutral-200'
                }`}
              >
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8e8e93]">
                  Filter Messages
                </div>
                {[
                  { id: 'all', label: 'All Messages' },
                  { id: 'unread', label: 'Unread' },
                  { id: 'unknown', label: 'Unknown Senders' },
                  { id: 'groups', label: 'Group iMessages' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setFilterMode(opt.id as any);
                      setShowFilterMenu(false);
                    }}
                    className={`w-full px-3.5 py-2 text-left flex items-center justify-between text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer ${
                      filterMode === opt.id ? 'text-[#007aff]' : ''
                    }`}
                  >
                    <span>{opt.label}</span>
                    {filterMode === opt.id && <Check className="w-3.5 h-3.5 text-[#007aff]" />}
                  </button>
                ))}

                <div className="my-1 border-t border-neutral-200 dark:border-white/10" />

                {onOpenHistoryGenerator && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowFilterMenu(false);
                      onOpenHistoryGenerator();
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                    <span>AI Chat History Generator</span>
                  </button>
                )}

                {onJoinGroup && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowFilterMenu(false);
                      onJoinGroup();
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#34c759]" />
                    <span>Join Group by Code</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowFilterMenu(false);
                    onOpenAppSwitcher();
                  }}
                  className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 text-[#007aff]" />
                  <span>Switch App (8 Apps)</span>
                </button>
                {onOpenHelp && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowFilterMenu(false);
                      onOpenHelp();
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-[#007aff]" />
                    <span>Help &amp; How to Use</span>
                  </button>
                )}

                {onSetThemePreference && (
                  <button
                    type="button"
                    onClick={() => {
                      onSetThemePreference(
                        themePreference === 'auto' ? (isDarkMode ? 'dark' : 'light') : 'auto'
                      );
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center justify-between text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Laptop className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Auto Theme</span>
                    </span>
                    <span className="text-[10px] text-[#007aff]">
                      {themePreference === 'auto' ? 'On' : 'Off'}
                    </span>
                  </button>
                )}

                {onToggleDarkMode && (
                  <button
                    type="button"
                    onClick={onToggleDarkMode}
                    className="w-full px-3.5 py-2 text-left flex items-center justify-between text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-neutral-600" />}
                      <span>{isDarkMode ? 'Light Appearance' : 'Dark Appearance'}</span>
                    </span>
                  </button>
                )}

                {onAutoGenerateChats && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowFilterMenu(false);
                      onAutoGenerateChats();
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                    <span>Auto-Generate Users &amp; Chats</span>
                  </button>
                )}

                {onOpenSmartCreator && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowFilterMenu(false);
                      onOpenSmartCreator();
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#0084fe]" />
                    <span>Smart Conversation Creator</span>
                  </button>
                )}

                {onToggleNavigationBar && (
                  <div className="px-3.5 py-2">
                    <button
                      type="button"
                      onClick={() => {
                        onToggleNavigationBar();
                      }}
                      className="w-full text-left flex items-center justify-between text-xs font-semibold hover:opacity-80 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Navigation className="w-3.5 h-3.5 text-sky-500" />
                        <span>Navigation Buttons</span>
                      </span>
                      <span className={`text-[10px] font-bold ${showNavigationBar ? 'text-[#34c759]' : 'text-neutral-400'}`}>
                        {showNavigationBar ? 'On' : 'Off'}
                      </span>
                    </button>
                    {showNavigationBar && onToggleNavButton && (
                      <NavBarSelector
                        selectedButtons={selectedNavButtons}
                        onToggleButton={onToggleNavButton}
                        buttonStyle={navButtonStyle}
                        onSelectButtonStyle={onSelectNavButtonStyle}
                        isDarkMode={isDarkMode}
                        accentHex="#34c759"
                      />
                    )}
                  </div>
                )}

                {onTogglePhoneScreenFit && (
                  <button
                    type="button"
                    onClick={onTogglePhoneScreenFit}
                    className="w-full px-3.5 py-2 text-left flex items-center justify-between text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Smartphone className="w-3.5 h-3.5 text-[#34c759]" />
                      <span>Phone Screen Fit</span>
                    </span>
                    <span className="text-[10px] text-[#34c759]">
                      {isPhoneScreenFit ? 'On' : 'Off'}
                    </span>
                  </button>
                )}

                <div className="px-2.5 py-1">
                  <PWAInstallButton variant="compact" className="w-full" />
                </div>

                {authUser && (
                  <>
                    <div className="my-1 border-t border-neutral-200 dark:border-white/10" />
                    {(onUpdatePersonalProfile || onUpdatePersonalAvatar) && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowFilterMenu(false);
                          openMyProfileEditor();
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#007aff]" />
                        <span className="truncate">Edit Name &amp; Photo ({myDisplayName})</span>
                      </button>
                    )}
                    {onOpenProfile && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowFilterMenu(false);
                          onOpenProfile();
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                      >
                        <UserIcon className="w-3.5 h-3.5 text-[#007aff]" />
                        <span>Profile &amp; VIP</span>
                      </button>
                    )}
                    {onOpenWallet && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowFilterMenu(false);
                          onOpenWallet();
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center justify-between text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Coins className="w-3.5 h-3.5 text-amber-500" />
                          <span>Credits</span>
                        </span>
                        <span className="text-[11px] font-bold text-amber-600">
                          {authUser.role === 'admin' ? '∞' : authUser.credits}
                        </span>
                      </button>
                    )}
                    {authUser.role === 'admin' && onOpenAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowFilterMenu(false);
                          onOpenAdmin();
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-xs font-bold text-[#007aff] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>Admin Center</span>
                      </button>
                    )}
                    {onLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowFilterMenu(false);
                          onLogout();
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-xs font-semibold text-red-500 hover:bg-red-500/10 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* 3. Main Scrollable Pinned + Threads List */}
      <div className="flex-1 overflow-y-auto px-4 pb-24 no-scrollbar">
        {/* Pinned Contacts Grid (matching iOS Messages) */}
        {pinnedChats.length > 0 && (
          <div className="pt-4 pb-3 flex items-start justify-start gap-6 overflow-x-auto no-scrollbar">
            {pinnedChats.map((chat) => {
              const hasUnread = (chat.unreadCount || 0) > 0;
              return (
                <div
                  key={chat.id}
                  onClick={() => onSelectChat(chat.id)}
                  className="relative flex flex-col items-center w-24 shrink-0 cursor-pointer group pt-4"
                >
                  {/* Floating Speech Bubble Preview for Pinned Unread */}
                  {chat.lastMessage && (
                    <div
                      className={`absolute top-0 left-1/2 -translate-x-1/2 z-10 px-2.5 py-1 rounded-2xl text-[10px] leading-tight font-medium shadow-sm max-w-[94px] line-clamp-2 border ${
                        isDarkMode
                          ? 'bg-[#2c2c2e]/95 text-white border-white/10'
                          : 'bg-white/95 text-neutral-800 border-black/5'
                      }`}
                    >
                      {chat.lastMessage}
                    </div>
                  )}

                  <div className="relative">
                    <SilhouetteAvatar size="lg" avatarUrl={chat.avatarUrl} name={chat.name} />
                    {isEditing && onTogglePinChat && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePinChat(chat.id);
                        }}
                        className="absolute -top-1 -left-1 w-6 h-6 rounded-full bg-[#ff9500] text-white flex items-center justify-center shadow cursor-pointer"
                        title="Unpin chat"
                      >
                        <Pin className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-1 mt-1.5 max-w-full">
                    {hasUnread && <span className="w-2 h-2 rounded-full bg-[#007aff] shrink-0" />}
                    <span className="text-[12px] text-[#8e8e93] font-medium truncate">
                      {chat.name}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Regular Thread Rows */}
        <div className="divide-y divide-[#e5e5ea]/80 dark:divide-[#1c1c1e] mt-1">
          {regularChats.map((chat) => {
            const hasUnread = (chat.unreadCount || 0) > 0;
            return (
              <div
                key={chat.id}
                onClick={() => onSelectChat(chat.id)}
                className="py-2.5 flex items-center gap-2.5 cursor-pointer hover:opacity-85 transition"
              >
                {isEditing ? (
                  <div className="flex items-center gap-1 shrink-0">
                    {onTogglePinChat && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePinChat(chat.id);
                        }}
                        className="w-6 h-6 rounded-full bg-[#ff9500]/15 text-[#ff9500] flex items-center justify-center cursor-pointer"
                        title="Pin to top"
                      >
                        <Pin className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="w-2.5 flex items-center justify-center shrink-0">
                    {hasUnread && <span className="w-2.5 h-2.5 rounded-full bg-[#007aff]" />}
                  </div>
                )}

                <SilhouetteAvatar size="md" avatarUrl={chat.avatarUrl} name={chat.name} />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[15.5px] truncate flex items-center gap-1.5">
                      <span className="truncate">{chat.name}</span>
                      {chat.isGroup && (
                        <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-[#007aff]/15 text-[#007aff] shrink-0">
                          GROUP
                        </span>
                      )}
                    </span>
                    <span className="text-[13.5px] text-[#8e8e93] flex items-center gap-0.5 shrink-0">
                      <span>{chat.date}</span>
                      <ChevronRight className="w-3.5 h-3.5 opacity-65" />
                    </span>
                  </div>
                  <p className="text-[14px] text-[#8e8e93] line-clamp-2 leading-snug pr-3">
                    {chat.lastMessage || 'No messages yet'}
                  </p>
                </div>
              </div>
            );
          })}

          {filteredChats.length === 0 && (
            <div className="py-14 px-6 text-center space-y-3">
              <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
                {chats.length === 0 ? 'No iMessage chats yet' : 'No messages match this view.'}
              </p>
              <p className="text-xs text-[#8e8e93]">
                Customize your profile photo and name, then compose a new conversation.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {onOpenProfile && (
                  <button
                    type="button"
                    onClick={onOpenProfile}
                    className="px-3.5 py-2 rounded-full border border-neutral-300 dark:border-neutral-700 text-xs font-semibold hover:opacity-85 cursor-pointer"
                  >
                    Edit Profile
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowNewModal(true)}
                  className="px-4 py-2 rounded-full bg-[#007aff] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                >
                  <SquarePen className="w-3.5 h-3.5" />
                  <span>New Chat</span>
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

      {/* 4. Bottom Floating Search Pill + Compose Button (matching iOS 18/26 Messages) */}
      <div
        className={`absolute inset-x-0 bottom-0 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] flex items-center gap-2.5 pointer-events-none bg-gradient-to-t ${
          isDarkMode ? 'from-black via-black/80 to-transparent' : 'from-white via-white/85 to-transparent'
        }`}
      >
        <div
          className={`flex-1 flex items-center gap-2 px-3.5 py-2 rounded-full border backdrop-blur-xl pointer-events-auto shadow-sm ${
            isDarkMode
              ? 'bg-[#1c1c1e]/95 border-white/10 text-white'
              : 'bg-[#f4f4f6]/95 border-black/5 text-neutral-900'
          }`}
        >
          <Search className="w-4 h-4 text-[#8e8e93] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
            className="flex-1 bg-transparent text-[15px] placeholder-[#8e8e93] focus:outline-hidden min-w-0"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-[#8e8e93] hover:text-[#007aff] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <Mic className="w-4 h-4 text-[#8e8e93] shrink-0" />
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setNewMode('direct');
            setShowNewModal(true);
          }}
          className={`w-10 h-10 rounded-full flex items-center justify-center border backdrop-blur-xl shadow-sm pointer-events-auto cursor-pointer hover:scale-105 active:scale-95 transition ${
            isDarkMode
              ? 'bg-[#1c1c1e]/95 border-white/10 text-white'
              : 'bg-[#f4f4f6]/95 border-black/5 text-neutral-900'
          }`}
          title="New iMessage or Group"
        >
          <SquarePen className="w-4.5 h-4.5 stroke-[2]" />
        </button>
      </div>

      {/* ================= NEW IMESSAGE / GROUP MODAL ================= */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div
            className={`w-full max-w-sm rounded-3xl shadow-2xl border p-5 space-y-4 max-h-[88vh] overflow-y-auto no-scrollbar ${
              isDarkMode ? 'bg-[#1c1c1e] text-white border-white/10' : 'bg-white text-neutral-900 border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-3">
              <h3 className="font-bold text-base flex items-center gap-2">
                {newMode === 'group' ? (
                  <Users className="w-4 h-4 text-[#007aff]" />
                ) : (
                  <MessageSquarePlus className="w-4 h-4 text-[#34c759]" />
                )}
                <span>{newMode === 'group' ? 'New iMessage Group' : 'New iMessage'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="text-[#8e8e93] hover:text-[#007aff] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-neutral-100 dark:bg-white/5">
              <button
                type="button"
                onClick={() => setNewMode('direct')}
                className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  newMode === 'direct'
                    ? 'bg-white dark:bg-[#2c2c2e] text-[#007aff] shadow-2xs'
                    : 'text-[#8e8e93]'
                }`}
              >
                Direct Message
              </button>
              <button
                type="button"
                onClick={() => setNewMode('group')}
                className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  newMode === 'group'
                    ? 'bg-white dark:bg-[#2c2c2e] text-[#007aff] shadow-2xs'
                    : 'text-[#8e8e93]'
                }`}
              >
                Group Chat
              </button>
            </div>

            <form onSubmit={handleSubmitNew} className="space-y-3">
              <div className="flex items-center gap-3">
                <SilhouetteAvatar size="md" avatarUrl={newAvatar} name={newName || 'Contact'} />
                <button
                  type="button"
                  onClick={() => avatarFileRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-[#007aff]/10 text-[#007aff] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{newAvatar ? 'Change Photo' : 'Optional Photo'}</span>
                </button>
                <input
                  ref={avatarFileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadAvatar}
                  className="hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8e8e93] mb-1">
                  {newMode === 'group' ? 'Group Name' : 'Contact Name or Phone Number'}
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={newMode === 'group' ? 'e.g. Austin Weekend Crew' : 'e.g. +1 (512) 953-7259 or Alex'}
                  className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-hidden focus:border-[#007aff] ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10 text-white' : 'bg-neutral-50 border-neutral-200 text-black'
                  }`}
                  autoFocus
                />
              </div>

              {newMode === 'direct' ? (
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-50 dark:bg-white/5 text-xs font-semibold cursor-pointer">
                  <span>Show &ldquo;Report Spam&rdquo; Unknown Sender box</span>
                  <input
                    type="checkbox"
                    checked={newUnknown}
                    onChange={(e) => setNewUnknown(e.target.checked)}
                    className="accent-[#007aff] w-4 h-4"
                  />
                </label>
              ) : (
                <div className="space-y-2.5 p-3 rounded-xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">
                      Group Discussion Topic
                    </label>
                    <input
                      type="text"
                      value={newTopic}
                      onChange={(e) => setNewTopic(e.target.value)}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${
                        isDarkMode ? 'bg-[#2c2c2e] border-white/10 text-white' : 'bg-white border-neutral-200 text-black'
                      }`}
                    />
                  </div>
                  <MemberManager
                    members={newMembers}
                    onChange={setNewMembers}
                    label="Group Members"
                    accent="blue"
                    isDarkMode={isDarkMode}
                  />
                  <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                    <span>Include Voice Notes in Group</span>
                    <input
                      type="checkbox"
                      checked={newVoiceNotes}
                      onChange={(e) => setNewVoiceNotes(e.target.checked)}
                      className="accent-[#007aff] w-4 h-4"
                    />
                  </label>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                {onOpenHistoryGenerator && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewModal(false);
                      onOpenHistoryGenerator();
                    }}
                    className="px-3 py-2.5 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI Chat</span>
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!newName.trim()}
                  className="flex-1 py-2.5 rounded-xl bg-[#007aff] disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
                >
                  {newMode === 'group' ? 'Start Group Chat' : 'Start Chat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MY PROFILE NAME & PHOTO MODAL ================= */}
      {showMyProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs overflow-y-auto overscroll-contain">
          <div
            className={`w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar rounded-3xl shadow-2xl border p-5 space-y-4 ${
              isDarkMode ? 'bg-[#1c1c1e] text-white border-white/10' : 'bg-white text-neutral-900 border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-3">
              <h3 className="font-bold text-base flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-[#007aff]" />
                <span>{profileScope === 'app' ? 'iMessage Profile' : 'My Profile (All Apps)'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowMyProfileModal(false)}
                className="text-[#8e8e93] hover:text-[#007aff] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {onUpdatePersonalProfile && (
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1 rounded-xl bg-neutral-100 dark:bg-white/10 p-1">
                  <button
                    type="button"
                    onClick={() => setProfileScope('app')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                      profileScope === 'app'
                        ? 'bg-white dark:bg-[#2c2c2e] text-[#007aff] shadow-xs'
                        : 'text-[#8e8e93]'
                    }`}
                  >
                    iMessage Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfileScope('all')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                      profileScope === 'all'
                        ? 'bg-white dark:bg-[#2c2c2e] text-[#007aff] shadow-xs'
                        : 'text-[#8e8e93]'
                    }`}
                  >
                    All Apps
                  </button>
                </div>
                {hasCustomAppProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdatePersonalProfile({ appType: 'imessage', scope: 'app', resetToGlobal: true });
                      setShowMyProfileModal(false);
                    }}
                    className="text-[11px] font-bold text-amber-500 hover:underline cursor-pointer"
                  >
                    Reset to Global
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center gap-3.5">
              <div className="relative shrink-0">
                <img
                  src={draftMyAvatar || getRandomAvatarUrl()}
                  alt={draftMyName || DEFAULT_PROFILE_NAME}
                  className="w-16 h-16 rounded-full object-cover border border-black/10 dark:border-white/15"
                />
                <button
                  type="button"
                  onClick={() => myAvatarFileRef.current?.click()}
                  className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#007aff] text-white flex items-center justify-center border-2 border-white dark:border-[#1c1c1e] shadow cursor-pointer"
                  title="Upload photo"
                >
                  <Camera className="w-3 h-3" />
                </button>
                <input
                  ref={myAvatarFileRef}
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const dataUrl = await compressImageFileToDataUrl(file, 360, 0.85);
                      setDraftMyAvatar(dataUrl);
                    } catch {
                      showToast('Could not read image', '⚠️');
                    }
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => myAvatarFileRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-[#007aff]/15 text-[#007aff] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDraftMyAvatar(getRandomAvatarUrl(draftMyAvatar ? [draftMyAvatar] : []))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    isDarkMode ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                  }`}
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Random</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8e8e93] mb-1">Display Name</label>
              <input
                type="text"
                value={draftMyName}
                onChange={(e) => setDraftMyName(e.target.value)}
                placeholder={DEFAULT_PROFILE_NAME}
                className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-hidden focus:border-[#007aff] ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10 text-white' : 'bg-neutral-50 border-neutral-200 text-black'
                }`}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                const nextName = draftMyName.trim() || DEFAULT_PROFILE_NAME;
                const nextAvatar = draftMyAvatar.trim() || getRandomAvatarUrl();
                if (onUpdatePersonalProfile) {
                  onUpdatePersonalProfile({
                    name: nextName,
                    avatar: nextAvatar,
                    scope: profileScope,
                    appType: 'imessage'
                  });
                } else if (onUpdatePersonalAvatar) {
                  onUpdatePersonalAvatar(nextAvatar);
                }
                setShowMyProfileModal(false);
              }}
              className="w-full py-2.5 rounded-xl bg-[#007aff] text-white text-sm font-bold cursor-pointer"
            >
              {profileScope === 'app' ? 'Save for iMessage Only' : 'Save Across All Apps'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
