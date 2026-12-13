import React, { useState, useRef } from 'react';
import { TikTokChat, AppType, AuthUser, ThemePreference, User, TikTokProfilePost, NavButtonKey, NavButtonStyle } from '../types';
import { TikTokProfileState, INITIAL_TIKTOK_POSTS } from '../data/tiktokData';
import { AVATARS } from '../data/initialData';
import { ConfirmModal } from './ConfirmModal';
import {
  UserPlus,
  Search,
  ChevronDown,
  ChevronRight,
  Users,
  Heart,
  Inbox as InboxIcon,
  Home,
  User as UserIcon,
  Calendar,
  Share2,
  Menu,
  Lock,
  Bookmark,
  Repeat2,
  Grid,
  Play,
  Plus,
  Trash2,
  Sparkles,
  Layers,
  Moon,
  Sun,
  Smartphone,
  Shield,
  Coins,
  LogOut,
  X,
  Upload,
  KeyRound,
  Laptop,
  Edit3,
  Pin,
  Eye,
  CheckSquare,
  Video,
  Image as ImageIcon,
  Shuffle,
  FileText,
  HelpCircle
} from 'lucide-react';
import { showToast } from '../utils/toast';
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
import { generateAutoTikTokPosts } from '../utils/autoGenerators';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';

