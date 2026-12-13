import React, { useState, useRef } from 'react';
import { WhatsAppChat, User, AppType, AuthUser, ThemePreference, Story, NavButtonKey, NavButtonStyle } from '../types';
import { WhatsAppSettingsTab } from './WhatsAppSettingsTab';
import { MetaAISwirlIcon } from './WhatsAppChatsView';
import { AndroidStatusBar } from './AndroidChrome';
import { MemberManager } from './MemberManager';
import { NavBarSelector } from './NavBarSelector';
import { showToast } from '../utils/toast';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';
import {
  SAMPLE_GROUP_TOPICS,
  generateRandomGroupMembers,
  compressImageFileToDataUrl
} from '../utils/randomUsers';
import {
  Camera,
  Plus,
  Search,
  Archive,
  Phone,
  Settings,
  CircleDot,
  MessageSquare,
  Video,
  Check,
  CheckCheck,
  User as UserIcon,
  Users,
  Megaphone,
  Laptop,
  Star,
  CheckSquare,
  X,
  Upload,
  Clock,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  Coins,
  Shield,
  Mic,
  Radio,
  Trash2,
  Sparkles,
  Pin,
  MoreVertical,
  History,
  Lock,
  Edit2,
  Layers,
  KeyRound,
  Heart,
  MessageSquarePlus,
  FileText,
  HelpCircle
} from 'lucide-react';

