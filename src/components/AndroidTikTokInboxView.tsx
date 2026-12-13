import React, { useState, useRef } from 'react';
import { TikTokChat, AppType, AuthUser, ThemePreference, User, TikTokProfilePost, NavButtonKey, NavButtonStyle } from '../types';
import { TikTokProfileState } from '../data/tiktokData';
import { AVATARS } from '../data/initialData';
import { ConfirmModal } from './ConfirmModal';
import { AndroidStatusBar } from './AndroidChrome';
import { MemberManager } from './MemberManager';
import { NavBarSelector } from './NavBarSelector';
import { PWAInstallButton } from './PWAInstallButton';
import { showToast } from '../utils/toast';
import {
  SAMPLE_GROUP_TOPICS,
  generateRandomGroupMembers,
  compressImageFileToDataUrl,
  DEFAULT_PROFILE_NAME,
  getRandomAvatarUrl
} from '../utils/randomUsers';
import { generateAutoTikTokPosts } from '../utils/autoGenerators';
import { BACK_PRIORITY, useDeviceBackHandler } from '../utils/deviceBack';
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
  Menu,
  Lock,
  Bookmark,
  Repeat2,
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
  Pin,
  Eye,
  CheckSquare,
  Image as ImageIcon,
  Shuffle,
  SlidersHorizontal,
  MoreHorizontal,
  Zap,
  Camera,
  Edit2,
  Mail,
  FileText,
  HelpCircle
} from 'lucide-react';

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

interface AndroidTikTokInboxViewProps {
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

export const AndroidTikTokInboxView: React.FC<AndroidTikTokInboxViewProps> = ({
  chats,
  profile,
  onUpdateProfile,
  activeTab,
  onChangeTab,
  currentUser,
  onSelectChat,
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
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [inboxFilter, setInboxFilter] = useState<'main' | 'requests' | 'unread'>('main');
  const [showEmailBanner, setShowEmailBanner] = useState(true);

  const [showSettingsSheet, setShowSettingsSheet] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatType, setNewChatType] = useState<'direct' | 'group'>('direct');
  const [newName, setNewName] = useState('');
  const [newHandle, setNewHandle] = useState('');
  const [newAvatar, setNewAvatar] = useState(AVATARS.rec1);
  const [newGroupTopic, setNewGroupTopic] = useState(SAMPLE_GROUP_TOPICS[0]);
  const [newGroupMembers, setNewGroupMembers] = useState<User[]>(() => generateRandomGroupMembers(4));
  const [newGroupVoiceNotes, setNewGroupVoiceNotes] = useState(true);
  const newChatAvatarInputRef = useRef<HTMLInputElement>(null);

  // Profile Edit Modal
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState(profile.displayName || DEFAULT_PROFILE_NAME);
  const [editHandle, setEditHandle] = useState(profile.handle);
  const [editAvatar, setEditAvatar] = useState(profile.avatarUrl);
  const [editNote, setEditNote] = useState(profile.noteText);
  const [editFollowing, setEditFollowing] = useState(profile.followingCount);
  const [editFollowers, setEditFollowers] = useState(profile.followersCount);
  const [editLikes, setEditLikes] = useState(profile.likesCount);
  const [editBio, setEditBio] = useState(profile.bioLines.join('\n'));
  const [syncProfileAcrossApps, setSyncProfileAcrossApps] = useState(false);
  const profileAvatarInputRef = useRef<HTMLInputElement>(null);

  // Profile Post Sub-tab & Scrolled Header State
  const [profileSubTab, setProfileSubTab] = useState<'posts' | 'locked' | 'repost' | 'saved' | 'liked'>('posts');
  const [isProfileScrolled, setIsProfileScrolled] = useState(false);

  // Post View Count / Pin / Delete Modal
  const [selectedPostForEdit, setSelectedPostForEdit] = useState<TikTokProfilePost | null>(null);
  const [postViewsInput, setPostViewsInput] = useState('');
  const [postCaptionInput, setPostCaptionInput] = useState('');

  // Multi-select posts delete
  const [isPostSelectMode, setIsPostSelectMode] = useState(false);
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);
  const [pendingPostDeleteConfirm, setPendingPostDeleteConfirm] = useState<string[] | null>(null);

  // Add Post Modal
  const [showAddPostModal, setShowAddPostModal] = useState(false);
  const [newPostImages, setNewPostImages] = useState<string[]>([]);
  const [newPostCaption, setNewPostCaption] = useState('');
  const [newPostViews, setNewPostViews] = useState('125');
  const [newPostPinned, setNewPostPinned] = useState(false);
  const [newPostIsVideo, setNewPostIsVideo] = useState(true);
  const addPostFileInputRef = useRef<HTMLInputElement>(null);

  useDeviceBackHandler(
    Boolean(pendingPostDeleteConfirm),
    () => {
      setPendingPostDeleteConfirm(null);
    },
    BACK_PRIORITY.CONFIRM_DIALOG
  );

  useDeviceBackHandler(
    Boolean(
      showNewChatModal ||
        showEditProfileModal ||
        showAddPostModal ||
        selectedPostForEdit !== null ||
        showSettingsSheet ||
        isPostSelectMode ||
        showSearchBar
    ),
    () => {
      if (showNewChatModal) {
        setShowNewChatModal(false);
      } else if (showEditProfileModal) {
        setShowEditProfileModal(false);
      } else if (showAddPostModal) {
        setShowAddPostModal(false);
      } else if (selectedPostForEdit !== null) {
        setSelectedPostForEdit(null);
      } else if (showSettingsSheet) {
        setShowSettingsSheet(false);
      } else if (isPostSelectMode) {
        setIsPostSelectMode(false);
        setSelectedPostIds([]);
      } else if (showSearchBar) {
        setShowSearchBar(false);
        setSearchQuery('');
      }
    },
    BACK_PRIORITY.INBOX_SUBMODAL
  );

  const posts = profile.posts || [];
  const pinnedPostsCount = posts.filter((p) => p.pinned).length;
  const totalUnreadMessages = chats.reduce((s, c) => s + (c.unreadCount || 0), 0);
  const unreadThreadsCount = chats.filter((c) => (c.unreadCount || 0) > 0).length;