function parseViewsCount(raw: string): number {
  const s = String(raw || '0').trim().toUpperCase();
  if (!s) return 0;
  if (s.endsWith('M')) {
    const n = parseFloat(s.slice(0, -1));
    return Number.isFinite(n) ? Math.round(n * 1_000_000) : 0;
  }
  if (s.endsWith('K')) {
    const n = parseFloat(s.slice(0, -1));
    return Number.isFinite(n) ? Math.round(n * 1_000) : 0;
  }
  const n = parseInt(s.replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(n) ? n : 0;
}

function formatViewsCount(num: number): string {
  const safe = Math.max(0, Math.round(num));
  if (safe >= 1_000_000) {
    return `${(safe / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (safe >= 1000) {
    return `${(safe / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(safe);
}

interface TikTokInboxViewProps {
  chats: TikTokChat[];
  profile: TikTokProfileState;
  onUpdateProfile: (updates: Partial<TikTokProfileState>) => void;
  activeTab: 'inbox' | 'profile';
  onChangeTab: (tab: 'inbox' | 'profile') => void;
  currentUser?: User;
  onSelectChat: (chatId: string) => void;
  onDeleteChat?: (chatId: string) => void;
  onTogglePinChat?: (chatId: string) => void;
  onCreateChat?: (
    name: string,
    handle: string,
    avatarUrl: string,
    groupOptions?: {
      isGroup: boolean;
      groupTopic?: string;
      groupMembers?: User[];
      voiceNotesEnabled?: boolean;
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
  onOpenAccountProfile?: () => void;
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

export const TikTokInboxView: React.FC<TikTokInboxViewProps> = ({
  chats,
  profile,
  onUpdateProfile,
  activeTab,
  onChangeTab,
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
  onOpenAccountProfile,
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDotOn, setActiveDotOn] = useState(true);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [profileSubTab, setProfileSubTab] = useState<'grid' | 'private' | 'repost' | 'saved' | 'liked'>('grid');
  const [isProfileScrolled, setIsProfileScrolled] = useState(false);

  // Edit TikTok Profile modal
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [draftProfile, setDraftProfile] = useState<TikTokProfileState>(profile);
  const [syncProfileAcrossApps, setSyncProfileAcrossApps] = useState(false);
  const profileAvatarInputRef = useRef<HTMLInputElement>(null);

  // TikTok Profile Posts Management (Add photo/video, View Count editor, Max 3 Pin, Select & Delete)
  const [isSelectingPosts, setIsSelectingPosts] = useState(false);
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [draftPostViews, setDraftPostViews] = useState('');
  const [draftPostCaption, setDraftPostCaption] = useState('');
  const [draftPostPinned, setDraftPostPinned] = useState(false);

  const [showAddPostModal, setShowAddPostModal] = useState(false);
  const [addPostMediaUrl, setAddPostMediaUrl] = useState('');
  const [addPostMediaType, setAddPostMediaType] = useState<'image' | 'video'>('image');
  const [addPostViews, setAddPostViews] = useState('128');
  const [addPostCaption, setAddPostCaption] = useState('');
  const [addPostPinned, setAddPostPinned] = useState(false);
  const addPostMediaInputRef = useRef<HTMLInputElement>(null);

  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // New Chat / Group modal
  const [showNewModal, setShowNewModal] = useState(false);
  const [newMode, setNewMode] = useState<'direct' | 'group'>('direct');
  const [newName, setNewName] = useState('');
  const [newHandle, setNewHandle] = useState('');
  const [newAvatar, setNewAvatar] = useState('');
  const [newTopic, setNewTopic] = useState(SAMPLE_GROUP_TOPICS[0]);
  const [newVoiceNotes, setNewVoiceNotes] = useState(true);
  const [newMembers, setNewMembers] = useState<User[]>(() => generateRandomGroupMembers(4));
  const newAvatarInputRef = useRef<HTMLInputElement>(null);

  useDeviceBackHandler(
    Boolean(pendingConfirm),
    () => {
      setPendingConfirm(null);
    },
    BACK_PRIORITY.CONFIRM_DIALOG
  );

  useDeviceBackHandler(
    Boolean(
      showNewModal ||
        showEditProfile ||
        showAddPostModal ||
        activePostId !== null ||
        showHeaderMenu ||
        isSelectingPosts ||
        searchOpen
    ),
    () => {
      if (showNewModal) {
        setShowNewModal(false);
      } else if (showEditProfile) {
        setShowEditProfile(false);
      } else if (showAddPostModal) {
        setShowAddPostModal(false);
      } else if (activePostId !== null) {
        setActivePostId(null);
      } else if (showHeaderMenu) {
        setShowHeaderMenu(false);
      } else if (isSelectingPosts) {
        setIsSelectingPosts(false);
        setSelectedPostIds([]);
      } else if (searchOpen) {
        setSearchOpen(false);
        setSearchQuery('');
      }
    },
    BACK_PRIORITY.INBOX_SUBMODAL
  );

  const totalUnread = chats.reduce((sum, c) => sum + (c.unreadCount || 0), 0);

  const filteredChats = chats
    .filter((chat) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        chat.name.toLowerCase().includes(q) ||
        chat.lastMessage.toLowerCase().includes(q) ||
        (chat.handle || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)));

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'profile' | 'newChat'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 360, 0.85);
      if (target === 'profile') setDraftProfile((prev) => ({ ...prev, avatarUrl: dataUrl }));
      else setNewAvatar(dataUrl);
    } catch {
      showToast('Could not read image', '⚠️');
    }
    e.target.value = '';
  };

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !onCreateChat) return;
    onCreateChat(
      newName.trim(),
      newHandle.trim() || `@${newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
      newAvatar,
      newMode === 'group'
        ? {
            isGroup: true,
            groupTopic: newTopic.trim() || SAMPLE_GROUP_TOPICS[0],
            groupMembers: newMembers,
            voiceNotesEnabled: newVoiceNotes
          }
        : { isGroup: false }
    );
    setShowNewModal(false);
    setNewName('');
    setNewHandle('');
    setNewAvatar('');
  };

  const storyBubbles = [
    {
      id: 's1',
      label: chats[2]?.name || 'dollar wané...',
      avatar: chats[2]?.avatarUrl || AVATARS.rec3,
      ring: 'from-[#25f4ee] to-[#fe2c55]',
      chatId: chats[2]?.id
    },
    {
      id: 's2',
      label: chats[1]?.name || 'nellycali',
      avatar: chats[1]?.avatarUrl || AVATARS.rec2,
      ring: 'from-[#fe2c55] to-[#ff7b54]',
      chatId: chats[1]?.id
    },
    {
      id: 's3',
      label: 'Tio',
      avatar: AVATARS.tio,
      ring: 'from-[#25f4ee] to-[#20d5ec]',
      chatId: chats[3]?.id
    },
    {
      id: 's4',
      label: 'Paska',
      avatar: AVATARS.paska,
      ring: 'from-[#fe2c55] to-[#25f4ee]',
      chatId: chats[4]?.id
    }
  ];

  const posts: TikTokProfilePost[] = profile.posts ?? INITIAL_TIKTOK_POSTS;
  const pinnedCount = posts.filter((p) => p.pinned).length;
  const sortedPosts = [...posts.filter((p) => p.pinned), ...posts.filter((p) => !p.pinned)];
  const activePost = posts.find((p) => p.id === activePostId) || null;

  const openPostViewer = (post: TikTokProfilePost) => {
    setActivePostId(post.id);
    setDraftPostViews(post.views);
    setDraftPostCaption(post.caption || '');
    setDraftPostPinned(Boolean(post.pinned));
  };

  const handleUploadNewPostMedia = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('video/')) {
      setAddPostMediaType('video');
      if (file.size <= 3.5 * 1024 * 1024) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (typeof ev.target?.result === 'string') {
            setAddPostMediaUrl(ev.target.result);
          }
        };
        reader.readAsDataURL(file);
      } else {
        setAddPostMediaUrl(URL.createObjectURL(file));
        showToast('Large video loaded for preview in this session', '🎬');
      }
    } else {
      setAddPostMediaType('image');
      try {
        const dataUrl = await compressImageFileToDataUrl(file, 720, 0.85);
        setAddPostMediaUrl(dataUrl);
      } catch {
        showToast('Could not read image', '⚠️');
      }
    }
    e.target.value = '';
  };

  const handlePublishNewPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addPostMediaUrl.trim()) {
      showToast('Please select a photo or video first', '⚠️');
      return;
    }
    if (addPostPinned && pinnedCount >= 3) {
      showToast('You can only pin up to 3 posts in TikTok', '📌');
      return;
    }
    const newPost: TikTokProfilePost = {
      id: `tt-post-${Date.now()}`,
      mediaUrl: addPostMediaUrl.trim(),
      mediaType: addPostMediaType,
      views: addPostViews.trim() || '1',
      pinned: addPostPinned,
      caption: addPostCaption.trim() || undefined
    };
    onUpdateProfile({ posts: [newPost, ...posts] });
    setAddPostMediaUrl('');
    setAddPostCaption('');
    setAddPostViews('128');
    setAddPostPinned(false);
    setShowAddPostModal(false);
    showToast(addPostPinned ? 'Posted & pinned to profile!' : 'Posted to profile grid!', '🎬');
  };

  const handleSavePostEdits = () => {
    if (!activePost) return;
    if (draftPostPinned && !activePost.pinned && pinnedCount >= 3) {
      showToast('You can only pin up to 3 posts in TikTok', '📌');
      return;
    }
    const next = posts.map((p) =>
      p.id === activePost.id
        ? {
            ...p,
            views: draftPostViews.trim() || '0',
            caption: draftPostCaption.trim() || undefined,
            pinned: draftPostPinned
          }
        : p
    );
    onUpdateProfile({ posts: next });
    setActivePostId(null);
    showToast('Post views & settings updated!', '✅');
  };

  const handleAutoGeneratePosts = (count = 3) => {
    const generated = generateAutoTikTokPosts(
      count,
      posts.map((p) => p.mediaUrl)
    );
    onUpdateProfile({ posts: [...generated, ...posts] });
    showToast(`Auto-generated ${generated.length} new posts for your account!`, '✨');
  };

  return (
    <div
      className={`flex-1 flex flex-col h-full select-none overflow-hidden relative font-sans transition-colors ${
        isDarkMode ? 'bg-[#000000] text-white' : 'bg-white text-[#161823]'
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
            1:53 <span className="text-xs">🌙</span>
          </span>
          <div className="flex items-center gap-1.5">
            <div className="flex items-end gap-0.5 h-3">
              <span className={`w-1 h-1.5 rounded-xs ${isDarkMode ? 'bg-white' : 'bg-black'}`} />
              <span className={`w-1 h-2 rounded-xs ${isDarkMode ? 'bg-white' : 'bg-black'}`} />
              <span className={`w-1 h-2.5 rounded-xs ${isDarkMode ? 'bg-white' : 'bg-black'}`} />
              <span className={`w-1 h-3 rounded-xs ${isDarkMode ? 'bg-white/40' : 'bg-black/30'}`} />
            </div>
            <svg className="w-4 h-4 fill-current ml-0.5" viewBox="0 0 24 24">
              <path d="M12 4C7.31 4 3.07 5.9 0 8.98L12 21 24 8.98A16.88 16.88 0 0 0 12 4z" />
            </svg>
            <div className="w-6 h-3 rounded-xs border border-red-400 p-0.5 flex items-center ml-0.5">
              <div className="w-2/5 h-full rounded-[1px] bg-[#ff2c55]" />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profile' ? (
        /* ==================== TIKTOK PROFILE TAB ==================== */
        <>
          {/* Fixed Profile Top Bar (shows centered displayName + 9+ on scroll) */}
          <div
            className={`px-4 ${
              showStatusBar ? 'pt-2 pb-1.5' : 'pt-[max(0.85rem,env(safe-area-inset-top))] pb-1.5'
            } flex items-center justify-between relative shrink-0 z-20`}
          >
            <button
              type="button"
              onClick={() => {
                setNewMode('direct');
                setShowNewModal(true);
              }}
              className="p-1.5 cursor-pointer hover:opacity-75 z-10"
              title="Add friend / New DM"
            >
              <UserPlus className="w-5.5 h-5.5 stroke-[2]" />
            </button>

            <div
              onClick={() => {
                setDraftProfile({
                  ...profile,
                  displayName: profile.displayName || currentUser?.name || DEFAULT_PROFILE_NAME,
                  avatarUrl: profile.avatarUrl || currentUser?.avatar || getRandomAvatarUrl()
                });
                setShowEditProfile(true);
              }}
              className={`absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 cursor-pointer transition-all duration-150 ${
                isProfileScrolled ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1 pointer-events-none'
              }`}
            >
              <span className="font-extrabold text-[16px] tracking-tight truncate max-w-[140px]">
                {profile.displayName || currentUser?.name || DEFAULT_PROFILE_NAME}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#fe2c55] text-white text-[10px] font-extrabold leading-none">
                9+
              </span>
            </div>

            <div className="flex items-center gap-3 relative z-10">
              <button
                type="button"
                onClick={onOpenAppSwitcher}
                className="p-1.5 cursor-pointer hover:opacity-75"
                title="Switch Apps"
              >
                <Calendar className="w-5 h-5 stroke-[1.9]" />
              </button>
              <button
                type="button"
                onClick={() => showToast('Profile link copied to clipboard', '🔗')}
                className="p-1.5 cursor-pointer hover:opacity-75"
                title="Share Profile"
              >
                <Share2 className="w-5 h-5 stroke-[1.9]" />
              </button>
              <button
                type="button"
                onClick={() => setShowHeaderMenu((p) => !p)}
                className="p-1.5 cursor-pointer hover:opacity-75"
                title="Settings & Menu"
              >
                <Menu className="w-5.5 h-5.5 stroke-[2]" />
              </button>
            </div>
          </div>

          <div
            onScroll={(e) => {
              const scrolled = e.currentTarget.scrollTop > 110;
              if (scrolled !== isProfileScrolled) setIsProfileScrolled(scrolled);
            }}
            className="flex-1 overflow-y-auto pb-20 no-scrollbar"
          >

          {/* Profile Avatar & Floating Thought Bubble */}
          <div className="flex flex-col items-center px-6 pt-3 pb-3 text-center">
            <div className="relative mt-4 mb-2">
              <button
                type="button"
                onClick={() => {
                  setDraftProfile(profile);
                  setShowEditProfile(true);
                }}
                className={`absolute -top-6 left-1/2 -translate-x-1/2 px-3 py-1 rounded-2xl text-xs font-medium shadow-md border whitespace-nowrap cursor-pointer z-10 ${
                  isDarkMode
                    ? 'bg-[#2c2c2e] text-white border-white/10'
                    : 'bg-white text-neutral-700 border-neutral-200'
                }`}
              >
                {profile.noteText || "What's up?"}
              </button>

              <div
                onClick={() => {
                  setDraftProfile({
                    ...profile,
                    displayName: profile.displayName || currentUser?.name || DEFAULT_PROFILE_NAME,
                    avatarUrl: profile.avatarUrl || currentUser?.avatar || getRandomAvatarUrl()
                  });
                  setShowEditProfile(true);
                }}
                className="w-22 h-22 rounded-full overflow-hidden border border-black/10 dark:border-white/10 cursor-pointer shadow-xs"
              >
                <img
                  src={profile.avatarUrl || currentUser?.avatar || AVATARS.rec1}
                  alt={profile.displayName || currentUser?.name || DEFAULT_PROFILE_NAME}
                  className="w-full h-full object-cover"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setDraftProfile({
                    ...profile,
                    displayName: profile.displayName || currentUser?.name || DEFAULT_PROFILE_NAME,
                    avatarUrl: profile.avatarUrl || currentUser?.avatar || getRandomAvatarUrl()
                  });
                  setShowEditProfile(true);
                }}
                className="absolute bottom-0 right-0 w-6.5 h-6.5 rounded-full bg-[#20d5ec] text-white flex items-center justify-center border-2 border-white dark:border-black shadow-xs cursor-pointer"
                title="Change profile picture"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenAppSwitcher()}
              className="flex items-center gap-1 font-bold text-[17px] mt-1 cursor-pointer"
              title="Tap to switch apps"
            >
              <span>{profile.displayName || currentUser?.name || DEFAULT_PROFILE_NAME}</span>
              <ChevronDown className="w-4 h-4 opacity-70" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#fe2c55]" />
            </button>
            <span className="text-[13px] text-[#8e8e93]">{profile.handle}</span>

            {/* Counts Row */}
            <div className="flex items-center justify-center gap-6 mt-3 tabular-nums">
              <div className="flex flex-col items-center">
                <span className="font-bold text-[16px]">{profile.followingCount}</span>
                <span className="text-[12px] text-[#8e8e93]">Following</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="font-bold text-[16px]">{profile.followersCount}</span>
                <span className="text-[12px] text-[#8e8e93]">Followers</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="font-bold text-[16px]">{profile.likesCount}</span>
                <span className="text-[12px] text-[#8e8e93]">Likes</span>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-3">
              <button
                type="button"
                onClick={() => {
                  setDraftProfile({
                    ...profile,
                    displayName: profile.displayName || currentUser?.name || DEFAULT_PROFILE_NAME,
                    avatarUrl: profile.avatarUrl || currentUser?.avatar || getRandomAvatarUrl()
                  });
                  setShowEditProfile(true);
                }}
                className={`px-6 py-1.5 rounded-md text-xs font-bold cursor-pointer transition ${
                  isDarkMode ? 'bg-[#1c1c1e] text-white' : 'bg-[#f1f1f2] text-black hover:bg-[#e5e5e7]'
                }`}
              >
                Edit Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextAvatar = getRandomAvatarUrl(
                    profile.avatarUrl ? [profile.avatarUrl] : []
                  );
                  onUpdateProfile({ avatarUrl: nextAvatar });
                  if (onUpdatePersonalProfile) {
                    onUpdatePersonalProfile({ avatar: nextAvatar });
                  } else {
                    showToast('Random profile picture applied', '🎲');
                  }
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
                  isDarkMode ? 'bg-[#1c1c1e] text-white hover:bg-[#2c2c2e]' : 'bg-[#f1f1f2] text-black hover:bg-[#e5e5e7]'
                }`}
                title="Use random profile image"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Random</span>
              </button>
            </div>

            {/* Bio */}
            <div className="mt-3 space-y-0.5 text-[12.5px] leading-snug">
              {profile.bioLines.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          </div>

          {/* 5 Profile Sub-tabs (Sticky on scroll) */}
          <div
            className={`sticky top-0 z-10 grid grid-cols-5 border-b mt-2 ${
              isDarkMode ? 'bg-[#000000] border-white/10' : 'bg-white border-neutral-200'
            }`}
          >
            {[
              { id: 'grid', Icon: Grid },
              { id: 'private', Icon: Lock },
              { id: 'repost', Icon: Repeat2 },
              { id: 'saved', Icon: Bookmark },
              { id: 'liked', Icon: Heart }
            ].map(({ id, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setProfileSubTab(id as any)}
                className={`py-2.5 flex items-center justify-center border-b-2 transition cursor-pointer ${
                  profileSubTab === id
                    ? isDarkMode
                      ? 'border-white text-white'
                      : 'border-black text-black'
                    : 'border-transparent text-[#8e8e93]'
                }`}
              >
                <Icon className="w-4.5 h-4.5" />
              </button>
            ))}
          </div>

          {/* Profile Grid Controls: + Add, Auto Generate, Pinned Counter (Max 3), Select/Delete */}
          <div className="px-3 py-2 flex items-center justify-between gap-2 border-b border-neutral-100 dark:border-white/5 flex-wrap">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowAddPostModal(true)}
                className="px-2.5 py-1 rounded-lg bg-[#fe2c55] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:opacity-90 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Post</span>
              </button>
              <button
                type="button"
                onClick={() => handleAutoGeneratePosts(3)}
                className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#25f4ee]/20 to-[#fe2c55]/20 text-[#fe2c55] text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:opacity-90 transition"
                title="Auto-generate 3 posts for your account"
              >
                <Sparkles className="w-3 h-3" />
                <span>Auto Post</span>
              </button>
              <span className="text-[11px] font-semibold text-[#8e8e93]">
                Pinned: {pinnedCount}/3
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {isSelectingPosts && selectedPostIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const count = selectedPostIds.length;
                    setPendingConfirm({
                      title: 'Delete Selected Posts?',
                      message: `Are you sure you want to delete ${count} selected post(s) from your TikTok profile?`,
                      confirmLabel: `Delete (${count})`,
                      onConfirm: () => {
                        onUpdateProfile({
                          posts: posts.filter((p) => !selectedPostIds.includes(p.id))
                        });
                        setSelectedPostIds([]);
                        setIsSelectingPosts(false);
                        showToast(`Deleted ${count} post(s)`, '🗑️');
                      }
                    });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete ({selectedPostIds.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsSelectingPosts((p) => !p);
                  setSelectedPostIds([]);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition ${
                  isSelectingPosts
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-black'
                    : isDarkMode
                      ? 'bg-[#1c1c1e] text-white'
                      : 'bg-[#f1f1f2] text-black'
                }`}
              >
                <CheckSquare className="w-3 h-3" />
                <span>{isSelectingPosts ? 'Done' : 'Select'}</span>
              </button>
            </div>
          </div>

          {/* 3-Col Post Grid */}
          <div className="grid grid-cols-3 gap-0.5 pt-0.5">
            {sortedPosts.map((post) => {
              const isSelected = selectedPostIds.includes(post.id);
              return (
                <div
                  key={post.id}
                  onClick={() => {
                    if (isSelectingPosts) {
                      setSelectedPostIds((prev) =>
                        prev.includes(post.id) ? prev.filter((id) => id !== post.id) : [...prev, post.id]
                      );
                    } else {
                      openPostViewer(post);
                    }
                  }}
                  className={`relative aspect-[3/4] bg-neutral-200 dark:bg-neutral-900 overflow-hidden cursor-pointer group ${
                    isSelected ? 'ring-2 ring-inset ring-[#fe2c55]' : ''
                  }`}
                >
                  {post.mediaType === 'video' ? (
                    <video
                      src={post.mediaUrl}
                      muted
                      playsInline
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <img
                      src={post.mediaUrl}
                      alt={post.caption || 'TikTok post'}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  )}
                  {post.pinned && (
                    <span className="absolute top-1.5 left-1.5 bg-[#fe2c55] text-white text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                      <Pin className="w-2.5 h-2.5" />
                      <span>Pinned</span>
                    </span>
                  )}
                  {post.mediaType === 'video' && !isSelectingPosts && (
                    <span className="absolute top-1.5 right-1.5 bg-black/55 text-white p-1 rounded-full">
                      <Video className="w-2.5 h-2.5" />
                    </span>
                  )}
                  {isSelectingPosts ? (
                    <span
                      className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] font-bold ${
                        isSelected
                          ? 'bg-[#fe2c55] border-white text-white'
                          : 'bg-black/40 border-white text-transparent'
                      }`}
                    >
                      ✓
                    </span>
                  ) : null}
                  <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-white text-[11px] font-bold drop-shadow">
                    <Play className="w-3 h-3 fill-white" />
                    <span>{post.views}</span>
                  </div>
                </div>
              );
            })}
          </div>
          {sortedPosts.length === 0 && (
            <div className="py-12 text-center space-y-2">
              <p className="text-xs text-[#8e8e93]">No posts on your profile yet.</p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddPostModal(true)}
                  className="px-4 py-1.5 rounded-full bg-[#fe2c55] text-white text-xs font-bold cursor-pointer"
                >
                  + Add Photo or Video
                </button>
                <button
                  type="button"
                  onClick={() => handleAutoGeneratePosts(3)}
                  className="px-4 py-1.5 rounded-full bg-[#fe2c55]/15 text-[#fe2c55] text-xs font-bold cursor-pointer"
                >
                  ✨ Auto Generate
                </button>
              </div>
            </div>
          )}
          </div>
        </>
      ) : (
        /* ==================== TIKTOK INBOX TAB (matching image_e0e1e073.png) ==================== */
        <>
          {/* Header */}
          <div
            className={`px-4 ${
              showStatusBar ? 'pt-1.5 pb-2' : 'pt-[max(0.85rem,env(safe-area-inset-top))] pb-2'
            } flex items-center justify-between z-20`}
          >
            <button
              type="button"
              onClick={() => {
                setNewMode('direct');
                setShowNewModal(true);
              }}
              className="p-1 cursor-pointer hover:opacity-75"
              title="Add friend or New Chat / Group"
            >
              <UserPlus className="w-5.5 h-5.5 stroke-[2]" />
            </button>

            <div className="flex items-center gap-1.5 relative">
              <button
                type="button"
                onClick={onOpenAppSwitcher}
                className="font-bold text-[17px] cursor-pointer hover:opacity-80"
                title="Tap to switch apps"
              >
                Inbox
              </button>
              <button
                type="button"
                onClick={() => setShowHeaderMenu((p) => !p)}
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs font-bold cursor-pointer ${
                  isDarkMode ? 'bg-[#1c1c1e]' : 'bg-[#f1f1f2]'
                }`}
                title="Status & Settings"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    activeDotOn ? 'bg-[#25d366]' : 'bg-neutral-400'
                  }`}
                />
                <ChevronDown className="w-3 h-3 text-[#8e8e93]" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen((p) => !p)}
              className="p-1 cursor-pointer hover:opacity-75"
              title="Search DMs"
            >
              <Search className="w-5.5 h-5.5 stroke-[2]" />
            </button>
          </div>

          {searchOpen && (
            <div className="px-4 pb-2">
              <div
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl ${
                  isDarkMode ? 'bg-[#1c1c1e] text-white' : 'bg-[#f1f1f2] text-black'
                }`}
              >
                <Search className="w-4 h-4 text-[#8e8e93]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search messages"
                  className="flex-1 bg-transparent text-sm focus:outline-hidden"
                  autoFocus
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} className="cursor-pointer">
                    <X className="w-4 h-4 text-[#8e8e93]" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Main Scrollable Inbox Body */}
          <div className="flex-1 overflow-y-auto pb-20 no-scrollbar">
            {/* Notes / Story Circles Row */}
            <div className="px-4 pt-3 pb-2 flex items-start gap-4 overflow-x-auto no-scrollbar">
              {/* Create */}
              <div
                onClick={() => showToast('Note updated!', '💭')}
                className="flex flex-col items-center w-16 shrink-0 cursor-pointer relative pt-3"
              >
                <span
                  className={`absolute -top-0.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-xl text-[10px] shadow-sm border whitespace-nowrap z-10 ${
                    isDarkMode
                      ? 'bg-[#2c2c2e] text-neutral-200 border-white/10'
                      : 'bg-white text-neutral-500 border-neutral-100'
                  }`}
                >
                  Whisper...
                </span>
                <div className="relative">
                  <img
                    src={currentUser?.avatar || profile.avatarUrl || AVATARS.rec1}
                    alt="Create note"
                    className="w-14 h-14 rounded-full object-cover border border-black/5"
                  />
                  <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-[#20d5ec] text-white flex items-center justify-center border-2 border-white dark:border-black">
                    <Plus className="w-3 h-3 stroke-[3]" />
                  </span>
                </div>
                <span className="text-[11px] mt-1 text-[#8e8e93] truncate max-w-full">Create</span>
              </div>

              {storyBubbles.map((st) => (
                <div
                  key={st.id}
                  onClick={() => (st.chatId ? onSelectChat(st.chatId) : showToast(`${st.label}'s story`, '✨'))}
                  className="flex flex-col items-center w-16 shrink-0 cursor-pointer pt-3"
                >
                  <div className={`p-[2px] rounded-full bg-gradient-to-tr ${st.ring}`}>
                    <div className={`p-[2px] rounded-full ${isDarkMode ? 'bg-black' : 'bg-white'}`}>
                      <img
                        src={st.avatar}
                        alt={st.label}
                        className="w-13 h-13 rounded-full object-cover block"
                      />
                    </div>
                  </div>
                  <span className="text-[11px] mt-1 truncate max-w-full">{st.label}</span>
                </div>
              ))}
            </div>

            {/* Activity Summary Rows */}
            <div className="px-4 space-y-3 py-2">
              <div
                onClick={() => showToast('5 new followers this week', '💙')}
                className="flex items-center justify-between cursor-pointer hover:opacity-85 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-[#1d9bf0] text-white flex items-center justify-center shrink-0">
                    <Users className="w-5.5 h-5.5 fill-white/20" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-[15px]">New followers</h4>
                    <p className="text-[13px] text-[#8e8e93] truncate">
                      Noor Rahman started following you
                    </p>
                  </div>
                </div>
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#fe2c55] text-white text-[11px] font-bold flex items-center justify-center">
                  5
                </span>
              </div>

              <div
                onClick={() => showToast('Recent likes & comments on your videos', '❤️')}
                className="flex items-center justify-between cursor-pointer hover:opacity-85 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-[#ff2c55] text-white flex items-center justify-center shrink-0">
                    <Heart className="w-5.5 h-5.5 fill-white" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-[15px]">Activity</h4>
                    <p className="text-[13px] text-[#8e8e93] truncate">
                      Likes, replies &amp; mentions
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8e8e93]" />
              </div>

              <div
                onClick={() => showToast('System notifications up to date', '🔔')}
                className="flex items-center justify-between cursor-pointer hover:opacity-85 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-[#161823] dark:bg-[#2c2c2e] text-white flex items-center justify-center shrink-0">
                    <InboxIcon className="w-5.5 h-5.5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-[15px]">System notifications</h4>
                    <p className="text-[13px] text-[#8e8e93] truncate">
                      Account updates · 1d
                    </p>
                  </div>
                </div>
                <span className="w-2 h-2 rounded-full bg-[#fe2c55]" />
              </div>
            </div>

            {/* DM Conversations */}
            <div className="px-4 pt-1 space-y-3">
              {filteredChats.map((chat) => (
                <div
                  key={chat.id}
                  onClick={() => onSelectChat(chat.id)}
                  className="flex items-center justify-between gap-3 cursor-pointer hover:opacity-90 transition group/ttrow"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {chat.storyRing && chat.storyRing !== 'none' ? (
                      <div
                        className={`p-[2px] rounded-full shrink-0 bg-gradient-to-tr ${
                          chat.storyRing === 'teal'
                            ? 'from-[#25f4ee] to-[#20d5ec]'
                            : 'from-[#fe2c55] to-[#ff7b54]'
                        }`}
                      >
                        <div className={`p-[1.5px] rounded-full ${isDarkMode ? 'bg-black' : 'bg-white'}`}>
                          {chat.avatarUrl ? (
                            <img
                              src={chat.avatarUrl}
                              alt={chat.name}
                              className="w-12 h-12 rounded-full object-cover block"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-neutral-300 flex items-center justify-center font-bold text-neutral-700">
                              {chat.name.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : chat.avatarUrl ? (
                      <img
                        src={chat.avatarUrl}
                        alt={chat.name}
                        className="w-13 h-13 rounded-full object-cover shrink-0 block"
                      />
                    ) : (
                      <div className="w-13 h-13 rounded-full bg-[#9aa5b4] flex items-center justify-center shrink-0">
                        <UserIcon className="w-7 h-7 text-white" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[15px] truncate">{chat.name}</span>
                        {chat.isGroup && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-[#fe2c55]/15 text-[#fe2c55] shrink-0">
                            GROUP
                          </span>
                        )}
                        {chat.isPinned && <span className="text-[11px] shrink-0">📌</span>}
                      </div>
                      <p className="text-[13px] text-[#8e8e93] truncate">
                        {chat.lastMessage} · {chat.date}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {(chat.unreadCount || 0) > 0 && (
                      <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#fe2c55] text-white text-[11px] font-bold flex items-center justify-center">
                        {chat.unreadCount}
                      </span>
                    )}
                    {onTogglePinChat && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePinChat(chat.id);
                        }}
                        className={`p-1.5 rounded-full transition cursor-pointer ${
                          chat.isPinned
                            ? 'text-[#fe2c55] bg-[#fe2c55]/10'
                            : 'opacity-75 sm:opacity-0 sm:group-hover/ttrow:opacity-100 hover:bg-neutral-500/15 text-[#8e8e93] hover:text-[#fe2c55]'
                        }`}
                        title={chat.isPinned ? 'Unpin conversation' : 'Pin conversation'}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {filteredChats.length === 0 && (
                <div className="py-12 px-5 text-center space-y-3">
                  <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
                    {chats.length === 0 ? 'No TikTok chats yet' : 'No TikTok messages match your search.'}
                  </p>
                  <p className="text-xs text-[#8e8e93]">
                    Set up your TikTok profile and create a new chat to start messaging.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => (onOpenAccountProfile ? onOpenAccountProfile() : onChangeTab('profile'))}
                      className="px-3.5 py-2 rounded-full border border-neutral-300 dark:border-neutral-700 text-xs font-semibold hover:opacity-85 cursor-pointer"
                    >
                      Edit Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewModal(true)}
                      className="px-4 py-2 rounded-full bg-[#fe2c55] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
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
        </>
      )}

      {/* Header Dropdown Menu (shared across Inbox & Profile) */}
      {showHeaderMenu && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setShowHeaderMenu(false)} />
          <div
            className={`absolute top-16 right-4 w-56 max-h-[min(68dvh,420px)] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar rounded-2xl shadow-2xl border py-1.5 z-40 text-xs font-semibold ${
              isDarkMode ? 'bg-[#1c1c1e] text-white border-white/10' : 'bg-white text-black border-neutral-200'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setActiveDotOn((p) => !p);
                setShowHeaderMenu(false);
              }}
              className="w-full px-3.5 py-2 text-left flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            >
              <span>Activity Status Dot</span>
              <span className={activeDotOn ? 'text-[#25d366]' : 'text-[#8e8e93]'}>
                {activeDotOn ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowHeaderMenu(false);
                onChangeTab('profile');
                handleAutoGeneratePosts(3);
              }}
              className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-[#fe2c55]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auto-Generate Account Posts</span>
            </button>

            {onAutoGenerateChats && (
              <button
                type="button"
                onClick={() => {
                  setShowHeaderMenu(false);
                  onAutoGenerateChats();
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer text-emerald-600 dark:text-emerald-400"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Auto-Generate Users &amp; Chats</span>
              </button>
            )}

            {onOpenHistoryGenerator && (
              <button
                type="button"
                onClick={() => {
                  setShowHeaderMenu(false);
                  onOpenHistoryGenerator();
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>AI Chat History Generator</span>
              </button>
            )}

            {onOpenSmartCreator && (
              <button
                type="button"
                onClick={() => {
                  setShowHeaderMenu(false);
                  onOpenSmartCreator();
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#0084fe]" />
                <span>Smart Conversation Creator</span>
              </button>
            )}

            {onJoinGroup && (
              <button
                type="button"
                onClick={() => {
                  setShowHeaderMenu(false);
                  onJoinGroup();
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#25f4ee]" />
                <span>Join Group by Code</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setShowHeaderMenu(false);
                onOpenAppSwitcher();
              }}
              className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-[#fe2c55]" />
              <span>Switch App (8 Apps)</span>
            </button>
            {onOpenHelp && (
              <button
                type="button"
                onClick={() => {
                  setShowHeaderMenu(false);
                  onOpenHelp();
                }}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#007aff]" />
                <span>Help &amp; How to Use</span>
              </button>
            )}

            {onSetThemePreference && (
              <button
                type="button"
                onClick={() =>
                  onSetThemePreference(
                    themePreference === 'auto' ? (isDarkMode ? 'dark' : 'light') : 'auto'
                  )
                }
                className="w-full px-3.5 py-2 text-left flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Laptop className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Auto Theme</span>
                </span>
                <span className="text-[#fe2c55]">{themePreference === 'auto' ? 'On' : 'Off'}</span>
              </button>
            )}

            {onToggleDarkMode && (
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
            )}

            {onToggleNavigationBar && (
              <div className="px-3.5 py-2">
                <button
                  type="button"
                  onClick={onToggleNavigationBar}
                  className="w-full text-left flex items-center justify-between hover:opacity-80 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-[#fe2c55]" />
                    <span>Navigation Buttons</span>
                  </span>
                  <span className="text-[#fe2c55]">{showNavigationBar ? 'On' : 'Off'}</span>
                </button>
                {showNavigationBar && onToggleNavButton && (
                  <NavBarSelector
                    selectedButtons={selectedNavButtons}
                    onToggleButton={onToggleNavButton}
                    buttonStyle={navButtonStyle}
                    onSelectButtonStyle={onSelectNavButtonStyle}
                    isDarkMode={isDarkMode}
                    accentHex="#fe2c55"
                  />
                )}
              </div>
            )}

            {onTogglePhoneScreenFit && (
              <button
                type="button"
                onClick={onTogglePhoneScreenFit}
                className="w-full px-3.5 py-2 text-left flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Smartphone className="w-3.5 h-3.5 text-[#34c759]" />
                  <span>Phone Screen Fit</span>
                </span>
                <span>{isPhoneScreenFit ? 'On' : 'Off'}</span>
              </button>
            )}

            <div className="px-2.5 py-1">
              <PWAInstallButton variant="compact" className="w-full" />
            </div>

            {authUser && (
              <>
                <div className="my-1 border-t border-neutral-200 dark:border-white/10" />
                {onOpenAccountProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowHeaderMenu(false);
                      onOpenAccountProfile();
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-[#007aff]" />
                    <span>Account &amp; VIP</span>
                  </button>
                )}
                {onOpenWallet && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowHeaderMenu(false);
                      onOpenWallet();
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Coins className="w-3.5 h-3.5 text-amber-500" />
                      <span>Credits</span>
                    </span>
                    <span className="text-amber-600">{authUser.role === 'admin' ? '∞' : authUser.credits}</span>
                  </button>
                )}
                {authUser.role === 'admin' && onOpenAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowHeaderMenu(false);
                      onOpenAdmin();
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[#007aff] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Admin Center</span>
                  </button>
                )}
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowHeaderMenu(false);
                      onLogout();
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-red-500 hover:bg-red-500/10 cursor-pointer"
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

      {/* 3. TikTok Bottom 5-Tab Navigation */}
      <div
        className={`shrink-0 border-t px-2 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] grid grid-cols-5 items-center z-20 ${
          isDarkMode ? 'bg-black border-white/10 text-white' : 'bg-white border-neutral-200 text-black'
        }`}
      >
        <button
          type="button"
          onClick={() => onOpenAppSwitcher()}
          className="flex flex-col items-center gap-0.5 text-[#8e8e93] hover:text-current cursor-pointer"
        >
          <Home className="w-5.5 h-5.5" />
          <span className="text-[10px] font-medium">Home</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setNewMode('direct');
            setShowNewModal(true);
          }}
          className="flex flex-col items-center gap-0.5 text-[#8e8e93] hover:text-current relative cursor-pointer"
        >
          <div className="relative">
            <Users className="w-5.5 h-5.5" />
            <span className="absolute -top-1.5 -right-3 bg-[#fe2c55] text-white text-[9px] font-bold px-1 rounded-full leading-tight">
              98
            </span>
          </div>
          <span className="text-[10px] font-medium">Friends</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (activeTab === 'profile') {
              setShowAddPostModal(true);
            } else {
              setNewMode('direct');
              setShowNewModal(true);
            }
          }}
          className="flex items-center justify-center cursor-pointer active:scale-95 transition"
          title={activeTab === 'profile' ? 'Add Photo or Video Post' : 'New DM / Group / AI Chat'}
        >
          <div className="relative w-11 h-7 flex items-center justify-center">
            <span className="absolute left-0.5 inset-y-0 w-9 rounded-lg bg-[#25f4ee]" />
            <span className="absolute right-0.5 inset-y-0 w-9 rounded-lg bg-[#fe2c55]" />
            <span
              className={`relative w-9 h-7 rounded-lg flex items-center justify-center ${
                isDarkMode ? 'bg-white text-black' : 'bg-black text-white'
              }`}
            >
              <Plus className="w-4.5 h-4.5 stroke-[2.8]" />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('inbox')}
          className={`flex flex-col items-center gap-0.5 relative cursor-pointer ${
            activeTab === 'inbox' ? 'text-current font-bold' : 'text-[#8e8e93]'
          }`}
        >
          <div className="relative">
            <InboxIcon className="w-5.5 h-5.5" />
            {totalUnread > 0 && (
              <span className="absolute -top-1 -right-2.5 bg-[#fe2c55] text-white text-[9px] font-bold px-1 rounded-full leading-tight">
                {totalUnread}
              </span>
            )}
          </div>
          <span className="text-[10px]">Inbox</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('profile')}
          className={`flex flex-col items-center gap-0.5 cursor-pointer ${
            activeTab === 'profile' ? 'text-current font-bold' : 'text-[#8e8e93]'
          }`}
        >
          <UserIcon className="w-5.5 h-5.5" />
          <span className="text-[10px]">Profile</span>
        </button>
      </div>

      {/* Edit TikTok Profile Modal */}
      {showEditProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div
            className={`w-full max-w-sm rounded-3xl p-5 space-y-3 border shadow-2xl max-h-[88vh] overflow-y-auto no-scrollbar ${
              isDarkMode ? 'bg-[#1c1c1e] text-white border-white/10' : 'bg-white text-black border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-2">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#fe2c55]" />
                <span>Edit TikTok Profile</span>
              </h3>
              <button type="button" onClick={() => setShowEditProfile(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#8e8e93]" />
              </button>
            </div>
            <div className="flex items-center gap-3">
              <img
                src={draftProfile.avatarUrl || getRandomAvatarUrl()}
                alt={draftProfile.displayName || DEFAULT_PROFILE_NAME}
                className="w-14 h-14 rounded-full object-cover"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => profileAvatarInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-[#fe2c55]/15 text-[#fe2c55] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Change Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraftProfile((prev) => ({
                      ...prev,
                      avatarUrl: getRandomAvatarUrl(prev.avatarUrl ? [prev.avatarUrl] : [])
                    }))
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    isDarkMode ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                  }`}
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Random</span>
                </button>
              </div>
              <input
                ref={profileAvatarInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleUploadImage(e, 'profile')}
                className="hidden"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">Display Name</label>
                <input
                  type="text"
                  value={draftProfile.displayName}
                  onChange={(e) => setDraftProfile((p) => ({ ...p, displayName: e.target.value }))}
                  className={`w-full rounded-xl border px-2.5 py-1.5 text-xs ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">Handle</label>
                <input
                  type="text"
                  value={draftProfile.handle}
                  onChange={(e) => setDraftProfile((p) => ({ ...p, handle: e.target.value }))}
                  className={`w-full rounded-xl border px-2.5 py-1.5 text-xs ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">Bubble Note</label>
              <input
                type="text"
                value={draftProfile.noteText}
                onChange={(e) => setDraftProfile((p) => ({ ...p, noteText: e.target.value }))}
                className={`w-full rounded-xl border px-2.5 py-1.5 text-xs ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-[#8e8e93] mb-1">Following</label>
                <input
                  type="text"
                  value={draftProfile.followingCount}
                  onChange={(e) => setDraftProfile((p) => ({ ...p, followingCount: e.target.value }))}
                  className={`w-full rounded-xl border px-2 py-1.5 text-xs ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-[#8e8e93] mb-1">Followers</label>
                <input
                  type="text"
                  value={draftProfile.followersCount}
                  onChange={(e) => setDraftProfile((p) => ({ ...p, followersCount: e.target.value }))}
                  className={`w-full rounded-xl border px-2 py-1.5 text-xs ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-[#8e8e93] mb-1">Likes</label>
                <input
                  type="text"
                  value={draftProfile.likesCount}
                  onChange={(e) => setDraftProfile((p) => ({ ...p, likesCount: e.target.value }))}
                  className={`w-full rounded-xl border px-2 py-1.5 text-xs ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">Bio (one line per row)</label>
              <textarea
                rows={3}
                value={draftProfile.bioLines.join('\n')}
                onChange={(e) =>
                  setDraftProfile((p) => ({
                    ...p,
                    bioLines: e.target.value.split('\n').filter((l) => l.trim().length > 0)
                  }))
                }
                className={`w-full rounded-xl border px-2.5 py-1.5 text-xs ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
              />
            </div>

            {onUpdatePersonalProfile && (
              <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-white/5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 rounded-lg bg-neutral-200/70 dark:bg-black/30 p-0.5">
                    <button
                      type="button"
                      onClick={() => setSyncProfileAcrossApps(false)}
                      className={`px-2.5 py-1 rounded-md font-bold transition cursor-pointer ${
                        !syncProfileAcrossApps
                          ? 'bg-white dark:bg-[#2c2c2e] text-[#fe2c55] shadow-2xs'
                          : 'text-[#8e8e93]'
                      }`}
                    >
                      TikTok Only
                    </button>
                    <button
                      type="button"
                      onClick={() => setSyncProfileAcrossApps(true)}
                      className={`px-2.5 py-1 rounded-md font-bold transition cursor-pointer ${
                        syncProfileAcrossApps
                          ? 'bg-white dark:bg-[#2c2c2e] text-[#fe2c55] shadow-2xs'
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
                        onUpdatePersonalProfile({ appType: 'tiktok', scope: 'app', resetToGlobal: true });
                        setShowEditProfile(false);
                      }}
                      className="text-[11px] font-bold text-amber-500 hover:underline cursor-pointer"
                    >
                      Reset to Global
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-[#8e8e93]">
                  {syncProfileAcrossApps
                    ? 'Updates your profile name and photo across all 8 apps.'
                    : 'Only customizes TikTok without changing your other apps.'}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const nextName = draftProfile.displayName.trim() || DEFAULT_PROFILE_NAME;
                const nextAvatar = draftProfile.avatarUrl.trim() || getRandomAvatarUrl();
                const nextHandle =
                  draftProfile.handle.trim() ||
                  `@${nextName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'alexarrow'}`;
                const nextProfile = {
                  ...draftProfile,
                  displayName: nextName,
                  avatarUrl: nextAvatar,
                  handle: nextHandle
                };
                onUpdateProfile(nextProfile);
                if (onUpdatePersonalProfile) {
                  onUpdatePersonalProfile({
                    name: nextName,
                    avatar: nextAvatar,
                    handle: nextHandle,
                    scope: syncProfileAcrossApps ? 'all' : 'app',
                    appType: 'tiktok'
                  });
                } else {
                  showToast('TikTok profile updated', '✅');
                }
                setShowEditProfile(false);
              }}
              className="w-full py-2.5 rounded-xl bg-[#fe2c55] text-white text-sm font-bold cursor-pointer"
            >
              {syncProfileAcrossApps ? 'Save Across All Apps' : 'Save TikTok Profile'}
            </button>
          </div>
        </div>
      )}

      {/* New TikTok Chat / Group Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div
            className={`w-full max-w-sm rounded-3xl p-5 space-y-3.5 border shadow-2xl max-h-[88vh] overflow-y-auto no-scrollbar ${
              isDarkMode ? 'bg-[#1c1c1e] text-white border-white/10' : 'bg-white text-black border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-2">
              <h3 className="font-bold text-base">
                {newMode === 'group' ? 'New TikTok Group Chat' : 'New TikTok Message'}
              </h3>
              <button type="button" onClick={() => setShowNewModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#8e8e93]" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-neutral-100 dark:bg-white/5">
              <button
                type="button"
                onClick={() => setNewMode('direct')}
                className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  newMode === 'direct' ? 'bg-white dark:bg-[#2c2c2e] text-[#fe2c55]' : 'text-[#8e8e93]'
                }`}
              >
                Direct DM
              </button>
              <button
                type="button"
                onClick={() => setNewMode('group')}
                className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  newMode === 'group' ? 'bg-white dark:bg-[#2c2c2e] text-[#fe2c55]' : 'text-[#8e8e93]'
                }`}
              >
                Group Chat
              </button>
            </div>

            <form onSubmit={handleSubmitNew} className="space-y-3">
              <div className="flex items-center gap-3">
                {newAvatar ? (
                  <img src={newAvatar} alt="Preview" className="w-12 h-12 rounded-full object-cover" />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-neutral-200 dark:bg-white/10 flex items-center justify-center font-bold">
                    {newName.slice(0, 1).toUpperCase() || 'T'}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => newAvatarInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-[#fe2c55]/15 text-[#fe2c55] text-xs font-bold cursor-pointer"
                >
                  Upload Photo
                </button>
                <input
                  ref={newAvatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadImage(e, 'newChat')}
                  className="hidden"
                />
              </div>

              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={newMode === 'group' ? 'Group Name' : 'Creator Name'}
                className={`w-full rounded-xl border px-3 py-2 text-sm ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
                autoFocus
              />

              {newMode === 'direct' ? (
                <input
                  type="text"
                  value={newHandle}
                  onChange={(e) => setNewHandle(e.target.value)}
                  placeholder="@handle (optional)"
                  className={`w-full rounded-xl border px-3 py-2 text-sm ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
              ) : (
                <div className="space-y-2 p-3 rounded-xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                  <input
                    type="text"
                    value={newTopic}
                    onChange={(e) => setNewTopic(e.target.value)}
                    placeholder="Group Topic"
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${
                      isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-white border-neutral-200'
                    }`}
                  />
                  <MemberManager
                    members={newMembers}
                    onChange={setNewMembers}
                    label="Group Members"
                    accent="rose"
                    isDarkMode={isDarkMode}
                  />
                  <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                    <span>Voice Notes Enabled</span>
                    <input
                      type="checkbox"
                      checked={newVoiceNotes}
                      onChange={(e) => setNewVoiceNotes(e.target.checked)}
                      className="accent-[#fe2c55] w-4 h-4"
                    />
                  </label>
                </div>
              )}

              <div className="flex gap-2">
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
                  className="flex-1 py-2.5 rounded-xl bg-[#fe2c55] disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
                >
                  {newMode === 'group' ? 'Create Group' : 'Start Chat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Photo / Video Post Modal */}
      {showAddPostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div
            className={`w-full max-w-sm rounded-3xl p-5 space-y-3.5 border shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar ${
              isDarkMode ? 'bg-[#1c1c1e] text-white border-white/10' : 'bg-white text-black border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-2">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#fe2c55]" />
                <span>Add TikTok Post</span>
              </h3>
              <button type="button" onClick={() => setShowAddPostModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#8e8e93]" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                handleAutoGeneratePosts(3);
                setShowAddPostModal(false);
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#25f4ee]/20 to-[#fe2c55]/20 border border-[#fe2c55]/30 text-[#fe2c55] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90 transition"
            >
              <Sparkles className="w-4 h-4" />
              <span>Auto-Generate 3 Posts for Account</span>
            </button>

            <form onSubmit={handlePublishNewPost} className="space-y-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => addPostMediaInputRef.current?.click()}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#fe2c55]/12 text-[#fe2c55] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload Photo or Video</span>
                </button>
                <input
                  ref={addPostMediaInputRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleUploadNewPostMedia}
                  className="hidden"
                />
              </div>

              {addPostMediaUrl && (
                <div className="relative aspect-[3/4] max-h-52 mx-auto rounded-2xl overflow-hidden bg-black">
                  {addPostMediaType === 'video' ? (
                    <video src={addPostMediaUrl} controls playsInline className="w-full h-full object-cover" />
                  ) : (
                    <img src={addPostMediaUrl} alt="New Post" className="w-full h-full object-cover" />
                  )}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">
                  Or Image / Video URL
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={addPostMediaUrl}
                    onChange={(e) => setAddPostMediaUrl(e.target.value)}
                    placeholder="https://..."
                    className={`flex-1 rounded-xl border px-3 py-1.5 text-xs ${
                      isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setAddPostMediaType((t) => (t === 'image' ? 'video' : 'image'))}
                    className="px-2.5 py-1.5 rounded-xl bg-neutral-100 dark:bg-[#2c2c2e] text-xs font-bold flex items-center gap-1 cursor-pointer"
                    title="Toggle Image/Video type"
                  >
                    {addPostMediaType === 'video' ? <Video className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
                    <span>{addPostMediaType === 'video' ? 'Video' : 'Image'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">
                  Initial View Count
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={addPostViews}
                    onChange={(e) => setAddPostViews(e.target.value)}
                    placeholder="e.g. 286 or 1.2K"
                    className={`flex-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                      isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                    }`}
                  />
                  {['45', '500', '1.2K', '10K'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAddPostViews(preset)}
                      className="px-2 py-1 rounded-lg bg-neutral-100 dark:bg-[#2c2c2e] text-[10px] font-bold cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">
                  Caption (Optional)
                </label>
                <input
                  type="text"
                  value={addPostCaption}
                  onChange={(e) => setAddPostCaption(e.target.value)}
                  placeholder="Write a caption..."
                  className={`w-full rounded-xl border px-3 py-1.5 text-xs ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
              </div>

              <label
                className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
              >
                <div className="text-xs">
                  <span className="font-bold block">Pin this post</span>
                  <span className="text-[10px] text-[#8e8e93]">
                    {pinnedCount >= 3 ? 'Limit reached (Max 3 pinned posts)' : `${pinnedCount}/3 pinned slots used`}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={addPostPinned}
                  disabled={pinnedCount >= 3}
                  onChange={(e) => setAddPostPinned(e.target.checked)}
                  className="accent-[#fe2c55] w-4 h-4 cursor-pointer"
                />
              </label>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#fe2c55] text-white text-sm font-bold cursor-pointer"
              >
                Publish Post
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TikTok Post Viewer & View Count / Pin / Delete Editor Modal */}
      {activePost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div
            className={`w-full max-w-sm rounded-3xl p-5 space-y-3.5 border shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar ${
              isDarkMode ? 'bg-[#1c1c1e] text-white border-white/10' : 'bg-white text-black border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-2">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#fe2c55]" />
                <span>Manage Post &amp; Views</span>
              </h3>
              <button type="button" onClick={() => setActivePostId(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#8e8e93]" />
              </button>
            </div>

            <div className="relative aspect-[3/4] max-h-60 mx-auto rounded-2xl overflow-hidden bg-black">
              {activePost.mediaType === 'video' ? (
                <video src={activePost.mediaUrl} controls playsInline className="w-full h-full object-cover" />
              ) : (
                <img src={activePost.mediaUrl} alt="Post preview" className="w-full h-full object-cover" />
              )}
              <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/65 text-white text-xs font-bold flex items-center gap-1">
                <Play className="w-3 h-3 fill-white" />
                <span>{draftPostViews || '0'} views</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">
                View Count
              </label>
              <input
                type="text"
                value={draftPostViews}
                onChange={(e) => setDraftPostViews(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-bold ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
              />
              <div className="flex items-center gap-1.5 mt-1.5">
                {[
                  { label: '+1', delta: 1 },
                  { label: '+50', delta: 50 },
                  { label: '+100', delta: 100 },
                  { label: '+1K', delta: 1000 }
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => {
                      const next = parseViewsCount(draftPostViews) + btn.delta;
                      setDraftPostViews(formatViewsCount(next));
                    }}
                    className="flex-1 py-1 rounded-lg bg-[#fe2c55]/12 hover:bg-[#fe2c55]/20 text-[#fe2c55] text-xs font-bold cursor-pointer transition"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#8e8e93] mb-1">
                Caption
              </label>
              <input
                type="text"
                value={draftPostCaption}
                onChange={(e) => setDraftPostCaption(e.target.value)}
                placeholder="Post caption..."
                className={`w-full rounded-xl border px-3 py-1.5 text-xs ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (!draftPostPinned && !activePost.pinned && pinnedCount >= 3) {
                  showToast('You can only pin up to 3 posts in TikTok', '📌');
                  return;
                }
                setDraftPostPinned((p) => !p);
              }}
              className={`w-full py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer transition ${
                draftPostPinned
                  ? 'bg-[#fe2c55]/15 border-[#fe2c55]/40 text-[#fe2c55]'
                  : isDarkMode
                    ? 'bg-[#2c2c2e] border-white/10 text-neutral-300'
                    : 'bg-neutral-50 border-neutral-200 text-neutral-700'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Pin className="w-3.5 h-3.5" />
                <span>{draftPostPinned ? 'Pinned to Profile Top' : 'Pin Post (Max 3)'}</span>
              </span>
              <span className="text-[10px] opacity-80">{pinnedCount}/3 used</span>
            </button>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const targetId = activePost.id;
                  setPendingConfirm({
                    title: 'Delete Post?',
                    message: 'Are you sure you want to delete this post from your TikTok profile?',
                    confirmLabel: 'Delete Post',
                    onConfirm: () => {
                      onUpdateProfile({ posts: posts.filter((p) => p.id !== targetId) });
                      setActivePostId(null);
                      showToast('Post deleted', '🗑️');
                    }
                  });
                }}
                className="px-3.5 py-2.5 rounded-xl bg-red-500/12 hover:bg-red-500/20 text-red-500 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
              <button
                type="button"
                onClick={handleSavePostEdits}
                className="flex-1 py-2.5 rounded-xl bg-[#fe2c55] text-white text-sm font-bold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(pendingConfirm)}
        title={pendingConfirm?.title || 'Confirm Delete'}
        message={pendingConfirm?.message || ''}
        confirmLabel={pendingConfirm?.confirmLabel || 'Delete'}
        isDarkMode={isDarkMode}
        onConfirm={() => {
          pendingConfirm?.onConfirm();
          setPendingConfirm(null);
        }}
        onCancel={() => setPendingConfirm(null)}
      />
    </div>
  );
};