interface AndroidWhatsAppChatsViewProps {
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

export const AndroidWhatsAppChatsView: React.FC<AndroidWhatsAppChatsViewProps> = ({
  chats,
  currentUser = {
    id: 'me',
    name: 'Alex Arrow',
    handle: '@alexarrow',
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
  onDeleteSelectedChats,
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
  const [activeTab, setActiveTab] = useState<'chats' | 'updates' | 'communities' | 'calls' | 'settings'>('chats');
  const [filter, setFilter] = useState<'all' | 'unread' | 'favorites' | 'groups' | 'channels' | string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Select Mode (multi-delete only, never inline delete icons on rows)
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedChatIds, setSelectedChatIds] = useState<string[]>([]);

  // Overflow Menu (3-dots)
  const [showOverflowMenu, setShowOverflowMenu] = useState(false);

  // Modals
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatType, setNewChatType] = useState<'direct' | 'group' | 'channel'>('direct');
  const [newChatName, setNewChatName] = useState('');
  const [newChatAvatar, setNewChatAvatar] = useState('');
  const [newGroupTopic, setNewGroupTopic] = useState(SAMPLE_GROUP_TOPICS[0]);
  const [newGroupVoiceNotes, setNewGroupVoiceNotes] = useState(true);
  const [newGroupMembers, setNewGroupMembers] = useState<User[]>(() => generateRandomGroupMembers(4));
  const [newChannelDesc, setNewChannelDesc] = useState('');
  const newChatAvatarInputRef = useRef<HTMLInputElement>(null);

  const [showAddFilterModal, setShowAddFilterModal] = useState(false);
  const [customFilters, setCustomFilters] = useState<string[]>([]);
  const [newFilterName, setNewFilterName] = useState('');

  const [showArchivedModal, setShowArchivedModal] = useState(false);
  const [showLinkedModal, setShowLinkedModal] = useState(false);
  const [showStarredModal, setShowStarredModal] = useState(false);

  // Calls & Updates sub-actions
  const [activeCallOverlay, setActiveCallOverlay] = useState<{ name: string; isVideo: boolean } | null>(null);
  const [showTextStatusModal, setShowTextStatusModal] = useState(false);
  const [textStatusInput, setTextStatusInput] = useState('');

  const hasOpenSubModal =
    Boolean(activeCallOverlay) ||
    showTextStatusModal ||
    showNewChatModal ||
    showAddFilterModal ||
    showArchivedModal ||
    showLinkedModal ||
    showStarredModal ||
    showOverflowMenu ||
    isSelectMode;

  useDeviceBackHandler(
    hasOpenSubModal,
    () => {
      if (activeCallOverlay) setActiveCallOverlay(null);
      else if (showTextStatusModal) setShowTextStatusModal(false);
      else if (showNewChatModal) setShowNewChatModal(false);
      else if (showAddFilterModal) setShowAddFilterModal(false);
      else if (showArchivedModal) setShowArchivedModal(false);
      else if (showLinkedModal) setShowLinkedModal(false);
      else if (showStarredModal) setShowStarredModal(false);
      else if (showOverflowMenu) setShowOverflowMenu(false);
      else if (isSelectMode) {
        setIsSelectMode(false);
        setSelectedChatIds([]);
      }
    },
    BACK_PRIORITY.INBOX_SUBMODAL
  );

  useDeviceBackHandler(
    activeTab !== 'chats',
    () => setActiveTab('chats'),
    BACK_PRIORITY.APP_TAB
  );

  const regularAndGroupChats = chats.filter((c) => !c.isChannel);
  const channelChats = chats.filter((c) => c.isChannel);
  const totalUnreadChats = regularAndGroupChats.reduce((s, c) => s + ((c.unreadCount || 0) > 0 ? 1 : 0), 0);
  const unreadFilterCount = regularAndGroupChats.filter((c) => (c.unreadCount || 0) > 0).length;

  const filteredChats = (filter === 'channels' ? channelChats : regularAndGroupChats)
    .filter((c) => {
      if (filter === 'unread' && (c.unreadCount || 0) === 0) return false;
      if (filter === 'favorites' && !c.isFavorite) return false;
      if (filter === 'groups' && !c.isGroup) return false;
      if (
        filter !== 'all' &&
        filter !== 'unread' &&
        filter !== 'favorites' &&
        filter !== 'groups' &&
        filter !== 'channels'
      ) {
        return c.name.toLowerCase().includes(filter.toLowerCase());
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return c.name.toLowerCase().includes(q) || c.lastMessage.toLowerCase().includes(q);
      }
      return true;
    })
    .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)));

  const handleToggleSelectChat = (id: string) => {
    setSelectedChatIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleNewChatAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 360, 0.84);
      setNewChatAvatar(dataUrl);
      showToast('Avatar loaded', '🖼️');
    } catch {
      showToast('Could not load avatar', '⚠️');
    }
    e.target.value = '';
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChatName.trim()) return;
    if (newChatType === 'direct') {
      onCreateChat?.(newChatName.trim(), newChatAvatar.trim() || undefined);
    } else if (newChatType === 'group') {
      onCreateChat?.(newChatName.trim(), newChatAvatar.trim() || undefined, {
        isGroup: true,
        groupTopic: newGroupTopic.trim() || SAMPLE_GROUP_TOPICS[0],
        groupMembers: newGroupMembers,
        voiceNotesEnabled: newGroupVoiceNotes
      });
    } else {
      onCreateChat?.(newChatName.trim(), newChatAvatar.trim() || undefined, {
        isGroup: false,
        isChannel: true,
        channelDescription: newChannelDesc.trim() || 'Official WhatsApp Channel updates',
        groupMembers: newGroupMembers
      });
    }
    setNewChatName('');
    setNewChatAvatar('');
    setNewChannelDesc('');
    setShowNewChatModal(false);
  };

  const renderWhatsAppAvatar = (chat: WhatsAppChat) => {
    if (chat.avatarUrl) {
      return (
        <img
          src={chat.avatarUrl}
          alt={chat.name}
          className="w-12 h-12 rounded-full object-cover shrink-0"
        />
      );
    }
    if (chat.avatarType === 'instagram') {
      return (
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 text-white shadow-2xs"
          style={{
            background:
              'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285aeb 90%)'
          }}
        >
          <div className="w-6.5 h-6.5 rounded-[7px] border-[2.2px] border-white flex items-center justify-center relative">
            <div className="w-3 h-3 rounded-full border-[2px] border-white" />
            <div className="w-1 h-1 rounded-full bg-white absolute top-1 right-1" />
          </div>
        </div>
      );
    }
    if (chat.avatarType === 'monogram') {
      return (
        <div className="w-12 h-12 rounded-full bg-white border border-black/10 flex flex-col items-center justify-center shrink-0 text-[#111b21] shadow-2xs">
          <span className="font-serif font-extrabold text-[17px] leading-none tracking-tighter">
            SD
          </span>
          <span className="text-[4.5px] uppercase tracking-wider text-neutral-500 font-semibold leading-none mt-0.5">
            DISTRIBUTORS
          </span>
        </div>
      );
    }
    if (chat.avatarType === 'whatsapp') {
      return (
        <div className="w-12 h-12 rounded-full bg-[#25d366] flex items-center justify-center shrink-0 shadow-2xs">
          <svg className="w-7 h-7 fill-white" viewBox="0 0 24 24">
            <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.669-.699c.969.529 1.764.78 2.791.78 3.181 0 5.767-2.586 5.768-5.766 0-3.18-2.586-5.766-5.768-5.766zm9.969 5.766c0 5.485-4.457 9.943-9.969 9.943-1.69 0-3.32-.43-4.78-1.229l-5.251 1.348 1.405-5.118c-.899-1.528-1.374-3.267-1.374-4.944 0-5.485 4.457-9.938 9.969-9.938s10 4.453 10 9.938z" />
          </svg>
        </div>
      );
    }
    if (chat.avatarType === 'community') {
      return (
        <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
          <div className="absolute left-0 top-1 bottom-1 w-9 rounded-xl bg-neutral-200 dark:bg-white/10 -rotate-12" />
          <div className="relative w-11 h-11 rounded-2xl bg-[#e3f2fd] dark:bg-[#1e3a5f] flex items-center justify-center text-[#1565c0] dark:text-[#64b5f6] shadow-2xs">
            <Users className="w-5.5 h-5.5" />
          </div>
        </div>
      );
    }
    return (
      <div className="relative w-12 h-12 shrink-0">
        <div className="w-12 h-12 rounded-full bg-[#e9edef] dark:bg-[#2a3942] flex items-center justify-center">
          <UserIcon className="w-6.5 h-6.5 text-[#667781] fill-[#667781] dark:text-[#aebac1] dark:fill-[#aebac1]" />
        </div>
        {chat.hasDisappearingTimer && (
          <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-white dark:bg-[#0b141a] border border-black/15 dark:border-white/20 flex items-center justify-center text-[#54656f] dark:text-[#aebac1]">
            <History className="w-3 h-3 stroke-[2.2]" />
          </span>
        )}
      </div>
    );
  };

  return (
    <div
      className={`flex-1 flex flex-col h-full min-h-0 select-none overflow-hidden relative font-sans transition-colors ${
        isDarkMode ? 'bg-[#0b141a] text-white' : 'bg-white text-[#111b21]'
      }`}
    >
      {/* Android Status Bar */}
      {showStatusBar && (
        <AndroidStatusBar
          time="4:05"
          battery={20}
          isDarkMode={isDarkMode}
          bgClassName={isDarkMode ? 'bg-[#0b141a] text-white' : 'bg-white text-[#111b21]'}
        />
      )}

      {/* ================= TAB: CHATS ================= */}
      {activeTab === 'chats' && (
        <>
          {/* Header */}
          <div className="px-4 pt-2 pb-1.5 flex items-center justify-between relative z-20">
            {isSelectMode ? (
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSelectMode(false);
                      setSelectedChatIds([]);
                    }}
                    className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <span className="font-bold text-lg">{selectedChatIds.length} selected</span>
                </div>
                {selectedChatIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteSelectedChats?.(selectedChatIds);
                      setIsSelectMode(false);
                      setSelectedChatIds([]);
                    }}
                    className="px-3 py-1.5 rounded-full bg-red-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                <h1
                  className={`text-[23px] font-bold tracking-tight ${
                    isDarkMode ? 'text-white' : 'text-[#1dab61]'
                  }`}
                >
                  WhatsApp
                </h1>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setNewChatType('direct');
                      setShowNewChatModal(true);
                    }}
                    className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    title="Camera / Quick New Chat"
                  >
                    <Camera className="w-[22px] h-[22px] stroke-[1.9]" />
                  </button>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowOverflowMenu(!showOverflowMenu)}
                      className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                      title="Menu & App Actions"
                    >
                      <MoreVertical className="w-[22px] h-[22px] stroke-[2]" />
                    </button>

                    {showOverflowMenu && (
                      <>
                        <div
                          className="fixed inset-0 z-40"
                          onClick={() => setShowOverflowMenu(false)}
                        />
                        <div
                          className={`absolute right-0 mt-1 w-56 max-h-[min(68dvh,420px)] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar rounded-2xl shadow-xl border py-1.5 z-50 text-sm font-medium ${
                            isDarkMode
                              ? 'bg-[#233138] border-white/10 text-white'
                              : 'bg-white border-neutral-200 text-[#111b21]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setShowOverflowMenu(false);
                              setNewChatType('group');
                              setShowNewChatModal(true);
                            }}
                            className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Users className="w-4 h-4 text-[#1dab61]" />
                            <span>New group</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowOverflowMenu(false);
                              setNewChatType('channel');
                              setShowNewChatModal(true);
                            }}
                            className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Megaphone className="w-4 h-4 text-[#1dab61]" />
                            <span>New channel</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowOverflowMenu(false);
                              setIsSelectMode(true);
                            }}
                            className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                          >
                            <CheckSquare className="w-4 h-4 text-[#1dab61]" />
                            <span>Select chats</span>
                          </button>
                          {onAutoGenerateChats && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowOverflowMenu(false);
                                onAutoGenerateChats();
                              }}
                              className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                            >
                              <Sparkles className="w-4 h-4 text-[#1dab61]" />
                              <span>Auto-Generate Users &amp; Chats</span>
                            </button>
                          )}
                          {onOpenSmartCreator && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowOverflowMenu(false);
                                onOpenSmartCreator();
                              }}
                              className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                            >
                              <FileText className="w-4 h-4 text-[#0084fe]" />
                              <span>Smart Conversation Creator</span>
                            </button>
                          )}
                          {onToggleNavigationBar && (
                            <div className="px-4 py-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onToggleNavigationBar();
                                }}
                                className="w-full text-left flex items-center justify-between cursor-pointer"
                              >
                                <span className="flex items-center gap-2.5">
                                  <Layers className="w-4 h-4 text-sky-500" />
                                  <span>Navigation Buttons</span>
                                </span>
                                <span className={`text-[11px] font-bold ${showNavigationBar ? 'text-[#1dab61]' : 'text-neutral-400'}`}>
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
                                  accentHex="#1dab61"
                                />
                              )}
                            </div>
                          )}
                          {onOpenHistoryGenerator && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowOverflowMenu(false);
                                onOpenHistoryGenerator();
                              }}
                              className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                            >
                              <Sparkles className="w-4 h-4 text-[#1dab61]" />
                              <span>AI Chat Generator</span>
                            </button>
                          )}
                          {onStartGroupCall && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowOverflowMenu(false);
                                onStartGroupCall();
                              }}
                              className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                            >
                              <Video className="w-4 h-4 text-[#1dab61]" />
                              <span>Start Group Call</span>
                            </button>
                          )}
                          {onStartLiveStream && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowOverflowMenu(false);
                                onStartLiveStream();
                              }}
                              className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                            >
                              <Radio className="w-4 h-4 text-rose-500" />
                              <span>Go Live Stream</span>
                            </button>
                          )}
                          {onJoinGroup && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowOverflowMenu(false);
                                onJoinGroup();
                              }}
                              className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                            >
                              <KeyRound className="w-4 h-4 text-[#1dab61]" />
                              <span>Join Group by Code</span>
                            </button>
                          )}
                          {onJoinLiveStream && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowOverflowMenu(false);
                                onJoinLiveStream();
                              }}
                              className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                            >
                              <Radio className="w-4 h-4 text-indigo-500" />
                              <span>Join Live Stream</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setShowOverflowMenu(false);
                              setShowLinkedModal(true);
                            }}
                            className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Laptop className="w-4 h-4" />
                            <span>Linked devices</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowOverflowMenu(false);
                              setShowStarredModal(true);
                            }}
                            className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Star className="w-4 h-4" />
                            <span>Starred messages</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowOverflowMenu(false);
                              setActiveTab('settings');
                            }}
                            className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Settings className="w-4 h-4" />
                            <span>Settings &amp; Profile</span>
                          </button>
                          {onOpenHelp && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowOverflowMenu(false);
                                onOpenHelp();
                              }}
                              className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                            >
                              <HelpCircle className="w-4 h-4 text-[#007aff]" />
                              <span>Help &amp; How to Use</span>
                            </button>
                          )}
                          {onOpenAppSwitcherMenu && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowOverflowMenu(false);
                                onOpenAppSwitcherMenu();
                              }}
                              className="w-full px-4 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 border-t border-black/10 dark:border-white/10 mt-1 pt-2 cursor-pointer"
                            >
                              <Layers className="w-4 h-4 text-[#1dab61]" />
                              <span>Switch Apps (8)</span>
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Search Bar matching image_f3e3bad6.png */}
          <div className="px-4 py-1.5">
            <div
              className={`flex items-center gap-2.5 px-4 h-11 rounded-full ${
                isDarkMode ? 'bg-[#202c33] text-neutral-300' : 'bg-[#f6f5f3] text-[#54656f]'
              }`}
            >
              <Search className="w-5 h-5 shrink-0 opacity-80" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ask Meta AI or Search"
                className="flex-1 bg-transparent outline-none text-[15px] text-current placeholder-current/80 min-w-0"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Pills */}
          <div className="px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'All' },
              {
                id: 'unread',
                label: unreadFilterCount > 0 ? `Unread ${unreadFilterCount}` : 'Unread'
              },
              { id: 'favorites', label: 'Favorites' },
              { id: 'groups', label: 'Groups' },
              ...customFilters.map((f) => ({ id: f, label: f }))
            ].map((pill) => {
              const active = filter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilter(pill.id)}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold shrink-0 transition cursor-pointer ${
                    active
                      ? isDarkMode
                        ? 'bg-[#0a332c] text-[#25d366]'
                        : 'bg-[#d8fdd2] text-[#146c43]'
                      : isDarkMode
                        ? 'bg-[#202c33] text-[#8696a0]'
                        : 'bg-white border border-black/[0.1] text-[#54656f]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowAddFilterModal(true)}
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                isDarkMode
                  ? 'bg-[#202c33] text-[#8696a0]'
                  : 'bg-white border border-black/[0.1] text-[#54656f]'
              }`}
              title="Add custom filter list"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Main Scrollable Chat List */}
          <div className="flex-1 overflow-y-auto no-scrollbar pb-20">
            {/* Archived Row */}
            <button
              type="button"
              onClick={() => setShowArchivedModal(true)}
              className="w-full px-5 py-3 flex items-center gap-5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition cursor-pointer"
            >
              <Archive className="w-5 h-5 text-[#54656f] dark:text-[#8696a0] shrink-0" />
              <span className="font-semibold text-[15.5px]">Archived</span>
            </button>

            {filteredChats.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-3">
                <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
                  {chats.length === 0 ? 'No WhatsApp chats yet' : 'No chats match this filter.'}
                </p>
                <p className="text-xs text-[#667781] dark:text-[#8696a0]">
                  Customize your profile and create a new chat to get started.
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
                    onClick={() => setShowNewChatModal(true)}
                    className="px-4 py-2 bg-[#1dab61] text-white text-xs font-bold rounded-full inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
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
            ) : (
              filteredChats.map((chat) => {
                const isSelected = selectedChatIds.includes(chat.id);
                return (
                  <div
                    key={chat.id}
                    onClick={() => {
                      if (isSelectMode) {
                        handleToggleSelectChat(chat.id);
                      } else {
                        onSelectChat(chat.id);
                      }
                    }}
                    className={`px-4 py-3 flex items-center gap-3.5 cursor-pointer transition ${
                      isSelected
                        ? isDarkMode
                          ? 'bg-[#0a332c]/50'
                          : 'bg-[#d8fdd2]/40'
                        : 'hover:bg-black/[0.025] dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    {isSelectMode && (
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#1dab61] border-[#1dab61] text-white'
                            : 'border-neutral-400'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    )}

                    {renderWhatsAppAvatar(chat)}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-[16px] truncate flex items-center gap-1.5">
                          <span className="truncate">{chat.name}</span>
                          {chat.isPinned && (
                            <Pin className="w-3.5 h-3.5 text-[#667781] dark:text-[#8696a0] shrink-0" />
                          )}
                        </h3>
                        <span
                          className={`text-[12px] shrink-0 ${
                            (chat.unreadCount || 0) > 0
                              ? 'text-[#1dab61] font-semibold'
                              : 'text-[#667781] dark:text-[#8696a0]'
                          }`}
                        >
                          {chat.date}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <div className="flex items-center gap-1 text-[14px] text-[#667781] dark:text-[#8696a0] min-w-0">
                          {chat.lastMessageStatus && (
                            <span className="shrink-0">
                              {chat.lastMessageStatus === 'read' ? (
                                <CheckCheck className="w-4 h-4 text-[#34b7f1]" />
                              ) : chat.lastMessageStatus === 'delivered' ? (
                                <CheckCheck className="w-4 h-4 text-[#667781]" />
                              ) : (
                                <Check className="w-4 h-4 text-[#667781]" />
                              )}
                            </span>
                          )}
                          {chat.lastMessagePrefix && (
                            <span className="font-medium text-[#111b21] dark:text-neutral-200 shrink-0 flex items-center gap-1">
                              <span>{chat.lastMessagePrefix}</span>
                              <span className="text-[10px]">▶</span>
                            </span>
                          )}
                          <span className="truncate">{chat.lastMessage}</span>
                        </div>

                        {(chat.unreadCount || 0) > 0 && (
                          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#1dab61] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                            {chat.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Floating Stacked Meta AI + New Chat FABs (matching image_f3e3bad6.png) */}
          <div className="absolute right-4 bottom-24 flex flex-col items-center gap-3 z-20">
            {onOpenMetaAi && (
              <button
                type="button"
                onClick={onOpenMetaAi}
                className={`w-11 h-11 rounded-2xl shadow-md border flex items-center justify-center cursor-pointer active:scale-95 transition ${
                  isDarkMode ? 'bg-[#202c33] border-white/10' : 'bg-[#f7f7f7] border-black/5'
                }`}
                title="Ask Meta AI"
              >
                <MetaAISwirlIcon className="w-7 h-7" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setNewChatType('direct');
                setShowNewChatModal(true);
              }}
              className="w-14 h-14 rounded-2xl bg-[#1dab61] hover:bg-[#178f50] text-white shadow-lg flex items-center justify-center cursor-pointer active:scale-95 transition"
              title="New Chat"
            >
              <MessageSquarePlus className="w-6 h-6 stroke-[2]" />
            </button>
          </div>
        </>
      )}

      {/* ================= TAB: UPDATES (matching image_0612f313.png) ================= */}
      {activeTab === 'updates' && (
        <>
          <div className="px-4 pt-2 pb-2 flex items-center justify-between">
            <h1 className="text-[22px] font-semibold">Updates</h1>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('chats')}
                className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                title="Search"
              >
                <Search className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                title="Settings"
              >
                <MoreVertical className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-24 space-y-4 no-scrollbar">
            {/* Status Section */}
            <div className="flex items-center justify-between pt-1">
              <h2 className="text-[19px] font-semibold">Status</h2>
              <div className="flex items-center gap-2">
                {onAutoGenerateStories && (
                  <button
                    type="button"
                    onClick={onAutoGenerateStories}
                    className="px-2.5 py-1 rounded-full bg-[#1dab61]/15 text-[#146c43] dark:text-[#25d366] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    title="Auto-generate friend statuses"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Auto Friends</span>
                  </button>
                )}
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    isDarkMode ? 'bg-[#202c33]' : 'bg-[#f2f2f2]'
                  }`}
                >
                  <Lock className="w-4 h-4 text-[#54656f] dark:text-[#8696a0]" />
                </div>
              </div>
            </div>

            {/* Add Status Card matching image_0612f313.png */}
            <button
              type="button"
              onClick={() => onCreateStory?.()}
              className={`w-full p-3.5 rounded-2xl border flex items-center gap-3.5 text-left transition cursor-pointer ${
                isDarkMode
                  ? 'bg-[#111b21] border-white/15 hover:bg-[#182229]'
                  : 'bg-white border-black/15 hover:bg-neutral-50'
              }`}
            >
              <div className="relative shrink-0">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-12 h-12 rounded-full object-cover"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-5.5 h-5.5 rounded-full bg-[#1dab61] text-white border-2 border-white dark:border-[#111b21] flex items-center justify-center">
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <span className="font-semibold text-[16px] block">Add status</span>
                <span className="text-[13px] text-[#667781] dark:text-[#8696a0]">
                  Last photo you took?
                </span>
              </div>
            </button>

            {/* Active Stories */}
            {stories.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#667781] dark:text-[#8696a0]">
                  Recent updates ({stories.length})
                </span>
                {stories.map((st, idx) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-3 py-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectStory?.(idx)}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div
                        className={`p-[2px] rounded-full shrink-0 ${
                          st.isViewed
                            ? 'bg-neutral-300 dark:bg-neutral-700'
                            : 'bg-[#1dab61]'
                        }`}
                      >
                        <img
                          src={st.user.avatar}
                          alt={st.user.name}
                          className="w-11 h-11 rounded-full object-cover border-2 border-white dark:border-[#0b141a]"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="font-semibold text-[15px] block truncate">
                          {st.isMine ? 'My status' : st.user.name}
                        </span>
                        <span className="text-[12.5px] text-[#667781] dark:text-[#8696a0] block truncate">
                          {st.timeAgo} · {st.viewsCount ?? 0} views
                        </span>
                      </div>
                    </button>
                    {onDeleteStory && (
                      <button
                        type="button"
                        onClick={() => onDeleteStory(st.id)}
                        className="p-2 rounded-full text-red-500 hover:bg-red-500/10 cursor-pointer"
                        title="Delete status"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Channels Section matching image_0612f313.png */}
            <div className="pt-2 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[19px] font-semibold">Channels</h2>
                <button
                  type="button"
                  onClick={() => {
                    setNewChatType('channel');
                    setShowNewChatModal(true);
                  }}
                  className="text-xs font-bold text-[#1dab61] flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New channel</span>
                </button>
              </div>

              {channelChats.length === 0 ? (
                <p className="text-xs text-[#667781] dark:text-[#8696a0]">
                  No channels yet. Tap New channel to create one.
                </p>
              ) : (
                channelChats.map((ch) => (
                  <div
                    key={ch.id}
                    onClick={() => onSelectChat(ch.id)}
                    className="flex items-center gap-3.5 py-1.5 cursor-pointer hover:opacity-85 transition"
                  >
                    <img
                      src={ch.avatarUrl || currentUser.avatar}
                      alt={ch.name}
                      className="w-12 h-12 rounded-full object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-[15.5px] truncate">{ch.name}</h3>
                        <span className="text-[12px] text-[#1dab61] font-medium shrink-0">
                          {ch.date}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-[13.5px] text-[#667781] dark:text-[#8696a0] truncate flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                          <span className="truncate">{ch.lastMessage}</span>
                        </p>
                        {(ch.unreadCount || 0) > 0 && (
                          <span className="min-w-[22px] h-5.5 px-1.5 rounded-full bg-[#1dab61] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                            {ch.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Stacked Pencil + Camera+ FABs on Updates tab matching image_0612f313.png */}
          <div className="absolute right-4 bottom-24 flex flex-col items-center gap-3 z-20">
            <button
              type="button"
              onClick={() => setShowTextStatusModal(true)}
              className={`w-11 h-11 rounded-2xl shadow-md flex items-center justify-center cursor-pointer ${
                isDarkMode ? 'bg-[#202c33] text-white' : 'bg-[#f1f2f4] text-[#111b21]'
              }`}
              title="Write text status"
            >
              <Edit2 className="w-4.5 h-4.5" />
            </button>
            <button
              type="button"
              onClick={() => onCreateStory?.()}
              className="w-14 h-14 rounded-2xl bg-[#1dab61] hover:bg-[#178f50] text-white shadow-lg flex items-center justify-center cursor-pointer"
              title="Add photo/video status"
            >
              <Camera className="w-6 h-6" />
            </button>
          </div>
        </>
      )}

      {/* ================= TAB: COMMUNITIES ================= */}
      {activeTab === 'communities' && (
        <div className="flex-1 overflow-y-auto px-4 pt-3 pb-24 space-y-4 no-scrollbar">
          <div className="flex items-center justify-between">
            <h1 className="text-[22px] font-semibold">Communities</h1>
            <button
              type="button"
              onClick={() => {
                setNewChatType('group');
                setShowNewChatModal(true);
              }}
              className="px-3 py-1.5 rounded-full bg-[#1dab61] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New group</span>
            </button>
          </div>
          {chats
            .filter((c) => c.isGroup)
            .map((grp) => (
              <div
                key={grp.id}
                onClick={() => onSelectChat(grp.id)}
                className={`p-3.5 rounded-2xl border flex items-center gap-3.5 cursor-pointer ${
                  isDarkMode ? 'bg-[#111b21] border-white/10' : 'bg-white border-black/10'
                }`}
              >
                {renderWhatsAppAvatar(grp)}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-[15.5px] truncate">{grp.name}</h3>
                  <p className="text-xs text-[#667781] dark:text-[#8696a0] truncate">
                    {grp.groupMembers?.length || 3} members · {grp.lastMessage}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#667781]" />
              </div>
            ))}
        </div>
      )}

      {/* ================= TAB: CALLS ================= */}
      {activeTab === 'calls' && (
        <div className="flex-1 overflow-y-auto px-4 pt-3 pb-24 space-y-3 no-scrollbar">
          <div className="flex items-center justify-between">
            <h1 className="text-[22px] font-semibold">Calls</h1>
            {onStartGroupCall && (
              <button
                type="button"
                onClick={onStartGroupCall}
                className="px-3 py-1.5 rounded-full bg-[#1dab61] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Video className="w-3.5 h-3.5" />
                <span>Group Call</span>
              </button>
            )}
          </div>
          {regularAndGroupChats.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between py-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                {renderWhatsAppAvatar(c)}
                <div className="min-w-0">
                  <span className="font-semibold text-[15.5px] block truncate">{c.name}</span>
                  <span className="text-xs text-[#667781] dark:text-[#8696a0]">{c.date}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveCallOverlay({ name: c.name, isVideo: false })}
                  className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#1dab61] cursor-pointer"
                >
                  <Phone className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCallOverlay({ name: c.name, isVideo: true })}
                  className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#1dab61] cursor-pointer"
                >
                  <Video className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ================= TAB: SETTINGS ================= */}
      {activeTab === 'settings' && (
        <div className="flex-1 overflow-y-auto no-scrollbar pb-20">
          <WhatsAppSettingsTab
            currentUser={currentUser}
            isDarkMode={isDarkMode}
            onToggleDarkMode={onToggleDarkMode}
            themePreference={themePreference}
            onSetThemePreference={onSetThemePreference}
            soundEnabled={soundEnabled}
            onToggleSound={onToggleSound}
            onSwitchApp={() => onSwitchApp('tiktok_android')}
            onOpenAppSwitcher={() => onOpenAppSwitcherMenu?.()}
            isPhoneScreenFit={isPhoneScreenFit}
            onTogglePhoneScreenFit={onTogglePhoneScreenFit}
            authUser={authUser}
            onOpenWallet={onOpenWallet}
            onOpenAdmin={onOpenAdmin}
            onOpenProfile={onOpenProfile}
            onUpdatePersonalAvatar={onUpdatePersonalAvatar}
            onUpdatePersonalProfile={onUpdatePersonalProfile}
            appType="whatsapp_android"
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
        </div>
      )}

      {/* ================= BOTTOM 4-TAB BAR (matching image_f3e3bad6.png) ================= */}
      <div
        className={`shrink-0 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around border-t z-20 ${
          isDarkMode
            ? 'bg-[#0b141a] border-white/[0.06] text-white'
            : 'bg-white border-black/[0.06] text-[#111b21]'
        }`}
      >
        {[
          {
            id: 'chats' as const,
            label: 'Chats',
            icon: MessageSquare,
            badge: totalUnreadChats > 0 ? String(totalUnreadChats) : undefined
          },
          {
            id: 'updates' as const,
            label: 'Updates',
            icon: CircleDot,
            dot: stories.some((s) => !s.isViewed) || channelChats.some((c) => (c.unreadCount || 0) > 0)
          },
          {
            id: 'communities' as const,
            label: 'Communities',
            icon: Users
          },
          {
            id: 'calls' as const,
            label: 'Calls',
            icon: Phone
          }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="flex flex-col items-center justify-center gap-1 py-0.5 flex-1 cursor-pointer"
            >
              <div
                className={`relative px-5 py-1 rounded-full transition ${
                  active
                    ? isDarkMode
                      ? 'bg-[#0a332c] text-[#25d366]'
                      : 'bg-[#d8fdd2] text-[#146c43]'
                    : 'text-[#54656f] dark:text-[#8696a0]'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
                {tab.badge && (
                  <span className="absolute -top-0.5 right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#1dab61] text-white text-[10px] font-bold flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
                {tab.dot && (
                  <span className="absolute top-0.5 right-3 w-2.5 h-2.5 rounded-full bg-[#1dab61] border-2 border-white dark:border-[#0b141a]" />
                )}
              </div>
              <span
                className={`text-[12px] leading-tight ${
                  active ? 'font-bold' : 'font-medium text-[#54656f] dark:text-[#8696a0]'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* ================= NEW CHAT / GROUP / CHANNEL MODAL ================= */}
      {showNewChatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div
            className={`w-full max-w-sm rounded-3xl p-5 space-y-3 border shadow-2xl max-h-[85vh] overflow-y-auto no-scrollbar ${
              isDarkMode ? 'bg-[#111b21] border-white/10 text-white' : 'bg-white border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-2">
              <h3 className="font-bold text-base">Create on WhatsApp</h3>
              <button type="button" onClick={() => setShowNewChatModal(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['direct', 'group', 'channel'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setNewChatType(t)}
                  className={`py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                    newChatType === t
                      ? 'bg-[#1dab61] text-white'
                      : isDarkMode
                        ? 'bg-[#202c33] text-neutral-300'
                        : 'bg-neutral-100 text-neutral-600'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <form onSubmit={handleCreateSubmit} className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full overflow-hidden bg-neutral-200 dark:bg-[#202c33] flex items-center justify-center shrink-0">
                  {newChatAvatar ? (
                    <img src={newChatAvatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <UserIcon className="w-6 h-6 text-neutral-500" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => newChatAvatarInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-[#1dab61]/15 text-[#1dab61] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload photo</span>
                </button>
                <input
                  ref={newChatAvatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleNewChatAvatarUpload}
                  className="hidden"
                />
              </div>

              <input
                type="text"
                required
                value={newChatName}
                onChange={(e) => setNewChatName(e.target.value)}
                placeholder={
                  newChatType === 'group'
                    ? 'Group name'
                    : newChatType === 'channel'
                      ? 'Channel name'
                      : 'Contact name or phone'
                }
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                  isDarkMode ? 'bg-[#202c33] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
              />

              {newChatType === 'group' && (
                <>
                  <input
                    type="text"
                    value={newGroupTopic}
                    onChange={(e) => setNewGroupTopic(e.target.value)}
                    placeholder="Group topic"
                    className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${
                      isDarkMode ? 'bg-[#202c33] border-white/10' : 'bg-neutral-50 border-neutral-200'
                    }`}
                  />
                  <label className="flex items-center justify-between text-xs font-semibold">
                    <span>Narrated Voice Notes</span>
                    <input
                      type="checkbox"
                      checked={newGroupVoiceNotes}
                      onChange={(e) => setNewGroupVoiceNotes(e.target.checked)}
                      className="accent-[#1dab61]"
                    />
                  </label>
                  <MemberManager
                    members={newGroupMembers}
                    onChange={setNewGroupMembers}
                    label="Group Members"
                    accent="emerald"
                  />
                </>
              )}

              {newChatType === 'channel' && (
                <>
                  <textarea
                    rows={2}
                    value={newChannelDesc}
                    onChange={(e) => setNewChannelDesc(e.target.value)}
                    placeholder="Channel description"
                    className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${
                      isDarkMode ? 'bg-[#202c33] border-white/10' : 'bg-neutral-50 border-neutral-200'
                    }`}
                  />
                  <MemberManager
                    members={newGroupMembers}
                    onChange={setNewGroupMembers}
                    label="Channel Contributors"
                    accent="emerald"
                  />
                </>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#1dab61] text-white text-sm font-bold cursor-pointer"
              >
                Create
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Custom Filter Modal */}
      {showAddFilterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto overscroll-contain">
          <div
            className={`w-full max-w-xs max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar rounded-3xl p-5 space-y-3 border ${
              isDarkMode ? 'bg-[#111b21] border-white/10 text-white' : 'bg-white border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">New Filter List</h3>
              <button type="button" onClick={() => setShowAddFilterModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={newFilterName}
              onChange={(e) => setNewFilterName(e.target.value)}
              placeholder="List name (e.g. Work)"
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                isDarkMode ? 'bg-[#202c33] border-white/10' : 'bg-neutral-50 border-neutral-200'
              }`}
            />
            <button
              type="button"
              onClick={() => {
                if (!newFilterName.trim()) return;
                setCustomFilters((p) => [...p, newFilterName.trim()]);
                setFilter(newFilterName.trim());
                setNewFilterName('');
                setShowAddFilterModal(false);
              }}
              className="w-full py-2 rounded-xl bg-[#1dab61] text-white text-xs font-bold cursor-pointer"
            >
              Add List
            </button>
          </div>
        </div>
      )}

      {/* Text Status Modal */}
      {showTextStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar rounded-3xl p-5 bg-[#128c7e] text-white space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm">Post Text Status</span>
              <button type="button" onClick={() => setShowTextStatusModal(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              rows={4}
              value={textStatusInput}
              onChange={(e) => setTextStatusInput(e.target.value)}
              placeholder="Type a status..."
              className="w-full bg-white/15 rounded-2xl p-3 text-white placeholder-white/70 outline-none text-base"
            />
            <button
              type="button"
              onClick={() => {
                setShowTextStatusModal(false);
                setTextStatusInput('');
                onCreateStory?.();
              }}
              className="w-full py-2.5 rounded-xl bg-white text-[#128c7e] font-bold text-sm cursor-pointer"
            >
              Continue to Status Studio
            </button>
          </div>
        </div>
      )}

      {/* Simple Utility Modals */}
      {(showArchivedModal || showLinkedModal || showStarredModal) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto overscroll-contain">
          <div
            className={`w-full max-w-xs max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar rounded-3xl p-5 space-y-3 border ${
              isDarkMode ? 'bg-[#111b21] border-white/10 text-white' : 'bg-white border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {showArchivedModal ? 'Archived Chats' : showLinkedModal ? 'Linked Devices' : 'Starred Messages'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowArchivedModal(false);
                  setShowLinkedModal(false);
                  setShowStarredModal(false);
                }}
                className="cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#667781] dark:text-[#8696a0]">
              {showArchivedModal
                ? 'No archived chats currently hidden.'
                : showLinkedModal
                  ? 'Android Web & Desktop Sync active.'
                  : 'Tap and hold any message inside a chat to bookmark or edit details.'}
            </p>
          </div>
        </div>
      )}

      {activeCallOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-xs rounded-3xl p-6 bg-[#0b141a] text-white text-center space-y-4 border border-white/10">
            <div className="w-16 h-16 rounded-full bg-[#1dab61]/20 text-[#1dab61] flex items-center justify-center mx-auto">
              {activeCallOverlay.isVideo ? <Video className="w-7 h-7" /> : <Phone className="w-7 h-7" />}
            </div>
            <div>
              <h3 className="font-bold text-lg">{activeCallOverlay.name}</h3>
              <p className="text-xs text-[#8696a0] mt-1">
                {activeCallOverlay.isVideo ? 'WhatsApp Video Calling...' : 'WhatsApp Voice Calling...'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveCallOverlay(null)}
              className="w-12 h-12 rounded-full bg-red-500 text-white flex items-center justify-center mx-auto cursor-pointer"
            >
              <Phone className="w-5 h-5 rotate-135" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