  const filteredChats = chats
    .filter((c) => {
      if (inboxFilter === 'unread' && (c.unreadCount || 0) === 0) return false;
      if (inboxFilter === 'requests' && c.isFollowed) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          (c.handle || '').toLowerCase().includes(q) ||
          c.lastMessage.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)));

  const sortedPosts = [...posts].sort(
    (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
  );

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'newChat' | 'profileAvatar'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 480, 0.84);
      if (target === 'newChat') setNewAvatar(dataUrl);
      else setEditAvatar(dataUrl);
      showToast('Photo uploaded', '🖼️');
    } catch {
      showToast('Failed to read image', '⚠️');
    }
    e.target.value = '';
  };

  const handleAddPostImagesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      const loaded = await Promise.all(
        files.map((file) => compressImageFileToDataUrl(file, 640, 0.84))
      );
      setNewPostImages((prev) => [...prev, ...loaded]);
      showToast(`Added ${loaded.length} image(s)`, '🖼️');
    } catch {
      showToast('Failed to load images', '⚠️');
    }
    e.target.value = '';
  };

  const handleCreatePostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPostImages.length === 0) {
      showToast('Add at least one photo/thumbnail first', '⚠️');
      return;
    }
    if (newPostPinned && pinnedPostsCount + newPostImages.length > 3) {
      showToast(`Only 3 posts can be pinned (${pinnedPostsCount}/3 already pinned)`, '📌');
      return;
    }
    const baseViews = formatViewsCount(parseViewsCount(newPostViews || '0'));
    const created: TikTokProfilePost[] = newPostImages.map((url, idx) => ({
      id: `ap-${Date.now()}-${idx}`,
      mediaUrl: url,
      isVideo: newPostIsVideo,
      caption: newPostCaption.trim() || 'New post',
      views: baseViews,
      pinned: newPostPinned
    }));
    onUpdateProfile({ posts: [...created, ...posts] });
    setNewPostImages([]);
    setNewPostCaption('');
    setNewPostViews('125');
    setNewPostPinned(false);
    setShowAddPostModal(false);
    showToast(`Added ${created.length} post(s)`, '✅');
  };

  const handleSavePostEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPostForEdit) return;
    const formatted = formatViewsCount(parseViewsCount(postViewsInput || '0'));
    onUpdateProfile({
      posts: posts.map((p) =>
        p.id === selectedPostForEdit.id
          ? { ...p, views: formatted, caption: postCaptionInput.trim() || p.caption }
          : p
      )
    });
    setSelectedPostForEdit(null);
    showToast('Post updated', '✅');
  };

  const handleTogglePinPost = (post: TikTokProfilePost) => {
    const nextPinned = !post.pinned;
    if (nextPinned && pinnedPostsCount >= 3) {
      showToast('You can only pin up to 3 posts on TikTok', '📌');
      return;
    }
    onUpdateProfile({
      posts: posts.map((p) => (p.id === post.id ? { ...p, pinned: nextPinned } : p))
    });
    setSelectedPostForEdit((prev) => (prev && prev.id === post.id ? { ...prev, pinned: nextPinned } : prev));
    showToast(nextPinned ? 'Pinned post to profile' : 'Unpinned post', '📌');
  };

  const handleAutoGeneratePosts = (count = 3) => {
    const generated = generateAutoTikTokPosts(
      count,
      posts.map((p) => p.mediaUrl)
    );
    onUpdateProfile({ posts: [...generated, ...posts] });
    showToast(`Auto-generated ${generated.length} new posts!`, '✨');
  };

  const handleCreateChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const cleanedHandle = newHandle.trim().startsWith('@')
      ? newHandle.trim()
      : `@${(newHandle.trim() || newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '')) || 'user'}`;
    if (newChatType === 'group') {
      onCreateChat?.(newName.trim(), cleanedHandle, newAvatar, {
        isGroup: true,
        groupTopic: newGroupTopic.trim() || SAMPLE_GROUP_TOPICS[0],
        groupMembers: newGroupMembers,
        voiceNotesEnabled: newGroupVoiceNotes
      });
    } else {
      onCreateChat?.(newName.trim(), cleanedHandle, newAvatar);
    }
    setNewName('');
    setNewHandle('');
    setShowNewChatModal(false);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = editDisplayName.trim() || DEFAULT_PROFILE_NAME;
    const cleanedHandle = editHandle.trim().startsWith('@')
      ? editHandle.trim()
      : `@${editHandle.trim() || 'alexarrow'}`;
    onUpdateProfile({
      displayName: cleanedName,
      handle: cleanedHandle,
      avatarUrl: editAvatar,
      noteText: editNote.trim(),
      followingCount: editFollowing.trim(),
      followersCount: editFollowers.trim(),
      likesCount: editLikes.trim(),
      bioLines: editBio.split('\n').map((l) => l.trim()).filter(Boolean)
    });
    if (onUpdatePersonalProfile) {
      onUpdatePersonalProfile({
        name: cleanedName,
        avatar: editAvatar,
        handle: cleanedHandle,
        scope: syncProfileAcrossApps ? 'all' : 'app',
        appType: 'tiktok_android'
      });
    } else {
      showToast('Profile saved', '✅');
    }
    setShowEditProfileModal(false);
  };

  const displayName = profile.displayName || currentUser?.name || DEFAULT_PROFILE_NAME;
  const displayAvatar = profile.avatarUrl || currentUser?.avatar || AVATARS.rec1;

  return (
    <div
      className={`flex-1 flex flex-col h-full min-h-0 select-none overflow-hidden relative font-sans transition-colors ${
        isDarkMode ? 'bg-[#000000] text-white' : 'bg-white text-[#161823]'
      }`}
    >
      {/* Android Status Bar */}
      {showStatusBar && (
        <AndroidStatusBar
          time={activeTab === 'profile' ? '4:10' : '4:09'}
          battery={21}
          isDarkMode={isDarkMode}
          bgClassName={isDarkMode ? 'bg-[#000000] text-white' : 'bg-white text-black'}
        />
      )}

      {/* ================= TAB: INBOX (matching image_68389aee.png & image_89718e4c.png) ================= */}
      {activeTab === 'inbox' ? (
        <>
          {/* Header */}
          <div className="px-4 pt-2 pb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setNewChatType('direct');
                setShowNewChatModal(true);
              }}
              className="p-1 cursor-pointer"
              title="Add friend / New chat"
            >
              <UserPlus className="w-5.5 h-5.5 stroke-[2]" />
            </button>

            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[19px] tracking-tight">Inbox</span>
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full ${
                  isDarkMode ? 'bg-[#1c1c1e]' : 'bg-[#f1f1f2]'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#22c55e]" />
                <ChevronDown className="w-3 h-3 text-[#8e8e93]" />
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowSearchBar(!showSearchBar)}
                className="p-1 cursor-pointer"
                title="Search Inbox"
              >
                <Search className="w-5.5 h-5.5 stroke-[2]" />
              </button>
              <button
                type="button"
                onClick={() => setShowSettingsSheet(true)}
                className="p-1 cursor-pointer"
                title="Menu & Settings"
              >
                <MoreHorizontal className="w-5.5 h-5.5 stroke-[2]" />
              </button>
            </div>
          </div>

          {showSearchBar && (
            <div className="px-4 pb-2">
              <div
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl ${
                  isDarkMode ? 'bg-[#1c1c1e]' : 'bg-[#f1f1f2]'
                }`}
              >
                <Search className="w-4 h-4 text-[#8e8e93]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search messages or people..."
                  className="flex-1 bg-transparent outline-none text-sm"
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} className="cursor-pointer">
                    <X className="w-3.5 h-3.5 text-[#8e8e93]" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto no-scrollbar pb-2">
            {/* Light-mode dismissible Email Prompt Card matching image_68389aee.png */}
            {!isDarkMode && showEmailBanner && (
              <div className="mx-3 mt-1 mb-2.5 p-3 rounded-2xl bg-[#f8f8f9] border border-black/[0.05] flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#fe2c55] flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <p className="text-[12.5px] font-semibold leading-tight flex-1 min-w-0">
                  Get emails when people interact with ...
                </p>
                <button
                  type="button"
                  onClick={() => showToast('Email notifications enabled', '📩')}
                  className="px-3.5 py-1.5 rounded-full bg-[#fe2c55] text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  Learn more
                </button>
                <button
                  type="button"
                  onClick={() => setShowEmailBanner(false)}
                  className="text-[#8e8e93] p-0.5 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Notes & Stories Strip matching screenshots */}
            <div className="px-3.5 pt-3 pb-3 flex items-start gap-4 overflow-x-auto no-scrollbar">
              {/* Create */}
              <div
                onClick={() => setShowEditProfileModal(true)}
                className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer relative pt-4"
              >
                <div
                  className={`absolute top-0 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-xl text-[10.5px] font-medium leading-tight text-center shadow-sm whitespace-nowrap z-10 max-w-[82px] truncate ${
                    isDarkMode
                      ? 'bg-[#2c2c2e] text-neutral-200'
                      : 'bg-white text-neutral-700 border border-black/[0.06]'
                  }`}
                >
                  {isDarkMode ? 'On your mind...' : profile.noteText || 'Spill the tea'}
                </div>
                <div className="relative">
                  <img
                    src={displayAvatar}
                    alt={displayName}
                    className="w-15 h-15 rounded-full object-cover"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#20d5ec] text-white border-2 border-white dark:border-black flex items-center justify-center">
                    <Plus className="w-4 h-4 stroke-[3]" />
                  </span>
                </div>
                <span className="text-[11.5px] font-medium">Create</span>
              </div>

              {/* On this day */}
              <div
                onClick={() => showToast('Viewing "On this day" memories', '📅')}
                className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer pt-4"
              >
                <div className="relative w-15 h-15 rounded-full overflow-hidden">
                  <img
                    src={AVATARS.paska}
                    alt="Memory"
                    className="w-full h-full object-cover blur-[2px] brightness-75"
                  />
                  <div className="absolute inset-0 flex items-center justify-center text-white">
                    <Lock className="w-5 h-5" />
                  </div>
                  <span className="absolute bottom-0 right-0 w-5.5 h-5.5 rounded-full bg-[#fe2c55] border-2 border-white dark:border-black" />
                </div>
                <span className="text-[11.5px] font-medium">On this day</span>
              </div>

              {/* Active Friends */}
              {[
                { name: 'Chit Chit K...', avatar: AVATARS.monicha, ring: 'pink' as const },
                { name: 'BlessedGirl', avatar: AVATARS.priscilia, ring: 'teal' as const }
              ].map((st) => (
                <div
                  key={st.name}
                  onClick={() => showToast(`${st.name} is active now`, '⚡')}
                  className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer pt-4"
                >
                  <div
                    className={`p-[2.5px] rounded-full relative ${
                      st.ring === 'pink'
                        ? 'bg-gradient-to-tr from-[#fe2c55] to-[#ff4d79]'
                        : 'bg-gradient-to-tr from-[#25f4ee] to-[#22c55e]'
                    }`}
                  >
                    <div className={`p-[2px] rounded-full ${isDarkMode ? 'bg-black' : 'bg-white'}`}>
                      <img
                        src={st.avatar}
                        alt={st.name}
                        className="w-13.5 h-13.5 rounded-full object-cover"
                      />
                    </div>
                    {st.ring === 'pink' && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-5.5 h-5.5 rounded-full bg-[#fe2c55] border-2 border-white dark:border-black text-white flex items-center justify-center text-[9px] font-extrabold">
                        ılı
                      </span>
                    )}
                  </div>
                  <span className="text-[11.5px] font-medium max-w-[68px] truncate">{st.name}</span>
                </div>
              ))}
            </div>

            {/* Filter Chips Row matching image_68389aee.png & image_89718e4c.png */}
            <div className="px-3.5 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setInboxFilter('main')}
                className={`px-3.5 py-1.5 rounded-lg text-[13px] font-bold shrink-0 cursor-pointer transition ${
                  inboxFilter === 'main'
                    ? isDarkMode
                      ? 'bg-[#122629] text-[#25f4ee]'
                      : 'bg-[#e3f7fa] text-[#118ea4]'
                    : isDarkMode
                      ? 'bg-[#1c1c1e] text-white'
                      : 'bg-[#f1f1f2] text-[#161823]'
                }`}
              >
                Main {totalUnreadMessages || chats.length}
              </button>
              <button
                type="button"
                onClick={() => setInboxFilter('requests')}
                className={`px-3.5 py-1.5 rounded-lg text-[13px] font-bold flex items-center gap-0.5 shrink-0 cursor-pointer transition ${
                  inboxFilter === 'requests'
                    ? isDarkMode
                      ? 'bg-[#122629] text-[#25f4ee]'
                      : 'bg-[#e3f7fa] text-[#118ea4]'
                    : isDarkMode
                      ? 'bg-[#1c1c1e] text-white'
                      : 'bg-[#f1f1f2] text-[#161823]'
                }`}
              >
                <span>Requests</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setInboxFilter('unread')}
                className={`px-3.5 py-1.5 rounded-lg text-[13px] font-bold shrink-0 cursor-pointer transition ${
                  inboxFilter === 'unread'
                    ? isDarkMode
                      ? 'bg-[#122629] text-[#25f4ee]'
                      : 'bg-[#e3f7fa] text-[#118ea4]'
                    : isDarkMode
                      ? 'bg-[#1c1c1e] text-white'
                      : 'bg-[#f1f1f2] text-[#161823]'
                }`}
              >
                Unread {unreadThreadsCount}
              </button>
              <button
                type="button"
                onClick={() => {
                  setInboxFilter('main');
                  showToast('Filters reset to Main', '🎛️');
                }}
                className="p-1.5 text-[#54656f] dark:text-neutral-300 shrink-0 cursor-pointer"
                title="Reset filters"
              >
                <SlidersHorizontal className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Highlighted Follower Row + Activity Row + Chats */}
            <div className="divide-y divide-transparent">
              {filteredChats.map((chat, index) => {
                const isFirstFollowerHighlight = index === 0 && inboxFilter !== 'unread';
                return (
                  <React.Fragment key={chat.id}>
                    <div
                      onClick={() => onSelectChat(chat.id)}
                      className={`px-3.5 py-3 flex items-center gap-3 cursor-pointer transition ${
                        isFirstFollowerHighlight
                          ? isDarkMode
                            ? 'bg-[#1c1c1e]'
                            : 'bg-[#f3f3f4]'
                          : isDarkMode
                            ? 'hover:bg-white/[0.04]'
                            : 'hover:bg-black/[0.02]'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <img
                          src={chat.avatarUrl || AVATARS.rec1}
                          alt={chat.name}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        {isFirstFollowerHighlight && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-5.5 h-5.5 rounded-full bg-[#20a4f3] text-white border-2 border-white dark:border-[#1c1c1e] flex items-center justify-center">
                            <Users className="w-3 h-3" />
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-[15px] truncate">{chat.name}</h3>
                          {chat.isPinned && <Pin className="w-3 h-3 text-[#fe2c55] shrink-0" />}
                        </div>
                        <p className="text-[13.5px] text-[#8e8e93] truncate mt-0.5">
                          {chat.lastMessage}
                          {!isFirstFollowerHighlight && chat.date ? ` · ${chat.date}` : ''}
                        </p>
                      </div>

                      {(chat.unreadCount || 0) > 0 ? (
                        <span className="min-w-[22px] h-5.5 px-1.5 rounded-full bg-[#fe2c55] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                          {chat.unreadCount}
                        </span>
                      ) : (
                        <Camera className="w-5 h-5 text-[#8e8e93] shrink-0" />
                      )}
                    </div>

                    {/* Inject Static-like Interactive Activity Row after first follower matching screenshots */}
                    {isFirstFollowerHighlight && (
                      <div
                        onClick={() => showToast('Activity & new followers: 3 updates', '⚡')}
                        className="px-3.5 py-3 flex items-center gap-3 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.04]"
                      >
                        <div className="w-12 h-12 rounded-full bg-[#ff2c55] text-white flex items-center justify-center shrink-0">
                          <Zap className="w-6 h-6 fill-current" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-[15px] truncate">
                            Activity &amp; new followers
                          </h3>
                          <p className="text-[13.5px] text-[#8e8e93] truncate mt-0.5">
                            nickname approved your foll...
                          </p>
                        </div>
                        <span className="min-w-[22px] h-5.5 px-1.5 rounded-full bg-[#fe2c55] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                          3
                        </span>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}

              {filteredChats.length === 0 && (
                <div className="py-12 px-5 text-center space-y-3">
                  <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
                    {chats.length === 0 ? 'No TikTok chats yet' : 'No TikTok messages match this filter.'}
                  </p>
                  <p className="text-xs text-[#8e8e93]">
                    Customize your profile and start a new chat or launch Smart Creator.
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
                      onClick={() => setShowNewChatModal(true)}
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
      ) : (
        /* ================= TAB: ASYMMETRIC ANDROID TIKTOK PROFILE (matching image_29defb74.png & image_d446e5b8.png) ================= */
        <>
          {/* Profile Top Bar (shows centered displayName + 9+ and footprints icon when scrolled) */}
          <div className="px-4 pt-2 pb-2 flex items-center justify-between relative shrink-0 z-20">
            <button
              type="button"
              onClick={() => setShowEditProfileModal(true)}
              className="p-1.5 cursor-pointer z-10"
              title="Edit Profile"
            >
              <Edit2 className="w-5 h-5 stroke-[2]" />
            </button>

            <div
              onClick={() => setShowEditProfileModal(true)}
              className={`absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 cursor-pointer transition-all duration-150 ${
                isProfileScrolled ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1 pointer-events-none'
              }`}
            >
              <span className="font-extrabold text-[17px] tracking-tight truncate max-w-[140px]">
                {displayName}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#fe2c55] text-white text-[11px] font-extrabold leading-none">
                9+
              </span>
            </div>

            <div className="flex items-center gap-3.5 z-10">
              <button
                type="button"
                onClick={() => {
                  if (isProfileScrolled) {
                    showToast('Profile views tracking active', '👣');
                  } else {
                    onChangeTab('inbox');
                  }
                }}
                className="relative cursor-pointer p-0.5"
                title={isProfileScrolled ? 'Profile Views' : 'Profile Visitors / Messages'}
              >
                {isProfileScrolled ? (
                  <svg
                    className="w-5.5 h-5.5 stroke-current fill-none"
                    viewBox="0 0 24 24"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M7.5 11.5c-1.5 0-2.5-1.5-2.5-3.5s1-4 2.5-4 2.5 1.8 2.5 4-1 3.5-2.5 3.5z" />
                    <path d="M7.5 14.5c-1.2 0-2 .8-2 2s.8 2.5 2 2.5 2-1.2 2-2.5-.8-2-2-2z" />
                    <path d="M16.5 13.5c-1.5 0-2.5-1.5-2.5-3.5s1-4 2.5-4 2.5 1.8 2.5 4-1 3.5-2.5 3.5z" />
                    <path d="M16.5 16.5c-1.2 0-2 .8-2 2s.8 2.5 2 2.5 2-1.2 2-2.5-.8-2-2-2z" />
                  </svg>
                ) : (
                  <>
                    <img
                      src={AVATARS.rberto}
                      alt="Visitors"
                      className="w-7 h-7 rounded-full object-cover border border-black/10 dark:border-white/20"
                    />
                    <span className="absolute -bottom-0.5 -right-1 text-[10px] font-extrabold bg-black/70 text-white px-1 rounded-full leading-tight">
                      4
                    </span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewChatType('direct');
                  setShowNewChatModal(true);
                }}
                className="p-1 cursor-pointer"
                title="Add Friends / New Chat"
              >
                <UserPlus className="w-5.5 h-5.5 stroke-[2]" />
              </button>
              <button
                type="button"
                onClick={() => setShowSettingsSheet(true)}
                className="p-1 cursor-pointer"
                title="Menu & Settings"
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
            className="flex-1 overflow-y-auto no-scrollbar pb-4"
          >
            {/* Asymmetric Profile Header */}
            <div className="px-4 pt-2 pb-3 flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div
                  onClick={() => setShowEditProfileModal(true)}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <h1 className="text-[22px] font-extrabold tracking-tight truncate">
                    {displayName}
                  </h1>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#fe2c55] text-white text-[11px] font-extrabold leading-none">
                    9+
                  </span>
                </div>
                <p className="text-[13.5px] font-semibold text-[#8e8e93] truncate">
                  {profile.handle}
                </p>

                <div className="flex items-center gap-4 pt-2">
                  <div>
                    <span className="font-extrabold text-[16px] block leading-tight">
                      {profile.followingCount}
                    </span>
                    <span className="text-[12px] text-[#8e8e93]">Following</span>
                  </div>
                  <div>
                    <span className="font-extrabold text-[16px] block leading-tight">
                      {profile.followersCount}
                    </span>
                    <span className="text-[12px] text-[#8e8e93]">Followers</span>
                  </div>
                  <div>
                    <span className="font-extrabold text-[16px] block leading-tight">
                      {profile.likesCount}
                    </span>
                    <span className="text-[12px] text-[#8e8e93]">Likes</span>
                  </div>
                </div>
              </div>

              {/* Right Avatar with Floating Note Thought Bubble + Cyan Plus */}
              <div
                onClick={() => setShowEditProfileModal(true)}
                className="relative shrink-0 pt-5 cursor-pointer"
              >
                <div
                  className={`absolute top-0 left-1/2 -translate-x-1/2 px-3 py-1 rounded-2xl text-[11.5px] font-medium leading-tight text-center shadow-md z-10 max-w-[100px] truncate ${
                    isDarkMode
                      ? 'bg-[#2c2c2e] text-white'
                      : 'bg-white text-[#161823] border border-black/[0.06]'
                  }`}
                >
                  {profile.noteText || 'Spill the tea'}
                </div>
                <div className="relative">
                  <img
                    src={displayAvatar}
                    alt={displayName}
                    className="w-22 h-22 rounded-full object-cover"
                  />
                  <span className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#20d5ec] text-white border-2 border-white dark:border-black flex items-center justify-center shadow-sm">
                    <Plus className="w-4.5 h-4.5 stroke-[3]" />
                  </span>
                </div>
              </div>
            </div>

            {/* Bio */}
            <div className="px-4 pb-3 space-y-0.5 text-[13.5px]">
              {profile.bioLines.map((line, idx) => (
                <p key={idx} className="leading-snug font-medium">
                  {line}
                </p>
              ))}
            </div>

            {/* 5 Sub-Tabs (Sticky on scroll matching image_29defb74.png & image_d446e5b8.png) */}
            <div
              className={`sticky top-0 z-10 grid grid-cols-5 border-b ${
                isDarkMode ? 'bg-[#000000] border-white/10' : 'bg-white border-neutral-200'
              }`}
            >
              {[
                { id: 'posts' as const, icon: Layers, hasCaret: true },
                { id: 'locked' as const, icon: Lock },
                { id: 'repost' as const, icon: Repeat2 },
                { id: 'saved' as const, icon: Bookmark },
                { id: 'liked' as const, icon: Heart }
              ].map((t) => {
                const Icon = t.icon;
                const active = profileSubTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setProfileSubTab(t.id)}
                    className={`py-2.5 flex items-center justify-center gap-0.5 relative cursor-pointer ${
                      active
                        ? isDarkMode
                          ? 'text-white'
                          : 'text-[#161823]'
                        : 'text-[#8e8e93]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {t.hasCaret && <ChevronDown className="w-3 h-3" />}
                    {active && (
                      <span
                        className={`absolute bottom-0 w-10 h-0.5 rounded-full ${
                          isDarkMode ? 'bg-white' : 'bg-[#161823]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* 3-Column Post Grid (directly beneath sticky tabs, div:nth-of-type(4) toolbar removed) */}
            <div className="grid grid-cols-3 gap-[1.5px]">
              {sortedPosts.map((post) => {
                const isSelected = selectedPostIds.includes(post.id);
                return (
                  <div
                    key={post.id}
                    onClick={() => {
                      if (isPostSelectMode) {
                        setSelectedPostIds((prev) =>
                          prev.includes(post.id)
                            ? prev.filter((x) => x !== post.id)
                            : [...prev, post.id]
                        );
                      } else {
                        setSelectedPostForEdit(post);
                        setPostViewsInput(post.views);
                        setPostCaptionInput(post.caption || '');
                      }
                    }}
                    className="relative aspect-[3/4] bg-neutral-900 overflow-hidden cursor-pointer group"
                  >
                    <img
                      src={post.mediaUrl}
                      alt={post.caption}
                      className="w-full h-full object-cover"
                    />
                    {post.pinned && (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-[4px] bg-[#fe2c55] text-white text-[10px] font-bold leading-none">
                        Pinned
                      </span>
                    )}
                    {isPostSelectMode && (
                      <span
                        className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          isSelected
                            ? 'bg-[#fe2c55] border-[#fe2c55] text-white'
                            : 'bg-black/40 border-white'
                        }`}
                      >
                        {isSelected && <span className="text-[10px] font-bold">✓</span>}
                      </span>
                    )}
                    <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-white text-[12px] font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                      <Play className="w-3.5 h-3.5 fill-transparent stroke-[2.2]" />
                      <span>{post.views}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* ================= BOTTOM 5-TAB BAR (matching Android TikTok screenshots) ================= */}
      <div
        className={`shrink-0 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around border-t z-20 ${
          isDarkMode ? 'bg-black border-white/10 text-white' : 'bg-white border-neutral-200 text-[#161823]'
        }`}
      >
        <button
          type="button"
          onClick={onOpenAppSwitcher}
          className="flex flex-col items-center gap-0.5 text-[#8e8e93] hover:text-current cursor-pointer flex-1"
        >
          <Home className="w-5.5 h-5.5" />
          <span className="text-[10px] font-semibold">Home</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setNewChatType('group');
            setShowNewChatModal(true);
          }}
          className="flex flex-col items-center gap-0.5 text-[#8e8e93] hover:text-current cursor-pointer flex-1 relative"
        >
          <div className="relative">
            <img
              src={AVATARS.rec2}
              alt="Friends"
              className="w-6 h-6 rounded-full object-cover"
            />
            <span className="w-2 h-2 rounded-full bg-[#fe2c55] absolute -top-0.5 -right-0.5" />
          </div>
          <span className="text-[10px] font-semibold">Friends</span>
        </button>

        {/* Center Tricolor TikTok Create Button */}
        <button
          type="button"
          onClick={() => {
            if (activeTab === 'profile') setShowAddPostModal(true);
            else onOpenHistoryGenerator?.();
          }}
          className="flex items-center justify-center cursor-pointer flex-1"
          title={activeTab === 'profile' ? 'Add Post' : 'AI Chat History Generator'}
        >
          <div className="relative w-11 h-7.5 flex items-center justify-center">
            <span className="absolute inset-y-0 left-0 w-8 rounded-lg bg-[#25f4ee]" />
            <span className="absolute inset-y-0 right-0 w-8 rounded-lg bg-[#fe2c55]" />
            <span
              className={`relative w-9 h-7.5 rounded-lg flex items-center justify-center ${
                isDarkMode ? 'bg-white text-black' : 'bg-black text-white'
              }`}
            >
              <Plus className="w-5 h-5 stroke-[2.8]" />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('inbox')}
          className={`flex flex-col items-center gap-0.5 cursor-pointer flex-1 relative ${
            activeTab === 'inbox' ? 'font-bold' : 'text-[#8e8e93]'
          }`}
        >
          <div className="relative">
            <InboxIcon className="w-5.5 h-5.5" />
            {(totalUnreadMessages || 29) > 0 && (
              <span className="absolute -top-1.5 -right-2.5 px-1.5 py-[1px] rounded-full bg-[#fe2c55] text-white text-[9.5px] font-extrabold leading-none">
                {totalUnreadMessages || 29}
              </span>
            )}
          </div>
          <span className="text-[10px] font-semibold">Inbox</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('profile')}
          className={`flex flex-col items-center gap-0.5 cursor-pointer flex-1 ${
            activeTab === 'profile' ? 'font-bold' : 'text-[#8e8e93]'
          }`}
        >
          <UserIcon className="w-5.5 h-5.5" />
          <span className="text-[10px] font-semibold">Profile</span>
        </button>
      </div>

      {/* Floating Selection Bar when selecting profile posts from Menu */}
      {activeTab === 'profile' && isPostSelectMode && (
        <div
          className={`shrink-0 px-4 py-2 border-t flex items-center justify-between text-xs z-20 ${
            isDarkMode ? 'bg-[#1c1c1e] border-white/10 text-white' : 'bg-[#f8f8f9] border-neutral-200 text-[#161823]'
          }`}
        >
          <span className="font-bold">
            {selectedPostIds.length} selected · Pinned {pinnedPostsCount}/3
          </span>
          <div className="flex items-center gap-2">
            {selectedPostIds.length > 0 && (
              <button
                type="button"
                onClick={() => setPendingPostDeleteConfirm(selectedPostIds)}
                className="px-3 py-1 rounded-lg bg-red-500 text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Delete ({selectedPostIds.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsPostSelectMode(false);
                setSelectedPostIds([]);
              }}
              className="px-3 py-1 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-black font-bold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ================= EDIT POST MODAL (VIEW COUNT + PIN MAX 3 + DELETE) ================= */}
      {selectedPostForEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 overflow-y-auto overscroll-contain">
          <div
            className={`w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar rounded-3xl p-5 space-y-3 border ${
              isDarkMode ? 'bg-[#1c1c1e] border-white/10 text-white' : 'bg-white border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Edit Post</h3>
              <button type="button" onClick={() => setSelectedPostForEdit(null)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={selectedPostForEdit.mediaUrl}
              alt="Post"
              className="w-full h-36 object-cover rounded-2xl"
            />
            <form onSubmit={handleSavePostEdit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#8e8e93] mb-1">
                  Views Count
                </label>
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#fe2c55]" />
                  <input
                    type="text"
                    value={postViewsInput}
                    onChange={(e) => setPostViewsInput(e.target.value)}
                    placeholder="e.g. 12.4K or 150"
                    className={`flex-1 rounded-xl border px-3 py-2 text-sm outline-none ${
                      isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                    }`}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#8e8e93] mb-1">
                  Caption
                </label>
                <input
                  type="text"
                  value={postCaptionInput}
                  onChange={(e) => setPostCaptionInput(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleTogglePinPost(selectedPostForEdit)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                    selectedPostForEdit.pinned
                      ? 'bg-[#fe2c55] text-white'
                      : isDarkMode
                        ? 'bg-[#2c2c2e] text-white'
                        : 'bg-neutral-100 text-black'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                  <span>{selectedPostForEdit.pinned ? 'Unpin Post' : `Pin (${pinnedPostsCount}/3)`}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedPostForEdit.id;
                    setSelectedPostForEdit(null);
                    setPendingPostDeleteConfirm([id]);
                  }}
                  className="px-3 py-2 rounded-xl bg-red-500/15 text-red-500 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#fe2c55] text-white text-sm font-bold cursor-pointer"
              >
                Save Post
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= ADD POST MODAL ================= */}
      {showAddPostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65">
          <div
            className={`w-full max-w-sm rounded-3xl p-5 space-y-3 border max-h-[85vh] overflow-y-auto no-scrollbar ${
              isDarkMode ? 'bg-[#1c1c1e] border-white/10 text-white' : 'bg-white border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Add Profile Post</h3>
              <button type="button" onClick={() => setShowAddPostModal(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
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
            <form onSubmit={handleCreatePostSubmit} className="space-y-3">
              <button
                type="button"
                onClick={() => addPostFileInputRef.current?.click()}
                className="w-full py-4 border-2 border-dashed border-[#fe2c55]/40 rounded-2xl flex flex-col items-center gap-1.5 text-xs text-[#8e8e93] cursor-pointer"
              >
                <ImageIcon className="w-6 h-6 text-[#fe2c55]" />
                <span>Add photos or thumbnails ({newPostImages.length} selected)</span>
              </button>
              <input
                ref={addPostFileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleAddPostImagesUpload}
                className="hidden"
              />
              {newPostImages.length > 0 && (
                <div className="grid grid-cols-3 gap-1.5">
                  {newPostImages.map((img, i) => (
                    <img key={i} src={img} alt="New" className="w-full h-16 object-cover rounded-lg" />
                  ))}
                </div>
              )}
              <input
                type="text"
                value={newPostCaption}
                onChange={(e) => setNewPostCaption(e.target.value)}
                placeholder="Caption"
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
              />
              <input
                type="text"
                value={newPostViews}
                onChange={(e) => setNewPostViews(e.target.value)}
                placeholder="Initial views (e.g. 240 or 1.5K)"
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
              />
              <label className="flex items-center justify-between text-xs font-semibold">
                <span>Pin to top ({pinnedPostsCount}/3)</span>
                <input
                  type="checkbox"
                  checked={newPostPinned}
                  onChange={(e) => setNewPostPinned(e.target.checked)}
                  className="accent-[#fe2c55]"
                />
              </label>
              <label className="flex items-center justify-between text-xs font-semibold">
                <span>Video Reel Badge</span>
                <input
                  type="checkbox"
                  checked={newPostIsVideo}
                  onChange={(e) => setNewPostIsVideo(e.target.checked)}
                  className="accent-[#fe2c55]"
                />
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#fe2c55] text-white text-sm font-bold cursor-pointer"
              >
                Publish to Profile
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= EDIT PROFILE MODAL ================= */}
      {showEditProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65">
          <div
            className={`w-full max-w-sm rounded-3xl p-5 space-y-3 border max-h-[85vh] overflow-y-auto no-scrollbar ${
              isDarkMode ? 'bg-[#1c1c1e] border-white/10 text-white' : 'bg-white border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Edit Profile</h3>
              <button type="button" onClick={() => setShowEditProfileModal(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div className="flex items-center gap-3">
                <img src={editAvatar} alt="Avatar" className="w-14 h-14 rounded-full object-cover" />
                <button
                  type="button"
                  onClick={() => profileAvatarInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-[#fe2c55]/15 text-[#fe2c55] text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditAvatar(getRandomAvatarUrl())}
                  className="px-2.5 py-1.5 rounded-xl bg-neutral-500/15 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                </button>
                <input
                  ref={profileAvatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadImage(e, 'profileAvatar')}
                  className="hidden"
                />
              </div>
              <input
                type="text"
                value={editDisplayName}
                onChange={(e) => setEditDisplayName(e.target.value)}
                placeholder="Name"
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
              />
              <input
                type="text"
                value={editHandle}
                onChange={(e) => setEditHandle(e.target.value)}
                placeholder="@handle"
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
              />
              <input
                type="text"
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder="Note bubble (e.g. Spill the tea)"
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={editFollowing}
                  onChange={(e) => setEditFollowing(e.target.value)}
                  placeholder="Following"
                  className={`rounded-xl border px-2.5 py-2 text-xs outline-none ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
                <input
                  type="text"
                  value={editFollowers}
                  onChange={(e) => setEditFollowers(e.target.value)}
                  placeholder="Followers"
                  className={`rounded-xl border px-2.5 py-2 text-xs outline-none ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
                <input
                  type="text"
                  value={editLikes}
                  onChange={(e) => setEditLikes(e.target.value)}
                  placeholder="Likes"
                  className={`rounded-xl border px-2.5 py-2 text-xs outline-none ${
                    isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                  }`}
                />
              </div>
              <textarea
                rows={2}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                placeholder="Bio lines"
                className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
              />
              {onUpdatePersonalProfile && (
                <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-white/5 space-y-1.5 text-xs">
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
                        TikTok Android Only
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
                          onUpdatePersonalProfile({
                            appType: 'tiktok_android',
                            scope: 'app',
                            resetToGlobal: true
                          });
                          setShowEditProfileModal(false);
                        }}
                        className="text-[11px] font-bold text-amber-500 hover:underline cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-[#8e8e93]">
                    {syncProfileAcrossApps
                      ? 'Applies name & photo across all 8 apps.'
                      : 'Customizes TikTok Android without changing other apps.'}
                  </p>
                </div>
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#fe2c55] text-white text-sm font-bold cursor-pointer"
              >
                {syncProfileAcrossApps ? 'Save Across All Apps' : 'Save TikTok Android Profile'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= NEW CHAT / GROUP MODAL ================= */}
      {showNewChatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65">
          <div
            className={`w-full max-w-sm rounded-3xl p-5 space-y-3 border max-h-[85vh] overflow-y-auto no-scrollbar ${
              isDarkMode ? 'bg-[#1c1c1e] border-white/10 text-white' : 'bg-white border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">New TikTok Chat</h3>
              <button type="button" onClick={() => setShowNewChatModal(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['direct', 'group'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setNewChatType(t)}
                  className={`py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                    newChatType === t ? 'bg-[#fe2c55] text-white' : 'bg-neutral-500/15'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <form onSubmit={handleCreateChatSubmit} className="space-y-3">
              <div className="flex items-center gap-3">
                <img src={newAvatar} alt="Avatar" className="w-12 h-12 rounded-full object-cover" />
                <button
                  type="button"
                  onClick={() => newChatAvatarInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-[#fe2c55]/15 text-[#fe2c55] text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload photo</span>
                </button>
                <input
                  ref={newChatAvatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadImage(e, 'newChat')}
                  className="hidden"
                />
              </div>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={newChatType === 'group' ? 'Group name' : 'Display name'}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                }`}
              />
              <input
                type="text"
                value={newHandle}
                onChange={(e) => setNewHandle(e.target.value)}
                placeholder="@handle"
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                  isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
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
                      isDarkMode ? 'bg-[#2c2c2e] border-white/10' : 'bg-neutral-50 border-neutral-200'
                    }`}
                  />
                  <label className="flex items-center justify-between text-xs font-semibold">
                    <span>Narrated Voice Notes</span>
                    <input
                      type="checkbox"
                      checked={newGroupVoiceNotes}
                      onChange={(e) => setNewGroupVoiceNotes(e.target.checked)}
                      className="accent-[#fe2c55]"
                    />
                  </label>
                  <MemberManager
                    members={newGroupMembers}
                    onChange={setNewGroupMembers}
                    label="Group Members"
                    accent="rose"
                  />
                </>
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#fe2c55] text-white text-sm font-bold cursor-pointer"
              >
                Create Chat
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= SETTINGS SHEET ================= */}
      {showSettingsSheet && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/65">
          <div
            className={`w-full max-w-sm rounded-3xl p-5 space-y-3 border max-h-[85vh] overflow-y-auto no-scrollbar ${
              isDarkMode ? 'bg-[#1c1c1e] border-white/10 text-white' : 'bg-white border-neutral-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-2">
              <h3 className="font-bold text-base">TikTok Android Settings</h3>
              <button type="button" onClick={() => setShowSettingsSheet(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {onSetThemePreference && (
              <div className="grid grid-cols-3 gap-1.5">
                {(['auto', 'light', 'dark'] as ThemePreference[]).map((pref) => (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => onSetThemePreference(pref)}
                    className={`py-2 rounded-xl text-xs font-bold capitalize flex items-center justify-center gap-1 cursor-pointer ${
                      themePreference === pref
                        ? 'bg-[#fe2c55] text-white'
                        : isDarkMode
                          ? 'bg-[#2c2c2e] text-neutral-300'
                          : 'bg-neutral-100 text-neutral-700'
                    }`}
                  >
                    {pref === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                    <span>{pref}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-1.5 text-sm font-semibold">
              <button
                type="button"
                onClick={() => {
                  setShowSettingsSheet(false);
                  onChangeTab('profile');
                  handleAutoGeneratePosts(3);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#25f4ee]/15 to-[#fe2c55]/15 text-[#fe2c55] flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Auto-Generate Account Posts</span>
                </span>
                <span className="text-[11px] font-bold">+3</span>
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsSheet(false);
                    onChangeTab('profile');
                    setShowAddPostModal(true);
                  }}
                  className="px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 border border-black/10 dark:border-white/10 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#fe2c55]" />
                  <span>Add Post</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsSheet(false);
                    onChangeTab('profile');
                    setIsPostSelectMode((p) => !p);
                    setSelectedPostIds([]);
                  }}
                  className="px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 border border-black/10 dark:border-white/10 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-[#fe2c55]" />
                  <span>Select Posts</span>
                </button>
              </div>
              {onAutoGenerateChats && (
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsSheet(false);
                    onAutoGenerateChats();
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center gap-2.5 cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  <span>Auto-Generate Users &amp; Chats</span>
                </button>
              )}
              {onOpenHistoryGenerator && (
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsSheet(false);
                    onOpenHistoryGenerator();
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#fe2c55]/12 text-[#fe2c55] flex items-center gap-2.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>AI Chat History Generator</span>
                </button>
              )}
              {onOpenSmartCreator && (
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsSheet(false);
                    onOpenSmartCreator();
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0084fe]/12 text-[#0084fe] flex items-center gap-2.5 cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>Smart Conversation Creator</span>
                </button>
              )}
              {onJoinGroup && (
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsSheet(false);
                    onJoinGroup();
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Join Group by Code</span>
                </button>
              )}
              {onToggleNavigationBar && (
                <div className="px-3.5 py-2.5 rounded-xl">
                  <button
                    type="button"
                    onClick={() => onToggleNavigationBar()}
                    className="w-full flex items-center justify-between cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Layers className="w-4 h-4" />
                      <span>Navigation Buttons</span>
                    </span>
                    <span className="text-xs text-[#fe2c55]">{showNavigationBar ? 'On' : 'Off'}</span>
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
                  onClick={() => onTogglePhoneScreenFit()}
                  className="w-full px-3.5 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Smartphone className="w-4 h-4" />
                    <span>Phone Screen Fit</span>
                  </span>
                  <span className="text-xs text-[#fe2c55]">{isPhoneScreenFit ? 'On' : 'Off'}</span>
                </button>
              )}
              {onOpenAccountProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsSheet(false);
                    onOpenAccountProfile();
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                >
                  <UserIcon className="w-4 h-4" />
                  <span>Account &amp; Synced Name</span>
                </button>
              )}
              {onOpenWallet && (
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsSheet(false);
                    onOpenWallet();
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                >
                  <Coins className="w-4 h-4" />
                  <span>Credits &amp; VIP ({authUser?.credits ?? 0})</span>
                </button>
              )}
              {onOpenAdmin && authUser?.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsSheet(false);
                    onOpenAdmin();
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                >
                  <Shield className="w-4 h-4" />
                  <span>Admin Control Center</span>
                </button>
              )}
              <PWAInstallButton variant="compact" className="w-full justify-start px-3.5 py-2.5" />
              {onOpenHelp && (
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsSheet(false);
                    onOpenHelp();
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-[#007aff]" />
                  <span>Help &amp; How to Use</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowSettingsSheet(false);
                  onOpenAppSwitcher();
                }}
                className="w-full px-3.5 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>Switch Apps (8)</span>
              </button>
              {onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsSheet(false);
                    onLogout();
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl text-red-500 hover:bg-red-500/10 flex items-center gap-2.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Posts Confirmation */}
      <ConfirmModal
        isOpen={Boolean(pendingPostDeleteConfirm)}
        title="Delete Posts"
        message={`Delete ${pendingPostDeleteConfirm?.length || 1} selected post(s) from your profile?`}
        confirmLabel="Delete"
        isDarkMode={isDarkMode}
        onConfirm={() => {
          const ids = pendingPostDeleteConfirm || [];
          onUpdateProfile({
            posts: posts.filter((p) => !ids.includes(p.id))
          });
          setPendingPostDeleteConfirm(null);
          setIsPostSelectMode(false);
          setSelectedPostIds([]);
          showToast('Deleted post(s)', '🗑️');
        }}
        onCancel={() => setPendingPostDeleteConfirm(null)}
      />
    </div>
  );
};
